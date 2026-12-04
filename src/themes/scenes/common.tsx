import * as THREE from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import land110 from 'world-atlas/land-110m.json'
import { director } from '../../state/director'
import { journeyRuntime, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import type { Palette } from '../../journey/kit/palette'
import { canvasTex, rand } from '../../journey/kit/textures'
import { disposeGroup } from '../../journey/kit/builder'
import { TimeDoor, usePlaceLayout, type PlaceLayout } from '../../journey/scenes/kit'
import { THEME_UI } from '../strings'
import type { ThemePlace } from '../types'

export function useTS() {
  const lang = useStore((s) => s.lang)
  return { t: THEME_UI[lang], lang }
}

/**
 * Registers a Part 04 place: walkable area, colliders and interactables (via the
 * journey's usePlaceLayout), plus the round boundary and terrain height.
 */
export function useThemeLayout(place: ThemePlace, layout: () => PlaceLayout, extra: { round?: { x: number; z: number; r: number }; ground?: (x: number, z: number) => number } = {}) {
  const l = usePlaceLayout(place, true, layout)
  useLayoutEffect(() => {
    const rt = journeyRuntime
    rt.round = extra.round ?? null
    rt.ground = extra.ground ?? null
    return () => {
      rt.round = null
      rt.ground = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place])
  return l
}

/** A portal between the hub and a world: a tall titanium arch, a membrane of light and its name. */
export function Portal({ id, P, pos, ry = 0, color, label, w = 2.6, h = 3.8, children }: { id: string; P: Palette; pos: [number, number, number]; ry?: number; color: string; label: string; w?: number; h?: number; children?: ReactNode }) {
  const m = useMemo(() => ({ ti: P.std('#5a606a', 0.32, 0.85), gold: P.std('#d4b477', 0.28, 1), glow: P.glow(color, 1.4) }), [P, color])
  return (
    <group position={pos} rotation-y={ry}>
      <TimeDoor id={id} P={P} pos={[0, 0, 0]} color={color} label={label} w={w} h={h} />
      {/* titanium pylons and a gold lintel framing the door */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={m.ti} position={[s * (w / 2 + 0.42), (h + 1.3) / 2, -0.1]}>
            <boxGeometry args={[0.5, h + 1.3, 0.6]} />
          </mesh>
          <mesh material={m.glow} position={[s * (w / 2 + 0.42), (h + 1.3) / 2, 0.205]}>
            <boxGeometry args={[0.05, h + 1.0, 0.01]} />
          </mesh>
        </group>
      ))}
      <mesh material={m.gold} position={[0, h + 1.2, -0.1]}>
        <boxGeometry args={[w + 1.5, 0.22, 0.66]} />
      </mesh>
      <mesh material={m.ti} position={[0, 0.04, 0.35]}>
        <boxGeometry args={[w + 1.4, 0.08, 1.4]} />
      </mesh>
      {children}
    </group>
  )
}

/** Dispose the geometries of objects shown with <primitive> (R3F leaves them alone; materials belong to the palette). */
export function useDispose(...objs: (THREE.Object3D | THREE.BufferGeometry | null | undefined)[]) {
  useEffect(
    () => () => {
      for (const o of objs) {
        if (!o) continue
        if (o instanceof THREE.BufferGeometry) o.dispose()
        else disposeGroup(o)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    objs,
  )
}

/** Stars on a sphere (one draw call), unaffected by fog. */
export function Stars({ count = 1600, r = 120, color = '#ffffff', size = 1.6, upper = true }: { count?: number; r?: number; color?: string; size?: number; upper?: boolean }) {
  const { geo, mat } = useMemo(() => {
    const rnd = rand(7)
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1
      const y = upper ? Math.abs(u) * 0.95 + 0.05 : u
      const a = rnd() * Math.PI * 2
      const s = Math.sqrt(1 - y * y)
      pos.set([Math.cos(a) * s * r, y * r, Math.sin(a) * s * r], i * 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({ color, size, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })
    return { geo, mat }
  }, [count, r, color, size, upper])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/** An equirectangular Earth texture drawn from Natural Earth land shapes (public domain). */
export function earthTex(opts: { ocean?: string; land?: string; desert?: string; w?: number } = {}) {
  const w = opts.w ?? 1024
  const h = w / 2
  return canvasTex(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#1d4f8a')
    g.addColorStop(0.5, opts.ocean ?? '#2a6fb8')
    g.addColorStop(1, '#1d4f8a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    const proj = geoEquirectangular()
      .scale(w / (2 * Math.PI))
      .translate([w / 2, h / 2])
    const path = geoPath(proj, ctx)
    const topo = land110 as unknown as Topology<{ land: GeometryCollection }>
    ctx.fillStyle = opts.land ?? '#4f8f3f'
    ctx.beginPath()
    path(feature(topo, topo.objects.land))
    ctx.fill()
    // deserts (Sahara, Arabia) and ice caps, approximated by latitude bands
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = opts.desert ?? 'rgba(214,180,110,0.85)'
    ctx.fillRect(w * 0.47, h * 0.3, w * 0.2, h * 0.1)
    ctx.fillStyle = 'rgba(240,245,250,0.95)'
    ctx.fillRect(0, h * 0.9, w, h * 0.1)
    ctx.fillRect(0, 0, w, h * 0.06)
    ctx.globalCompositeOperation = 'source-over'
  })
}

/** Soft cloud cover (transparent texture). */
export function cloudTex(seed = 3) {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const r = rand(seed)
    for (let i = 0; i < 220; i++) {
      const x = r() * w
      const y = h * (0.15 + r() * 0.7)
      const s = 6 + r() * 26
      const g = ctx.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(255,255,255,0.55)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - s, y - s, s * 2, s * 2)
    }
  })
}

/** A slowly turning group (stops for reduced motion). */
export function Spinner({ speed = 0.2, axis = 'y', children, ...rest }: { speed?: number; axis?: 'x' | 'y' | 'z'; children: ReactNode } & Omit<ThreeElements['group'], 'children'>) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (g.current && !director.reduced) g.current.rotation[axis] += speed * Math.min(dt, 0.1)
  })
  return (
    <group ref={g} {...rest}>
      {children}
    </group>
  )
}

/** Is the visitor free to walk (for scene-side checks such as walking into a portal)? */
export const exploringNow = () => {
  const s = useJourney.getState()
  return s.experience === 'ERA_EXPLORATION' && s.panel === 'none' && !journeyRuntime.inputBlocked && !journeyRuntime.guiding
}

/** Walk into a portal's membrane to go through it (as well as pressing E / clicking it). */
export function usePortalWalkIn(portals: { id: string; x: number; z: number; r?: number }[]) {
  const armed = useRef(false)
  useFrame(() => {
    if (!exploringNow()) {
      armed.current = false
      return
    }
    const pl = journeyRuntime.player
    let inside: string | null = null
    for (const p of portals) if (Math.hypot(pl.x - p.x, pl.z - p.z) < (p.r ?? 1.05)) inside = p.id
    // only once the visitor has been outside every portal since arriving (no bounce-back)
    if (!inside) armed.current = true
    else if (armed.current) {
      armed.current = false
      window.dispatchEvent(new CustomEvent('journey:interact', { detail: inside }))
    }
  })
}
