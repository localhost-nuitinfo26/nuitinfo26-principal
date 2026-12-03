import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { WORLD } from '../config/theme'
import { director } from '../state/director'

const easeIn = (x: number) => x * x * x
const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Directed camera. No orbit controls: the visitor can only nudge the framing.
 *  - frames the portal by aspect ratio (landscape / portrait)
 *  - travels from the far plaza on director.cam
 *  - breathes and follows the pointer within tight limits once settled
 *  - flies into the portal on director.enter
 */
export function CinematicCamera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const look = useRef(new THREE.Vector3())
  const smooth = useRef({ x: 0, y: 0 })
  const frame = useRef({ fov: 48, dist: 80, lookDrop: 0 })

  useEffect(() => {
    const aspect = size.width / size.height
    const portrait = aspect < 0.85
    const fov = portrait ? 60 : aspect < 1.3 ? 54 : 50
    const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2))
    // portal diameter ≈ 40% of the viewport height, never more than ~80% of its width
    const R = WORLD.portalOuterRadius
    const byHeight = R / ((portrait ? 0.4 : 0.32) * tanV)
    const byWidth = R / ((portrait ? 0.72 : 0.6) * tanV * aspect)
    const dist = Math.max(byHeight, byWidth, 60)
    // Place the portal centre above the screen centre so the title block can sit below it.
    const screenY = portrait ? 0.3 : 0.2 // NDC offset (fraction of half-height)
    const lookDrop = Math.atan(screenY * tanV)
    frame.current = { fov, dist, lookDrop }
    camera.far = 2500
    camera.near = 0.3
  }, [size.width, size.height, camera])

  useFrame((state, dt) => {
    const { fov, dist, lookDrop } = frame.current
    const t = state.clock.elapsedTime
    const cam = director.cam
    const enter = director.enter
    const settle = director.reduced ? 0 : director.settle
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 2.2)

    smooth.current.x += (director.pointerX - smooth.current.x) * k
    smooth.current.y += (director.pointerY - smooth.current.y) * k

    const heroZ = dist
    const startZ = dist + 120
    const z = THREE.MathUtils.lerp(startZ, heroZ, cam)
    const y = THREE.MathUtils.lerp(9, WORLD.eyeHeight, cam)

    // breathing + parallax (bounded)
    const bx = Math.sin(t * 0.21) * 0.25 + smooth.current.x * 2.4
    const by = Math.sin(t * 0.33) * 0.12 - smooth.current.y * 0.7
    let px = bx * settle
    let py = y + by * settle
    let pz = z

    // entrance: rise to the portal axis and fly through it
    const rise = ss(0, 0.55, enter)
    const fly = easeIn(enter)
    px = THREE.MathUtils.lerp(px, 0, rise)
    py = THREE.MathUtils.lerp(py, WORLD.portalCenterY, rise)
    pz = THREE.MathUtils.lerp(pz, -70, fly)
    camera.position.set(px, py, pz)

    // aim: portal centre, dropped so the portal sits in the upper-middle of the frame
    const dz = Math.max(1, pz - 0)
    const pitchToPortal = Math.atan2(WORLD.portalCenterY - py, dz)
    const pitch = THREE.MathUtils.lerp(pitchToPortal - lookDrop + (1 - cam) * 0.06, 0, rise)
    look.current.set(px * 0.6, py + Math.tan(pitch) * 50, pz - 50)
    camera.lookAt(look.current)

    const targetFov = fov + enter * enter * 28
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
