import type { JSX } from 'react'
import { Bloom, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import type { QualitySettings } from '../config/quality'

/** Selective, restrained post-processing. Bloom only catches HDR emissive light. */
export function PostFX({ q }: { q: QualitySettings }) {
  const effects: JSX.Element[] = []
  if (q.ao) effects.push(<N8AO key="ao" aoRadius={3} distanceFalloff={1} intensity={2.2} halfRes quality="performance" />)
  effects.push(<Bloom key="bloom" mipmapBlur intensity={0.95} luminanceThreshold={0.85} luminanceSmoothing={0.2} radius={0.78} />)
  effects.push(<ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />)
  effects.push(<Vignette key="vig" offset={0.28} darkness={0.72} eskil={false} />)
  if (q.msaa === 0) effects.push(<SMAA key="smaa" />)
  if (q.grain) effects.push(<Noise key="grain" premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.22} />)
  return (
    <EffectComposer multisampling={q.msaa} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  )
}
