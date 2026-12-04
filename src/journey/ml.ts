/**
 * A real, tiny machine-learning model for the 2026 station: logistic regression
 * on two features (colour, softness: both 0–1), trained in the browser by
 * full-batch gradient descent on the examples the visitor places. Nothing is
 * sent anywhere.
 */
export interface Sample {
  x: number
  y: number
  /** 1 = class A (ripe), 0 = class B (unripe). */
  label: 0 | 1
}
export interface Model {
  w1: number
  w2: number
  b: number
  trainedOn: number
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

export function train(samples: Sample[], epochs = 600, lr = 1.2, l2 = 0.002): Model {
  let w1 = 0
  let w2 = 0
  let b = 0
  const n = samples.length
  if (!n) return { w1, w2, b, trainedOn: 0 }
  // centre the features so the bias learns quickly
  for (let e = 0; e < epochs; e++) {
    let g1 = 0
    let g2 = 0
    let gb = 0
    for (const s of samples) {
      const p = sigmoid(w1 * (s.x - 0.5) + w2 * (s.y - 0.5) + b)
      const d = p - s.label
      g1 += d * (s.x - 0.5)
      g2 += d * (s.y - 0.5)
      gb += d
    }
    w1 -= lr * (g1 / n + l2 * w1)
    w2 -= lr * (g2 / n + l2 * w2)
    b -= lr * (gb / n)
  }
  return { w1, w2, b, trainedOn: n }
}

/** Probability that (x, y) belongs to class A. */
export const predict = (m: Model, x: number, y: number) => sigmoid(m.w1 * (x - 0.5) + m.w2 * (y - 0.5) + m.b)

export function accuracy(m: Model, samples: Sample[]) {
  if (!samples.length) return 0
  const ok = samples.filter((s) => (predict(m, s.x, s.y) >= 0.5 ? 1 : 0) === s.label).length
  return ok / samples.length
}

export const hasBothClasses = (samples: Sample[]) => samples.some((s) => s.label === 1) && samples.some((s) => s.label === 0)

/** A small starting set: ripe fruit tends to be yellower and softer (with a little noise). */
export function sampleData(): Sample[] {
  const pts: Sample[] = []
  let s = 7
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 7; i++) pts.push({ x: 0.55 + r() * 0.4, y: 0.45 + r() * 0.45, label: 1 })
  for (let i = 0; i < 7; i++) pts.push({ x: 0.05 + r() * 0.45, y: 0.05 + r() * 0.5, label: 0 })
  return pts
}
