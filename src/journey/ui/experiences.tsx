import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { audio } from '../../audio/AudioController'
import { Dialog } from '../../atrium/ui/Dialog'
import { journeyRuntime, useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { ERAS } from '../content'
import { PRIORITIES, type EraId, type Priority } from '../content/types'
import { journeyFlow } from '../flow'
import { accuracy, hasBothClasses, predict, sampleData, train, type Sample } from '../ml'
import { remaining, setWeight, simulate, SIM_MAX, type CityWeights } from '../sim'
import { useJT } from './panels'

/* ------------------------------------------------------------------ */
/* 2006 — a keypad phone (multi-tap). Nothing is sent.                 */
const KEYS: [string, string][] = [
  ['1', '.,?!1'],
  ['2', 'abc2'],
  ['3', 'def3'],
  ['4', 'ghi4'],
  ['5', 'jkl5'],
  ['6', 'mno6'],
  ['7', 'pqrs7'],
  ['8', 'tuv8'],
  ['9', 'wxyz9'],
  ['*', '*'],
  ['0', ' 0'],
  ['#', '#'],
]
const MAX_SMS = 160

export function SmsKeypad() {
  const t = useJT()
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const last = useRef<{ key: string; i: number; at: number } | null>(null)
  const inputId = useId()

  const press = (key: string, letters: string) => {
    audio.key()
    setNote('')
    const now = performance.now()
    const l = last.current
    if (l && l.key === key && now - l.at < 1000 && letters.length > 1) {
      const i = (l.i + 1) % letters.length
      last.current = { key, i, at: now }
      setText((s) => s.slice(0, -1) + letters[i])
    } else {
      if (text.length >= MAX_SMS) return
      last.current = { key, i: 0, at: now }
      setText((s) => s + letters[0])
    }
  }
  const send = () => {
    if (!text.trim()) {
      setNote(t.sms.empty)
      return
    }
    setNote(t.sms.sent)
    journeyFlow.completeExperience('2006-sms')
  }
  const onKey = (e: React.KeyboardEvent) => {
    const k = KEYS.find(([key]) => key === e.key)
    if (k) {
      e.preventDefault()
      press(k[0], k[1])
    } else if (e.key === 'Backspace') {
      e.preventDefault()
      setText((s) => s.slice(0, -1))
    }
  }
  return (
    <div className="jr-sms">
      <div className="jr-phone" role="group" aria-label={t.sms.screenTitle} onKeyDown={onKey}>
        <div className="jr-phone-screen" aria-live="polite">
          <p className="jr-phone-head">
            <span>{t.sms.screenTitle}</span>
            <span>{t.sms.counter(text.length)}</span>
          </p>
          <p className="jr-phone-to">{t.sms.to}</p>
          <p className="jr-phone-text">
            {text}
            <span className="jr-caret" aria-hidden="true" />
          </p>
        </div>
        <div className="jr-phone-soft">
          <button type="button" onClick={() => setText((s) => s.slice(0, -1))}>
            {t.sms.back}
          </button>
          <button type="button" onClick={() => setText('')}>
            {t.sms.clear}
          </button>
        </div>
        <div className="jr-keypad">
          {KEYS.map(([k, letters]) => (
            <button key={k} type="button" onClick={() => press(k, letters)} aria-label={t.sms.keyHint(k, letters.replace(' ', t.sms.space))}>
              <span className="jr-key-num">{k}</span>
              <span className="jr-key-abc" aria-hidden="true">
                {k === '0' ? '␣' : letters.slice(0, -1).toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      </div>
      <label className="at-small" htmlFor={inputId}>
        {t.sms.inputLabel}
      </label>
      <input id={inputId} className="jr-input" type="text" value={text} maxLength={MAX_SMS} onChange={(e) => setText(e.target.value)} autoComplete="off" />
      <button type="button" className="at-btn primary small" onClick={send}>
        {t.sms.send}
      </button>
      {note && (
        <p className="at-note" role="status">
          {note}
        </p>
      )}
      <h3 className="at-h3">{t.sms.howTitle}</h3>
      <p>{t.sms.how}</p>
      <h3 className="at-h3">{t.sms.nowTitle}</h3>
      <p>{t.sms.now}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 2016 — an illustrative data journey across the globe.               */
type Region = 'wafrica' | 'nafrica' | 'eafrica' | 'europe' | 'namerica' | 'samerica' | 'mideast' | 'asia' | 'easia' | 'oceania'
const CITIES: { id: string; name: Record<'en' | 'fr' | 'ar', string>; ll: [number, number]; region: Region }[] = [
  { id: 'nkc', name: { en: 'Nouakchott', fr: 'Nouakchott', ar: 'نواكشوط' }, ll: [-15.98, 18.09], region: 'wafrica' },
  { id: 'dkr', name: { en: 'Dakar', fr: 'Dakar', ar: 'داكار' }, ll: [-17.45, 14.69], region: 'wafrica' },
  { id: 'los', name: { en: 'Lagos', fr: 'Lagos', ar: 'لاغوس' }, ll: [3.38, 6.52], region: 'wafrica' },
  { id: 'cai', name: { en: 'Cairo', fr: 'Le Caire', ar: 'القاهرة' }, ll: [31.24, 30.04], region: 'nafrica' },
  { id: 'nbo', name: { en: 'Nairobi', fr: 'Nairobi', ar: 'نيروبي' }, ll: [36.82, -1.29], region: 'eafrica' },
  { id: 'par', name: { en: 'Paris', fr: 'Paris', ar: 'باريس' }, ll: [2.35, 48.86], region: 'europe' },
  { id: 'lon', name: { en: 'London', fr: 'Londres', ar: 'لندن' }, ll: [-0.13, 51.51], region: 'europe' },
  { id: 'dxb', name: { en: 'Dubai', fr: 'Dubaï', ar: 'دبي' }, ll: [55.27, 25.2], region: 'mideast' },
  { id: 'bom', name: { en: 'Mumbai', fr: 'Bombay', ar: 'مومباي' }, ll: [72.88, 19.08], region: 'asia' },
  { id: 'sin', name: { en: 'Singapore', fr: 'Singapour', ar: 'سنغافورة' }, ll: [103.82, 1.35], region: 'asia' },
  { id: 'tyo', name: { en: 'Tokyo', fr: 'Tokyo', ar: 'طوكيو' }, ll: [139.69, 35.69], region: 'easia' },
  { id: 'syd', name: { en: 'Sydney', fr: 'Sydney', ar: 'سيدني' }, ll: [151.21, -33.87], region: 'oceania' },
  { id: 'nyc', name: { en: 'New York', fr: 'New York', ar: 'نيويورك' }, ll: [-74.0, 40.71], region: 'namerica' },
  { id: 'sao', name: { en: 'São Paulo', fr: 'São Paulo', ar: 'ساو باولو' }, ll: [-46.63, -23.55], region: 'samerica' },
]
/** Illustrative coastal landing points per region (not a map of real cables). */
const HUBS: Record<Region, [number, number]> = {
  wafrica: [-17.3, 14.8],
  nafrica: [29.9, 31.2],
  eafrica: [39.7, -4.0],
  europe: [5.4, 43.3],
  namerica: [-73.6, 40.4],
  samerica: [-38.5, -3.7],
  mideast: [56.3, 25.1],
  asia: [72.8, 18.9],
  easia: [139.9, 35.4],
  oceania: [151.3, -33.9],
}
const REGION_NAMES: Record<'en' | 'fr' | 'ar', Record<Region, string>> = {
  en: { wafrica: 'West Africa', nafrica: 'North Africa', eafrica: 'East Africa', europe: 'Europe', namerica: 'North America', samerica: 'South America', mideast: 'the Middle East', asia: 'South Asia', easia: 'East Asia', oceania: 'Oceania' },
  fr: { wafrica: "l'Afrique de l'Ouest", nafrica: "l'Afrique du Nord", eafrica: "l'Afrique de l'Est", europe: "l'Europe", namerica: "l'Amérique du Nord", samerica: "l'Amérique du Sud", mideast: 'le Moyen-Orient', asia: "l'Asie du Sud", easia: "l'Asie de l'Est", oceania: "l'Océanie" },
  ar: { wafrica: 'غرب أفريقيا', nafrica: 'شمال أفريقيا', eafrica: 'شرق أفريقيا', europe: 'أوروبا', namerica: 'أمريكا الشمالية', samerica: 'أمريكا الجنوبية', mideast: 'الشرق الأوسط', asia: 'جنوب آسيا', easia: 'شرق آسيا', oceania: 'أوقيانوسيا' },
}

export function DataJourney() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const [from, setFrom] = useState('nkc')
  const [to, setTo] = useState('tyo')
  const [step, setStep] = useState(-1)
  const timer = useRef(0)
  const a = CITIES.find((c) => c.id === from)!
  const b = CITIES.find((c) => c.id === to)!
  const hops = useMemo(() => {
    const R = REGION_NAMES[lang]
    const list = [t.data.hops.device(a.name[lang]), t.data.hops.local(a.name[lang])]
    if (a.region !== b.region) list.push(t.data.hops.cable(R[a.region], R[b.region]))
    list.push(t.data.hops.land(a.region !== b.region ? R[b.region] : a.name[lang], b.name[lang]), t.data.hops.datacentre, t.data.hops.arrive(b.name[lang]))
    return list
  }, [a, b, lang, t])
  useEffect(() => () => window.clearInterval(timer.current), [])
  const send = () => {
    window.clearInterval(timer.current)
    const pts: [number, number][] = a.region === b.region ? [a.ll, HUBS[a.region], b.ll] : [a.ll, HUBS[a.region], HUBS[b.region], b.ll]
    journeyRuntime.route = { points: pts, t: 0 }
    setStep(0)
    audio.select()
    const t0 = performance.now()
    const dur = useStore.getState().reducedMotion ? 600 : 5200
    timer.current = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / dur)
      journeyRuntime.route.t = k
      setStep(Math.min(hops.length - 1, Math.floor(k * hops.length)))
      if (k >= 1) {
        window.clearInterval(timer.current)
        journeyFlow.completeExperience('2016-data')
      }
    }, 100)
  }
  const sel = (label: string, v: string, set: (s: string) => void) => (
    <label className="jr-select">
      <span>{label}</span>
      <select value={v} onChange={(e) => set(e.target.value)}>
        {CITIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name[lang]}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="jr-data">
      <div className="jr-row">
        {sel(t.data.from, from, setFrom)}
        {sel(t.data.to, to, setTo)}
      </div>
      <button type="button" className="at-btn primary small" onClick={send} disabled={from === to}>
        {step >= 0 ? t.data.again : t.data.send}
      </button>
      {step >= 0 && (
        <>
          <h3 className="at-h3">{t.data.route}</h3>
          <ol className="jr-hops" aria-live="polite">
            {hops.slice(0, step + 1).map((h, i) => (
              <li key={i} className={i === step ? 'is-now' : ''}>
                {h}
              </li>
            ))}
          </ol>
          {step === hops.length - 1 && <p className="at-small">{t.data.time}</p>}
        </>
      )}
      <p className="jr-badge note">{t.data.note}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 2026 — a real logistic-regression classifier trained in the browser. */
export function Classifier() {
  const t = useJT()
  const [samples, setSamples] = useState<Sample[]>(() => sampleData())
  const [kind, setKind] = useState<0 | 1>(1)
  const [mode, setMode] = useState<'add' | 'test'>('add')
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null)
  const [fx, setFx] = useState('70')
  const [fy, setFy] = useState('60')
  const ready = hasBothClasses(samples)
  const model = useMemo(() => (ready ? train(samples) : null), [samples, ready])
  // mirrored on the 3D research terminal (2026)
  useEffect(() => {
    const ml = journeyRuntime.ml
    ml.samples = samples
    ml.w = model ? { w1: model.w1, w2: model.w2, b: model.b } : null
    ml.probe = probe && model ? { ...probe, p: predict(model, probe.x, probe.y) } : null
    ml.v++
  }, [samples, model, probe])
  const acc = model ? Math.round(accuracy(model, samples) * 100) : 0
  const grid = useMemo(() => {
    if (!model) return []
    const cells: { x: number; y: number; p: number }[] = []
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) cells.push({ x: i / 20, y: j / 20, p: predict(model, (i + 0.5) / 20, (j + 0.5) / 20) })
    return cells
  }, [model])
  useEffect(() => {
    if (model && samples.length >= 4) journeyFlow.completeExperience('2026-ml')
  }, [model, samples.length])
  const act = (x: number, y: number) => {
    if (mode === 'add') setSamples((s) => [...s, { x, y, label: kind }].slice(-60))
    else setProbe({ x, y })
  }
  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height))
    act(x, y)
  }
  const submit = (e: FormEvent, m: 'add' | 'test') => {
    e.preventDefault()
    const x = Math.max(0, Math.min(100, Number(fx) || 0)) / 100
    const y = Math.max(0, Math.min(100, Number(fy) || 0)) / 100
    if (m === 'add') setSamples((s) => [...s, { x, y, label: kind }].slice(-60))
    else setProbe({ x, y })
  }
  const pp = probe && model ? predict(model, probe.x, probe.y) : null
  return (
    <div className="jr-ml">
      <div className="at-seg jr-seg" role="group" aria-label={t.ml.chart}>
        <button type="button" aria-pressed={mode === 'add'} onClick={() => setMode('add')}>
          {t.ml.add}
        </button>
        <button type="button" aria-pressed={mode === 'test'} onClick={() => setMode('test')} disabled={!model}>
          {t.ml.test}
        </button>
      </div>
      {mode === 'add' && (
        <div className="at-seg jr-seg" role="radiogroup" aria-label={t.ml.label}>
          <button type="button" role="radio" aria-checked={kind === 1} onClick={() => setKind(1)} className="ml-a">
            ● {t.ml.classA}
          </button>
          <button type="button" role="radio" aria-checked={kind === 0} onClick={() => setKind(0)} className="ml-b">
            ■ {t.ml.classB}
          </button>
        </div>
      )}
      <figure className="jr-chart">
        <svg viewBox="0 0 100 100" role="img" aria-label={`${t.ml.chart}: ${t.ml.xAxis}; ${t.ml.yAxis}`} onClick={click}>
          {grid.map((c, i) => (
            <rect key={i} x={c.x * 100} y={95 - c.y * 100} width="5" height="5" fill={c.p >= 0.5 ? '#f2c54b' : '#5fb35a'} opacity={0.12 + Math.abs(c.p - 0.5) * 0.4} />
          ))}
          {samples.map((s, i) => {
            const wrong = model && (predict(model, s.x, s.y) >= 0.5 ? 1 : 0) !== s.label
            return (
              <g key={i} transform={`translate(${s.x * 100} ${100 - s.y * 100})`}>
                {s.label === 1 ? <circle r="2.2" fill="#ffd34d" stroke="#3a2a00" strokeWidth="0.5" /> : <rect x="-2" y="-2" width="4" height="4" fill="#3f9a3c" stroke="#0d2a0c" strokeWidth="0.5" />}
                {wrong && <circle r="4" fill="none" stroke="#ff5a5a" strokeWidth="0.7" />}
              </g>
            )
          })}
          {probe && (
            <g transform={`translate(${probe.x * 100} ${100 - probe.y * 100})`}>
              <circle r="3.2" fill="none" stroke="#fff" strokeWidth="0.8" />
              <path d="M-5 0H5M0-5V5" stroke="#fff" strokeWidth="0.5" />
            </g>
          )}
        </svg>
        <figcaption className="at-small">
          ↔ {t.ml.xAxis} · ↕ {t.ml.yAxis}
        </figcaption>
      </figure>
      <p className="at-small" aria-live="polite">
        {t.ml.trainState(ready ? samples.length : 0)} {model ? t.ml.accuracy(acc) : ''}
      </p>
      {pp !== null && (
        <p className="jr-predict" role="status">
          {t.ml.predict(pp >= 0.5 ? t.ml.classA : t.ml.classB, Math.round((pp >= 0.5 ? pp : 1 - pp) * 100))}
        </p>
      )}
      {model && acc < 100 && <p className="at-small at-muted">{t.ml.wrong}</p>}
      <form className="jr-ml-form" onSubmit={(e) => submit(e, 'add')}>
        <fieldset>
          <legend className="at-small">{t.ml.formTitle}</legend>
          <label>
            {t.ml.colour}
            <input type="number" min={0} max={100} value={fx} onChange={(e) => setFx(e.target.value)} />
          </label>
          <label>
            {t.ml.softness}
            <input type="number" min={0} max={100} value={fy} onChange={(e) => setFy(e.target.value)} />
          </label>
          <label>
            {t.ml.label}
            <select value={kind} onChange={(e) => setKind(Number(e.target.value) as 0 | 1)}>
              <option value={1}>{t.ml.classA}</option>
              <option value={0}>{t.ml.classB}</option>
            </select>
          </label>
          <div className="jr-row">
            <button type="submit" className="at-btn ghost small">
              {t.ml.addBtn}
            </button>
            <button type="button" className="at-btn ghost small" disabled={!model} onClick={(e) => submit(e, 'test')}>
              {t.ml.testBtn}
            </button>
          </div>
        </fieldset>
      </form>
      <div className="jr-row">
        <button type="button" className="text-btn" onClick={() => setSamples(sampleData())}>
          {t.ml.sample}
        </button>
        <button
          type="button"
          className="text-btn"
          onClick={() => {
            setSamples([])
            setProbe(null)
            setMode('add')
          }}
        >
          {t.ml.reset}
        </button>
      </div>
      <p className="jr-badge note">{t.ml.real}</p>
      <p className="at-small">{t.ml.caution}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 2036 — an illustrative city model with three priorities.            */
export function CitySim() {
  const t = useJT()
  const [w, setW] = useState<CityWeights>(() => ({ ...journeyRuntime.city }))
  useEffect(() => {
    Object.assign(journeyRuntime.city, w)
  }, [w])
  const out = simulate(w)
  const left = remaining(w)
  const touched = useRef(false)
  const change = (k: keyof CityWeights, v: number) => {
    setW((cur) => setWeight(cur, k, v))
    if (!touched.current) {
      touched.current = true
      journeyFlow.completeExperience('2036-sim')
    }
  }
  const slider = (k: keyof CityWeights, label: string) => (
    <label className="jr-slider">
      <span>
        {label} <b>{w[k]}</b>
      </span>
      <input type="range" min={0} max={SIM_MAX} step={1} value={w[k]} onChange={(e) => change(k, Number(e.target.value))} aria-valuetext={`${w[k]} / ${SIM_MAX}`} />
    </label>
  )
  const bar = (label: string, v: number, inverse = false) => (
    <li>
      <span>{label}</span>
      <span className={`jr-bar ${inverse ? 'is-cost' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
        <i style={{ width: `${v}%` }} />
      </span>
      <b>{v}</b>
    </li>
  )
  return (
    <div className="jr-sim">
      <p className="at-small" aria-live="polite">
        {t.sim.budget(left)}
      </p>
      {slider('energy', t.sim.energy)}
      {slider('transport', t.sim.transport)}
      {slider('water', t.sim.water)}
      <ul className="jr-bars">
        {bar(t.sim.air, out.air)}
        {bar(t.sim.reserves, out.reserves)}
        {bar(t.sim.access, out.access)}
        {bar(t.sim.cost, out.cost, true)}
      </ul>
      <p className="jr-badge spec">{t.sim.illustrative}</p>
      <p className="at-small">{t.sim.tradeoffs}</p>
      <details className="jr-details">
        <summary>{t.sim.howTitle}</summary>
        <p className="at-small">{t.sim.how}</p>
      </details>
      <button type="button" className="text-btn" onClick={() => setW({ energy: 3, transport: 3, water: 3 })}>
        {t.sim.reset}
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 2046 — Future Priorities (stored in the journey state).             */
export function Priorities({ inScene = true }: { inScene?: boolean }) {
  const t = useJT()
  const saved = useJourney((s) => s.progress.priorities)
  const [pick, setPick] = useState<Priority[]>(saved)
  const [msg, setMsg] = useState('')
  const toggle = (p: Priority) => setPick((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]))
  const save = () => {
    if (!pick.length) {
      setMsg(t.priorities.none)
      return
    }
    journeyFlow.savePriorities(pick)
    setMsg(t.priorities.saved)
  }
  return (
    <div className="jr-priorities">
      <fieldset className="at-field">
        <legend>{t.priorities.question}</legend>
        <div className="jr-checks">
          {PRIORITIES.map((p) => (
            <label key={p} className="jr-check">
              <input type="checkbox" checked={pick.includes(p)} onChange={() => toggle(p)} />
              <span>{t.priorities.options[p]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" className="at-btn primary small" onClick={save}>
        {t.priorities.save}
      </button>
      {msg && (
        <p className="at-note" role="status">
          {msg}
        </p>
      )}
      {inScene && saved.length > 0 && (
        <button type="button" className="at-btn ghost small" onClick={journeyFlow.finale}>
          {t.hud.finish}
        </button>
      )}
    </div>
  )
}

/** The experience for an id (shared by the 3D panel and the text version). */
export function ExperienceBody({ id, inScene = true }: { id: string; inScene?: boolean }) {
  if (id === '2006-sms') return <SmsKeypad />
  if (id === '2016-data') return <DataJourney />
  if (id === '2026-ml') return <Classifier />
  if (id === '2036-sim') return <CitySim />
  if (id === '2046-priorities') return <Priorities inScene={inScene} />
  return null
}

export function ExperiencePanel() {
  const t = useJT()
  const lang = useStore((s) => s.lang)
  const id = useJourney((s) => s.activity)
  if (!id) return null
  const era = ERAS[id.slice(0, 4) as EraId]
  const e = era?.text[lang]
  return (
    <Dialog className={`at-side jr-experience ${era?.kind === 'speculative' ? 'is-spec' : ''}`} kicker={`${era?.id ?? ''} · ${t.nav.experience}`} title={e?.experience.title ?? ''} onClose={journeyFlow.closePanel} closeLabel={t.close}>
      {era?.kind === 'speculative' && <p className="jr-badge spec">{t.speculativeShort}</p>}
      <p className="at-lead">{e?.experience.intro}</p>
      <ExperienceBody id={id} />
    </Dialog>
  )
}
