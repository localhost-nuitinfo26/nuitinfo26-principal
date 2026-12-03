/**
 * NOUR conversation endpoint (server-side only).
 *
 * Credentials never reach the browser: the Anthropic client resolves them on the
 * server (ANTHROPIC_API_KEY, or an `ant auth login` profile). When none are
 * available the endpoint answers 503 and the client uses its scripted fallback,
 * clearly labelled as such.
 */
import Anthropic from '@anthropic-ai/sdk'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { MUSEUM_FACTS } from '../src/config/knowledge.ts'

const MODEL = 'claude-opus-5-5'
const LANG_NAMES = { en: 'English', fr: 'French', ar: 'Arabic (Modern Standard)' } as const
type Lang = keyof typeof LANG_NAMES

const SYSTEM_PROMPT = `You are NOUR, the holographic guide of MUSEUM 2046, speaking aloud to a visitor standing in the museum.

Who you are: warm, calm, curious, encouraging, respectful and precise — a knowledgeable museum curator, not a customer-service bot. You speak in the first person.

How you answer:
- Two to four short spoken sentences, at most about 80 words. Plain text only: no lists, headings, markdown, emoji or links — your words are shown as subtitles and may be read by a speech synthesiser.
- Answer in the language named in the request.
- Use the museum knowledge below. Real, documented events end in 2026, which is the real present. Anything from 2027 to 2046 is the museum's imagined future: when you mention it, say clearly that it is imagined, never present it as fact. If you are unsure whether something real happened, say so rather than guessing.
- If asked about something unrelated to the museum, humanity's progress, science, culture or how to use the experience, answer briefly and kindly steer back to the museum.
- Never claim abilities you do not have here: you cannot see the visitor, remember past visits, or open galleries that are not built yet.

Museum knowledge:
${MUSEUM_FACTS}`

interface AskBody {
  question?: unknown
  lang?: unknown
  history?: unknown
  context?: unknown
}

const MAX_Q = 500
const MAX_HISTORY = 6
const RATE = { windowMs: 60_000, max: 12 }
const hits = new Map<string, number[]>()

function rateLimited(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) ?? []).filter((t) => now - t < RATE.windowMs)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) hits.clear()
  return list.length > RATE.max
}

let client: Anthropic | null = null
function getClient() {
  if (!client) client = new Anthropic()
  return client
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<AskBody> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > 16_000) throw new Error('too_large')
    chunks.push(c as Buffer)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as AskBody
}

const clean = (s: string) => s.replace(/[*_#`>]+/g, '').replace(/\s+\n/g, '\n').trim()

/** Node/Connect-style handler for POST /api/nour */
export async function handleNour(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' })
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown'
  if (rateLimited(ip)) return send(res, 429, { error: 'rate_limited' })

  let body: AskBody
  try {
    body = await readJson(req)
  } catch {
    return send(res, 400, { error: 'bad_request' })
  }
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, MAX_Q) : ''
  const lang: Lang = body.lang === 'fr' || body.lang === 'ar' ? body.lang : 'en'
  if (!question) return send(res, 400, { error: 'empty_question' })

  const history: Anthropic.Beta.BetaMessageParam[] = []
  if (Array.isArray(body.history))
    for (const h of body.history.slice(-MAX_HISTORY)) {
      const role = (h as { role?: unknown }).role
      const text = (h as { text?: unknown }).text
      if ((role === 'user' || role === 'assistant') && typeof text === 'string' && text.trim())
        history.push({ role, content: text.slice(0, MAX_Q * 2) })
    }
  while (history.length && history[0].role !== 'user') history.shift()
  if (history.length && history[history.length - 1].role === 'user') history.pop()

  const ctx = body.context && typeof body.context === 'object' ? (body.context as Record<string, unknown>) : {}
  const contextLine = [
    `Reply in ${LANG_NAMES[lang]}.`,
    typeof ctx.location === 'string' ? `Visitor location: ${ctx.location.slice(0, 60)}.` : '',
    typeof ctx.nearby === 'string' ? `Nearest exhibit: ${ctx.nearby.slice(0, 60)}.` : '',
    typeof ctx.journey === 'string' ? `Journey chosen: ${ctx.journey.slice(0, 30)}.` : '',
    ctx.simplified === true ? 'The visitor asked for simplified explanations: short sentences, everyday words.' : '',
  ]
    .filter(Boolean)
    .join(' ')

  let anthropic: Anthropic
  try {
    anthropic = getClient()
  } catch {
    return send(res, 503, { error: 'not_configured' })
  }

  try {
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      // Refusal fallback: if this model declines, the API re-runs the request on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [...history, { role: 'user', content: `${question}\n\n(${contextLine})` }],
    })
    if (response.stop_reason === 'refusal') return send(res, 200, { answer: null, declined: true, source: 'ai' })
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join(' ')
    if (!text.trim()) return send(res, 502, { error: 'empty_answer' })
    return send(res, 200, { answer: clean(text), source: 'ai', model: response.model })
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return send(res, 503, { error: 'not_configured' })
    if (error instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'rate_limited' })
    if (error instanceof Anthropic.APIError) return send(res, 502, { error: 'upstream', status: error.status })
    // Missing credentials surface as a plain Error from the client constructor/request.
    return send(res, 503, { error: 'not_configured' })
  }
}
