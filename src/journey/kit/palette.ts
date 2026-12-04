import * as THREE from 'three'

/**
 * Owns the materials and textures of one place (or one model) so they can be
 * disposed together. Standard materials share a handful of shader programs, so
 * many palettes cost little extra GPU compile time.
 */
export class Palette {
  private mats: THREE.Material[] = []
  private texs: THREE.Texture[] = []

  std(color: THREE.ColorRepresentation, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
    return this.track(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }))
  }

  /** Self-lit surface (screens, light panels, signage): bright, not tone-mapped. */
  glow(color: THREE.ColorRepresentation, k = 1.6, extra: THREE.MeshBasicMaterialParameters = {}) {
    return this.track(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, ...extra }))
  }

  /** Additive hologram light. */
  holo(color: THREE.ColorRepresentation, opacity = 0.6, extra: THREE.MeshBasicMaterialParameters = {}) {
    return this.track(
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...extra }),
    )
  }

  /** Clear glass (no transmission pass: a tinted, reflective transparent surface). */
  glass(color: THREE.ColorRepresentation = '#cfe6f2', opacity = 0.18) {
    return this.track(new THREE.MeshStandardMaterial({ color, roughness: 0.05, metalness: 0.1, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide }))
  }

  track<T extends THREE.Material>(m: T): T {
    this.mats.push(m)
    return m
  }

  tex<T extends THREE.Texture>(t: T): T {
    this.texs.push(t)
    return t
  }

  dispose() {
    this.mats.forEach((m) => m.dispose())
    this.texs.forEach((t) => t.dispose())
    this.mats = []
    this.texs = []
  }
}
