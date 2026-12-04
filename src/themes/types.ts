/**
 * Part 04 — the Thematic Worlds behind Gate II. Type-only module (the server
 * imports the content that uses it).
 */
export type WorldId = 'nexus' | 'frontier' | 'cosmos' | 'planet'
export const WORLD_IDS: WorldId[] = ['nexus', 'frontier', 'cosmos', 'planet']

/** Walkable places of Part 04: the Hall of Knowledge, the four worlds, and the lunar landscape (reached from Beyond Earth). */
export type ThemePlace = 'hub' | WorldId | 'moon'
export const THEME_PLACES: ThemePlace[] = ['hub', 'nexus', 'frontier', 'cosmos', 'moon', 'planet']
export const isThemePlace = (v: unknown): v is ThemePlace => typeof v === 'string' && (THEME_PLACES as string[]).includes(v)
export const isWorld = (v: unknown): v is WorldId => typeof v === 'string' && (WORLD_IDS as string[]).includes(v)
/** The world a place belongs to (the Moon is part of Beyond Earth). */
export const worldOf = (p: ThemePlace): WorldId | null => (p === 'moon' ? 'cosmos' : isWorld(p) ? p : null)

/** Symbolic achievement of each world (unlocked by its main activity). */
export type Badge = 'innovator' | 'healer' | 'explorer' | 'guardian'
export const BADGE_OF: Record<WorldId, Badge> = { nexus: 'innovator', frontier: 'healer', cosmos: 'explorer', planet: 'guardian' }
/** Main activity id of each world. */
export const MAIN_ACTIVITY: Record<WorldId, string> = { nexus: 'nexus-train', frontier: 'frontier-body', cosmos: 'cosmos-rover', planet: 'planet-balance' }
