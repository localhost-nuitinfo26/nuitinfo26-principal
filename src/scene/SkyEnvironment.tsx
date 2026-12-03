import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildInstances, type BoxInstance } from './geometry'
import { skyFrag, skyVert, starFrag, starVert } from './shaders'
import { PALETTE } from '../config/theme'
import { director } from '../state/director'

export const FOG_COLOR = new THREE.Color('#0b1423')

/** Midnight sky dome, sparse stars and a faint distant skyline. */
export function SkyEnvironment({ stars }: { stars: number }) {
  const gl = useThree((s) => s.gl)
  const built = useMemo(() => {
    const skyGeo = new THREE.SphereGeometry(900, 48, 24)
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color('#03050b') },
        uMid: { value: new THREE.Color(PALETTE.midnight) },
        uHorizon: { value: FOG_COLOR.clone().multiplyScalar(1.25) },
        uGlow: { value: new THREE.Color('#2b3b52') },
        uReveal: { value: 0 },
        uTime: { value: 0 },
      },
    })

    const pos = new Float32Array(stars * 3)
    const seed = new Float32Array(stars)
    for (let i = 0; i < stars; i++) {
      const u = Math.random()
      const v = 0.04 + Math.random() * 0.96
      const theta = u * Math.PI * 2
      const y = Math.pow(v, 0.8)
      const r = Math.sqrt(1 - y * y)
      pos[i * 3] = Math.cos(theta) * r * 850
      pos[i * 3 + 1] = y * 850
      pos[i * 3 + 2] = Math.sin(theta) * r * 850
      seed[i] = Math.pow(Math.random(), 3)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    starGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const starMat = new THREE.ShaderMaterial({
      vertexShader: starVert,
      fragmentShader: starFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uReveal: { value: 0 } },
    })

    // Distant city silhouettes, lost in the haze behind and around the museum
    const towers: BoxInstance[] = []
    let s = 17
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 70; i++) {
      const ang = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.5
      const dist = 230 + rnd() * 260
      const x = Math.cos(ang) * dist
      const z = Math.sin(ang) * dist - 40
      if (Math.abs(x) < 120 && z > -150) continue
      const h = 30 + Math.pow(rnd(), 2) * 150
      const w = 14 + rnd() * 40
      towers.push({ p: [x, h / 2, z], s: [w, h, 14 + rnd() * 36], r: [0, rnd() * 0.6, 0] })
    }
    const towerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#060a12') })
    const towerMesh = buildInstances(new THREE.BoxGeometry(1, 1, 1), towerMat, towers)
    return { skyGeo, skyMat, starGeo, starMat, towerMesh, towerMat }
  }, [stars])

  useEffect(
    () => () => {
      built.skyGeo.dispose()
      built.skyMat.dispose()
      built.starGeo.dispose()
      built.starMat.dispose()
      built.towerMesh.geometry.dispose()
      built.towerMat.dispose()
    },
    [built],
  )

  useFrame((state) => {
    const t = state.clock.elapsedTime
    built.skyMat.uniforms.uReveal.value = 0.35 + director.reveal * 0.65
    built.skyMat.uniforms.uTime.value = t
    built.starMat.uniforms.uTime.value = director.reduced ? 0 : t
    built.starMat.uniforms.uReveal.value = director.reveal
    built.starMat.uniforms.uPixelRatio.value = gl.getPixelRatio()
  })

  return (
    <group>
      <mesh geometry={built.skyGeo} material={built.skyMat} renderOrder={-10} frustumCulled={false} />
      <points geometry={built.starGeo} material={built.starMat} renderOrder={-9} frustumCulled={false} />
      <primitive object={built.towerMesh} />
    </group>
  )
}
