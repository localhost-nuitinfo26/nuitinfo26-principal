import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../audio/AudioController'
import type { Journey } from '../config/atriumI18n'
import { atriumInput, atriumRuntime, useAtrium, type CamMode, type InteractableId } from '../state/atrium'
import { director } from '../state/director'
import { ATRIUM_LAYOUT as L, GATES, GATE_R, OBSTACLES, polar } from './layout'

type V3 = [number, number, number]
interface Key {
  t: number
  p: V3
  l: V3
}

const TALK: V3 = [L.talk.x, L.talk.y, L.talk.z]
const NOUR_HEAD: V3 = [L.nour.x, L.nour.platformH + 1.58, L.nour.z]
/**
 * Conversation aim: NOUR on the left third with her head in the upper third
 * (clear of the subtitles), the Core rising behind her on the right.
 */
export const TALK_LOOK: V3 = (() => {
  const dx = NOUR_HEAD[0] - L.talk.x
  const dz = NOUR_HEAD[2] - L.talk.z
  const dist = Math.hypot(dx, dz)
  const fx = dx / dist
  const fz = dz / dist
  // camera right vector, for a view direction (fx, fz)
  const rx = -fz
  const rz = fx
  const side = dist * 0.23
  const y = L.talk.y + Math.tan(-0.075) * dist
  return [NOUR_HEAD[0] + rx * side, y, NOUR_HEAD[2] + rz * side]
})()
const PORTAL_P: V3 = [0, L.portal.y, L.portal.r - 0.6]

/** Arrival cinematic, five beats in one continuous move: emerge → dome → Core → the three gates → NOUR. */
const ARRIVAL_FULL: Key[] = [
  { t: 0, p: PORTAL_P, l: [0, 3.7, 9] },
  { t: 0.12, p: [0, 2.7, 15.9], l: [0, 4.8, 8] },
  { t: 0.3, p: [0.6, 2.3, 14.3], l: [0, 19, 1] },
  { t: 0.47, p: [2.6, 2.0, 12.6], l: [0, 6.2, 0] },
  { t: 0.6, p: [2.5, 1.9, 11.9], l: [15, 3.6, 1.5] },
  { t: 0.71, p: [1.6, 1.82, 11.6], l: [0, 4, -18] },
  { t: 0.83, p: [0.0, 1.72, 11.5], l: [-15, 3.6, 1.5] },
  { t: 1, p: TALK, l: TALK_LOOK },
]
const ARRIVAL_SHORT: Key[] = [
  { t: 0, p: PORTAL_P, l: [0, 3.4, 9] },
  { t: 0.5, p: [-0.6, 2.2, 14.6], l: [-2.2, 2.6, 8.6] },
  { t: 1, p: TALK, l: TALK_LOOK },
]
export const ARRIVAL_DURATION = { full: 9, short: 2.8 }

function track(keys: Key[]) {
  const pc = new THREE.CatmullRomCurve3(
    keys.map((k) => new THREE.Vector3(...k.p)),
    false,
    'centripetal',
  )
  const lc = new THREE.CatmullRomCurve3(
    keys.map((k) => new THREE.Vector3(...k.l)),
    false,
    'centripetal',
  )
  const n = keys.length - 1
  return (u: number, pos: THREE.Vector3, look: THREE.Vector3) => {
    let i = 0
    while (i < n - 1 && u > keys[i + 1].t) i++
    const local = (u - keys[i].t) / (keys[i + 1].t - keys[i].t)
    const s = (i + THREE.MathUtils.clamp(local, 0, 1)) / n
    pc.getPoint(s, pos)
    lc.getPoint(s, look)
  }
}

const ss = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Floor height under the visitor (the dais is a low step). */
export const floorAt = (x: number, z: number) => L.dais.h * ss(L.dais.r + 0.15, L.dais.r - 0.35, Math.hypot(x, z))

/** Keep a point inside the walkable area and outside obstacles (slides along them). */
export function collide(p: { x: number; z: number }) {
  for (let it = 0; it < 2; it++) {
    const r = Math.hypot(p.x, p.z)
    if (r > L.walkR) {
      p.x *= L.walkR / r
      p.z *= L.walkR / r
    }
    for (const o of OBSTACLES) {
      const dx = p.x - o.x
      const dz = p.z - o.z
      const d = Math.hypot(dx, dz)
      if (d < o.r && d > 1e-4) {
        p.x = o.x + (dx / d) * o.r
        p.z = o.z + (dz / d) * o.r
      }
    }
  }
}

