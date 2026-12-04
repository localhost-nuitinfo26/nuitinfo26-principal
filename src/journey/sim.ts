/**
 * The 2036 sustainable-city simulation: a deliberately simple, transparent
 * model whose formulas are shown to the visitor. Outputs are relative indices
 * (0–100) for illustration only, not forecasts or measurements.
 */
export interface CityWeights {
  energy: number
  transport: number
  water: number
}
export const SIM_TOTAL = 10
export const SIM_MAX = 6

export function simulate(w: CityWeights) {
  const cap = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
  return {
    air: cap(30 + 6 * w.energy + 4 * w.transport),
    reserves: cap(25 + 9 * w.water + 2 * w.energy),
    access: cap(30 + 10 * w.transport),
    cost: cap(8 * (w.energy + w.transport + w.water)),
  }
}

/** Remaining points to share. */
export const remaining = (w: CityWeights) => SIM_TOTAL - (w.energy + w.transport + w.water)

/** Set one priority, respecting the per-priority cap and the shared total. */
export function setWeight(w: CityWeights, key: keyof CityWeights, v: number): CityWeights {
  const others = w.energy + w.transport + w.water - w[key]
  return { ...w, [key]: Math.max(0, Math.min(SIM_MAX, Math.round(v), SIM_TOTAL - others)) }
}
