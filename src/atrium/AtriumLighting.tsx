import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { atriumRuntime } from '../state/atrium'
import { director } from '../state/director'
import { ATRIUM_LAYOUT as L, polar } from './layout'

/**
 * Interior lighting — brighter than the night exterior, same ACES tone mapping:
 *  - hemisphere fill (cool from the dome, warm bounce from the floor)
 *  - a soft key from the oculus, casting the colonnade's shadows
 *  - warm lights from the balcony (medium/high)
 *  - a procedural interior environment (no HDRI download) for reflections
 * The Core, NOUR and the gates carry their own coloured lights.
 */
export function AtriumLighting({ shadowSize, warm }: { shadowSize: number; warm: boolean }) {
  const hemi = useRef<THREE.HemisphereLight>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const warms = useRef<(THREE.PointLight | null)[]>([])
  const scene = useThree((s) => s.scene)
  const target = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    scene.add(target)
    return () => {
      scene.remove(target)
    }
  }, [scene, target])

  useFrame(() => {
    const k = atriumRuntime.lights
    if (hemi.current) hemi.current.intensity = 0.6 + 0.9 * k
    if (key.current) {
      key.current.intensity = 0.4 + 1.3 * k
      key.current.target = target
    }
    warms.current.forEach((l) => l && (l.intensity = 95 * k))
  })

  const warmPos = [45, 135, 225, 315].map((d) => polar(13.8, (d * Math.PI) / 180))

  return (
    <>
      <hemisphereLight ref={hemi} args={['#b4c2da', '#5a4630', 1.1]} />
      <directionalLight
        ref={key}
        color="#dfe6ff"
        position={[3, 40, 5]}
        intensity={1.5}
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 512, shadowSize || 512]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={10}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      {warm &&
        warmPos.map(([x, z], i) => (
          <pointLight
            key={i}
            ref={(l: THREE.PointLight | null) => {
              warms.current[i] = l
            }}
            position={[x, L.balconyY - 0.6, z]}
            color="#ffcf96"
            intensity={95}
            distance={30}
            decay={2}
          />
        ))}
      <Environment resolution={256} frames={1} environmentIntensity={1.25}>
        <color attach="background" args={['#0b0f16']} />
        {/* the dome's golden rings */}
        <Lightformer form="ring" intensity={2.2} color={PALETTE.gold} scale={26} position={[0, 20, 0]} rotation-x={Math.PI / 2} />
        <Lightformer form="ring" intensity={1.4} color="#ffd9a0" scale={14} position={[0, 22, 0]} rotation-x={Math.PI / 2} />
        {/* oculus */}
        <Lightformer form="circle" intensity={3} color="#cfdcff" scale={6} position={[0, 24, 0]} rotation-x={Math.PI / 2} />
        {/* the Core */}
        <Lightformer form="circle" intensity={2.4} color={PALETTE.cyan} scale={5} position={[0, 6, 0]} />
        {/* warm wall niches all around */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return <Lightformer key={i} form="rect" intensity={1.6} color="#e2b27a" scale={[9, 7, 1]} position={[Math.sin(a) * 19, 4, Math.cos(a) * 19]} rotation-y={a + Math.PI} />
        })}
      </Environment>
    </>
  )
}

/** Slow motes drifting through the hall, warmer near the walls, cyan near the Core. */
export function AtriumParticles({ count }: { count: number }) {
  const gl = useThree((s) => s.gl)
  const { geo, mat } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 15.5
      pos[i * 3] = Math.sin(a) * r
      pos[i * 3 + 1] = Math.random() * 20
      pos[i * 3 + 2] = Math.cos(a) * r
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 10, 0), 24)
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime, uMotion, uPixelRatio;
        varying float vA;
        varying float vCyan;
        void main(){
          vec3 p = position;
          float t = uTime * uMotion;
          p.x += sin(t * .11 + aSeed * 40.) * .9;
          p.z += cos(t * .09 + aSeed * 23.) * .9;
          p.y = mod(p.y + t * (.05 + aSeed * .12), 20.);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          vCyan = smoothstep(6., 2.5, length(p.xz));
          vA = smoothstep(0., 1.5, p.y) * smoothstep(20., 16., p.y) * (.4 + .6 * sin(t * .6 + aSeed * 50.) * sin(t * .6 + aSeed * 50.));
          gl_PointSize = (2. + aSeed * 4.) * uPixelRatio * (6. / -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uWarm, uCyan;
        uniform float uOpacity;
        varying float vA;
        varying float vCyan;
        void main(){
          float d = length(gl_PointCoord - .5);
          float a = smoothstep(.5, 0., d);
          gl_FragColor = vec4(mix(uWarm, uCyan, vCyan) * a * a * vA * uOpacity, 1.);
        }`,
      uniforms: { uTime: { value: 0 }, uMotion: { value: 1 }, uPixelRatio: { value: 1 }, uOpacity: { value: 0.9 }, uWarm: { value: new THREE.Color('#ffdcaa') }, uCyan: { value: new THREE.Color(PALETTE.cyan) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geo, mat }
  }, [count])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uMotion.value = director.reduced ? 0.15 : 1
    mat.uniforms.uPixelRatio.value = gl.getPixelRatio()
  })
  return <points geometry={geo} material={mat} renderOrder={6} />
}