/** Initialise the player from a camera pose (no jump when control is handed over). */
export function playerFromCamera(cam: THREE.Camera) {
  const pl = atriumRuntime.player
  const dir = new THREE.Vector3()
  cam.getWorldDirection(dir)
  pl.x = cam.position.x
  pl.z = cam.position.z
  collide(pl)
  pl.yaw = Math.atan2(-dir.x, -dir.z)
  pl.pitch = THREE.MathUtils.clamp(Math.asin(dir.y), -1, 1)
}

const GATE_POS = GATES.map((g) => ({ id: g.id, pos: polar(GATE_R, g.phi) }))
const EXIT_POS = polar(L.portal.r, L.portal.phi)

/**
 * The atrium camera. Modes (atriumRuntime.camMode):
 *  - arrival: the cinematic path (atriumRuntime.arrival 0 → 1)
 *  - talk: conversation framing on NOUR
 *  - free: first-person (keyboard / mouse / touch, or guided moves)
 *  - still: holds the talk framing without motion (reduced motion)
 * Switching modes blends from the last pose, so nothing ever cuts.
 */
export function AtriumCamera({ shortArrival }: { shortArrival: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const tracks = useMemo(() => ({ full: track(ARRIVAL_FULL), short: track(ARRIVAL_SHORT) }), [])
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      m: new THREE.Matrix4(),
      e: new THREE.Euler(0, 0, 0, 'YXZ'),
      fromP: new THREE.Vector3(),
      fromQ: new THREE.Quaternion(),
      fwd: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  )
  const blend = useRef({ mode: 'still' as CamMode, t: 1, dur: 1.2 })
  const steps = useRef({ dist: 0, bob: 0 })
  const promptRef = useRef<InteractableId | null>(null)
  const parallax = useRef({ x: 0, y: 0 })

  useEffect(() => {
    camera.near = 0.08
    camera.far = 400
    camera.updateProjectionMatrix()
    return () => {
      camera.near = 0.3
      camera.far = 2500
      camera.updateProjectionMatrix()
    }
  }, [camera])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      parallax.current.x = (e.clientX / window.innerWidth) * 2 - 1
      parallax.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1)
    const t = state.clock.elapsedTime
    const rt = atriumRuntime
    const reduced = director.reduced
    const mode = rt.camMode
    const aspect = size.width / size.height
    const portrait = aspect < 0.85

    // detect mode switches → blend from the current pose
    if (mode !== blend.current.mode) {
      tmp.fromP.copy(camera.position)
      tmp.fromQ.copy(camera.quaternion)
      blend.current = { mode, t: 0, dur: reduced ? 0.35 : mode === 'free' ? 0.6 : 1.3 }
      // hand-over to the visitor starts exactly where the camera is
      if (mode === 'free') playerFromCamera(camera)
    }

    let fov = portrait ? 66 : 54
    const { pos, look } = tmp
    if (mode === 'arrival') {
      ;(shortArrival ? tracks.short : tracks.full)(rt.arrival, pos, look)
      fov = portrait ? 70 : 58
      tmp.m.lookAt(pos, look, tmp.up)
      tmp.q.setFromRotationMatrix(tmp.m)
    } else if (mode === 'talk' || mode === 'still') {
      pos.set(...TALK)
      look.set(...TALK_LOOK)
      if (portrait) {
        // narrow screens: step back and centre NOUR
        pos.set(L.talk.x + 0.4, L.talk.y + 0.05, L.talk.z + 1.3)
        look.set(NOUR_HEAD[0] + 0.25, NOUR_HEAD[1] - 0.05, NOUR_HEAD[2])
      }
      if (mode === 'talk' && !reduced) {
        const k = 1 - Math.exp(-d * 2)
        rt.lookSmooth.x += (parallax.current.x - rt.lookSmooth.x) * k
        rt.lookSmooth.y += (parallax.current.y - rt.lookSmooth.y) * k
        pos.x += Math.sin(t * 0.23) * 0.04 + rt.lookSmooth.x * 0.12
        pos.y += Math.sin(t * 0.31) * 0.02 - rt.lookSmooth.y * 0.05
      }
      fov = portrait ? 62 : 46
      tmp.m.lookAt(pos, look, tmp.up)
      tmp.q.setFromRotationMatrix(tmp.m)
    } else {
      // first-person
      const pl = rt.player
      const inp = atriumInput
      if (!rt.inputBlocked && useAtrium.getState().panel === 'none') {
        const k = inp.keys
        let f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0) - inp.joyY
        let s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0) + inp.joyX
        const len = Math.hypot(f, s)
        if (len > 1) {
          f /= len
          s /= len
        }
        const turn = (k.has('turnL') ? 1 : 0) - (k.has('turnR') ? 1 : 0)
        pl.yaw += turn * 1.9 * d
        pl.yaw -= inp.lookDX * 0.0023
        pl.pitch = THREE.MathUtils.clamp(pl.pitch - inp.lookDY * 0.0023, -1.1, 1.1)
        const speed = k.has('run') ? 4.4 : 2.6
        const sin = Math.sin(pl.yaw)
        const cos = Math.cos(pl.yaw)
        const tvx = (-sin * f + cos * s) * speed
        const tvz = (-cos * f - sin * s) * speed
        const a = 1 - Math.exp(-d * 9)
        pl.vx += (tvx - pl.vx) * a
        pl.vz += (tvz - pl.vz) * a
      } else {
        pl.vx *= Math.exp(-d * 12)
        pl.vz *= Math.exp(-d * 12)
      }
      inp.lookDX = 0
      inp.lookDY = 0
      const ox = pl.x
      const oz = pl.z
      pl.x += pl.vx * d
      pl.z += pl.vz * d
      if (!rt.guiding) collide(pl)
      const moved = Math.hypot(pl.x - ox, pl.z - oz)
      steps.current.dist += moved
      if (steps.current.dist > 0.72) {
        steps.current.dist = 0
        audio.step()
      }
      const sp = Math.hypot(pl.vx, pl.vz)
      steps.current.bob += sp * d * 2.6
      const bob = reduced ? 0 : Math.sin(steps.current.bob * Math.PI) * 0.022 * Math.min(1, sp / 2.6)
      pos.set(pl.x, L.eye + floorAt(pl.x, pl.z) + bob, pl.z)
      tmp.e.set(pl.pitch, pl.yaw, 0, 'YXZ')
      tmp.q.setFromEuler(tmp.e)
      fov = portrait ? 72 : 62
    }

    // blend between modes
    const b = blend.current
    if (b.t < 1) {
      b.t = Math.min(1, b.t + d / b.dur)
      const k = ss(0, 1, b.t)
      camera.position.lerpVectors(tmp.fromP, pos, k)
      camera.quaternion.slerpQuaternions(tmp.fromQ, tmp.q, k)
    } else {
      camera.position.copy(pos)
      camera.quaternion.copy(tmp.q)
    }
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-d * 3))
      camera.updateProjectionMatrix()
    }

    // where the visitor is and what they face (audio listener, interactions)
    camera.getWorldDirection(tmp.fwd)
    rt.cam.x = camera.position.x
    rt.cam.y = camera.position.y
    rt.cam.z = camera.position.z
    rt.cam.fx = tmp.fwd.x
    rt.cam.fz = tmp.fwd.z
    audio.setListener(camera.position, tmp.fwd)

    // proximity (drives lights) and the interaction prompt
    const cx = camera.position.x
    const cz = camera.position.z
    const fl = Math.hypot(tmp.fwd.x, tmp.fwd.z) || 1
    const fx = tmp.fwd.x / fl
    const fz = tmp.fwd.z / fl
    const facing = (x: number, z: number) => {
      const dx = x - cx
      const dz = z - cz
      const dd = Math.hypot(dx, dz) || 1
      return (dx * fx + dz * fz) / dd
    }
    let best: InteractableId | null = null
    let bestScore = 0
    const consider = (id: InteractableId, x: number, z: number, range: number, minFacing: number) => {
      const dist = Math.hypot(x - cx, z - cz)
      const f = facing(x, z)
      if (dist <= range && f >= minFacing) {
        const score = f / Math.max(1, dist)
        if (score > bestScore) {
          bestScore = score
          best = id
        }
      }
      return dist
    }
    const free = mode === 'free'
    const dCore = consider('core', 0, 0, 7.6, 0.55)
    rt.coreNear = ss(10, 5, dCore)
    consider('nour', L.nour.x, L.nour.z, 3.9, 0.45)
    for (const g of GATE_POS) {
      const dist = consider(`gate:${g.id}` as InteractableId, g.pos[0], g.pos[1], 6.8, 0.6)
      rt.gateNear[g.id as Journey] += (ss(10, 4.2, dist) * (free ? 1 : 0.3) - rt.gateNear[g.id as Journey]) * Math.min(1, d * 3)
    }
    const dExit = consider('exit', EXIT_POS[0], EXIT_POS[1], 5.4, 0.6)
    rt.exitNear = ss(7, 4, dExit)
    const st = useAtrium.getState()
    const show = free && !rt.inputBlocked && st.panel === 'none' && st.destination === null ? best : null
    if (show !== promptRef.current) {
      promptRef.current = show
      st.setPrompt(show)
    }
  })

  return null
}
