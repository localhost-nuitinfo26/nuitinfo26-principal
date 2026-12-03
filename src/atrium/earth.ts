import * as THREE from 'three'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import land110 from 'world-atlas/land-110m.json'

/**
 * Land mask from Natural Earth 1:110m (public domain, via the ISC-licensed
 * world-atlas package), drawn in equirectangular projection so it maps directly
 * onto a SphereGeometry's UVs. Returns the texture and its pixels for sampling.
 */
export function landMask(width = 1024) {
  const height = width / 2
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  const topo = land110 as unknown as Topology<{ land: GeometryCollection }>
  const land = feature(topo, topo.objects.land)
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2])
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  geoPath(projection, ctx)(land)
  ctx.fill()
  const pixels = ctx.getImageData(0, 0, width, height).data
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.minFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  const isLand = (lon: number, lat: number) => {
    const x = Math.floor(((lon + 180) / 360) * width) % width
    const y = Math.min(height - 1, Math.floor(((90 - lat) / 180) * height))
    return pixels[(y * width + x) * 4] > 128
  }
  return { tex, isLand }
}

/** lon/lat (degrees) → point on a sphere, matching SphereGeometry's UV layout. */
export function lonLatToVec(lon: number, lat: number, r: number, out = new THREE.Vector3()) {
  const phi = ((lon + 180) / 360) * Math.PI * 2
  const theta = ((90 - lat) / 180) * Math.PI
  return out.set(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta))
}

/** Deterministic pseudo-random sequence. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export const earthVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export const earthFrag = /* glsl */ `
uniform sampler2D uLand;
uniform float uTime, uPower, uScan;
uniform vec3 uCyan, uIvory, uDeep;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
void main(){
  float rows = 140.;
  float row = floor(vUv.y * rows);
  float latc = ((row + .5) / rows - .5) * 3.14159;
  float cols = max(6., floor(rows * 2. * cos(latc)));
  vec2 cell = vec2(vUv.x * cols, vUv.y * rows);
  vec2 f = fract(cell) - .5;
  vec2 cuv = (floor(cell) + .5) / vec2(cols, rows);
  float land = texture2D(uLand, cuv).r;
  float landFill = texture2D(uLand, vUv).r;
  float d = length(f);
  float aa = fwidth(d) * 1.2;
  float dots = smoothstep(.34 + aa, .34 - aa, d) * land;
  float sea = smoothstep(.12 + aa, .12 - aa, d) * (1. - land) * .14;

  // graticule every 15°
  vec2 deg = vec2(vUv.x * 360., vUv.y * 180.);
  vec2 g = abs(fract(deg / 15. + .5) - .5) * 15.;
  vec2 gw = fwidth(deg) * .9;
  float grid = max(1. - smoothstep(0., gw.x, g.x), 1. - smoothstep(0., gw.y, g.y)) * .2;
  // equator a little brighter
  grid += (1. - smoothstep(0., gw.y * 1.5, abs(deg.y - 90.))) * .25;

  float fres = pow(1. - max(dot(normalize(vN), normalize(vView)), 0.), 2.4);
  float scan = exp(-pow((vUv.y - uScan) * 26., 2.)) * .8;
  float face = gl_FrontFacing ? 1. : .28;

  vec3 col = uDeep * .22
    + uCyan * (dots * (1.1 + scan) + sea + grid + landFill * .1)
    + uIvory * dots * .25
    + uCyan * fres * 1.2;
  gl_FragColor = vec4(col * uPower * face, 1.);
}
`

export const atmoFrag = /* glsl */ `
uniform vec3 uCyan;
uniform float uPower;
varying vec3 vN;
varying vec3 vView;
void main(){
  float f = pow(1. - abs(dot(normalize(vN), normalize(vView))), 3.);
  gl_FragColor = vec4(uCyan * f * 1.3 * uPower, 1.);
}
`

export const cityVert = /* glsl */ `
attribute float aSeed;
uniform float uTime, uSize, uPixelRatio;
varying float vA;
varying float vFace;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  vec3 wn = normalize(mat3(modelMatrix) * normalize(position));
  vec3 wp = (modelMatrix * vec4(position, 1.)).xyz;
  vFace = smoothstep(-.1, .25, dot(wn, normalize(cameraPosition - wp)));
  float tw = .55 + .45 * sin(uTime * (1. + aSeed * 2.) + aSeed * 40.);
  vA = tw;
  gl_PointSize = uSize * (.6 + aSeed) * uPixelRatio * (8. / -mv.z);
}
`
export const cityFrag = /* glsl */ `
uniform vec3 uGold;
uniform float uPower;
varying float vA;
varying float vFace;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, 0., d);
  gl_FragColor = vec4(uGold * a * a * vA * (.25 + .75 * vFace) * 2.2 * uPower, 1.);
}
`

export const arcVert = /* glsl */ `
attribute float aT;
attribute float aSeed;
varying float vT;
varying float vSeed;
void main(){
  vT = aT;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
`
export const arcFrag = /* glsl */ `
uniform float uTime, uPower;
uniform vec3 uCyan, uGold;
varying float vT;
varying float vSeed;
void main(){
  float head = fract(uTime * (.12 + vSeed * .1) + vSeed * 7.);
  float trail = smoothstep(head - .22, head, vT) * step(vT, head);
  vec3 col = mix(uCyan, uGold, step(.7, vSeed)) * (.14 + trail * 1.6);
  gl_FragColor = vec4(col * uPower, 1.);
}
`

export const riseVert = /* glsl */ `
attribute vec3 aP; // angle, radius, seed
uniform float uTime, uSize, uPixelRatio, uMotion;
varying float vA;
void main(){
  float t = uTime * uMotion;
  float h = mod(aP.z * 13. + t * (.35 + aP.z * .5), 9.);
  float r = aP.y * (1. - h / 14.);
  float a = aP.x + t * .15;
  vec3 p = vec3(cos(a) * r, 1.9 + h, sin(a) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vA = smoothstep(0., 1., h) * smoothstep(9., 6., h);
  gl_PointSize = uSize * (.5 + aP.z) * uPixelRatio * (10. / -mv.z);
}
`
export const riseFrag = /* glsl */ `
uniform vec3 uCyan;
uniform float uPower;
varying float vA;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, 0., d);
  gl_FragColor = vec4(uCyan * a * a * vA * 1.6 * uPower, 1.);
}
`

/** Soft vertical beam (projector cone, skylight shaft). uv.y runs bottom → top. */
export const beamVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
export const beamFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uPower, uTime, uBottom, uTop;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
void main(){
  float side = pow(abs(dot(normalize(vN), normalize(vView))), 1.6);
  float h = smoothstep(0., uBottom, vUv.y) * smoothstep(1., 1. - uTop, vUv.y);
  float lines = .75 + .25 * sin(vUv.x * 120. + uTime * .6);
  float flow = .8 + .2 * sin(vUv.y * 30. - uTime * 2.);
  gl_FragColor = vec4(uColor * side * h * lines * flow * uPower, 1.);
}
`
