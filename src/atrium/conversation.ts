import type { Lang } from '../config/i18n'
import { scriptedAnswer } from '../config/knowledge'
import type { AskEntry } from '../state/atrium'

/**
 * Ask NOUR. Questions go to the museum's own server endpoint (/api/nour), which
 * holds the API credentials and calls Claude server-side. The browser never sees
 * a key. When the endpoint is not configured or unreachable, NOUR answers from
 * the museum's prepared texts, and the answer is labelled "Scripted".
 */
export interface NourAnswer {
  answer: string
  source: 'ai' | 'scripted'
  /** Why the scripted fallback was used (for the visible note). */
  fallback?: 'not_configured' | 'error' | 'declined'
}

let aiUnavailableUntil = 0

export async function askNour(
  question: string,
  lang: Lang,
  history: AskEntry[],
  context: { nearby: string | null; journey: string | null; simplified: boolean } & Record<string, unknown>,
  fallbackText: (question: string, lang: Lang) => string = scriptedAnswer,
): Promise<NourAnswer> {
  const scripted = (fallback: NourAnswer['fallback']): NourAnswer => ({ answer: fallbackText(question, lang), source: 'scripted', fallback })
  if (Date.now() < aiUnavailableUntil) return scripted('not_configured')
  try {
    const ctrl = new AbortController()
    const to = window.setTimeout(() => ctrl.abort(), 20000)
    const res = await fetch('/api/nour', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        question,
        lang,
        history: history.slice(-6).map((h) => ({ role: h.role, text: h.text })),
        context: { location: 'Grand Atrium', ...context },
      }),
    })
    window.clearTimeout(to)
    if (res.status === 503 || res.status === 404) {
      // not configured on this server: stop trying for a while
      aiUnavailableUntil = Date.now() + 5 * 60_000
      return scripted('not_configured')
    }
    if (!res.ok) return scripted('error')
    const data = (await res.json()) as { answer?: string | null; declined?: boolean; error?: string }
    if (data.error === 'not_configured') {
      // no AI credentials on this server (a normal set-up): use the curated texts for a while
      aiUnavailableUntil = Date.now() + 5 * 60_000
      return scripted('not_configured')
    }
    if (data.declined || !data.answer) return scripted('declined')
    return { answer: data.answer, source: 'ai' }
  } catch {
    return scripted('error')
  }
}
