export type QualityTier = 'high' | 'medium' | 'low'

export function hasWebGL(): boolean {
  if (typeof window === 'undefined') return false
  if (new URLSearchParams(window.location.search).has('nowebgl')) return false
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/** GPU renderer string, when the browser exposes it. */
export function gpuRenderer(): string {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return ''
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return r
  } catch {
    return ''
  }
}

export function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches
}

/** First guess of a quality tier; the PerformanceManager corrects it from measured frame times. */
export function detectTier(): QualityTier {
  const q = new URLSearchParams(window.location.search).get('quality')
  if (q === 'high' || q === 'medium' || q === 'low') return q
  const w = Math.min(window.screen.width, window.innerWidth)
  const h = Math.min(window.screen.height, window.innerHeight)
  const shortSide = Math.min(w, h)
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const coarse = isTouchDevice()
  const gpu = gpuRenderer().toLowerCase()
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low'
  if (coarse && shortSide < 600) return 'low'
  if (coarse || cores <= 4 || memory <= 4) return 'medium'
  // integrated laptop GPUs: start at medium, the PerformanceManager may step down further
  if (/intel|uhd|iris|radeon\(tm\) graphics|vega \d+ graphics|mali|adreno|powervr/.test(gpu)) return 'medium'
  return 'high'
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function prefersHighContrast() {
  return window.matchMedia('(prefers-contrast: more)').matches
}
