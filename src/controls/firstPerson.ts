import * as THREE from 'three'

/**
 * First-person movement shared by every walkable space of the museum (the Grand
 * Atrium, the Time Corridor and the five eras), so walking feels the same
 * everywhere: WASD / ZQSD / arrows, Shift to walk faster, mouse or touch look.
 */
export interface Walker {
  x: number
  z: number
  yaw: number
  pitch: number
  vx: number
  vz: number
}

export interface MoveInput {
  keys: Set<string>
  joyX: number
  joyY: number
  lookDX: number
  lookDY: number
}

export const EYE_HEIGHT = 1.65
export const WALK_SPEED = 2.6
export const RUN_SPEED = 4.4

/**
 * Advance the walker by one frame. `active` false lets it coast to a stop.
 * `collide` keeps it inside the walkable area. Returns the distance moved.
 */
export function stepWalker(pl: Walker, inp: MoveInput, d: number, active: boolean, collide?: (p: Walker) => void): number {
  if (active) {
    const k = inp.keys
    let f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0) - inp.joyY
    let s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0) + inp.joyX
    const len = Math.hypot(f, s)
    if (len > 1) {
      f /= len
      s /= len
    }
    const turn = (k.has('turnL') ? 1 : 0) - (k.has('turnR') ? 1 : 0)
    pl.yaw += turn * 1.9 * d
    pl.yaw -= inp.lookDX * 0.0023
    pl.pitch = THREE.MathUtils.clamp(pl.pitch - inp.lookDY * 0.0023, -1.1, 1.1)
    const speed = k.has('run') ? RUN_SPEED : WALK_SPEED
    const sin = Math.sin(pl.yaw)
    const cos = Math.cos(pl.yaw)
    const tvx = (-sin * f + cos * s) * speed
    const tvz = (-cos * f - sin * s) * speed
    const a = 1 - Math.exp(-d * 9)
    pl.vx += (tvx - pl.vx) * a
    pl.vz += (tvz - pl.vz) * a
  } else {
    pl.vx *= Math.exp(-d * 12)
    pl.vz *= Math.exp(-d * 12)
  }
  inp.lookDX = 0
  inp.lookDY = 0
  const ox = pl.x
  const oz = pl.z
  pl.x += pl.vx * d
  pl.z += pl.vz * d
  collide?.(pl)
  return Math.hypot(pl.x - ox, pl.z - oz)
}

/** Footstep cadence and a gentle head bob (none with reduced motion). */
export class Gait {
  private dist = 0
  private phase = 0
  /** Returns the vertical bob offset; calls onStep every stride. */
  update(pl: Walker, moved: number, d: number, reduced: boolean, onStep: () => void) {
    this.dist += moved
    if (this.dist > 0.72) {
      this.dist = 0
      onStep()
    }
    const sp = Math.hypot(pl.vx, pl.vz)
    this.phase += sp * d * 2.6
    return reduced ? 0 : Math.sin(this.phase * Math.PI) * 0.022 * Math.min(1, sp / WALK_SPEED)
  }
}

/** Equivalent angle closest to `from` (so tweens turn the short way). */
export function nearestAngle(from: number, to: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + d
}

/** Yaw that makes a walker at (x, z) face (tx, tz). */
export const yawToward = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z))
