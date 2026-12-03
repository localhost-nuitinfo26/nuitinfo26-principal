import { useEffect } from 'react'
import { atriumInput, atriumRuntime, useAtrium } from '../../state/atrium'
import { dialogue } from '../dialogue'
import { flow } from '../flow'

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
 * Keyboard, mouse and pointer-lock input for the atrium.
 *  - WASD / ZQSD / arrows to move (left/right arrows turn), Shift to walk faster
 *  - click the view to lock the pointer and look with the mouse (or drag to look)
 *  - E / Enter to interact, R to reset, Esc to pause or close
 */
export function useAtriumInput() {
  useEffect(() => {
    const canvas = () => document.querySelector<HTMLCanvasElement>('.scene-canvas canvas')
    const freeNow = () => {
      const s = useAtrium.getState()
      return s.experience === 'FREE_ATRIUM_EXPLORATION' && s.panel === 'none' && s.destination === null && !atriumRuntime.inputBlocked
    }

    const keydown = (e: KeyboardEvent) => {
      const s = useAtrium.getState()
      if (e.key === 'Escape') {
        if (s.destination) return
        if (s.panel === 'pause') {
          s.setPanel('none')
          dialogue.resume()
        } else if (s.panel !== 'none') flow.closePanel()
        else if (s.experience && s.experience !== 'PORTAL_TRANSITION' && s.experience !== 'JOURNEY_TRANSITION') {
          dialogue.pause()
          s.setPanel('pause')
        }
        return
      }
      if (isField(e.target)) return
      const a = action(e)
      if (a && freeNow()) {
        atriumInput.keys.add(a)
        if (e.code.startsWith('Arrow')) e.preventDefault()
        return
      }
      if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter') && !isControl(e.target) && freeNow() && s.prompt) {
        e.preventDefault()
        flow.interact(s.prompt)
        return
      }
      if ((e.key === 'r' || e.key === 'R') && freeNow()) flow.resetPosition()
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
      const s = useAtrium.getState()
      s.setPointerLocked(locked)
      if (!locked && !releasing && freeNow()) {
        // Esc while locked: the browser releases the pointer — treat it as pause
        dialogue.pause()
        s.setPanel('pause')
      }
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
    const unsub = useAtrium.subscribe((s, prev) => {
      if (s.panel !== 'none' && prev.panel === 'none') {
        release()
        clear()
      }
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
  }, [])
}
