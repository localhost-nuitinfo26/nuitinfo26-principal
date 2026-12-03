import { useFrame } from '@react-three/fiber'
import { audio } from '../audio/AudioController'
import { director } from '../state/director'

/** Smooths the portal's hover response and feeds the portal energy to the audio. */
export function DirectorDriver() {
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3.5)
    director.hover += (director.hoverTarget - director.hover) * k
    if (audio.isEnabled) audio.setEnergy(Math.min(1, director.portal * 0.5 + director.hover * 0.5 + director.enter))
  })
  return null
}
