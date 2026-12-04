import { useState } from 'react'
import '../../styles/themes.css'
import { DialoguePanel } from '../../atrium/ui/DialoguePanel'
import { Dialog } from '../../atrium/ui/Dialog'
import { Joystick } from '../../atrium/ui/Joystick'
import { AskPanel, PersonalizePanel } from '../../atrium/ui/Panels'
import { useAT } from '../../atrium/ui/useAT'
import { useJourney } from '../../state/journey'
import { useStore } from '../../state/store'
import { LanguageSelector, SoundToggle, Switch } from '../../ui/AccessibilityControls'
import { AccessibilityIcon, ChatIcon, CompassIcon, PauseIcon } from '../../ui/Icons'
import { Emblem } from '../../ui/Emblem'
import { artifactById, THEME_ARTIFACTS } from '../../journey/content'
import { journeyFlow } from '../../journey/flow'
import { journeyScripted } from '../../journey/scripted'
import { ArtifactPanel, ComparePanel, InspectorBar, useJT } from '../../journey/ui/panels'
import { themesFlow } from '../flow'
import { MOON_SAMPLES, WORLD_COLOR } from '../places'
import { useThemes } from '../state'
import { placeTitle, THEME_UI, type ThemeStrings } from '../strings'
import { BADGE_OF, isThemePlace, isWorld, MAIN_ACTIVITY, WORLD_IDS, worldOf, type ThemePlace, type WorldId } from '../types'
import { BODIES, SolarControls, ThemeActivityBody } from './activities'

type Lang = 'en' | 'fr' | 'ar'
const useT = () => THEME_UI[useStore((s) => s.lang)]

/** Prompt text for a Part 04 interactable. */
export function themePromptLabel(t: ThemeStrings, jt: ReturnType<typeof useJT>, lang: Lang, id: string, place: ThemePlace) {
  if (id.startsWith('portal:')) {
    const w = id.slice(7)
    return isWorld(w) ? t.prompts.portal(t.worlds[w].title) : id
  }
  if (id.startsWith('artifact:')) {
    const a = artifactById(id.slice(9))
    return a ? jt.prompts.artifact(a.text[lang].title) : id
  }
  if (id === 'hub') return t.prompts.hub
  if (id === 'atrium') return t.prompts.atrium
  if (id === 'gateway') return t.prompts.moonGate
  if (id === 'observatory') return t.prompts.observatory
  if (id === 'habitat') return t.prompts.habitat
  if (id === 'rover') return t.prompts.rover
  if (id.startsWith('sample:')) return t.prompts.sample
  if (id.startsWith('planet:')) return t.prompts.planet(t.solar.bodies[id.slice(7)]?.name ?? '')
  if (id.startsWith('organ:')) return t.prompts.secondary(t.body.organs[id.slice(6)]?.name ?? '')
  if (id === 'nour') return jt.prompts.nour
  const w = worldOf(place)
  if (id === 'installation' && w) return jt.prompts.installation(t.worlds[w].installation.title)
  if (id === 'experience' && w) return jt.prompts.experience(t.worlds[w].activity.title)
  if (id === 'experience2') return t.prompts.secondary(t.hud.second)
  if (id === 'secondary') return t.prompts.secondary(lang === 'fr' ? 'Évolution de la médecine' : lang === 'ar' ? 'تطوّر الطب' : 'Medical evolution')
  return id
}

/* ---------------------------------------------------------------- panels */
function ThemeInstallationPanel() {
  const t = useT()
  const jt = useJT()
  const place = useJourney((s) => s.place)
  if (!isWorld(place)) return null
  const w = t.worlds[place]
  return (
    <Dialog className="at-side th-installation" kicker={w.title} title={w.installation.title} onClose={journeyFlow.closePanel} closeLabel={jt.close}>
      <p>{w.installation.body}</p>
      {place === 'cosmos' && <SolarControls />}
      <div className="jr-tools">
        <button type="button" className="at-btn ghost small" onClick={() => themesFlow.openActivity(MAIN_ACTIVITY[place], 'experience')}>
          {t.hud.activity}: {w.activity.title}
        </button>
      </div>
    </Dialog>
  )
}

const ACTIVITY_WORLD: Record<string, WorldId> = { 'nexus-train': 'nexus', 'nexus-trust': 'nexus', 'frontier-body': 'frontier', 'cosmos-rover': 'cosmos', 'planet-balance': 'planet' }

