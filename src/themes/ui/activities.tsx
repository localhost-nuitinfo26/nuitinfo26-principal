import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react'
import { sayAside } from '../../atrium/dialogue'
import { journeyRuntime as rt, useJourney, addOnce } from '../../state/journey'
import { Switch } from '../../ui/AccessibilityControls'
import { journeyFlow } from '../../journey/flow'
import { themesFlow } from '../flow'
import { accuracy, biased, hasBoth, knnViz, predict, rng, sampleData, TEST_SET, truth, type Point, type Prediction } from '../knn'
import { useThemes } from '../state'
import { useTS } from '../scenes/common'

const pct = (ok: number, n: number) => `${Math.round((ok / Math.max(1, n)) * 100)} %`

/* ================================================================ */
/* Intelligence Nexus — Train Your AI (kNN)                          */
export function TrainYourAI() {
  const { t } = useTS()
  const k_ = t.knn
  const [pts, setPts] = useState<Point[]>([])
  const [model, setModel] = useState<Point[] | null>(null)
  const [k, setK] = useState(3)
  const [cls, setCls] = useState<0 | 1>(0)
  const [mode, setMode] = useState<'add' | 'test'>('add')
  const [last, setLast] = useState<{ x: number; y: number; p: Prediction } | null>(null)
  const [tests, setTests] = useState(0)
  const [acc, setAcc] = useState<{ ok: number; n: number } | null>(null)
  const [prevAcc, setPrevAcc] = useState<{ ok: number; n: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [biasShown, setBiasShown] = useState(false)
  const seed = useRef(1)
  const svg = useRef<SVGSVGElement>(null)
  const kId = useId()

  // mirror into the 3D training table
  useEffect(() => {
    knnViz.train = model ?? pts
    knnViz.test = last ? { x: last.x, y: last.y, label: last.p.label, neighbours: last.p.neighbours } : null
    knnViz.version++
  }, [pts, model, last])
  useEffect(
    () => () => {
      knnViz.train = []
      knnViz.test = null
      knnViz.version++
    },
    [],
  )

  const add = (x: number, y: number, label: 0 | 1) => {
    setPts((p) => [...p, { x, y, label }])
    setMsg('')
  }
  const addRandom = (label: 0 | 1) => {
    const r = rng(seed.current++ * 7919)
    for (let i = 0; i < 40; i++) {
      const x = 0.05 + r() * 0.9
      const y = 0.05 + r() * 0.9
      if (truth(x, y) === label) return add(x, y, label)
    }
  }
  const trainNow = () => {
    if (!hasBoth(pts)) {
      setMsg(k_.needBoth)
      return
    }
    const a = accuracy(pts, k)
    setPrevAcc(acc)
    setModel([...pts])
    setAcc(a)
    setLast(null)
    setMsg(k_.trained(pts.length))
    rt.brain = 1
  }
  const test = (x: number, y: number) => {
    if (!model) return
    const p = predict(model, x, y, k)
    if (!p) return
    setLast({ x, y, p })
    rt.brainClass = p.label
    rt.brain = 1
    const n = tests + 1
    setTests(n)
    if (n >= 3) themesFlow.complete('nexus-train')
  }
  const testRandom = () => {
    const tp = TEST_SET[(tests * 7 + 3) % TEST_SET.length]
    test(tp.x, tp.y)
  }
  const onPlot = (e: MouseEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect()
    const x = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width))
    const y = Math.min(0.98, Math.max(0.02, 1 - (e.clientY - r.top) / r.height))
    if (mode === 'add') add(x, y, cls)
    else test(x, y)
  }
  const makeBiased = () => {
    setPts((p) => biased(p.length ? p : sampleData()))
    setBiasShown(true)
    setMsg(k_.bias)
  }
  useEffect(() => {
    if (model) setAcc(accuracy(model, k))
  }, [k, model])

  const name = (c: 0 | 1) => (c === 0 ? k_.classA : k_.classB)
  const train = model ?? pts
  const S = 260
  const px = (v: number) => v * S
  const py = (v: number) => (1 - v) * S
  const ok = last ? last.p.label === truth(last.x, last.y) : null

  return (
    <div className="th-knn">
      <p className="at-small">{k_.lead}</p>
      <ol className="th-steps">
        {k_.steps.map((s, i) => (
          <li key={s} className={(i === 0 && pts.length > 0) || (i === 1 && pts.length > 0) || (i === 2 && !!model) || (i === 3 && tests > 0) || (i === 4 && !!prevAcc) ? 'is-done' : ''}>
            {s}
          </li>
        ))}
      </ol>
      <div className="th-knn-plot">
        <svg ref={svg} viewBox={`-24 -6 ${S + 30} ${S + 30}`} role="img" aria-label={k_.plotLabel} onClick={onPlot}>
          <rect x={0} y={0} width={S} height={S} className="th-plot-bg" />
          {last &&
            last.p.neighbours.map((i) => train[i] && <line key={i} x1={px(last.x)} y1={py(last.y)} x2={px(train[i].x)} y2={py(train[i].y)} className="th-plot-link" />)}
          {train.map((p, i) => (
            <circle key={i} cx={px(p.x)} cy={py(p.y)} r={5} className={p.label ? 'th-pt-b' : 'th-pt-a'} />
          ))}
          {last && <rect x={px(last.x) - 7} y={py(last.y) - 7} width={14} height={14} transform={`rotate(45 ${px(last.x)} ${py(last.y)})`} className={last.p.label ? 'th-pt-b th-pt-test' : 'th-pt-a th-pt-test'} />}
          <text x={S / 2} y={S + 20} className="th-plot-axis" textAnchor="middle">
            {k_.axisX}
          </text>
          <text x={-12} y={S / 2} className="th-plot-axis" textAnchor="middle" transform={`rotate(-90 -12 ${S / 2})`}>
            {k_.axisY}
          </text>
        </svg>
        <ul className="th-legend">
          <li>
            <span className="th-dot a" /> {k_.classA}
          </li>
          <li>
            <span className="th-dot b" /> {k_.classB}
          </li>
        </ul>
      </div>
      <div className="th-row" role="group" aria-label={k_.steps[0]}>
        <button type="button" className={`at-btn small ${mode === 'add' && cls === 0 ? 'primary' : 'ghost'}`} aria-pressed={mode === 'add' && cls === 0} onClick={() => (setMode('add'), setCls(0), addRandom(0))}>
          {k_.addA}
        </button>
        <button type="button" className={`at-btn small ${mode === 'add' && cls === 1 ? 'primary' : 'ghost'}`} aria-pressed={mode === 'add' && cls === 1} onClick={() => (setMode('add'), setCls(1), addRandom(1))}>
          {k_.addB}
        </button>
        <button type="button" className="at-btn ghost small" onClick={() => (setPts(sampleData()), setMsg(''))}>
          {k_.sample}
        </button>
        <button type="button" className="text-btn" onClick={() => (setPts([]), setModel(null), setLast(null), setAcc(null))}>
          {k_.clear}
        </button>
      </div>
      <div className="th-row">
        <button type="button" className="at-btn primary small" onClick={trainNow} data-autofocus>
          {k_.train}
        </button>
        <label className="th-k" htmlFor={kId}>
          {k_.k}: <strong>{k}</strong>
          <input id={kId} type="range" min={1} max={9} step={2} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </label>
      </div>
      {model && (
        <div className="th-row">
          <button type="button" className="at-btn ghost small" onClick={testRandom}>
            {k_.random}
          </button>
          <button type="button" className={`at-btn small ${mode === 'test' ? 'primary' : 'ghost'}`} aria-pressed={mode === 'test'} onClick={() => setMode(mode === 'test' ? 'add' : 'test')}>
            {k_.test}
          </button>
        </div>
      )}
      <p className="th-msg" role="status">
        {msg}
      </p>
      {last && (
        <div className={`th-result ${ok ? 'ok' : 'ko'}`} role="status">
          <strong>{k_.predicted(name(last.p.label))}</strong> — {ok ? k_.correct : `${k_.wrong} (${k_.isActually} ${name(truth(last.x, last.y))})`}
          <br />
          <span className="at-small">{k_.neighbours(last.p.votes[0], last.p.votes[1])}</span>
        </div>
      )}
      {acc && (
        <p className="at-small">
          {k_.accuracy(acc.ok, acc.n)} ({pct(acc.ok, acc.n)})
          {prevAcc && (
            <>
              <br />
              {k_.compare(pct(prevAcc.ok, prevAcc.n), pct(acc.ok, acc.n))}
            </>
          )}
        </p>
      )}
      <section className="th-bias">
        <h3 className="at-h3">{k_.biasTitle}</h3>
        <p className="at-small">{k_.bias}</p>
        <button type="button" className="at-btn ghost small" onClick={makeBiased}>
          {k_.biasBtn}
        </button>
        {biasShown && <p className="at-small th-oversight">{k_.oversight}</p>}
      </section>
    </div>
  )
}

