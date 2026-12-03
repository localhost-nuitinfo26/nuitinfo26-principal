import { forwardRef } from 'react'
import { audio } from '../audio/AudioController'
import { director } from '../state/director'
import { useT } from '../lib/useT'
import { ArrowIcon } from './Icons'

interface Props {
  visible: boolean
  onEnter: () => void
}

/** The single call to action. Hover or focus brightens the portal. */
export const EntranceButton = forwardRef<HTMLButtonElement, Props>(function EntranceButton({ visible, onEnter }, ref) {
  const t = useT()
  const arm = () => {
    director.hoverTarget = 1
    audio.hover()
  }
  const disarm = () => {
    director.hoverTarget = 0
  }
  return (
    <button
      ref={ref}
      type="button"
      className={`enter-btn reveal ${visible ? 'is-on' : ''}`}
      aria-label={t.ctaLabel}
      inert={!visible}
      onPointerEnter={arm}
      onPointerLeave={disarm}
      onFocus={arm}
      onBlur={disarm}
      onClick={onEnter}
    >
      <span className="enter-corners" aria-hidden="true" />
      <span className="enter-label">{t.cta}</span>
      <ArrowIcon />
    </button>
  )
})
