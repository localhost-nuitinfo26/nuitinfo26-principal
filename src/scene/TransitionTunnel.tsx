import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { director } from '../state/director'

/**
 * The time tunnel between the two worlds: gold and cyan light streaks rushing
 * past the camera. Attached to the camera and shared by the exterior and the
 * atrium, so it carries on across the world swap. Driven by director.warp.
 */
const vert = /* glsl */ `
attribute vec4 aP; // angle, radius, phase, speed
attribute float aGold;
uniform float uTime, uWarp, uLen;
varying float vA;
varying float vGold;
varying float vAlong;
void main(){
  float z = -mod(aP.z * 90. + uTime * (40. + aP.w * 60.), 90.) - 1.5;
  float len = uLen * (.6 + aP.w);
  vec3 p = vec3(cos(aP.x) * aP.y, sin(aP.x) * aP.y, z + position.y * len);
  // the quad's width runs around the axis
  vec3 tangent = vec3(-sin(aP.x), cos(aP.x), 0.);
  p += tangent * position.x * (.02 + aP.w * .03);
  vAlong = position.y + .5;
  vGold = aGold;
  vA = smoothstep(-90., -60., z) * smoothstep(-1.5, -6., z) * uWarp;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
`
const frag = /* glsl */ `
uniform vec3 uCyan, uGold;
varying float vA;
varying float vGold;
varying float vAlong;
void main(){
  float head = smoothstep(0., .85, vAlong) * smoothstep(1., .9, vAlong);
  vec3 col = mix(uCyan, uGold, vGold) * head * vA * 2.4;
  gl_FragColor = vec4(col, 1.);
}
`

export function TransitionTunnel({ count = 700 }: { count?: number }) {
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.Mesh>(null)
  const { geo, mat } = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = base.index
    geo.setAttribute('position', base.getAttribute('position'))
    const p = new Float32Array(count * 4)
    const g = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      p[i * 4] = Math.random() * Math.PI * 2
      p[i * 4 + 1] = 1.6 + Math.pow(Math.random(), 0.7) * 7
      p[i * 4 + 2] = Math.random()
      p[i * 4 + 3] = Math.random()
      g[i] = Math.random() < 0.3 ? 1 : 0
    }
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4))
    geo.setAttribute('aGold', new THREE.InstancedBufferAttribute(g, 1))
    geo.instanceCount = count
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uTime: { value: 0 }, uWarp: { value: 0 }, uLen: { value: 6 }, uCyan: { value: new THREE.Color(PALETTE.cyan) }, uGold: { value: new THREE.Color(PALETTE.gold) } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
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
    const w = director.reduced ? 0 : director.warp
    if (group.current) {
      group.current.visible = w > 0.002
      group.current.position.copy(state.camera.position)
      group.current.quaternion.copy(state.camera.quaternion)
    }
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uWarp.value = w
    mat.uniforms.uLen.value = 3 + w * 9
  })

  return (
    <group ref={group} visible={false}>
      <mesh ref={mesh} geometry={geo} material={mat} frustumCulled={false} renderOrder={50} />
    </group>
  )
}
