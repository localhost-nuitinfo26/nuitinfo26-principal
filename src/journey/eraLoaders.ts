import type { ComponentType } from 'react'
import type { EraId } from './content/types'

type Loader = () => Promise<{ default: ComponentType }>

/** Each era is its own code chunk, fetched when the visitor travels there (or just before). */
export const ERA_LOADERS: Record<EraId, Loader> = {
  '2006': () => import('./scenes/Era2006'),
  '2016': () => import('./scenes/Era2016'),
  '2026': () => import('./scenes/Era2026'),
  '2036': () => import('./scenes/Era2036'),
  '2046': () => import('./scenes/Era2046'),
}

const pending = new Map<EraId, Promise<unknown>>()
/** Fetch an era's code ahead of time (the next destination). */
export function preloadEra(id: EraId) {
  if (!pending.has(id)) pending.set(id, ERA_LOADERS[id]().catch(() => pending.delete(id)))
  return pending.get(id)!
}
