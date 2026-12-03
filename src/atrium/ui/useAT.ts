import { ATRIUM } from '../../config/atriumI18n'
import { useStore } from '../../state/store'

/** Atrium strings in the current language. */
export function useAT() {
  const lang = useStore((s) => s.lang)
  return ATRIUM[lang]
}
