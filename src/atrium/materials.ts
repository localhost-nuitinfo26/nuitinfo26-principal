import * as THREE from 'three'
import { PALETTE } from '../config/theme'
import { flutedTexture, wallTexture } from './textures'

/** Emissive colour helper: HDR values above 1 feed the bloom pass. */
export const glow = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k)

/** Shared PBR + emissive materials for the atrium. Owned and disposed by AtriumWorld. */
export function createAtriumMaterials(texSize: number) {
  const wallTex = wallTexture(Math.min(512, texSize))
  wallTex.repeat.set(1, 2)
  const wall = new THREE.MeshStandardMaterial({ color: '#5c636d', roughness: 0.64, metalness: 0.12, map: wallTex, bumpMap: wallTex, bumpScale: 0.6, envMapIntensity: 0.8 })
  const wallDark = new THREE.MeshStandardMaterial({ color: '#232a34', roughness: 0.42, metalness: 0.55, envMapIntensity: 1 })
  const pillar = new THREE.MeshStandardMaterial({ color: '#2f3947', roughness: 0.3, metalness: 0.72, envMapIntensity: 1.2 })
  const ivory = new THREE.MeshStandardMaterial({ color: '#b8ad9a', roughness: 0.46, metalness: 0.06, envMapIntensity: 0.7 })
  const gold = new THREE.MeshStandardMaterial({ color: PALETTE.gold, roughness: 0.3, metalness: 1, envMapIntensity: 1.3 })
  const ceiling = new THREE.MeshStandardMaterial({ color: '#5a626e', roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide, envMapIntensity: 0.9, emissive: '#18202c', emissiveIntensity: 1 })
  const obsidian = new THREE.MeshStandardMaterial({ color: '#0b1018', roughness: 0.2, metalness: 0.35, envMapIntensity: 1.1 })
  const glass = new THREE.MeshStandardMaterial({ color: '#8fdcff', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })
  // Emissives (toneMapped: false so they stay bright and bloom)
  const goldGlow = new THREE.MeshBasicMaterial({ color: glow(PALETTE.gold, 2.4), toneMapped: false })
  const goldSoft = new THREE.MeshBasicMaterial({ color: glow(PALETTE.gold, 1.1), toneMapped: false })
  const cyanGlow = new THREE.MeshBasicMaterial({ color: glow(PALETTE.cyan, 2.2), toneMapped: false })
  const fluted = flutedTexture()
  const warmPanel = new THREE.MeshBasicMaterial({ color: glow('#e0ae6c', 0.85), map: fluted, toneMapped: false })

  const all = { wall, wallDark, pillar, ivory, gold, ceiling, obsidian, glass, goldGlow, goldSoft, cyanGlow, warmPanel }
  /** Base colours of the emissives, for the light-up animation. */
  const base = { goldGlow: goldGlow.color.clone(), goldSoft: goldSoft.color.clone(), cyanGlow: cyanGlow.color.clone(), warmPanel: warmPanel.color.clone() }
  return {
    ...all,
    /** 0 → 1: scales every architectural emissive. */
    setLight(k: number) {
      goldGlow.color.copy(base.goldGlow).multiplyScalar(k)
      goldSoft.color.copy(base.goldSoft).multiplyScalar(k)
      cyanGlow.color.copy(base.cyanGlow).multiplyScalar(k)
      warmPanel.color.copy(base.warmPanel).multiplyScalar(0.3 + 0.7 * k)
    },
    dispose() {
      Object.values(all).forEach((m) => m.dispose())
      wallTex.dispose()
      fluted.dispose()
    },
  }
}
export type AtriumMaterials = ReturnType<typeof createAtriumMaterials>
