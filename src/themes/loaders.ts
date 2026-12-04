import type { ComponentType } from 'react'
import type { ThemePlace } from './types'

type Loader = () => Promise<{ default: ComponentType }>

/** Each place of Part 04 is its own code chunk: only the active world is loaded. */
export const THEME_LOADERS: Record<ThemePlace, Loader> = {
  hub: () => import('./scenes/Hub'),
  nexus: () => import('./scenes/Nexus'),
  frontier: () => import('./scenes/Frontier'),
  cosmos: () => import('./scenes/Cosmos'),
  moon: () => import('./scenes/Moon'),
  planet: () => import('./scenes/Planet'),
}

const pending = new Map<ThemePlace, Promise<unknown>>()
/** Fetch a world's code ahead of time (the portal the visitor faces). */
export function preloadTheme(id: ThemePlace) {
  if (!pending.has(id)) pending.set(id, THEME_LOADERS[id]().catch(() => pending.delete(id)))
  return pending.get(id)!
}
