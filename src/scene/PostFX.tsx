import type { JSX } from 'react'
import { Bloom, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import type { QualitySettings } from '../config/quality'

/** Selective, restrained post-processing. Bloom only catches HDR emissive light. */
/** `bloom` scales the bloom strength (the journey's bright rooms need less). */
export function PostFX({ q, interior = false, bloom = 1, grain = 1 }: { q: QualitySettings; interior?: boolean; bloom?: number; grain?: number }) {
  const effects: JSX.Element[] = []
  if (q.ao) effects.push(<N8AO key="ao" aoRadius={interior ? 1.2 : 3} distanceFalloff={1} intensity={2.2} halfRes quality="performance" />)
  effects.push(<Bloom key="bloom" mipmapBlur intensity={(interior ? 0.8 : 0.95) * bloom} luminanceThreshold={interior ? 0.9 : 0.85} luminanceSmoothing={0.2} radius={interior ? 0.7 : 0.78} />)
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />)
  effects.push(<Vignette key="vig" offset={interior ? 0.32 : 0.28} darkness={interior ? 0.5 : 0.72} eskil={false} />)
  if (q.msaa === 0) effects.push(<SMAA key="smaa" />)
  if (q.grain) effects.push(<Noise key="grain" premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.22 * grain} />)
  return (
    <EffectComposer multisampling={q.msaa} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  )
}
