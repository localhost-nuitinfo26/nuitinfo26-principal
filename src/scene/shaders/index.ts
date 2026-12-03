import { NOISE } from './noise'

/* ------------------------------------------------------------------ */
/* Portal energy: the controlled cyan field inside the inner ring.     */
/* ------------------------------------------------------------------ */
export const portalEnergyVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`
export const portalEnergyFrag = /* glsl */ `
uniform float uTime, uPower, uBoost, uEnter;
uniform vec3 uCyan, uGold, uIvory;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vUv * 2. - 1.;
  float r = length(p);
  if (r > 1.) discard;
  float a = atan(p.y, p.x);
  float t = uTime * (.11 + uBoost * .16 + uEnter * 1.6);
  float swirl = a + r * 2.6 - t * 1.4;
  vec2 q = vec2(cos(swirl), sin(swirl)) * r;
  float n = fbm(q * 2.8 + vec2(t * .5, -t * .35));
  float n2 = fbm(q * 6.5 - vec2(t * .8, t * .25));
  float energy = pow(n * .65 + n2 * .35, 3.) * .55;
  float rings = pow(.5 + .5 * sin(r * 22. + t * 7. + n * 5.), 14.) * smoothstep(.25, .9, r);
  float fil = pow(1. - abs(fract(swirl * .15915 * 3. + n * 1.6) - .5) * 2., 22.) * smoothstep(.2, .95, r);
  float rim = smoothstep(.8, 1., r);
  float core = smoothstep(.86, .05, r);
  vec3 col = uCyan * (energy * (1. - core * .93) * smoothstep(.1, .9, r) + rings * .16 + fil * .32 + pow(rim, 3.) * 1.1);
  col += uGold * pow(smoothstep(.93, 1., r), 3.) * .5;
  float intensity = uPower * (1. + uBoost * .5) + uEnter * 2.2;
  col *= intensity;
  col += uIvory * pow(smoothstep(.7, .0, r), 2.) * uEnter * uEnter * 5.;
  float edge = smoothstep(1., .985, r);
  gl_FragColor = vec4(col * edge, 1.);
}
`

/* ------------------------------------------------------------------ */
/* Tunnel: the dark passage behind the portal, revealed on entrance.   */
/* ------------------------------------------------------------------ */
export const tunnelVert = portalEnergyVert
export const tunnelFrag = /* glsl */ `
uniform float uTime, uPower, uEnter, uFlow;
uniform vec3 uCyan, uGold, uIvory;
varying vec2 vUv;
${NOISE}
void main(){
  float d = 1. - vUv.y;
  float lane = floor(vUv.x * 160.);
  float lr = hash12(vec2(lane, 3.7));
  float dash = fract(d * (3. + lr * 5.) - uFlow * (.6 + lr) + lr * 9.);
  float streak = step(.82, lr) * smoothstep(.0, .05, dash) * smoothstep(.45, .05, dash);
  float ringLines = pow(.5 + .5 * sin((d * 46. - uFlow * 3.) * 3.14159), 60.);
  float depthFade = exp(-d * (9. - uEnter * 8.2));
  vec3 col = vec3(.004, .008, .016);
  col += uCyan * (ringLines * .1 + streak * (.6 + uEnter * 3.)) * depthFade * uPower;
  col += uGold * streak * step(.96, lr) * depthFade * uPower;
  col += uIvory * smoothstep(.55, 1., d) * uEnter * uEnter * 6.;
  gl_FragColor = vec4(col, 1.);
}
`

/* ------------------------------------------------------------------ */
/* Light strips: thin architectural lines that ignite progressively.   */
/* ------------------------------------------------------------------ */
export const stripVert = /* glsl */ `
attribute float aDelay;
varying vec2 vUv;
varying float vDelay;
#include <common>
#include <fog_pars_vertex>
void main(){
  vUv = uv;
  vDelay = aDelay;
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`
export const stripFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity, uReveal, uTime, uPulse, uAxis, uSoft;
varying vec2 vUv;
varying float vDelay;
#include <common>
#include <fog_pars_fragment>
void main(){
  float along = mix(vUv.x, vUv.y, uAxis);
  float across = mix(vUv.y, vUv.x, uAxis);
  float local = clamp((uReveal - vDelay * .45) / .55, 0., 1.);
  float lit = 1. - smoothstep(local - .05, local + .001, along);
  float head = exp(-pow((along - local) * 30., 2.)) * step(.001, local) * (1. - local);
  float pulse = pow(fract(along - uTime * .045 + vDelay * 3.1), 40.) * uPulse;
  float profile = mix(1., smoothstep(0., .5, 1. - abs(across * 2. - 1.)), uSoft);
  vec3 col = uColor * uIntensity * (lit * (1. + pulse * 2.5) + head * 3.) * profile;
  gl_FragColor = vec4(col, 1.);
  #include <fog_fragment>
}
`

/* ------------------------------------------------------------------ */
/* Dust: slow illuminated motes drifting through the plaza.            */
/* ------------------------------------------------------------------ */
export const dustVert = /* glsl */ `
attribute float aSeed;
uniform float uTime, uSize, uMotion, uPixelRatio;
uniform vec3 uPortal;
varying float vAlpha;
varying float vWarm;
varying float vPortal;
void main(){
  vec3 p = position;
  float t = uTime * uMotion;
  p.x += sin(t * .13 + aSeed * 40.) * 1.6;
  p.z += cos(t * .11 + aSeed * 23.) * 1.4;
  p.y = mod(p.y + t * (.08 + aSeed * .22), 34.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float s = uSize * (.35 + aSeed * aSeed * 1.4);
  gl_PointSize = s * uPixelRatio * (90. / -mv.z);
  float dp = length(p - uPortal);
  vPortal = smoothstep(26., 4., dp);
  vWarm = step(.55, fract(aSeed * 13.7));
  vAlpha = smoothstep(0., 2.5, p.y) * smoothstep(34., 26., p.y) * smoothstep(260., 40., -mv.z) * (.45 + .55 * sin(t * .7 + aSeed * 60.) * sin(t * .7 + aSeed * 60.));
}
`
export const dustFrag = /* glsl */ `
uniform vec3 uGold, uCyan, uIvory;
uniform float uOpacity;
varying float vAlpha;
varying float vWarm;
varying float vPortal;
void main(){
  vec2 c = gl_PointCoord - .5;
  float d = length(c);
  float a = smoothstep(.5, .0, d);
  a *= a;
  vec3 col = mix(mix(uIvory, uGold, vWarm), uCyan, vPortal);
  gl_FragColor = vec4(col * (1.2 + vPortal * 1.5), a * vAlpha * uOpacity);
}
`

/* ------------------------------------------------------------------ */
/* Portal particles: energy motes spiralling into the opening.         */
/* ------------------------------------------------------------------ */
export const swirlVert = /* glsl */ `
attribute vec3 aParams; // x: angle seed, y: speed, z: depth seed
uniform float uTime, uRadius, uSize, uPower, uSpeed, uPixelRatio;
varying float vAlpha;
void main(){
  float life = fract(aParams.x * 7.31 - uTime * uSpeed * (.04 + aParams.y * .05));
  float r = uRadius * (.18 + life * .95);
  float ang = aParams.x * 6.2832 + (1. - life) * 2.6 + uTime * .05;
  vec3 p = vec3(cos(ang) * r, sin(ang) * r, (aParams.z - .5) * 1.6 + (1. - life) * -1.2);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixelRatio * (.4 + aParams.y) * (90. / -mv.z);
  vAlpha = smoothstep(0., .25, life) * smoothstep(1., .8, life) * uPower;
}
`
export const swirlFrag = /* glsl */ `
uniform vec3 uCyan;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, 0., d);
  gl_FragColor = vec4(uCyan * 2.2, a * a * vAlpha);
}
`

/* ------------------------------------------------------------------ */
/* Sky dome: midnight gradient, faint high haze.                      */
/* ------------------------------------------------------------------ */
export const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_Position = p.xyww;
}
`
export const skyFrag = /* glsl */ `
uniform vec3 uZenith, uMid, uHorizon, uGlow;
uniform float uReveal, uTime;
varying vec3 vDir;
${NOISE}
void main(){
  float h = vDir.y;
  vec3 col = mix(uHorizon, uMid, smoothstep(-.02, .22, h));
  col = mix(col, uZenith, smoothstep(.2, .75, h));
  float towardMuseum = smoothstep(.2, 1., -vDir.z) * smoothstep(.35, .0, h);
  col += uGlow * towardMuseum * .35;
  vec2 uv = vDir.xz / max(.12, vDir.y + .2);
  float haze = fbm3(uv * .9 + vec2(uTime * .004, 0.)) * smoothstep(.0, .3, h) * smoothstep(.85, .25, h);
  col += uMid * haze * .35;
  gl_FragColor = vec4(col * uReveal, 1.);
}
`

/* ------------------------------------------------------------------ */
/* Stars.                                                              */
/* ------------------------------------------------------------------ */
export const starVert = /* glsl */ `
attribute float aSeed;
uniform float uTime, uPixelRatio;
varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w * .9999;
  gl_PointSize = (1. + aSeed * aSeed * 2.4) * uPixelRatio;
  vA = (.35 + .65 * aSeed) * (.75 + .25 * sin(uTime * (.4 + aSeed * 1.3) + aSeed * 91.));
  vA *= smoothstep(.02, .25, normalize(position).y);
}
`
export const starFrag = /* glsl */ `
uniform float uReveal;
varying float vA;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .1, d);
  gl_FragColor = vec4(vec3(.86, .9, 1.) * 1.1, a * vA * uReveal);
}
`

/* ------------------------------------------------------------------ */
/* Low mist: soft drifting sheets near the ground.                     */
/* ------------------------------------------------------------------ */
export const mistVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
export const mistFrag = /* glsl */ `
uniform float uTime, uOpacity, uMotion;
uniform vec3 uColor, uCyan;
varying vec2 vUv;
varying vec3 vWorld;
${NOISE}
void main(){
  float t = uTime * uMotion;
  vec2 p = vWorld.xz * .028 + vec2(t * .012, t * .006);
  float n = fbm3(p) * .75 + vnoise(p * 4.6 - vec2(t * .04, 0.)) * .25 * .875;
  float m = smoothstep(.38, .85, n);
  float edge = smoothstep(0., .25, vUv.x) * smoothstep(1., .75, vUv.x) * smoothstep(0., .25, vUv.y) * smoothstep(1., .75, vUv.y);
  float nearPortal = smoothstep(60., 6., length(vWorld.xz - vec2(0., 4.)));
  vec3 col = mix(uColor, uCyan * .6, nearPortal * .5);
  gl_FragColor = vec4(col, m * edge * uOpacity);
}
`

/* ------------------------------------------------------------------ */
/* Soft glow (portal halo, ground light pools).                        */
/* ------------------------------------------------------------------ */
export const glowVert = portalEnergyVert
export const glowFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity, uInner, uFalloff;
varying vec2 vUv;
void main(){
  float r = length(vUv * 2. - 1.);
  float g = pow(smoothstep(1., uInner, r), uFalloff);
  gl_FragColor = vec4(uColor * uIntensity * g, g);
}
`
