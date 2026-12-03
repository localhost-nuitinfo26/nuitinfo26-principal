import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { director } from '../state/director'

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Physically inspired night lighting:
 *  - cool moonlit key + hemisphere ambient
 *  - warm gold uplights washing the facade
 *  - a procedural environment (no remote HDRI) for metal reflections and rim light
 * The cyan portal light lives in TimePortal.
 */
export function SceneLighting({ shadowSize }: { shadowSize: number }) {
  const hemi = useRef<THREE.HemisphereLight>(null)
  const moon = useRef<THREE.DirectionalLight>(null)
  const spots = useRef<(THREE.SpotLight | null)[]>([])
  const targets = useRef<THREE.Object3D[]>([])

  useFrame(() => {
    const r = director.reveal
    const a = ss(0.3, 0.9, director.arch)
    if (hemi.current) hemi.current.intensity = 0.1 + r * 0.32
    if (moon.current) moon.current.intensity = 0.2 + r * 0.9
    spots.current.forEach((s, i) => {
      if (!s) return
      s.intensity = a * (i < 2 ? 9000 : 6000) * (1 + director.enter * 0.5)
      if (targets.current[i] && s.target !== targets.current[i]) s.target = targets.current[i]
    })
  })

  const spotDefs: { pos: [number, number, number]; target: [number, number, number] }[] = [
    { pos: [-21, 0.4, 24], target: [-21, 30, 0] },
    { pos: [21, 0.4, 24], target: [21, 30, 0] },
    { pos: [-54, 3.4, 12], target: [-54, 34, -3] },
    { pos: [54, 3.4, 12], target: [54, 34, -3] },
  ]

  return (
    <>
      <hemisphereLight ref={hemi} args={['#22324f', '#04060a', 0.2]} />
      <directionalLight
        ref={moon}
        color="#9db4f0"
        position={[-70, 110, 90]}
        intensity={0.2}
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 512, shadowSize || 512]}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={80}
        shadow-camera-bottom={-60}
        shadow-camera-near={10}
        shadow-camera-far={400}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      {spotDefs.map((d, i) => (
        <group key={i}>
          <object3D
            position={d.target}
            ref={(o: THREE.Object3D | null) => {
              if (o) targets.current[i] = o
            }}
          />
          <spotLight
            ref={(s: THREE.SpotLight | null) => {
              spots.current[i] = s
            }}
            color={PALETTE.gold}
            position={d.pos}
            angle={i < 2 ? 0.36 : 0.3}
            penumbra={0.85}
            intensity={0}
            distance={0}
            decay={2}
          />
        </group>
      ))}

      <Environment resolution={256} frames={1} environmentIntensity={0.9}>
        <color attach="background" args={['#04070d']} />
        {/* night sky dome */}
        <Lightformer form="rect" intensity={0.55} color="#5571a8" scale={[400, 400, 1]} position={[0, 160, 0]} rotation-x={Math.PI / 2} />
        {/* warm plaza glow reflected by facades facing the visitor */}
        <Lightformer form="rect" intensity={1.6} color={PALETTE.gold} scale={[120, 1.2, 1]} position={[0, 2, 90]} />
        <Lightformer form="rect" intensity={0.9} color={PALETTE.gold} scale={[1, 60, 1]} position={[-60, 20, 60]} rotation-y={Math.PI / 4} />
        <Lightformer form="rect" intensity={0.9} color={PALETTE.gold} scale={[1, 60, 1]} position={[60, 20, 60]} rotation-y={-Math.PI / 4} />
        {/* cool rim from the sky behind */}
        <Lightformer form="rect" intensity={1.2} color="#8fb3ff" scale={[300, 30, 1]} position={[0, 40, -160]} />
        {/* portal reflection seen by surfaces facing the entrance */}
        <Lightformer form="ring" intensity={2.2} color={PALETTE.cyan} scale={30} position={[0, 16, -60]} />
      </Environment>
    </>
  )
}
