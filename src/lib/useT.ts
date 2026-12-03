import { STRINGS } from '../config/i18n'
import { useStore } from '../state/store'

export function useT() {
  const lang = useStore((s) => s.lang)
  return STRINGS[lang]
}
