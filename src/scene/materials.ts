import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { stripFrag, stripVert } from './shaders'
import { friezeTexture, panelTexture } from './textures'

/**
 * One shared set of PBR materials for the whole building. Created once per
 * texture size and disposed with the scene.
 */
export function createMaterials(texSize: number) {
  const panelFacade = panelTexture(texSize).clone()
  panelFacade.repeat.set(1 / 14, 1 / 14)
  panelFacade.needsUpdate = true
  const panelWing = panelTexture(texSize).clone()
  panelWing.repeat.set(1 / 10, 1 / 10)
  panelWing.needsUpdate = true
  const frieze = friezeTexture(texSize)

  const titanium = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PALETTE.titanium).multiplyScalar(0.9),
    metalness: 0.55,
    roughness: 0.5,
    roughnessMap: panelFacade,
    bumpMap: panelFacade,
    bumpScale: 1.4,
    envMapIntensity: 1,
  })
  const titaniumDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a2531'),
    metalness: 0.6,
    roughness: 0.46,
    roughnessMap: panelWing,
    bumpMap: panelWing,
    bumpScale: 1,
    envMapIntensity: 1.1,
  })
  const pillar = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#202c3a'),
    metalness: 0.72,
    roughness: 0.32,
    envMapIntensity: 1.25,
  })
  const obsidian = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#06090f'),
    metalness: 0.25,
    roughness: 0.16,
    envMapIntensity: 1.1,
  })
  const obsidianMatte = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0a0f17'),
    metalness: 0.2,
    roughness: 0.55,
    roughnessMap: panelWing,
    envMapIntensity: 0.6,
  })
  const frieze_ = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2a3542'),
    metalness: 0.85,
    roughness: 0.38,
    bumpMap: frieze,
    bumpScale: 2.2,
    envMapIntensity: 1.2,
  })
  const goldMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PALETTE.gold),
    metalness: 1,
    roughness: 0.28,
    envMapIntensity: 1.3,
  })
  /** Warm light behind the recessed wing panels. */
  const warmGlass = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c9a06a').multiplyScalar(0.42),
    toneMapped: false,
  })
  const ringMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2b3846'),
    metalness: 0.95,
    roughness: 0.24,
    envMapIntensity: 1.5,
  })
  const silhouette = new THREE.MeshBasicMaterial({ color: new THREE.Color('#070c15') })

  const all = { titanium, titaniumDark, pillar, obsidian, obsidianMatte, frieze: frieze_, goldMetal, warmGlass, ringMetal, silhouette }
  return {
    ...all,
    dispose() {
      Object.values(all).forEach((m) => m.dispose())
      panelFacade.dispose()
      panelWing.dispose()
    },
  }
}
export type Materials = ReturnType<typeof createMaterials>

/** Emissive light-line material with progressive ignition. */
export function createStripMaterial(color: string, intensity: number, axis: 0 | 1 = 0, soft = 1, pulse = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: stripVert,
    fragmentShader: stripFrag,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uColor: { value: new THREE.Color(color) },
        uIntensity: { value: intensity },
        uReveal: { value: 0 },
        uTime: { value: 0 },
        uPulse: { value: pulse },
        uAxis: { value: axis },
        uSoft: { value: soft },
      },
    ]),
    fog: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
}
