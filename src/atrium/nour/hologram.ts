import * as THREE from 'three'

/**
 * NOUR's hologram material: soft directional form shading, fresnel rim, fine
 * scanlines, a slow travelling light band, rare horizontal glitches, and a
 * height-based dissolve (uReveal) with a bright leading edge for materialisation.
 */
const vert = /* glsl */ `
uniform float uTime, uGlitch;
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.);
  float row = floor(wp.y * 26.);
  float g = step(.992, fract(sin(row * 12.9898 + floor(uTime * 9.) * 78.233) * 43758.5453)) * uGlitch;
  wp.x += g * .025;
  vWorld = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const frag = /* glsl */ `
uniform vec3 uColor, uRim, uEdge;
uniform float uTime, uReveal, uBase, uHeight, uOpacity, uGlow;
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
void main(){
  float h = vWorld.y - uBase;
  float cut = uReveal * (uHeight + .3) - .15;
  if (h > cut) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float edge = smoothstep(cut - .1, cut, h) * step(.001, uReveal) * (1. - step(.999, uReveal));
  float fres = pow(1. - abs(dot(n, normalize(vView))), 2.2);
  float form = .45 + .55 * max(dot(n, normalize(vec3(-.35, .75, .6))), 0.);
  float scan = .88 + .12 * sin(vWorld.y * 260. - uTime * 3.);
  float band = exp(-pow((fract(h * .45 - uTime * .18) - .5) * 9., 2.)) * .35;
  vec3 col = uColor * form * scan * (1. + band) * uGlow + uRim * fres * 1.5 + uEdge * edge * 4.;
  float a = uOpacity * (.7 + .3 * fres);
  gl_FragColor = vec4(col, clamp(max(a, edge), 0., 1.));
}
`

export interface HoloShared {
  uTime: { value: number }
  uReveal: { value: number }
  uBase: { value: number }
  uHeight: { value: number }
  uGlitch: { value: number }
  uRim: { value: THREE.Color }
  uEdge: { value: THREE.Color }
}

export function createHoloShared(base: number, height: number): HoloShared {
  return {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uBase: { value: base },
    uHeight: { value: height },
    uGlitch: { value: 1 },
    uRim: { value: new THREE.Color('#7ff0ff') },
    uEdge: { value: new THREE.Color('#d8fbff') },
  }
}

export function hologramMaterial(shared: HoloShared, color: string, opacity = 0.82, glowK = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      ...shared,
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uGlow: { value: glowK },
    },
    transparent: true,
    depthWrite: true,
    toneMapped: false,
  })
}