function ThemeExperiencePanel() {
  const t = useT()
  const jt = useJT()
  const id = useJourney((s) => s.activity)
  if (!id) return null
  const w = ACTIVITY_WORLD[id]
  const title = id === 'nexus-trust' ? t.hud.second : w ? t.worlds[w].activity.title : id
  return (
    <Dialog className={`at-side th-activity th-act-${id}`} kicker={w ? `${t.worlds[w].title} · ${jt.nav.experience}` : jt.nav.experience} title={title} onClose={journeyFlow.closePanel} closeLabel={jt.close}>
      {w && id !== 'nexus-trust' && <p className="at-lead">{t.worlds[w].activity.intro}</p>}
      <ThemeActivityBody id={id} />
    </Dialog>
  )
}

/** Accessible navigation: every portal, exhibit and activity one press away (no first-person controls needed). */
function ThemeNav({ persistent = false }: { persistent?: boolean }) {
  const t = useT()
  const jt = useJT()
  const lang = useStore((s) => s.lang)
  const place = useJourney((s) => s.place) as ThemePlace
  const discovered = useJourney((s) => s.progress.discovered)
  const w = worldOf(place)
  const here = w ? THEME_ARTIFACTS.filter((a) => a.era === w) : []
  const body = (
    <>
      <h3 className="at-kicker">{t.nav.worlds}</h3>
      <ul className="jr-nav-list">
        {place !== 'hub' && (
          <li>
            <button type="button" className="at-btn ghost small" onClick={() => void themesFlow.travelTo('hub')}>
              ◈ {t.hall}
            </button>
          </li>
        )}
        {WORLD_IDS.filter((x) => x !== place).map((x) => (
          <li key={x}>
            <button type="button" className="at-btn ghost small" style={{ borderColor: WORLD_COLOR[x] }} onClick={() => (place === 'hub' ? journeyFlow.guideTo(`portal:${x}`) : void themesFlow.travelTo(x))}>
              {t.worlds[x].title}
            </button>
          </li>
        ))}
        {place === 'cosmos' && (
          <li>
            <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('gateway')}>
              ☾ {t.moonTitle}
            </button>
          </li>
        )}
        {place === 'moon' && (
          <li>
            <button type="button" className="at-btn ghost small" onClick={() => void themesFlow.travelTo('cosmos')}>
              {t.prompts.observatory}
            </button>
          </li>
        )}
      </ul>
      {w && place !== 'moon' && (
        <>
          <h3 className="at-kicker">{t.nav.activities}</h3>
          <ul className="jr-nav-list">
            <li>
              <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('installation')}>
                {t.worlds[w].installation.title}
              </button>
            </li>
            <li>
              <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('experience')}>
                {t.worlds[w].activity.title}
              </button>
            </li>
            {w === 'nexus' && (
              <li>
                <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('experience2')}>
                  {t.hud.second}
                </button>
              </li>
            )}
            {w === 'frontier' && (
              <li>
                <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('secondary')}>
                  {themePromptLabel(t, jt, lang, 'secondary', place)}
                </button>
              </li>
            )}
          </ul>
          <h3 className="at-kicker">{t.nav.artifacts}</h3>
          <ul className="jr-nav-list">
            {here.map((a) => (
              <li key={a.id}>
                <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openArtifactFromList(a.id)}>
                  {a.text[lang].title} {discovered.includes(a.id) ? '◆' : ''}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {place === 'moon' && (
        <ul className="jr-nav-list">
          <li>
            <button type="button" className="at-btn primary small" onClick={themesFlow.guidedMission}>
              {t.rover.guided}
            </button>
          </li>
          <li>
            <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.guideTo('habitat')}>
              {t.prompts.habitat}
            </button>
          </li>
        </ul>
      )}
      <ul className="jr-nav-list">
        <li>
          <button type="button" className="text-btn" onClick={() => journeyFlow.openPanel('text')}>
            {jt.nav.text}
          </button>
        </li>
      </ul>
    </>
  )
  if (persistent)
    return (
      <nav className="jr-nav-persistent th-nav-persistent" aria-label={t.nav.title}>
        {body}
      </nav>
    )
  return (
    <Dialog className="at-side" kicker={placeTitle(t, place)} title={t.nav.title} onClose={journeyFlow.closePanel} closeLabel={jt.close}>
      {body}
    </Dialog>
  )
}

