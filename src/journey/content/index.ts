import { ARTIFACTS_2006, ERA_2006 } from './era2006.ts'
import { ARTIFACTS_2016, ERA_2016 } from './era2016.ts'
import { ARTIFACTS_2026, ERA_2026 } from './era2026.ts'
import { ARTIFACTS_2036, ERA_2036 } from './era2036.ts'
import { ARTIFACTS_2046, ERA_2046 } from './era2046.ts'
import { COMPARISONS as JOURNEY_COMPARISONS } from './comparisons.ts'
import { ARTIFACTS_NEXUS } from '../../themes/content/nexus.ts'
import { ARTIFACTS_FRONTIER } from '../../themes/content/frontier.ts'
import { ARTIFACTS_COSMOS } from '../../themes/content/cosmos.ts'
import { ARTIFACTS_PLANET } from '../../themes/content/planet.ts'
import { THEME_COMPARISONS } from '../../themes/content/comparisons.ts'
import type { Artifact, Comparison, Era, EraId } from './types.ts'

/** The artifact registry: every exhibit of the chronological journey, by id. */
export const ERAS: Record<EraId, Era> = { '2006': ERA_2006, '2016': ERA_2016, '2026': ERA_2026, '2036': ERA_2036, '2046': ERA_2046 }
/** The chronological journey's artifacts (Part 03). */
export const ARTIFACTS: Artifact[] = [...ARTIFACTS_2006, ...ARTIFACTS_2016, ...ARTIFACTS_2026, ...ARTIFACTS_2036, ...ARTIFACTS_2046]
/** The thematic worlds' artifacts (Part 04): same registry, same inspection system. */
export const THEME_ARTIFACTS: Artifact[] = [...ARTIFACTS_NEXUS, ...ARTIFACTS_FRONTIER, ...ARTIFACTS_COSMOS, ...ARTIFACTS_PLANET]
const COMPARISONS: Comparison[] = [...JOURNEY_COMPARISONS, ...THEME_COMPARISONS]
const byId = new Map([...ARTIFACTS, ...THEME_ARTIFACTS].map((a) => [a.id, a]))
const cmpById = new Map(COMPARISONS.map((c) => [c.id, c]))

export const artifactById = (id: string): Artifact | undefined => byId.get(id)
export const comparisonById = (id: string): Comparison | undefined => cmpById.get(id)
export const isEra = (v: unknown): v is EraId => v === '2006' || v === '2016' || v === '2026' || v === '2036' || v === '2046'
export { COMPARISONS }
export type * from './types.ts'
