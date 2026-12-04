/**
 * Content model for the Chronos journey (Part 03). Pure data, kept apart from
 * rendering code, and importable by the server (which grounds NOUR's answers in
 * it): only type imports here, and explicit `.ts` extensions between content files.
 */
import type { Lang } from '../../config/i18n'
import type { WorldId } from '../../themes/types'

export type L3<T = string> = Record<Lang, T>

export type EraId = '2006' | '2016' | '2026' | '2036' | '2046'
export const ERA_IDS: EraId[] = ['2006', '2016', '2026', '2036', '2046']

export type Kind = 'historical' | 'speculative'

export type Category = 'communication' | 'computing' | 'information' | 'education' | 'society' | 'energy' | 'healthcare' | 'science' | 'accessibility' | 'cities' | 'water' | 'robotics' | 'humanity'

export type Priority = 'health' | 'education' | 'environment' | 'accessibility' | 'science' | 'peace'
export const PRIORITIES: Priority[] = ['health', 'education', 'environment', 'accessibility', 'science', 'peace']

/** A reference a visitor can follow. For speculative artifacts these are what the scenario is inspired by. */
export interface Source {
  label: string
  url: string
}

export interface ArtifactText {
  title: string
  /** Year or period shown under the title. */
  period: string
  /** Historical context (or, for speculative artifacts, the imagined idea). */
  context: string
  /** Why it matters (or why it could matter). */
  why: string
  /** Human impact (or the questions and risks it raises). */
  impact: string
  /** What NOUR says when asked to explain it (spoken; short). */
  narration: string
  /** Visual description of the object, for audio description and screen readers. */
  access: string
}

/** Model builders live in src/journey/models; this is only their key. */
export type ModelId =
  | 'phone2006'
  | 'workstation2006'
  | 'media2006'
  | 'books2006'
  | 'smartphone2016'
  | 'servers2016'
  | 'social2016'
  | 'solar2016'
  | 'network2026'
  | 'scanner2026'
  | 'telescope2026'
  | 'battery2026'
  | 'braille2026'
  | 'smartphone2026'
  | 'laptop2026'
  | 'clinic2036'
  | 'city2036'
  | 'tablet2036'
  | 'robot2036'
  | 'water2036'
  | 'health2046'
  | 'education2046'
  | 'energy2046'
  | 'space2046'
  | 'humanity2046'
  // Part 04 — thematic worlds
  | 'robotArm'
  | 'aiWorkstation'
  | 'gpuChip'
  | 'visionCamera'
  | 'serverRack'
  | 'biometric'
  | 'firewall'
  | 'heart'
  | 'brain'
  | 'lungs'
  | 'dnaModel'
  | 'mriScanner'
  | 'microscope'
  | 'surgicalRobot'
  | 'stethoscope'
  | 'hubble'
  | 'commSatellite'
  | 'probe'
  | 'spacesuit'
  | 'lunarRover'
  | 'spectrometer'
  | 'solarPanel'
  | 'windTurbine'
  | 'batteryStorage'
  | 'waterFilter'
  | 'dripIrrigation'
  | 'saharaGreenhouse'

export interface Artifact {
  id: string
  /** The era of the chronological journey, or the thematic world (Part 04) it belongs to. */
  era: EraId | WorldId
  category: Category
  kind: Kind
  model: ModelId
  sources: Source[]
  /** Comparison available from this artifact (see comparisons.ts). */
  compare?: string
  /** Interactive experience reachable from this artifact. */
  experience?: string
  text: L3<ArtifactText>
}

export interface EraText {
  title: string
  subtitle: string
  /** NOUR's arrival narration, one subtitle line per entry. */
  narration: string[]
  /** What the room looks like (audio description, text version). */
  arrival: string
  installation: { title: string; body: string }
  experience: { title: string; intro: string }
  /** A short factual summary used by the text version and to ground NOUR. */
  summary: string
}

export interface Era {
  id: EraId
  year: number
  kind: Kind
  /** Signature colour (corridor marker, veil, timeline). */
  color: string
  /** Experience id of the central installation. */
  experience: string
  artifacts: string[]
  text: L3<EraText>
}

export interface ComparisonSide {
  model: ModelId
  era: EraId
  artifact?: string
  label: L3
}

export interface Comparison {
  id: string
  category: Category
  /** True when either side is an imagined future concept. */
  speculative: boolean
  left: ComparisonSide
  right: ComparisonSide
  text: L3<{ title: string; changed: string; benefits: string; limitations: string }>
}