function ThemePause() {
  const t = useT()
  const jt = useJT()
  const at = useAT()
  const place = useJourney((s) => s.place)
  const auto = useJourney((s) => s.progress.autoNarration)
  const update = useJourney((s) => s.update)
  const touch = matchMedia('(pointer: coarse)').matches
  return (
    <Dialog className="at-center at-pause" kicker={t.hall} title={jt.pause.title} onClose={journeyFlow.resume} closeLabel={jt.pause.resume}>
      <nav className="at-menu" aria-label={jt.pause.title}>
        <button type="button" className="at-btn primary" onClick={journeyFlow.resume} data-autofocus>
          {jt.pause.resume}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => (journeyFlow.resetPosition(), journeyFlow.resume())}>
          {jt.pause.reset}
        </button>
        <button type="button" className="at-btn ghost" onClick={journeyFlow.replayNarration}>
          {jt.pause.replay}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => journeyFlow.openPanel('personalize')}>
          {jt.pause.personalize}
        </button>
        <button type="button" className="at-btn ghost" onClick={() => journeyFlow.openPanel('text')}>
          {jt.pause.text}
        </button>
        {place !== 'hub' && (
          <button type="button" className="at-btn ghost" onClick={() => void themesFlow.travelTo('hub')}>
            {t.prompts.hub}
          </button>
        )}
        <button type="button" className="at-btn ghost" onClick={themesFlow.returnToAtrium}>
          {jt.pause.atrium}
        </button>
      </nav>
      <div className="at-switches jr-auto">
        <Switch checked={auto} onChange={(b) => update(() => ({ autoNarration: b }))} label={jt.pause.auto} hint={jt.pause.autoHint} />
      </div>
      <section className="at-help" aria-label={at.pause.help}>
        <h3 className="at-kicker">{at.pause.help}</h3>
        <ul>{touch ? <li>{at.keys.touchMove}</li> : <li>{jt.pause.keys}</li>}</ul>
      </section>
    </Dialog>
  )
}

