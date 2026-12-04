import { ARTIFACTS_2006, ERA_2006 } from './era2006.ts'
import { ARTIFACTS_2016, ERA_2016 } from './era2016.ts'
import { ARTIFACTS_2026, ERA_2026 } from './era2026.ts'
import { ARTIFACTS_2036, ERA_2036 } from './era2036.ts'
import { ARTIFACTS_2046, ERA_2046 } from './era2046.ts'
import { COMPARISONS } from './comparisons.ts'
import type { Artifact, Comparison, Era, EraId } from './types.ts'

/** The artifact registry: every exhibit of the chronological journey, by id. */
export const ERAS: Record<EraId, Era> = { '2006': ERA_2006, '2016': ERA_2016, '2026': ERA_2026, '2036': ERA_2036, '2046': ERA_2046 }
export const ARTIFACTS: Artifact[] = [...ARTIFACTS_2006, ...ARTIFACTS_2016, ...ARTIFACTS_2026, ...ARTIFACTS_2036, ...ARTIFACTS_2046]
const byId = new Map(ARTIFACTS.map((a) => [a.id, a]))
const cmpById = new Map(COMPARISONS.map((c) => [c.id, c]))

export const artifactById = (id: string): Artifact | undefined => byId.get(id)
export const comparisonById = (id: string): Comparison | undefined => cmpById.get(id)
export const isEra = (v: unknown): v is EraId => v === '2006' || v === '2016' || v === '2026' || v === '2036' || v === '2046'
export { COMPARISONS }
export type * from './types.ts'
