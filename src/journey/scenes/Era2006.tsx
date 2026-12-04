import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { geoEquirectangular, geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import land110 from 'world-atlas/land-110m.json'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { JOURNEY_UI } from '../content/strings'
import { canvasTex, FONT, rand, tileTex } from '../kit/textures'
import { buildModel } from '../models'
import { clickable, Dust, noCast, PlaceReady, Sign, Station, TimeDoor, useBuilt, usePalette, usePlaceLayout } from './kit'
import { EarlyWebScreen } from './earlyWeb'

const X = 8
const ZF = 2.6
const ZB = -12.6
const H = 3.1
const WINDOWS = [-1.4, -5.2, -9.0]

/** A printed world map, drawn from Natural Earth (public domain). */
function worldMapTex() {
  return canvasTex(1024, 560, (ctx, w, h) => {
    ctx.fillStyle = '#f1ead6'
    ctx.fillRect(0, 0, w, h)
    const mh = h - 60
    ctx.fillStyle = '#9cc3d8'
    ctx.fillRect(20, 40, w - 40, mh - 20)
    const proj = geoEquirectangular()
      .scale((w - 40) / (2 * Math.PI))
      .translate([w / 2, 40 + (mh - 20) / 2])
    const path = geoPath(proj, ctx)
    ctx.strokeStyle = 'rgba(60,90,120,0.35)'
    ctx.lineWidth = 1
    ctx.beginPath()
    path(geoGraticule10())
    ctx.stroke()
    const topo = land110 as unknown as Topology<{ land: GeometryCollection }>
    ctx.fillStyle = '#e8d6a6'
    ctx.strokeStyle = '#8a6d3b'
    ctx.beginPath()
    path(feature(topo, topo.objects.land))
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#3b2f22'
    ctx.font = `bold 26px ${FONT.serif}`
    ctx.textAlign = 'center'
    ctx.fillText('THE WORLD', w / 2, 30)
    ctx.font = `16px ${FONT.serif}`
    ctx.fillText('Classroom wall map', w / 2, h - 16)
  })
}

/** Chalk on a green board: a geography lesson. */
function chalkboardTex() {
  return canvasTex(1024, 360, (ctx, w, h) => {
    ctx.fillStyle = '#23402f'
    ctx.fillRect(0, 0, w, h)
    const r = rand(12)
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.04})`
      ctx.fillRect(r() * w, r() * h, 6 + r() * 30, 1 + r() * 2)
    }
    ctx.fillStyle = 'rgba(245,245,235,0.92)'
    ctx.strokeStyle = 'rgba(245,245,235,0.85)'
    ctx.lineWidth = 3
    ctx.font = `34px ${FONT.serif}`
    ctx.fillText('Tuesday 14 March 2006', 40, 56)
    ctx.font = `italic 40px ${FONT.serif}`
    ctx.fillText('Geography — The water cycle', 40, 112)
    // sun, cloud, rain, sea, arrows
    ctx.beginPath()
    ctx.arc(700, 110, 34, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(700 + Math.cos(a) * 44, 110 + Math.sin(a) * 44)
      ctx.lineTo(700 + Math.cos(a) * 58, 110 + Math.sin(a) * 58)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(860, 120, 26, Math.PI, 0)
    ctx.arc(900, 112, 30, Math.PI, 0)
    ctx.arc(940, 124, 22, Math.PI, 0)
    ctx.lineTo(838, 124)
    ctx.stroke()
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(850 + i * 20, 150)
      ctx.lineTo(842 + i * 20, 176)
      ctx.stroke()
    }
    ctx.beginPath()
    for (let x = 560; x < 980; x += 4) ctx.lineTo(x, 300 + Math.sin(x / 14) * 6)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(640, 280)
    ctx.quadraticCurveTo(620, 200, 820, 150)
    ctx.stroke()
    ctx.font = `28px ${FONT.serif}`
    ctx.fillText('evaporation', 560, 230)
    ctx.fillText('rain', 900, 210)
    ctx.font = `30px ${FONT.serif}`
    ;['1. The sun warms the sea', '2. Water vapour rises', '3. Clouds form, rain falls'].forEach((l, i) => ctx.fillText(l, 40, 180 + i * 46))
  })
}

/** A static page on the lab and café monitors (original design). */
function labScreenTex(kind: 'lab' | 'cafe') {
  return canvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#2f5f87'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#c9c6bd'
    ctx.fillRect(8, 8, w - 16, h - 22)
    ctx.fillStyle = '#3a4f73'
    ctx.fillRect(10, 10, w - 20, 12)
    ctx.fillStyle = '#fff'
    ctx.fillRect(12, 26, w - 24, h - 44)
    ctx.fillStyle = kind === 'lab' ? '#1a3c9c' : '#2a6a2a'
    ctx.font = `bold 13px ${FONT.serif}`
    ctx.fillText(kind === 'lab' ? 'Encyclopedia CD-ROM' : 'WebMail — Inbox (3)', 18, 42)
    ctx.fillStyle = '#555'
    for (let i = 0; i < 9; i++) ctx.fillRect(18, 52 + i * 11, 60 + ((i * 37) % 140), 4)
    ctx.fillStyle = 'rgba(0,0,0,0.1)'
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)
  })
}

function useRoom(P: ReturnType<typeof usePalette>) {
  return useBuilt((b) => {
    const lino = P.tex(tileTex('lino', 4))
    lino.repeat.set(5, 5)
    const ceil = P.tex(tileTex('ceiling', 5))
    ceil.repeat.set(8, 7.5)
    const plasterT = P.tex(tileTex('plaster', 6))
    plasterT.repeat.set(4, 1)
    const floor = noCast(P.std('#ffffff', 0.62, 0, { map: lino, envMapIntensity: 0.4 }))
    const ceiling = noCast(P.std('#f2eee4', 0.9, 0, { map: ceil }))
    const plaster = noCast(P.std('#efe2c8', 0.92, 0, { map: plasterT }))
    const wood = P.std('#7a5634', 0.6, 0.02)
    const darkWood = P.std('#4f3520', 0.55, 0.02)
    const white = P.std('#f1eee6', 0.5, 0.05)
    const beige = P.std('#d9d0bc', 0.6, 0.02)
    const grey = P.std('#8d9196', 0.5, 0.2)
    const metal = P.std('#9aa1a8', 0.35, 0.8)
    const D = ZF - ZB
    const cz = (ZF + ZB) / 2
    b.add(new THREE.PlaneGeometry(X * 2, D), floor, 0, 0, cz, 0, -Math.PI / 2)
    b.add(new THREE.PlaneGeometry(X * 2, D), ceiling, 0, H, cz, 0, Math.PI / 2)
    // right wall (classroom, lab)
    b.add(new THREE.PlaneGeometry(D, H), plaster, X, H / 2, cz, -Math.PI / 2)
    // back + front walls with door openings
    for (const [z, ry] of [
      [ZB, 0],
      [ZF, Math.PI],
    ] as const) {
      b.add(new THREE.PlaneGeometry(X - 1.15, H), plaster, -(X + 1.15) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(X - 1.15, H), plaster, (X + 1.15) / 2, H / 2, z, ry)
      b.add(new THREE.PlaneGeometry(2.3, H - 2.75), plaster, 0, (H + 2.75) / 2, z, ry)
    }
    // left wall: piers between the three windows
    const wz = WINDOWS
    const edges = [ZF, wz[0] + 1.2, wz[0] - 1.2, wz[1] + 1.2, wz[1] - 1.2, wz[2] + 1.2, wz[2] - 1.2, ZB]
    for (let i = 0; i < edges.length; i += 2) {
      const len = edges[i] - edges[i + 1]
      b.add(new THREE.PlaneGeometry(len, H), plaster, -X, H / 2, (edges[i] + edges[i + 1]) / 2, Math.PI / 2)
    }
    for (const z of wz) {
      b.add(new THREE.PlaneGeometry(2.4, 0.95), plaster, -X, 0.475, z, Math.PI / 2)
      b.add(new THREE.PlaneGeometry(2.4, H - 2.45), plaster, -X, (H + 2.45) / 2, z, Math.PI / 2)
      // frame, sill, blinds
      b.block(white, 0.12, 0.06, 2.5, -X + 0.06, 0.92, z)
      b.block(white, 0.08, 0.08, 2.5, -X + 0.04, 2.42, z)
      for (const s of [-1, 1]) b.block(white, 0.08, 1.5, 0.08, -X + 0.04, 0.95, z + s * 1.2)
      b.block(white, 0.06, 1.5, 0.05, -X + 0.03, 0.95, z)
      for (let k = 0; k < 13; k++) b.add(new THREE.BoxGeometry(0.045, 0.006, 2.32), P.std('#e6dcc7', 0.6), -X + 0.16, 2.36 - k * 0.055, z, 0, 0, 0.55)
      b.block(P.std('#c9bfa9', 0.6), 0.06, 0.02, 2.36, -X + 0.16, 1.62, z)
    }
    // wainscot and skirting
    for (const [x0, z0, len, ry] of [
      [X - 0.02, cz, D, -Math.PI / 2],
      [-(X + 1.15) / 2, ZB + 0.02, X - 1.15, 0],
      [(X + 1.15) / 2, ZB + 0.02, X - 1.15, 0],
      [-(X + 1.15) / 2, ZF - 0.02, X - 1.15, Math.PI],
      [(X + 1.15) / 2, ZF - 0.02, X - 1.15, Math.PI],
    ] as const) {
      b.add(new THREE.PlaneGeometry(len, 0.9), P.std('#8a6440', 0.7), x0, 0.45, z0, ry)
      b.add(new THREE.BoxGeometry(len, 0.03, 0.03), darkWood, x0, 0.9, z0, ry)
    }
    // fluorescent ceiling panels
    const tube = P.glow('#fff8e6', 1.25)
    for (const x of [-3.6, 0, 3.6])
      for (const z of [0.4, -3.4, -7.2, -10.8]) {
        b.block(grey, 1.3, 0.04, 0.4, x, H - 0.04, z)
        b.block(tube, 1.2, 0.02, 0.3, x, H - 0.06, z)
      }
    // door frames
    for (const z of [ZB, ZF]) {
      for (const s of [-1, 1]) b.block(darkWood, 0.1, 2.8, 0.18, s * 1.18, 0, z)
      b.block(darkWood, 2.46, 0.1, 0.18, 0, 2.75, z)
    }
    // --- centre platform: the 2006 workstation desk
    b.cyl(P.std('#5a4a3a', 0.8), 1.55, 1.6, 0.12, 0, 0, -5, 48, true)
    b.cyl(P.std('#d4b477', 0.3, 1), 1.56, 1.56, 0.015, 0, 0.12, -5, 48)
    b.block(wood, 1.4, 0.04, 0.72, 0, 0.84, -5.1)
    for (const sx of [-0.66, 0.66]) b.block(darkWood, 0.05, 0.72, 0.68, sx, 0.12, -5.1)
    b.block(P.std('#2f3d5c', 0.7), 0.46, 0.06, 0.46, 0, 0.55, -4.4)
    b.cyl(P.std('#2a2c2e', 0.5), 0.03, 0.03, 0.43, 0, 0.12, -4.4, 8)
    // --- classroom (front right): blackboard, teacher desk, pupils' desks
    b.block(darkWood, 0.06, 1.34, 3.6, X - 0.03, 0.88, -1.8)
    b.block(darkWood, 0.14, 0.03, 3.4, X - 0.08, 0.92, -1.8)
    b.block(wood, 0.72, 0.04, 1.4, 6.4, 0.72, -1.8, 0, true)
    b.block(darkWood, 0.66, 0.72, 0.04, 6.4, 0, -1.12)
    b.block(darkWood, 0.66, 0.72, 0.04, 6.4, 0, -2.48)
    for (const x of [3.3, 4.6])
      for (const z of [-0.5, -2.9]) {
        b.block(wood, 0.5, 0.03, 0.62, x, 0.7, z, 0, true)
        for (const sz of [-0.27, 0.27]) b.block(metal, 0.03, 0.7, 0.03, x + 0.2, 0, z + sz)
        for (const sz of [-0.27, 0.27]) b.block(metal, 0.03, 0.7, 0.03, x - 0.2, 0, z + sz)
        b.block(P.std('#b0412e', 0.6), 0.38, 0.03, 0.38, x - 0.48, 0.44, z)
        b.block(P.std('#b0412e', 0.6), 0.03, 0.4, 0.38, x - 0.68, 0.46, z)
        b.block(P.std(['#2e4a7a', '#7a2e2e', '#3e6b3a', '#a0782c'][Math.floor(x + z * 3) & 3], 0.7), 0.17, 0.025, 0.24, x - 0.05, 0.73, z + 0.1, 0.2)
        b.block(P.std('#f3efe4', 0.9), 0.2, 0.006, 0.28, x, 0.73, z - 0.14, -0.1)
      }
    // bookshelf by the blackboard
    b.block(darkWood, 0.36, 1.9, 1.3, X - 0.2, 0, -4.6, 0, true)
    const r = rand(21)
    for (let shelf = 0; shelf < 4; shelf++) {
      b.block(wood, 0.32, 0.02, 1.24, X - 0.2, 0.3 + shelf * 0.44, -4.6)
      let z = -4.6 - 0.58
      while (z < -4.6 + 0.56) {
        const t = 0.03 + r() * 0.04
        const hh = 0.24 + r() * 0.12
        b.block(P.std(['#7a2e2e', '#2e4a7a', '#3e6b3a', '#a0782c', '#5a3a6e', '#c9b48a'][Math.floor(r() * 6)], 0.75), 0.22, hh, t, X - 0.22, 0.32 + shelf * 0.44, z + t / 2)
        z += t + 0.004
      }
    }
    // --- computer lab (back right): two rows of desks
    const labScreen = P.track(new THREE.MeshBasicMaterial({ map: P.tex(labScreenTex('lab')), toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }))
    const cafeScreen = P.track(new THREE.MeshBasicMaterial({ map: P.tex(labScreenTex('cafe')), toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }))
    const pc = (x: number, y: number, z: number, ry: number, screen: THREE.Material) => {
      const c = Math.cos(ry)
      const s = Math.sin(ry)
      const at = (dx: number, dz: number): [number, number] => [x + dx * c + dz * s, z - dx * s + dz * c]
      let [px, pz] = at(0, -0.12)
      b.block(beige, 0.42, 0.36, 0.4, px, y + 0.06, pz, ry)
      ;[px, pz] = at(0, 0.081)
      b.add(new THREE.PlaneGeometry(0.31, 0.24), screen, px, y + 0.25, pz, ry)
      ;[px, pz] = at(0, -0.12)
      b.block(beige, 0.2, 0.06, 0.2, px, y, pz, ry)
      ;[px, pz] = at(0, 0.24)
      b.block(beige, 0.44, 0.025, 0.15, px, y, pz, ry)
      ;[px, pz] = at(0.36, -0.05)
      b.block(beige, 0.18, 0.42, 0.42, px, y - 0.72, pz, ry)
    }
    for (const z of [-8.0, -10.4]) {
      b.block(P.std('#c9b48a', 0.55), 5.4, 0.04, 0.75, 4.9, 0.72, z, 0, true)
      for (const x of [2.3, 7.5]) b.block(darkWood, 0.05, 0.72, 0.7, x, 0, z)
      for (const x of [3.2, 5.0, 6.8]) {
        if (z === -8.0 && x === 3.2) continue // the artifact station stands here
        pc(x, 0.76, z - 0.05, 0, labScreen)
        b.cyl(P.std('#30343a', 0.5), 0.22, 0.22, 0.06, x, 0.42, z + 0.62, 16)
        b.cyl(metal, 0.025, 0.025, 0.4, x, 0.02, z + 0.62, 8)
      }
    }
    // beige printer
    b.block(beige, 0.5, 0.24, 0.4, 7.3, 0.76, -10.5)
    b.block(P.std('#f8f6f0', 0.9), 0.22, 0.004, 0.3, 7.3, 1.0, -10.45)
    // --- internet café (back left): counter and booths
    b.block(P.std('#3a3d42', 0.5, 0.2), 4.0, 1.02, 0.62, -5.6, 0, -6.9, 0, true)
    b.block(P.std('#c4a46a', 0.4), 4.1, 0.04, 0.7, -5.6, 1.02, -6.9)
    for (const x of [-6.8, -5.0, -3.2]) {
      b.block(P.std('#c9b48a', 0.55), 1.5, 0.04, 0.8, x, 0.72, -12.15)
      b.block(P.std('#6f7d8c', 0.6), 0.04, 1.4, 0.85, x - 0.78, 0, -12.15)
      pc(x, 0.76, -12.1, 0, cafeScreen)
      b.cyl(P.std('#30343a', 0.5), 0.22, 0.22, 0.06, x, 0.42, -11.4, 16)
      b.cyl(metal, 0.025, 0.025, 0.4, x, 0.02, -11.4, 8)
    }
    b.collideBox(-5.0, -12.15, 5.6, 0.9)
    // headphones hanging on a hook, a wall clock, a cork board
    b.cyl(P.std('#f4f1ea', 0.5), 0.2, 0.2, 0.03, 3.4, 2.4, ZF - 0.03, 24)
    b.block(P.std('#b88a5a', 0.85), 1.4, 0.9, 0.03, -3.2, 1.2, ZF - 0.02)
    for (let i = 0; i < 6; i++) b.block(P.std(['#f8f6f0', '#fff3a8', '#cfe7ff'][i % 3], 0.9), 0.21, 0.28, 0.005, -3.7 + (i % 3) * 0.45, 1.4 + Math.floor(i / 3) * 0.36, ZF - 0.04)
  }, [P])
}

/** The 2006 room: computer lab, internet café and classroom, in warm afternoon light. */
export default function Era2006() {
  const P = usePalette()
  const lang = useStore((s) => s.lang)
  const t = JOURNEY_UI[lang]
  const builder = useRoom(P)
  const room = builder.group
  const web = useMemo(() => new EarlyWebScreen(), [])
  useEffect(() => () => web.dispose(), [web])
  const pcScreen = useMemo(() => P.tex(labScreenTex('lab')), [P])
  const mats = useMemo(() => {
    const sky = P.tex(
      canvasTex(64, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#ffe7b8')
        g.addColorStop(0.6, '#ffd08a')
        g.addColorStop(1, '#e8b070')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }),
    )
    const stripes = P.tex(
      canvasTex(256, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        for (let x = 0; x < w; x += 18) {
          ctx.fillStyle = 'rgba(255,214,150,0.9)'
          ctx.fillRect(x, 0, 11, h)
        }
      }),
    )
    return {
      sky: P.track(new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) })),
      patch: P.track(new THREE.MeshBasicMaterial({ map: stripes, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
      map: P.track(new THREE.MeshStandardMaterial({ map: P.tex(worldMapTex()), roughness: 0.85 })),
      board: P.track(new THREE.MeshStandardMaterial({ map: P.tex(chalkboardTex()), roughness: 0.95 })),
      glassCase: P.glass('#e6f0f6', 0.16),
    }
  }, [P])
  const workstation = useMemo(() => buildModel('workstation2006', P, { screen: web.texture }), [P, web])
  const phone = useMemo(() => {
    const g = buildModel('phone2006', P)
    g.scale.setScalar(1.6)
    g.rotation.x = -0.35
    return g
  }, [P])
  useFrame((s) => web.update(s.clock.elapsedTime))

  usePlaceLayout('2006', true, () => ({
    walk: { minX: -X + 0.35, maxX: X - 0.35, minZ: ZB + 0.4, maxZ: ZF - 0.4 },
    boxes: [
      ...builder.boxes,
      { x: -4.2, z: -2.4, hx: 0.38, hz: 0.38, rot: 0 },
      { x: 3.1, z: -8.0, hx: 0.6, hz: 0.42, rot: 0 },
      { x: 4.9, z: -8.0, hx: 2.7, hz: 0.38, rot: 0 },
    ],
    circles: [...builder.circles, { x: -4.6, z: -4.8, r: 0.5 }],
    interactables: [
      { id: 'installation', x: 0, y: 1.1, z: -5, range: 3.6, facing: 0.5 },
      { id: 'artifact:2006-mobile', x: -4.2, y: 1.1, z: -2.4, range: 2.8, facing: 0.55 },
      { id: 'artifact:2006-media', x: -4.6, y: 1, z: -4.8, range: 2.8, facing: 0.55 },
      { id: 'artifact:2006-pc', x: 3.1, y: 1, z: -8.0, range: 2.8, facing: 0.55 },
      { id: 'artifact:2006-learning', x: 6.4, y: 0.9, z: -1.8, range: 2.9, facing: 0.55 },
      { id: 'experience', x: -5.0, y: 1.1, z: -6.9, range: 2.6, facing: 0.55 },
      { id: 'next', x: 0, y: 1.3, z: ZB + 0.2, range: 3.2, facing: 0.55 },
      { id: 'door', x: 0, y: 1.3, z: ZF - 0.2, range: 3.2, facing: 0.55 },
    ],
  }))

  return (
    <group>
      <primitive object={room} />
      {/* sunlit sky behind the windows and the striped light the blinds cast on the floor */}
      {WINDOWS.map((z) => (
        <group key={z}>
          <mesh material={mats.sky} position={[-X - 0.25, 1.7, z]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[2.6, 1.7]} />
          </mesh>
          <mesh material={mats.patch} position={[-5.4, 0.006, z + 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.6, 2.2]} />
          </mesh>
        </group>
      ))}
      <mesh material={mats.board} position={[X - 0.07, 1.55, -1.8]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[3.4, 1.2]} />
      </mesh>
      <mesh material={mats.map} position={[4.8, 1.85, ZB + 0.03]}>
        <planeGeometry args={[2.2, 1.2]} />
      </mesh>
      {/* the central installation: a 2006 workstation whose monitor loads an early-web page */}
      <group position={[0, 0.86, -5.25]} {...clickable('installation')}>
        <primitive object={workstation} />
      </group>
      <Sign P={P} lines={['2006']} w={0.5} h={0.16} pos={[0, 0.13, -3.42]} rx={-Math.PI / 2} opts={{ fg: '#d4b477', font: FONT.display }} />
      {/* artifacts */}
      <Station id="2006-mobile" model="phone2006" P={P} x={-4.2} z={-2.4} plinth="square" ry={0.5} color="#e3a65c">
        <mesh material={mats.glassCase} position-y={1.22}>
          <boxGeometry args={[0.62, 0.62, 0.62]} />
        </mesh>
      </Station>
      <Station id="2006-media" model="media2006" P={P} x={-4.6} z={-4.8} ry={0.7} color="#e3a65c" />
      <Station id="2006-pc" model="workstation2006" P={P} x={3.1} z={-8.05} y={0.76} plinth="none" scale={1} screen={pcScreen} color="#e3a65c" />
      <Station id="2006-learning" model="books2006" P={P} x={6.4} z={-1.8} y={0.74} plinth="none" scale={1.2} ry={-Math.PI / 2} color="#e3a65c" />
      {/* the café counter phone: the SMS experience */}
      <group position={[-5.0, 1.06, -6.82]} {...clickable('experience')}>
        <mesh material={mats.glassCase} position={[0, 0.12, 0]}>
          <boxGeometry args={[0.34, 0.26, 0.24]} />
        </mesh>
        <primitive object={phone} position={[0, 0.02, 0]} />
      </group>
      <Sign key={`cafe-${lang}`} P={P} lines={['CYBERCAFÉ · INTERNET · مقهى إنترنت']} w={3.6} h={0.36} pos={[-5.6, 2.55, -6.9]} opts={{ bg: '#1c2a4a', fg: '#ffd27a', font: FONT.sans, weight: '700' }} />
      <Sign key={`sms-${lang}`} P={P} lines={[ERAS['2006'].text[lang].experience.title]} w={1.4} h={0.2} pos={[-5.0, 1.55, -6.6]} opts={{ bg: '#f4f1ea', fg: '#2a2a2a', font: FONT.sans }} />
      {/* doors: back to the corridor, on to 2016 */}
      <TimeDoor id="next" P={P} pos={[0, 0, ZB + 0.08]} color="#8fc8ff" label={`2016 · ${ERAS['2016'].text[lang].title}`} w={2.1} h={2.65} />
      <TimeDoor id="door" P={P} pos={[0, 0, ZF - 0.08]} ry={Math.PI} color="#d4b477" label={t.hud.corridor} w={2.1} h={2.65} />
      <Dust count={180} box={[-X + 0.3, -2, 0.3, 2.8, ZB + 0.5, ZF - 0.5]} color="#ffe2b0" size={2.5} />
      <PlaceReady place="2006" />
    </group>
  )
}
