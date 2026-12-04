import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { audio } from '../audio/AudioController'
import { EYE_HEIGHT, Gait, stepWalker } from '../controls/firstPerson'
import { atriumInput } from '../state/atrium'
import { director } from '../state/director'
import { collideJourney, journeyRuntime, useJourney, type JourneyCamMode } from '../state/journey'

const ss = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * The journey camera. Modes (journeyRuntime.camMode):
 *  - free: first-person (the Part 02 walker: keyboard / mouse / touch), also
 *    used for guided moves and the corridor travel (journeyRuntime.guiding)
 *  - inspect: orbits an artifact (or a comparison stage) the visitor examines
 *  - still: holds the last pose
 * Switching modes blends from the current pose, so nothing ever cuts.
 */
export function JourneyCamera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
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
  const blend = useRef({ mode: 'still' as JourneyCamMode, t: 1, dur: 1 })
  const gait = useMemo(() => new Gait(), [])
  const promptRef = useRef<string | null>(null)

  useEffect(() => {
    camera.near = 0.05
    camera.far = 260
    camera.updateProjectionMatrix()
    return () => {
      camera.near = 0.3
      camera.far = 2500
      camera.updateProjectionMatrix()
    }
  }, [camera])

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1)
    const rt = journeyRuntime
    const reduced = director.reduced
    const mode = rt.camMode
    const portrait = size.width / size.height < 0.85
    const st = useJourney.getState()

    if (mode !== blend.current.mode) {
      tmp.fromP.copy(camera.position)
      tmp.fromQ.copy(camera.quaternion)
      blend.current = { mode, t: mode === 'still' ? 1 : 0, dur: reduced ? 0.3 : mode === 'inspect' ? 0.9 : 0.7 }
    }

    let fov = portrait ? 72 : 62
    const { pos, look } = tmp
    if (mode === 'inspect') {
      const i = rt.inspect
      const dist = i.dist / i.zoom
      pos.set(i.x + Math.sin(i.yaw) * Math.cos(i.pitch) * dist, i.y + Math.sin(i.pitch) * dist, i.z + Math.cos(i.yaw) * Math.cos(i.pitch) * dist)
      look.set(i.x, i.y, i.z)
      tmp.m.lookAt(pos, look, tmp.up)
      tmp.q.setFromRotationMatrix(tmp.m)
      fov = portrait ? 60 : 45
    } else if (mode === 'still') {
      pos.copy(camera.position)
      tmp.q.copy(camera.quaternion)
    } else {
      const pl = rt.player
      const active = !rt.inputBlocked && st.panel === 'none' && !rt.guiding
      const moved = stepWalker(pl, atriumInput, d, active, rt.guiding ? undefined : (p) => collideJourney(p))
      const bob = gait.update(pl, rt.guiding || rt.rover ? 0 : moved, d, reduced, () => audio.step())
      // Part 04: terrain height (the lunar landscape) and the rover's third-person view
      const gy = rt.ground ? rt.ground(pl.x, pl.z) : 0
      if (rt.rover) {
        const back = 5.4
        const cx = pl.x + Math.sin(pl.yaw) * back
        const cz = pl.z + Math.cos(pl.yaw) * back
        pos.set(cx, Math.max(gy, rt.ground ? rt.ground(cx, cz) : 0) + 2.7 + rt.lift, cz)
        tmp.e.set(-0.2 + pl.pitch * 0.4, pl.yaw, 0, 'YXZ')
      } else {
        pos.set(pl.x, EYE_HEIGHT + rt.lift + bob + gy, pl.z)
        tmp.e.set(pl.pitch, pl.yaw, 0, 'YXZ')
      }
      tmp.q.setFromEuler(tmp.e)
      fov += rt.speed * (reduced ? 0 : 9)
    }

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
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-d * 4))
      camera.updateProjectionMatrix()
    }

    camera.getWorldDirection(tmp.fwd)
    rt.cam.x = camera.position.x
    rt.cam.y = camera.position.y
    rt.cam.z = camera.position.z
    rt.cam.fx = tmp.fwd.x
    rt.cam.fz = tmp.fwd.z
    audio.setListener(camera.position, tmp.fwd)

    // the interactable the visitor faces → prompt + subtle illumination
    let best: string | null = null
    if (mode === 'free' && !rt.guiding) {
      // driving: the rover (not the camera behind it) reaches things
      const cx = rt.rover ? rt.player.x : camera.position.x
      const cz = rt.rover ? rt.player.z : camera.position.z
      const fl = Math.hypot(tmp.fwd.x, tmp.fwd.z) || 1
      const fx = tmp.fwd.x / fl
      const fz = tmp.fwd.z / fl
      let bestScore = 0
      for (const it of rt.interactables) {
        const dx = it.x - cx
        const dz = it.z - cz
        const dist = Math.hypot(dx, dz) || 1e-3
        if (dist > it.range) continue
        const f = (dx * fx + dz * fz) / dist
        // very close objects count even when slightly off-centre
        if (f < it.facing - (dist < 1.2 ? 0.3 : 0)) continue
        const score = f / Math.max(0.8, dist)
        if (score > bestScore) {
          bestScore = score
          best = it.id
        }
      }
    }
    const show = mode === 'free' && !rt.inputBlocked && st.panel === 'none' ? best : null
    rt.highlight = show
    if (show !== promptRef.current) {
      promptRef.current = show
      st.setPrompt(show)
    }
  })

  return null
}
