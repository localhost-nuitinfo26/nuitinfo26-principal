import type { Journey } from '../config/atriumI18n'

/**
 * Grand Atrium plan. Units are metres. Angles use three.js' cylinder convention:
 * position = (r·sin φ, r·cos φ), so φ = 0 is south (+z, the arrival portal),
 * 90° east, 180° north, 270° west.
 */
export const DEG = Math.PI / 180

export const polar = (r: number, phi: number): [number, number] => [r * Math.sin(phi), r * Math.cos(phi)]

export const ATRIUM_LAYOUT = {
  wallR: 19,
  pillarR: 16.4,
  pillarCount: 16,
  /** Bays are centred on multiples of 22.5°; pillars sit between them. */
  pillarOffset: 11.25 * DEG,
  bay: 22.5 * DEG,
  eye: 1.65,
  /** The visitor can walk anywhere inside this radius. */
  walkR: 15.2,
  balconyY: 8.2,
  balconyTop: 8.8,
  bandY: 13.6,
  bandH: 1.2,
  beamY0: 17,
  beamY1: 18.4,
  oculusR: 3.2,
  oculusY: 22.6,
  dais: { r: 4.6, h: 0.22 },
  core: { x: 0, z: 0, globeY: 6.3, globeR: 2.6, pedestalR: 2.6 },
  nour: { x: -3.6, z: 8.2, platformR: 1.25, platformH: 0.32 },
  spawn: { x: 0, z: 13.4, yaw: 0 },
  portal: { phi: 0, r: 18.7, y: 3.85, radius: 3.0 },
  /** Conversation framing: NOUR on the left third, the Core visible behind. */
  talk: { x: -1.75, y: 1.6, z: 10.9 },
}

export interface GateDef {
  id: Journey
  phi: number
  color: string
  /** Hex of the glow / light. */
  glow: string
}

export const GATES: GateDef[] = [
  // Two journeys, mirrored about the arrival axis: seen from the portal, the
  // Humanity Core stands between Gate I (front left) and Gate II (front right).
  { id: 'guided', phi: 225 * DEG, color: '#d9b26f', glow: '#ffc978' },
  { id: 'personal', phi: 135 * DEG, color: '#38e1ff', glow: '#5fe8ff' },
]

export const GATE_R = 18.85
export const gateById = (id: Journey) => GATES.find((g) => g.id === id)!

/** Circular obstacles the visitor slides around. */
export const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: 0, z: 0, r: ATRIUM_LAYOUT.core.pedestalR + 0.45 },
  { x: ATRIUM_LAYOUT.nour.x, z: ATRIUM_LAYOUT.nour.z, r: ATRIUM_LAYOUT.nour.platformR + 0.35 },
]

/** Where the visitor is taken by guided navigation, and what they face. */
export interface Stand {
  x: number
  z: number
  /** World point to face. */
  look: [number, number, number]
}

export const standFor = (id: 'core' | 'nour' | 'exit' | Journey): Stand => {
  switch (id) {
    case 'core':
      return { x: 0, z: 7.2, look: [0, 5.2, 0] }
    case 'nour':
      return { x: -1.9, z: 10.6, look: [ATRIUM_LAYOUT.nour.x, 1.5, ATRIUM_LAYOUT.nour.z] }
    case 'exit':
      return { x: 0, z: 14.6, look: [0, 3.6, 19] }
    default: {
      const g = gateById(id)
      const [x, z] = polar(11.8, g.phi)
      const [lx, lz] = polar(19, g.phi)
      return { x, z, look: [lx, 3.6, lz] }
    }
  }
}

/** Yaw that makes the camera at (x, z) face the point (tx, tz). Forward = (-sin yaw, -cos yaw). */
export const yawTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z))
