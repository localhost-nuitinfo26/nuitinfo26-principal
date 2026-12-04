/**
 * A real k-nearest-neighbours classifier (Train Your AI, Intelligence Nexus).
 * Signals are points (frequency, intensity) in [0, 1]²; label 0 = calm,
 * 1 = alert. Training stores the examples; prediction is a majority vote of
 * the k closest ones (Euclidean distance), ties broken by the nearest.
 */
export interface Point {
  x: number
  y: number
  label: 0 | 1
}
export interface Prediction {
  label: 0 | 1
  /** Indexes of the k neighbours in the training set. */
  neighbours: number[]
  votes: [number, number]
}

/** The hidden rule the examples come from (unknown to the model; used to grade tests). */
export const truth = (x: number, y: number): 0 | 1 => (x * 0.45 + y * 0.55 > 0.52 ? 1 : 0)

/** Deterministic pseudo-random numbers, so every visitor sees the same sample data. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Sample data: points on both sides of the rule, a few close to the border. */
export function sampleData(n = 24, seed = 4): Point[] {
  const r = rng(seed)
  const out: Point[] = []
  while (out.length < n) {
    const x = 0.06 + r() * 0.88
    const y = 0.06 + r() * 0.88
    out.push({ x, y, label: truth(x, y) })
  }
  return out
}

/** A fixed test set (never used for training), to measure accuracy honestly. */
export const TEST_SET: Point[] = (() => {
  const r = rng(99)
  return Array.from({ length: 40 }, () => {
    const x = 0.04 + r() * 0.92
    const y = 0.04 + r() * 0.92
    return { x, y, label: truth(x, y) }
  })
})()

export function predict(train: Point[], x: number, y: number, k: number): Prediction | null {
  if (!train.length) return null
  const d = train.map((p, i) => ({ i, d: (p.x - x) ** 2 + (p.y - y) ** 2 })).sort((a, b) => a.d - b.d)
  const near = d.slice(0, Math.min(k, train.length))
  const votes: [number, number] = [0, 0]
  for (const n of near) votes[train[n.i].label]++
  const label: 0 | 1 = votes[0] === votes[1] ? train[near[0].i].label : votes[1] > votes[0] ? 1 : 0
  return { label, neighbours: near.map((n) => n.i), votes }
}

export function accuracy(train: Point[], k: number, test = TEST_SET) {
  let ok = 0
  for (const p of test) if (predict(train, p.x, p.y, k)?.label === p.label) ok++
  return { ok, n: test.length }
}

export const hasBoth = (pts: Point[]) => pts.some((p) => p.label === 0) && pts.some((p) => p.label === 1)

/** Remove most examples of one class (the bias demonstration). */
export function biased(pts: Point[], drop: 0 | 1 = 1, keep = 2) {
  let kept = 0
  return pts.filter((p) => p.label !== drop || kept++ < keep)
}

/** Shared with the 3D training table of the Nexus (read every frame, never React state). */
export const knnViz = {
  version: 0,
  train: [] as Point[],
  test: null as { x: number; y: number; label: 0 | 1; neighbours: number[] } | null,
}
