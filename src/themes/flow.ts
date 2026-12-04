import gsap from 'gsap'
import { audio } from '../audio/AudioController'
import { dialogue, sayAside } from '../atrium/dialogue'
import { nearestAngle, yawToward } from '../controls/firstPerson'
import { atriumRuntime, useAtrium, type NourState } from '../state/atrium'
import { director } from '../state/director'
import { addOnce, journeyRuntime as rt, useJourney, type Place } from '../state/journey'
import { useStore } from '../state/store'
import { veil } from '../transition/veil'
import { journeyFlow, themeHooks } from '../journey/flow'
import { PLACES } from '../journey/places'
import { preloadTheme } from './loaders'
import { MOON_SAMPLES, MOON_STATION } from './places'
import { useThemes } from './state'
import { placeTitle, THEME_UI } from './strings'
import { BADGE_OF, isThemePlace, isWorld, MAIN_ACTIVITY, worldOf, type ThemePlace, type WorldId } from './types'

/**
 * Part 04 — the Hall of Knowledge and the four thematic worlds, on the journey
 * engine (same camera, collisions, input, artifact inspection, NOUR, saved
 * progress). States reuse the journey's:
 *
 *   hub ⇄ ERA_TRANSITION → ERA_LOADING → ERA_ARRIVAL → ERA_EXPLORATION ⇄ panels
 *
 * Every world is entered through a physical portal of the hub and left through
 * its own return portal (or fast travel from the navigation panel).
 */

const J = () => useJourney.getState()
const lang = () => useStore.getState().lang
const T = () => THEME_UI[lang()]
const reduced = () => director.reduced
const nour = (s: NourState, target?: [number, number, number] | null) => useAtrium.getState().setNour(s, target)

/** Soundscape of each place (the journey's era layers). */
const AUDIO: Record<ThemePlace, string> = { hub: 'corridor', nexus: '2026', frontier: '2036', cosmos: '2046', moon: '2046', planet: '2036' }

let travelling = false
let tl: gsap.core.Timeline | null = null
let captionTimer = 0

function announce(text: string) {
  window.dispatchEvent(new CustomEvent('journey:announce', { detail: text }))
}
function describe(text: string) {
  if (useStore.getState().prefs.audioDescriptions) announce(text)
}
function caption(text: string | null, ms = 3200) {
  window.clearTimeout(captionTimer)
  useJourney.setState({ caption: text })
  if (text) {
    announce(text)
    captionTimer = window.setTimeout(() => useJourney.setState({ caption: null }), ms)
  }
}
function releasePointer() {
  window.dispatchEvent(new CustomEvent('atrium:release-pointer'))
}
function waitReady(timeoutMs = 15000) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now()
    const tick = () => {
      if (J().ready || performance.now() - t0 > timeoutMs) resolve()
      else requestAnimationFrame(tick)
    }
    tick()
  })
}
function placePlayer(x: number, z: number, yaw: number, pitch = 0.02) {
  Object.assign(rt.player, { x, z, yaw, pitch, vx: 0, vz: 0 })
}
function materializeNour(fast: boolean) {
  atriumRuntime.platform = 0
  atriumRuntime.materialize = 0
  nour('materializing')
  const r = reduced()
  gsap
    .timeline()
    .to(atriumRuntime, { platform: 1, duration: r ? 0.2 : 0.5, ease: 'power2.out' }, 0)
    .to(atriumRuntime, { materialize: 1, duration: r ? 0.3 : fast ? 0.9 : 1.6, ease: 'power1.inOut', onComplete: () => useAtrium.getState().nour === 'materializing' && nour('greeting') }, r ? 0 : 0.25)
  window.setTimeout(() => useAtrium.getState().nour === 'greeting' && nour('idle'), r ? 800 : 2600)
}
/** Frame an interactable spot with the camera (installation, activity). */
function frameSpot(id: string, pitch = 0.22) {
  const it = rt.interactables.find((i) => i.id === id)
  if (!it) return false
  const yaw = it.viewYaw ?? Math.atan2(rt.cam.x - it.x, rt.cam.z - it.z)
  Object.assign(rt.inspect, { x: it.x, y: it.y, z: it.z, yaw, pitch, dist: it.view ?? 2.4, rotY: 0, rotX: 0, zoom: 1 })
  rt.camMode = 'inspect'
  return true
}
function closeAll() {
  const st = J()
  st.setPanel('none')
  st.setArtifact(null)
  st.setInspecting(false)
  st.setCompare(null)
  st.setActivity(null)
  rt.inspectTarget = null
}
/** Reset the per-world runtime values (rover, terrain, activity visuals). */
function resetWorldRuntime() {
  rt.ground = null
  rt.round = null
  rt.rover = false
  rt.organ = null
  rt.planet = null
  rt.solarPaused = false
  rt.brain = 0
  useThemes.getState().reset()
}

