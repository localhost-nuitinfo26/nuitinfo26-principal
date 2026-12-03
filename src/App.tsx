import { useEffect } from 'react'
import { isRTL } from './config/i18n'
import { IntroPage } from './intro/IntroPage'
import { useStore } from './state/store'
import { STRINGS } from './config/i18n'

export default function App() {
  const lang = useStore((s) => s.lang)
  const contrast = useStore((s) => s.highContrast)
  const reduced = useStore((s) => s.reducedMotion)

  useEffect(() => {
    const html = document.documentElement
    html.lang = lang
    html.dir = isRTL(lang) ? 'rtl' : 'ltr'
    document.title = `MUSEUM 2046 — ${STRINGS[lang].subtitle}`
  }, [lang])
  useEffect(() => {
    document.documentElement.dataset.contrast = contrast ? 'high' : 'normal'
  }, [contrast])
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
  }, [reduced])

  return <IntroPage />
}