/* ================================================================ */
/* Intelligence Nexus — Digital Trust (fictional account)            */
export function DigitalTrust() {
  const { t } = useTS()
  const d = t.trust
  const [method, setMethod] = useState<'password' | 'mfa' | 'bio'>('password')
  const [pw, setPw] = useState('')
  const [code, setCode] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [logged, setLogged] = useState(false)
  const [attacked, setAttacked] = useState(false)
  const [scan, setScan] = useState(false)
  const otp = useMemo(() => String(100000 + Math.floor(rng(Date.now() % 9973)() * 899999)), [method])
  const done = (ok: boolean) => {
    setResult(ok ? d.results.ok : d.results.fail)
    if (ok) setLogged(true)
  }
  useEffect(() => {
    if (logged && attacked) themesFlow.complete('nexus-trust')
  }, [logged, attacked])
  const login = () => {
    if (method === 'password') done(pw === 'museum2046')
    else if (method === 'mfa') done(pw === 'museum2046' && code.trim() === otp)
  }
  const fingerprint = () => {
    setScan(true)
    window.setTimeout(() => {
      setScan(false)
      done(true)
    }, 1100)
  }
  return (
    <div className="th-trust">
      <p className="at-small">{d.lead}</p>
      <p className="th-account">{d.account}</p>
      <div className="th-tabs" role="tablist">
        {(['password', 'mfa', 'bio'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={method === m} className={`th-tab ${method === m ? 'is-on' : ''}`} onClick={() => (setMethod(m), setResult(null), setCode(''))}>
            {d.methods[m]}
          </button>
        ))}
      </div>
      <form
        className="th-login"
        onSubmit={(e) => {
          e.preventDefault()
          login()
        }}
      >
        {method !== 'bio' && (
          <label>
            {d.password} <span className="at-muted at-small">(museum2046)</span>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" />
          </label>
        )}
        {method === 'mfa' && (
          <>
            <p className="at-small th-otp">{d.codeSent(otp)}</p>
            <label>
              {d.code}
              <input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
            </label>
          </>
        )}
        {method === 'bio' ? (
          <button type="button" className={`at-btn primary small th-finger ${scan ? 'is-scan' : ''}`} onClick={fingerprint}>
            {d.finger}
          </button>
        ) : (
          <button type="submit" className="at-btn primary small">
            {d.login}
          </button>
        )}
      </form>
      {result && (
        <p className="th-msg" role="status">
          {result}
        </p>
      )}
      <button type="button" className="at-btn ghost small" onClick={() => setAttacked(true)}>
        {d.attack}
      </button>
      {attacked && (
        <div className="th-attack" role="status">
          <p className="at-small">{d.attackLeak}</p>
          <ul>
            <li className="ko">
              <strong>{d.methods.password}</strong> — {d.results.leakPw}
            </li>
            <li className="ok">
              <strong>{d.methods.mfa}</strong> — {d.results.leakMfa}
            </li>
            <li>
              <strong>{d.methods.bio}</strong> — {d.results.leakBio}
            </li>
          </ul>
        </div>
      )}
      <ul className="th-lessons at-small">
        {d.lessons.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <p className="at-small at-muted">{d.fictional}</p>
    </div>
  )
}

/* ================================================================ */
/* Human Frontier — Explore the Human Body                           */
export const ORGANS = ['brain', 'heart', 'lungs', 'liver', 'stomach', 'kidneys', 'intestines'] as const
export const SYSTEMS = ['skeleton', 'circulation', 'respiration', 'nervous', 'digestion'] as const

export function ExploreBody() {
  const { t } = useTS()
  const b = t.body
  const [organ, setOrgan] = useState<string | null>(rt.organ)
  const [systems, setSystems] = useState({ ...rt.systems })
  const completed = useJourney((s) => s.progress.completed)
  const seen = useMemo(() => completed.filter((c) => c.startsWith('organ:')), [completed])
  const update = useJourney((s) => s.update)
  const pick = (o: string) => {
    rt.organ = o
    setOrgan(o)
    update((p) => ({ completed: addOnce(p.completed, `organ:${o}`) }))
    sayAside(`${b.organs[o].name}. ${b.organs[o].fn}`, 'explaining', 'idle')
  }
  useEffect(() => {
    if (rt.organ) pick(rt.organ)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (seen.length >= 4) themesFlow.complete('frontier-body')
  }, [seen.length])
  useEffect(() => () => void (rt.organ = null), [])
  const turn = (a: number) => (rt.inspect.yaw += a)
  const zoom = (k: number) => (rt.inspect.zoom = Math.max(0.6, Math.min(2.4, rt.inspect.zoom * k)))
  return (
    <div className="th-body">
      <p className="th-badge-note" role="note">
        {t.noMedical}
      </p>
      <p className="at-small">{b.lead}</p>
      <h3 className="at-h3">{b.organsTitle}</h3>
      <div className="th-chips" role="group" aria-label={b.organsTitle}>
        {ORGANS.map((o) => (
          <button key={o} type="button" className={`th-chip ${organ === o ? 'is-on' : ''} ${seen.includes(`organ:${o}`) ? 'is-seen' : ''}`} aria-pressed={organ === o} onClick={() => pick(o)}>
            {b.organs[o].name}
          </button>
        ))}
      </div>
      {organ && (
        <div className="th-result" role="status">
          <strong>{b.organs[organ].name}</strong> — {b.organs[organ].fn}
        </div>
      )}
      <p className="at-small at-muted">{b.explored(seen.length, ORGANS.length)}</p>
      <h3 className="at-h3">{b.systemsTitle}</h3>
      <div className="at-switches">
        {SYSTEMS.map((s) => (
          <Switch
            key={s}
            checked={systems[s]}
            label={b.systems[s]}
            hint=""
            onChange={(v) => {
              rt.systems[s] = v
              setSystems({ ...rt.systems })
            }}
          />
        ))}
      </div>
      <div className="th-row" role="group" aria-label={b.rotate}>
        <button type="button" className="at-btn ghost small" onClick={() => turn(-0.5)} aria-label={`${b.rotate} ←`}>
          ⟲ {b.rotate}
        </button>
        <button type="button" className="at-btn ghost small" onClick={() => turn(0.5)} aria-label={`${b.rotate} →`}>
          ⟳
        </button>
        <button type="button" className="at-btn ghost small" onClick={() => zoom(1.25)}>
          + {b.zoomIn}
        </button>
        <button type="button" className="at-btn ghost small" onClick={() => zoom(0.8)}>
          − {b.zoomOut}
        </button>
      </div>
      <p className="at-small at-muted">{b.note}</p>
    </div>
  )
}

/* ================================================================ */
/* Beyond Earth — the solar system controls (installation panel)     */
export const BODIES = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const
export function SolarControls() {
  const { t } = useTS()
  const s = t.solar
  const body = useThemes((st) => st.body)
  const paused = useThemes((st) => st.paused)
  return (
    <div className="th-solar">
      <p className="th-badge-note" role="note">
        {s.scale}
      </p>
      <p className="at-small">{s.lead}</p>
      <button type="button" className="at-btn ghost small" aria-pressed={paused} onClick={themesFlow.togglePause}>
        {paused ? s.play : s.pause}
      </button>
      <div className="th-chips" role="group" aria-label={t.worlds.cosmos.installation.title}>
        {BODIES.map((b) => (
          <button key={b} type="button" className={`th-chip ${body === b ? 'is-on' : ''}`} aria-pressed={body === b} onClick={() => themesFlow.selectBody(body === b ? null : b)}>
            {s.bodies[b].name}
          </button>
        ))}
      </div>
      {body && (
        <div className="th-result" role="status">
          <strong>{s.bodies[body].name}</strong> — {s.bodies[body].fact}
        </div>
      )}
    </div>
  )
}

/* ================================================================ */
/* Beyond Earth — the lunar mission briefing                         */
export function RoverBriefing() {
  const { t } = useTS()
  const r = t.rover
  const place = useJourney((s) => s.place)
  const done = useJourney((s) => s.progress.badges.includes('explorer'))
  return (
    <div className="th-rover">
      <p className="th-badge-note" role="note">
        {r.sim}
      </p>
      <p>{r.lead}</p>
      <ol className="th-steps">
        {r.steps.map((s) => (
          <li key={s} className={done ? 'is-done' : ''}>
            {s}
          </li>
        ))}
      </ol>
      <p className="at-small">{r.controls}</p>
      {place === 'cosmos' && (
        <button type="button" className="at-btn primary small" data-autofocus onClick={() => void themesFlow.travelTo('moon')}>
          {t.travel.toMoon}
        </button>
      )}
      {place === 'moon' && (
        <div className="th-row">
          <button
            type="button"
            className="at-btn primary small"
            data-autofocus
            onClick={() => {
              journeyFlow.closePanel()
              themesFlow.drive(true)
            }}
          >
            {r.drive}
          </button>
          <button type="button" className="at-btn ghost small" onClick={themesFlow.guidedMission}>
            {r.guided}
          </button>
        </div>
      )}
    </div>
  )
}

/* ================================================================ */
/* Living Planet — Balance the Planet                                */
const LEVERS = ['energy', 'water', 'biodiversity', 'agriculture'] as const
type Lever = (typeof LEVERS)[number]
export function BalancePlanet() {
  const { t } = useTS()
  const b = t.balance
  const [v, setV] = useState({ ...rt.balance })
  const [focus, setFocus] = useState<Lever>('energy')
  const [saved, setSaved] = useState(false)
  const update = useJourney((s) => s.update)
  const ids = useId()
  const set = (k: Lever, x: number) => {
    rt.balance[k] = x
    setV({ ...rt.balance })
    setFocus(k)
    setSaved(false)
  }
  const commit = () => {
    const top = [...LEVERS].sort((a, c) => rt.balance[c] - rt.balance[a]).slice(0, 2)
    update((p) => ({ interests: [...p.interests.filter((i) => !i.startsWith('priority:')), ...top.map((k) => `priority:${k}`)] }))
    setSaved(true)
    themesFlow.complete('planet-balance')
  }
  return (
    <div className="th-balance">
      <p className="th-badge-note" role="note">
        {b.illustrative}
      </p>
      <p className="at-small">{b.lead}</p>
      {LEVERS.map((k) => (
        <label key={k} className="th-lever" htmlFor={`${ids}-${k}`}>
          <span className="th-lever-name">{b.levers[k].name}</span>
          <input id={`${ids}-${k}`} type="range" min={0} max={100} value={Math.round(v[k] * 100)} onChange={(e) => set(k, Number(e.target.value) / 100)} aria-valuetext={`${Math.round(v[k] * 100)} % — ${v[k] < 0.5 ? b.levers[k].low : b.levers[k].high}`} />
          <span className="th-lever-ends at-small at-muted">
            <span>{b.levers[k].low}</span>
            <span>{b.levers[k].high}</span>
          </span>
        </label>
      ))}
      <section className="th-trade" aria-live="polite">
        <h3 className="at-h3">{b.tradeTitle}</h3>
        <p className="at-small">
          <strong>{b.trade(b.levers[focus].name)}</strong> {b.tradeoffs[focus]}
        </p>
      </section>
      <button type="button" className="at-btn primary small" onClick={commit}>
        {b.commit}
      </button>
      {saved && (
        <p className="th-msg" role="status">
          {b.committed}
        </p>
      )}
    </div>
  )
}

/** The body of a Part 04 activity panel. */
export function ThemeActivityBody({ id }: { id: string }) {
  switch (id) {
    case 'nexus-train':
      return <TrainYourAI />
    case 'nexus-trust':
      return <DigitalTrust />
    case 'frontier-body':
      return <ExploreBody />
    case 'cosmos-rover':
      return <RoverBriefing />
    case 'planet-balance':
      return <BalancePlanet />
    default:
      return null
  }
}
