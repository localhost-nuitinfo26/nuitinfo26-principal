import type { NourState } from '../../state/atrium'

/**
 * Pose targets per animation state, as Euler angles (radians) per joint.
 * Conventions (character faces +z, her left is +x):
 *  - shoulder z: arm swings out sideways (negative for the right arm, positive for the left)
 *  - shoulder x: negative raises the arm forward
 *  - shoulder y: swings a bent forearm across the body
 *  - elbow x: negative bends the forearm forward / up
 */
export type E3 = [number, number, number]
export interface Pose {
  shoulderL: E3
  shoulderR: E3
  elbowL: E3
  elbowR: E3
  wristL: E3
  wristR: E3
  chest: E3
  head: E3
}

const IDLE: Pose = {
  shoulderL: [0.06, 0, 0.1],
  shoulderR: [0.06, 0, -0.1],
  elbowL: [-0.28, 0, 0.04],
  elbowR: [-0.28, 0, -0.04],
  wristL: [0, 0, -0.1],
  wristR: [0, 0, 0.1],
  chest: [0, 0, 0],
  head: [0, 0, 0],
}

const merge = (p: Partial<Pose>): Pose => ({ ...IDLE, ...p })

export const POSES: Record<NourState, Pose> = {
  dormant: IDLE,
  materializing: merge({ shoulderL: [0.1, 0, 0.22], shoulderR: [0.1, 0, -0.22], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], head: [0.12, 0, 0] }),
  idle: IDLE,
  greeting: merge({ shoulderR: [-0.3, 0.2, -1.32], elbowR: [-0.1, 0, -1.55], wristR: [0, 0, 0.1], head: [-0.04, 0, 0.06] }),
  speaking: merge({ shoulderL: [-0.18, -0.15, 0.16], shoulderR: [-0.18, 0.15, -0.16], elbowL: [-1.15, 0, 0], elbowR: [-1.15, 0, 0], wristL: [0.1, 0, -0.25], wristR: [0.1, 0, 0.25] }),
  listening: merge({ shoulderL: [-0.18, -0.55, 0.14], shoulderR: [-0.18, 0.55, -0.14], elbowL: [-1.3, 0, 0], elbowR: [-1.3, 0, 0], head: [0.05, 0, 0.13] }),
  thinking: merge({ shoulderR: [-0.62, 0.55, -0.12], elbowR: [-2.25, 0, 0], wristR: [0.4, 0, 0], shoulderL: [-0.25, -0.75, 0.12], elbowL: [-1.45, 0, 0], head: [0.1, 0, -0.08] }),
  explaining: merge({ shoulderR: [-0.55, -0.1, -0.38], elbowR: [-0.95, 0, 0], wristR: [-0.2, 0, 0.5], shoulderL: [-0.12, -0.2, 0.14], elbowL: [-0.7, 0, 0] }),
  pointing: IDLE, // the right arm is aimed procedurally
  farewell: merge({ shoulderR: [-0.3, 0.2, -1.32], elbowR: [-0.1, 0, -1.55], chest: [0.1, 0, 0], head: [0.14, 0, 0] }),
}
