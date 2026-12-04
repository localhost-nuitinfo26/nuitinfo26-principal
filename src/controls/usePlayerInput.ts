import { useEffect } from 'react'
import { atriumInput, atriumRuntime } from '../state/atrium'

/**
 * What a walkable space tells the shared input layer. The Grand Atrium and the
 * Chronos journey each provide one; keyboard, mouse, pointer-lock and touch
 * handling stay identical everywhere.
 */
export interface InputController {
  /** Free walking is allowed right now (no panel open, nothing scripted). */
  freeNow(): boolean
  /** Esc (when the pointer is not locked: the browser handles that case). */
  escape(): void
  /** E / Enter: activate what the visitor faces. Returns true if something happened. */
  interact(): boolean
  /** R: back to a safe spawn point. */
  reset(): void
  /** The browser released pointer lock (Esc while locked): pause. */
  lockLost(): void
  setLocked(locked: boolean): void
  /** Called when a panel opens, so the pointer is released and held keys cleared. */
  onPanelOpen(cb: () => void): () => void
}

/** Physical keys (layout-independent `code`) and typed letters both work: WASD, ZQSD and arrows. */
function action(e: KeyboardEvent): string | null {
  const k = e.key.toLowerCase()
  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      return 'fwd'
    case 'KeyS':
    case 'ArrowDown':
      return 'back'
    case 'KeyA':
      return 'left'
    case 'KeyD':
      return 'right'
    case 'ArrowLeft':
      return 'turnL'
    case 'ArrowRight':
      return 'turnR'
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'run'
  }
  if (k === 'z' || k === 'w') return 'fwd'
  if (k === 'q' || k === 'a') return 'left'
  if (k === 's') return 'back'
  if (k === 'd') return 'right'
  return null
}

const isField = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}
const isControl = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (isField(el) || el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'switch')
}

let releasing = false

/**
 * Keyboard, mouse and pointer-lock input shared by every walkable space.
 *  - WASD / ZQSD / arrows to move (left/right arrows turn), Shift to walk faster
 *  - click the view to lock the pointer and look with the mouse (or drag to look)
 *  - E / Enter to interact, R to reset, Esc to pause or close
 * Movement state lives in `atriumInput` (shared); `atriumRuntime.hit/dragged`
 * tell 3D click handlers apart from look drags.
 */
export function usePlayerInput(ctrl: InputController) {
  useEffect(() => {
    const canvas = () => document.querySelector<HTMLCanvasElement>('.scene-canvas canvas')
    const freeNow = () => ctrl.freeNow()

    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        ctrl.escape()
        return
      }
      if (isField(e.target)) return
      const a = action(e)
      if (a && freeNow()) {
        atriumInput.keys.add(a)
        if (e.code.startsWith('Arrow')) e.preventDefault()
        return
      }
      if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter') && !isControl(e.target) && freeNow()) {
        if (ctrl.interact()) e.preventDefault()
        return
      }
      if ((e.key === 'r' || e.key === 'R') && freeNow()) ctrl.reset()
    }
    const keyup = (e: KeyboardEvent) => {
      const a = action(e)
      if (a) atriumInput.keys.delete(a)
    }
    const clear = () => atriumInput.keys.clear()

    // mouse look: pointer lock, or drag when not locked
    let down: { x: number; y: number; moved: number; id: number; type: string } | null = null
    const pdown = (e: PointerEvent) => {
      if (e.target !== canvas()) return
      down = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, type: e.pointerType }
      atriumRuntime.hit = false
    }
    const pmove = (e: PointerEvent) => {
      const locked = document.pointerLockElement === canvas()
      if (locked) {
        if (freeNow()) {
          atriumInput.lookDX += e.movementX
          atriumInput.lookDY += e.movementY
        }
        return
      }
      if (!down || e.pointerId !== down.id) return
      const dx = e.clientX - down.x
      const dy = e.clientY - down.y
      down.x = e.clientX
      down.y = e.clientY
      down.moved += Math.abs(dx) + Math.abs(dy)
      if (freeNow() && down.moved > 4) {
        const k = down.type === 'touch' ? 1.5 : 1.1
        atriumInput.lookDX += dx * k
        atriumInput.lookDY += dy * k
      }
    }
    const pup = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      const d = down
      down = null
      const c = canvas()
      if (d.moved > 6) {
        // a drag is not a click on whatever is under the pointer
        atriumRuntime.dragged = true
        window.setTimeout(() => (atriumRuntime.dragged = false), 0)
        return
      }
      // a plain click on empty space locks the pointer for mouse-look (desktop only)
      window.setTimeout(() => {
        if (atriumRuntime.hit || d.type !== 'mouse' || !freeNow() || !c) return
        if (matchMedia('(pointer: fine)').matches && c.requestPointerLock) {
          try {
            const r = c.requestPointerLock() as unknown as Promise<void> | undefined
            r?.catch?.(() => {})
          } catch {
            /* not allowed here */
          }
        }
      }, 0)
    }
    const lockChange = () => {
      const locked = document.pointerLockElement === canvas()
      ctrl.setLocked(locked)
      // Esc while locked: the browser releases the pointer — treat it as pause
      if (!locked && !releasing && freeNow()) ctrl.lockLost()
      releasing = false
    }
    const release = () => {
      if (document.pointerLockElement) {
        releasing = true
        document.exitPointerLock()
      }
    }

    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clear)
    window.addEventListener('pointerdown', pdown)
    window.addEventListener('pointermove', pmove)
    window.addEventListener('pointerup', pup)
    window.addEventListener('pointercancel', pup)
    document.addEventListener('pointerlockchange', lockChange)
    window.addEventListener('atrium:release-pointer', release)
    const unsub = ctrl.onPanelOpen(() => {
      release()
      clear()
    })
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clear)
      window.removeEventListener('pointerdown', pdown)
      window.removeEventListener('pointermove', pmove)
      window.removeEventListener('pointerup', pup)
      window.removeEventListener('pointercancel', pup)
      document.removeEventListener('pointerlockchange', lockChange)
      window.removeEventListener('atrium:release-pointer', release)
      unsub()
      release()
      clear()
    }
  }, [ctrl])
}