/** Where the visitor stands in the hub when coming back from a world: in front of its portal. */
function hubReturnPose(from: WorldId | null) {
  const sp = PLACES.hub.spawn
  if (!from) return { x: sp.x, z: sp.z, yaw: sp.yaw }
  const it = rt.interactables.find((i) => i.id === `portal:${from}`)
  if (!it) return { x: sp.x, z: sp.z, yaw: sp.yaw }
  const k = 0.68
  const x = it.x * k
  const z = it.z * k
  return { x, z, yaw: yawToward(x, z, 0, 0) }
}

export const themesFlow = {
  /** From the Grand Atrium's second gate: the hub is mounted and compiled behind the veil. */
  start() {
    const st = J()
    closeAll()
    resetWorldRuntime()
    Object.assign(rt, { lights: 1, lift: 0, speed: 0, guiding: false, inputBlocked: true, camMode: 'free' })
    const sp = PLACES.hub.spawn
    placePlayer(sp.x, sp.z, sp.yaw)
    audio.setScene('journey')
    audio.setEra(AUDIO.hub)
    materializeNour(true)
    describe(T().hubArrival)
    void veil.to(0, reduced() ? 0.4 : 0.9)
    journeyFlow.explore()
    st.update(() => ({ last: 'hub' }))
    themesFlow.narrate('hub')
  },

  /** "Continue to the Thematic Worlds" at the end of the Chronos journey. */
  async enterFromJourney() {
    await themesFlow.travelTo('hub')
  },

  /** NOUR's narration for a place (subtitled, may be replayed from the pause menu). */
  narrate(p: ThemePlace) {
    const lines = p === 'hub' ? () => T().hubIntro : p === 'moon' ? () => T().moonNarration : () => T().worlds[p].narration
    dialogue.play(`theme-${p}`, lines, { anims: ['greeting', 'speaking', 'explaining', 'speaking'], after: 'idle' })
    const center = rt.interactables.find((i) => i.id === 'installation')
    if (center && p !== 'hub') window.setTimeout(() => dialogue.id === `theme-${p}` && nour('pointing', [center.x, center.y + 0.6, center.z]), 4200)
  },

  /** Travel between the hub and the worlds: NOUR announces, the portal's light fills the view, the world loads behind it. */
  async travelTo(dest: ThemePlace) {
    const st = J()
    if (travelling || dest === st.place) return
    travelling = true
    try {
      const from = st.place
      void preloadTheme(dest)
      dialogue.stop()
      closeAll()
      releasePointer()
      st.setExperience('ERA_TRANSITION')
      rt.inputBlocked = true
      const t = T()
      const text = dest === 'hub' ? t.travel.toHall : dest === 'moon' ? t.travel.toMoon : from === 'moon' && dest === 'cosmos' ? t.travel.toObservatory : t.travel.toWorld(placeTitle(t, dest))
      caption(text, 3400)
      sayAside(text, 'pointing', 'idle')
      audio.travel()
      const tint = PLACES[dest].tint
      // step into the portal the visitor faces, then the light closes over the view
      if (!reduced() && isThemePlace(from)) {
        const pl = rt.player
        rt.guiding = true
        await new Promise<void>((resolve) => {
          tl?.kill()
          tl = gsap
            .timeline({ onComplete: resolve })
            .to(rt, { speed: 0.8, duration: 0.7, ease: 'power1.in' }, 0)
            .to(director, { warp: 0.35, duration: 0.7, ease: 'power1.in' }, 0)
            .to(pl, { x: pl.x - Math.sin(pl.yaw) * 1.6, z: pl.z - Math.cos(pl.yaw) * 1.6, duration: 0.8, ease: 'power2.in' }, 0)
        })
      }
      await veil.to(1, reduced() ? 0.3 : 0.5, tint)
      rt.guiding = false
      st.setExperience('ERA_LOADING')
      veil.note(t.travel.arriving(placeTitle(t, dest)))
      veil.waiting(true)
      resetWorldRuntime()
      st.setReady(false)
      st.setPlace(dest)
      audio.setScene('journey')
      await waitReady()
      veil.waiting(false)
      veil.note(null)
      themesFlow.arrive(dest, isThemePlace(from) ? worldOf(from) : null)
    } finally {
      travelling = false
    }
  },

  /** The camera settles at the place's safe arrival point while the room lights up. */
  arrive(p: ThemePlace, from: WorldId | null) {
    const st = J()
    const cfg = PLACES[p]
    const w = worldOf(p)
    const first = w ? !st.progress.worlds.includes(p) : false
    st.setExperience('ERA_ARRIVAL')
    st.update((pr) => ({
      last: p,
      worlds: isWorld(p) ? addOnce(pr.worlds, p) : pr.worlds,
      interests: w ? addOnce(pr.interests, w) : pr.interests,
    }))
    audio.setEra(AUDIO[p])
    const r = reduced()
    const pose = p === 'hub' ? hubReturnPose(from) : { x: cfg.spawn.x, z: cfg.spawn.z, yaw: cfg.spawn.yaw }
    placePlayer(pose.x, pose.z + (r ? 0 : 1), pose.yaw, r ? 0.02 : -0.1)
    rt.camMode = 'free'
    rt.guiding = true
    rt.lift = r ? 0 : 0.8
    rt.lights = r ? 1 : 0.3
    materializeNour(!first)
    describe(p === 'hub' ? T().hubArrival : p === 'moon' ? T().moonArrival : T().worlds[p].arrival)
    void veil.to(0, r ? 0.35 : 0.9)
    tl?.kill()
    tl = gsap
      .timeline({
        onComplete: () => {
          journeyFlow.explore()
          const seen = st.progress.completed.includes(`visit:${p}`)
          if (!seen || st.progress.autoNarration) themesFlow.narrate(p)
          st.update((pr) => ({ completed: addOnce(pr.completed, `visit:${p}`) }))
        },
      })
      .to(director, { warp: 0, duration: 0.8 }, 0)
      .to(rt, { speed: 0, duration: 0.6 }, 0)
      .to(rt, { lights: 1, duration: r ? 0.1 : 1.6, ease: 'sine.inOut' }, 0)
      .to(rt, { lift: 0, duration: r ? 0.1 : 1.4, ease: 'power2.out' }, 0)
      .to(rt.player, { z: pose.z, pitch: 0.02, duration: r ? 0.1 : 1.4, ease: 'power2.out' }, 0)
  },

  /** Interactables of Part 04 (returns false to let the journey handle the rest). */
  interact(id: string): boolean {
    const st = J()
    const p = st.place
    if (!isThemePlace(p)) return false
    if (id.startsWith('portal:')) {
      const w = id.slice(7)
      if (isWorld(w)) void themesFlow.travelTo(w)
      return true
    }
    if (id === 'hub') return void themesFlow.travelTo('hub'), true
    if (id === 'gateway') return void themesFlow.travelTo('moon'), true
    if (id === 'observatory') return void themesFlow.travelTo('cosmos'), true
    if (id === 'installation') return themesFlow.openInstallation(), true
    if (id === 'experience' && isWorld(p)) return themesFlow.openActivity(MAIN_ACTIVITY[p], 'experience'), true
    if (id === 'experience2' && p === 'nexus') return themesFlow.openActivity('nexus-trust', 'experience2'), true
    if (id === 'secondary' && p === 'frontier') return journeyFlow.openCompare('cmp-medicine'), true
    if (id.startsWith('organ:')) {
      rt.organ = id.slice(6)
      themesFlow.openActivity('frontier-body', 'experience')
      return true
    }
    if (id.startsWith('planet:')) {
      themesFlow.selectBody(id.slice(7))
      themesFlow.openInstallation()
      return true
    }
    if (id === 'rover') return themesFlow.drive(!rt.rover), true
    if (id.startsWith('sample:')) return themesFlow.collect(id.slice(7)), true
    if (id === 'habitat') return themesFlow.atStation(), true
    return false
  },

  openInstallation() {
    const st = J()
    const p = st.place
    if (!isWorld(p)) return
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    st.setPanel('installation')
    st.setExperience('NOUR_DIALOGUE')
    const e = T().worlds[p].installation
    describe(`${e.title}. ${e.body}`)
    const c = rt.interactables.find((i) => i.id === 'installation')
    if (c) nour('pointing', [c.x, c.y + 0.5, c.z])
    if (p === 'cosmos' || p === 'frontier' || p === 'planet' || p === 'nexus') frameSpot('installation', p === 'cosmos' ? 0.5 : 0.25)
  },

  /** An activity panel, with the camera framing its station. */
  openActivity(id: string, host: string) {
    const st = J()
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    st.setArtifact(null)
    st.setActivity(id)
    st.setPanel('experience')
    st.setExperience('INTERACTIVE_EXPERIENCE')
    if (frameSpot(host, 0.42) && window.innerWidth > 760) {
      // keep the station clear of the side panel: aim a little beside it
      const i = rt.inspect
      const side = lang() === 'ar' ? -0.8 : 0.8
      i.x += Math.cos(i.yaw) * side * (i.dist / 3)
      i.z -= Math.sin(i.yaw) * side * (i.dist / 3)
    }
    const p = st.place
    if (isWorld(p) && id === MAIN_ACTIVITY[p]) sayAside(T().worlds[p].activity.intro, 'explaining', 'idle')
  },

  /** An activity reached its goal: progress, and the world's badge for its main activity. */
  complete(id: string) {
    journeyFlow.completeExperience(id)
    const w = (Object.keys(MAIN_ACTIVITY) as WorldId[]).find((k) => MAIN_ACTIVITY[k] === id)
    if (!w) return
    const badge = BADGE_OF[w]
    if (J().progress.badges.includes(badge)) return
    J().update((pr) => ({ badges: addOnce(pr.badges, badge) }))
    const name = T().badges[badge].name
    useThemes.getState().setToast(T().unlocked(name))
    announce(T().unlocked(name))
    audio.gate()
    window.dispatchEvent(new CustomEvent('museum2046:badge', { detail: { badge, world: w } }))
    window.setTimeout(() => useThemes.getState().toast === T().unlocked(name) && useThemes.getState().setToast(null), 5200)
  },

  /** Solar system: select a body (null clears). */
  selectBody(b: string | null) {
    rt.planet = b
    useThemes.getState().setBody(b)
    if (b) describe(T().solar.bodies[b]?.fact ?? '')
  },
  togglePause() {
    rt.solarPaused = !rt.solarPaused
    useThemes.getState().setPaused(rt.solarPaused)
  },

  /* ------------------------------------------------ the lunar mission */
  /** Get in (or out of) the rover: a third-person view behind the vehicle. */
  drive(on: boolean) {
    const st = J()
    if (st.place !== 'moon') return
    if (on && !rt.rover) {
      const r = rt.interactables.find((i) => i.id === 'rover')
      if (r) placePlayer(r.x, r.z, rt.player.yaw)
    }
    rt.rover = on
    useThemes.getState().setMission({ driving: on })
    caption(on ? T().rover.controls : null, 5200)
  },

  collect(id: string) {
    const m = useThemes.getState().mission
    if (m.samples.includes(id)) return
    const samples = [...m.samples, id]
    useThemes.getState().setMission({ samples })
    audio.select()
    caption(`${T().rover.collected} ${T().rover.found(samples.length)}`, 3000)
    rt.interactables = rt.interactables.filter((i) => i.id !== `sample:${id}`)
    if (samples.length === MOON_SAMPLES.length) window.setTimeout(() => caption(T().rover.back, 4200), 1600)
  },

  atStation() {
    const m = useThemes.getState().mission
    if (m.samples.length < MOON_SAMPLES.length || m.done) {
      caption(m.done ? T().rover.done : T().rover.lead, 4200)
      return
    }
    useThemes.getState().setMission({ done: true })
    themesFlow.drive(false)
    sayAside(T().rover.done, 'greeting', 'idle')
    themesFlow.complete('cosmos-rover')
  },

  /** The guided alternative: the rover drives itself from site to site and back. */
  guidedMission() {
    const st = J()
    if (st.place !== 'moon' || useThemes.getState().mission.done) return
    closeAll()
    dialogue.stop()
    themesFlow.drive(true)
    useThemes.getState().setMission({ guided: true })
    rt.guiding = true
    rt.inputBlocked = true
    const pl = rt.player
    const left = MOON_SAMPLES.filter((s) => !useThemes.getState().mission.samples.includes(s.id))
    const stops = [...left.map((s) => ({ x: s.x, z: s.z + 2.2, id: s.id })), { x: MOON_STATION.x + 1.5, z: MOON_STATION.z - 4, id: '' }]
    tl?.kill()
    tl = gsap.timeline({
      onComplete: () => {
        rt.guiding = false
        rt.inputBlocked = false
        themesFlow.atStation()
      },
    })
    let px = pl.x
    let pz = pl.z
    for (const s of stops) {
      const dist = Math.hypot(s.x - px, s.z - pz)
      const yaw = yawToward(px, pz, s.x, s.z)
      tl.to(pl, { yaw: () => nearestAngle(pl.yaw, yaw), duration: reduced() ? 0.05 : 0.6, ease: 'sine.inOut' })
      tl.to(pl, { x: s.x, z: s.z, duration: reduced() ? 0.1 : Math.min(6, dist / 4.5), ease: 'sine.inOut' })
      if (s.id) tl.add(() => themesFlow.collect(s.id)).to({}, { duration: reduced() ? 0.1 : 0.9 })
      px = s.x
      pz = s.z
    }
  },

  /** Back to the Grand Atrium (in front of Gate II). */
  returnToAtrium() {
    void journeyFlow.returnToAtrium()
  },

  teardown() {
    tl?.kill()
    window.clearTimeout(captionTimer)
    resetWorldRuntime()
  },
}

themeHooks.interact = (id) => themesFlow.interact(id)
themeHooks.narrate = (p: Place) => {
  if (isThemePlace(p)) themesFlow.narrate(p)
}