/** Achievements earned so far (also shown as holographic emblems in the hall). */
function Badges() {
  const t = useT()
  const badges = useJourney((s) => s.progress.badges)
  const worlds = useJourney((s) => s.progress.worlds)
  return (
    <section className="th-badges" aria-label={t.hud.badges}>
      <span className="th-badges-count">{t.hud.worlds(worlds.length)}</span>
      <ul>
        {WORLD_IDS.map((w) => {
          const b = BADGE_OF[w]
          const on = badges.includes(b)
          return (
            <li key={w} className={on ? 'is-on' : ''} style={{ '--c': WORLD_COLOR[w] } as React.CSSProperties} title={`${t.badges[b].name} — ${t.badges[b].desc}`}>
              <span aria-hidden="true">◆</span>
              <span className="sr-only">
                {t.badges[b].name}: {on ? '✓' : '—'}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function MissionHud() {
  const t = useT()
  const m = useThemes((s) => s.mission)
  return (
    <section className="th-mission" aria-live="polite">
      <p className="at-kicker">{t.worlds.cosmos.activity.title}</p>
      <p className="th-mission-count">{m.done ? t.rover.done : t.rover.found(m.samples.length)}</p>
      <ul className="th-mission-dots" aria-hidden="true">
        {MOON_SAMPLES.map((s) => (
          <li key={s.id} className={m.samples.includes(s.id) ? 'is-on' : ''} />
        ))}
      </ul>
      {!m.done && m.samples.length === MOON_SAMPLES.length && <p className="at-small">{t.rover.back}</p>}
      <div className="th-row">
        {!m.done && (
          <button type="button" className="at-btn ghost small" onClick={() => themesFlow.drive(!m.driving)}>
            {m.driving ? t.rover.stop : t.rover.drive}
          </button>
        )}
        {!m.done && !m.guided && (
          <button type="button" className="at-btn ghost small" onClick={themesFlow.guidedMission}>
            {t.rover.guided}
          </button>
        )}
      </div>
    </section>
  )
}

/** The worlds as text: every exhibit and activity, readable without WebGL or 3D navigation. */
export function ThemeText({ standalone = false, onAtrium }: { standalone?: boolean; onAtrium: () => void }) {
  const t = useT()
  const jt = useJT()
  const lang = useStore((s) => s.lang)
  const [world, setWorld] = useState<WorldId>('nexus')
  const [activity, setActivity] = useState<string | null>(null)
  const w = t.worlds[world]
  const content = (
    <div className="th-text">
      <p>{t.text.intro}</p>
      <blockquote className="th-quote">{t.hubIntro.join(' ')}</blockquote>
      <div className="th-tabs" role="tablist" aria-label={t.nav.worlds}>
        {WORLD_IDS.map((x) => (
          <button key={x} type="button" role="tab" aria-selected={world === x} className={`th-tab ${world === x ? 'is-on' : ''}`} onClick={() => (setWorld(x), setActivity(null))}>
            {t.worlds[x].title}
          </button>
        ))}
      </div>
      <section aria-label={w.title}>
        <h3 className="at-h3">
          {w.title} — {w.subtitle}
        </h3>
        <p className="at-small at-muted">{w.arrival}</p>
        <blockquote className="th-quote">{w.narration.join(' ')}</blockquote>
        <h4>{w.installation.title}</h4>
        <p>{w.installation.body}</p>
        {world === 'cosmos' && (
          <ul className="at-small">
            {BODIES.map((b) => (
              <li key={b}>
                <strong>{t.solar.bodies[b].name}</strong> — {t.solar.bodies[b].fact}
              </li>
            ))}
          </ul>
        )}
        <h4>{t.text.artifacts}</h4>
        <ul className="th-text-artifacts">
          {THEME_ARTIFACTS.filter((a) => a.era === world).map((a) => (
            <li key={a.id}>
              <details>
                <summary>
                  {a.text[lang].title} {a.kind === 'speculative' ? `(${t.speculative})` : ''}
                </summary>
                <p className="at-small at-muted">{a.text[lang].period}</p>
                <p>{a.text[lang].context}</p>
                <p>{a.text[lang].why}</p>
                <p>{a.text[lang].impact}</p>
              </details>
            </li>
          ))}
        </ul>
        <h4>{t.text.activity}</h4>
        <p>{w.activity.intro}</p>
        {world !== 'cosmos' && (
          <button type="button" className="at-btn ghost small" onClick={() => setActivity(activity ? null : MAIN_ACTIVITY[world])}>
            {w.activity.title}
          </button>
        )}
        {world === 'nexus' && (
          <button type="button" className="at-btn ghost small" onClick={() => setActivity(activity === 'nexus-trust' ? null : 'nexus-trust')}>
            {t.hud.second}
          </button>
        )}
        {activity && <ThemeActivityBody id={activity} />}
        {world === 'cosmos' && <p className="at-small">{t.rover.lead}</p>}
      </section>
    </div>
  )
  if (standalone)
    return (
      <main className="jr-text-standalone th-text-standalone">
        <h1 className="at-h2">{t.text.title}</h1>
        {content}
        <button type="button" className="at-btn ghost" onClick={onAtrium}>
          {jt.hud.atrium}
        </button>
      </main>
    )
  return (
    <Dialog className="at-center jr-text" kicker={t.hall} title={t.text.title} onClose={journeyFlow.closePanel} closeLabel={t.text.open3d}>
      {content}
    </Dialog>
  )
}

/* --------------------------------------------------------------- overlay */
/** The HTML layer of Part 04, inside the journey overlay (which keeps the input layer and announcements). */
export default function ThemeOverlay({ announce, touch }: { announce: string; touch: boolean }) {
  const t = useT()
  const jt = useJT()
  const lang = useStore((s) => s.lang)
  const prefs = useStore((s) => s.prefs)
  const experience = useJourney((s) => s.experience)
  const place = useJourney((s) => s.place) as ThemePlace
  const panel = useJourney((s) => s.panel)
  const prompt = useJourney((s) => s.prompt)
  const inspecting = useJourney((s) => s.inspecting)
  const caption = useJourney((s) => s.caption)
  const locked = useJourney((s) => s.pointerLocked)
  const artifact = useJourney((s) => s.artifact)
  const discovered = useJourney((s) => s.progress.discovered)
  const toast = useThemes((s) => s.toast)
  if (!isThemePlace(place)) return null
  const w = worldOf(place)
  const free = experience === 'ERA_EXPLORATION'
  const sideOpen = panel === 'artifact' || panel === 'installation' || panel === 'compare'
  const showDialogue = !inspecting && (panel === 'none' || sideOpen)
  const title = placeTitle(t, place)
  const label = place === 'moon' ? t.simulation : place === 'cosmos' ? t.exhibitionScale : place === 'frontier' ? t.noMedical : null
  const backToAtrium = themesFlow.returnToAtrium
  const askContext = { location: jt.askLocation(title), era: null, artifact, discovered, speculative: false, nearby: prompt }

  return (
    <div className="atrium-ui journey-ui th-ui" data-experience={experience ?? 'none'} data-place={place} style={{ '--era': w ? WORLD_COLOR[w] : '#d4b477' } as React.CSSProperties}>
      <header className="corner corner-top at-top jr-top">
        <div className="at-loc jr-where">
          <Emblem withSub={false} />
          <p className="jr-here">
            <span className="jr-here-year">{place === 'hub' ? 'II' : t.hall}</span>
            <span className="jr-here-title">{title}</span>
          </p>
        </div>
        <nav className="controls" aria-label={t.hall}>
          <LanguageSelector />
          <span className="controls-sep" aria-hidden="true" />
          <SoundToggle />
          <button type="button" className="ctl icon-btn" aria-label={jt.pause.personalize} title={jt.pause.personalize} onClick={() => journeyFlow.openPanel('personalize')} aria-haspopup="dialog">
            <AccessibilityIcon />
          </button>
          <button type="button" className="ctl icon-btn" aria-label={jt.pause.title} title={jt.pause.title} aria-haspopup="dialog" onClick={journeyFlow.pause}>
            <PauseIcon />
          </button>
        </nav>
      </header>

      <Badges />

      {label && (panel === 'none' || place === 'moon') && (
        <p className="jr-spec-label th-label" role="note">
          <span aria-hidden="true">◇ </span>
          {label}
        </p>
      )}

      {caption && (
        <p className="jr-caption" aria-hidden="true">
          {caption}
        </p>
      )}

      {toast && (
        <p className="th-toast" role="status">
          <span aria-hidden="true">◆ </span>
          {toast}
        </p>
      )}

      {free && panel === 'none' && locked && <span className="at-crosshair" aria-hidden="true" />}

      {free && panel === 'none' && (
        <>
          {prompt && (
            <button type="button" className="at-prompt" onClick={() => journeyFlow.interact(prompt)}>
              <kbd>{touch ? jt.prompts.tap : jt.prompts.press}</kbd>
              <span>{themePromptLabel(t, jt, lang, prompt, place)}</span>
            </button>
          )}
          <div className="at-actions-hud jr-actions-hud">
            <button type="button" className="at-btn ghost small" onClick={journeyFlow.openAsk}>
              <ChatIcon />
              {jt.hud.ask}
            </button>
            <button type="button" className="at-btn ghost small" onClick={() => journeyFlow.openPanel('nav')} aria-haspopup="dialog">
              <CompassIcon />
              {jt.hud.explore}
            </button>
            {w && place !== 'moon' && (
              <button type="button" className="at-btn ghost small" onClick={() => themesFlow.openActivity(MAIN_ACTIVITY[w], 'experience')}>
                {t.worlds[w].activity.title}
              </button>
            )}
            {place !== 'hub' && (
              <button type="button" className="at-btn ghost small" onClick={() => void themesFlow.travelTo(place === 'moon' ? 'cosmos' : 'hub')}>
                {place === 'moon' ? t.prompts.observatory : t.hud.hall}
              </button>
            )}
            <button type="button" className="at-btn ghost small" onClick={backToAtrium}>
              {jt.hud.atrium}
            </button>
          </div>
          {prefs.accessibleNav && <ThemeNav persistent />}
          {touch && <Joystick />}
        </>
      )}
      {place === 'moon' && free && panel === 'none' && <MissionHud />}

      {showDialogue && <DialoguePanel />}

      {panel === 'artifact' && !inspecting && <ArtifactPanel />}
      {panel === 'installation' && <ThemeInstallationPanel />}
      {panel === 'compare' && !inspecting && <ComparePanel />}
      {panel === 'experience' && <ThemeExperiencePanel />}
      {panel === 'ask' && <AskPanel onClose={journeyFlow.closePanel} context={askContext} scripted={journeyScripted} suggestions={jt.askSuggestions} />}
      {panel === 'nav' && <ThemeNav />}
      {panel === 'pause' && <ThemePause />}
      {panel === 'personalize' && <PersonalizePanel onClose={journeyFlow.closePanel} />}
      {panel === 'text' && <ThemeText onAtrium={backToAtrium} />}
      {inspecting && <InspectorBar />}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
