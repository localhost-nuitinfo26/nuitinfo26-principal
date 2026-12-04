import gsap from 'gsap'
import * as THREE from 'three'
import { audio } from '../audio/AudioController'
import { dialogue, sayAside } from '../atrium/dialogue'
import { nearestAngle, yawToward } from '../controls/firstPerson'
import { atriumRuntime, useAtrium, type NourState } from '../state/atrium'
import { director } from '../state/director'
import { addOnce, journeyRuntime as rt, useJourney, type JourneyPanel, type Place } from '../state/journey'
import { useStore } from '../state/store'
import { veil } from '../transition/veil'
import { artifactById, comparisonById, ERAS, isEra } from './content'
import { JOURNEY_UI } from './content/strings'
import { ERA_IDS, type EraId, type Priority } from './content/types'
import { preloadEra } from './eraLoaders'
import { MARKERS, PLACES, THRESHOLD_Z } from './places'
import { stationObjects } from './scenes/kit'
import { isThemePlace } from '../themes/types'

/** Part 04 extends the journey engine for its own places (registered by src/themes/flow.ts). */
export const themeHooks: { interact?: (id: string) => boolean; narrate?: (p: Place) => void } = {}

/**
 * The Chronos journey as explicit state transitions (useJourney.experience):
 *
 *   CORRIDOR ⇄ ERA_TRANSITION → ERA_LOADING → ERA_ARRIVAL → ERA_EXPLORATION
 *   ERA_EXPLORATION ⇄ ARTIFACT_INSPECTION | NOUR_DIALOGUE | INTERACTIVE_EXPERIENCE
 *   2046 → NOUR_DIALOGUE (finale) → JOURNEY_COMPLETED
 *
 * Only one of them is active at a time; travel is refused while another
 * transition runs, so camera modes and panels never conflict.
 */

const J = () => useJourney.getState()
const lang = () => useStore.getState().lang
const T = () => JOURNEY_UI[lang()]
const reduced = () => director.reduced
const nour = (s: NourState, target?: [number, number, number] | null) => useAtrium.getState().setNour(s, target)

let tl: gsap.core.Timeline | gsap.core.Tween | null = null
let travelling = false
let captionTimer = 0

type Announcer = (text: string) => void
let announcer: Announcer = () => {}
export function setJourneyAnnouncer(fn: Announcer) {
  announcer = fn
}
function describe(text: string) {
  if (useStore.getState().prefs.audioDescriptions) announcer(text)
}

/** Host callback for "Continue to the Thematic Worlds" (Part 04 is not built yet). */
let thematicHandler: (() => void) | undefined
export function onThematicWorlds(fn: (() => void) | undefined) {
  thematicHandler = fn
}

function caption(text: string | null, ms = 3200) {
  window.clearTimeout(captionTimer)
  useJourney.setState({ caption: text })
  if (text) {
    announcer(text)
    captionTimer = window.setTimeout(() => useJourney.setState({ caption: null }), ms)
  }
}

function releasePointer() {
  window.dispatchEvent(new CustomEvent('atrium:release-pointer'))
}

function waitReady(timeoutMs = 12000) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now()
    const tick = () => {
      if (J().ready || performance.now() - t0 > timeoutMs) resolve()
      else requestAnimationFrame(tick)
    }
    tick()
  })
}

const play = (t: gsap.core.Timeline) =>
  new Promise<void>((resolve) => {
    tl?.kill()
    tl = t
    t.eventCallback('onComplete', () => resolve())
  })

export const nextEra = (id: EraId): EraId | null => ERA_IDS[ERA_IDS.indexOf(id) + 1] ?? null

/** NOUR appears on her platform (the platform ignites first). */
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

function placePlayer(x: number, z: number, yaw: number, pitch = 0.02) {
  Object.assign(rt.player, { x, z, yaw, pitch, vx: 0, vz: 0 })
}

/** Frame an interactable spot with the camera (installation, experience, finale). */
function frameSpot(id: string, pitch = 0.22) {
  const it = rt.interactables.find((i) => i.id === id)
  if (!it) return false
  const f = it.frame ?? it
  const yaw = it.frameYaw ?? Math.atan2(rt.cam.x - f.x, rt.cam.z - f.z)
  Object.assign(rt.inspect, { x: f.x, y: f.y, z: f.z, yaw, pitch: it.framePitch ?? pitch, dist: it.view ?? 2.4, rotY: 0, rotX: 0, zoom: 1 })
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

export const journeyFlow = {
  /**
   * Called once the corridor is rendered behind the veil (from the Grand Atrium's
   * first gate, or on re-entry). First visit: NOUR welcomes the visitor and the
   * journey begins with 2006. Returning visitors may resume or restart.
   */
  start() {
    const st = J()
    closeAll()
    st.setPlace('corridor')
    Object.assign(rt, { lights: 1, ringSpin: 0, fragments: 0.25, lift: 0, speed: 0, litMarker: null, guiding: false, inputBlocked: true, camMode: 'free' })
    rt.branches = st.progress.thresholdSeen ? 0.35 : 0.08
    rt.tree = new Set(st.progress.priorities)
    const sp = PLACES.corridor.spawn
    placePlayer(sp.x, sp.z, sp.yaw)
    st.setExperience('CORRIDOR')
    audio.setScene('journey')
    audio.setEra('corridor')
    materializeNour(true)
    describe(T().descriptions.corridor)
    void veil.to(0, reduced() ? 0.4 : 0.9)
    const p = st.progress
    const resume = p.visited.length > 0 && !p.finished ? (isEra(p.last) ? p.last : p.visited[p.visited.length - 1]) : null
    if (!resume && !p.finished) {
      // first visit: the chronological sequence begins
      dialogue.play('corridor-welcome', () => [T().corridorWelcome[0]], {
        anims: ['greeting'],
        after: 'idle',
        onDone: () => void journeyFlow.travelTo('2006'),
      })
      return
    }
    journeyFlow.explore()
    useJourney.setState({ resume })
    dialogue.play('corridor-resume', () => (resume ? [T().corridorResume(resume)] : T().corridorWelcome), { anims: ['greeting', 'pointing'], after: 'idle' })
  },

  /** Free exploration of the current place. */
  explore() {
    const st = J()
    closeAll()
    st.setExperience(st.place === 'corridor' ? 'CORRIDOR' : st.progress.finished && st.place === '2046' && st.experience === 'JOURNEY_COMPLETED' ? 'JOURNEY_COMPLETED' : 'ERA_EXPLORATION')
    rt.camMode = 'free'
    rt.guiding = false
    rt.inputBlocked = false
  },

  /**
   * Time travel (8 steps, ≈2–4 s of motion): NOUR announces the destination →
   * the year lights up → the rings turn → the camera moves along the corridor →
   * fragments of history drift past → the destination comes into view → the
   * environment becomes the era → the camera settles at a safe spawn point.
   * Reduced motion: a direct cross-fade.
   */
  async travelTo(dest: Place) {
    const st = J()
    if (travelling || (dest === st.place && dest !== 'corridor')) return
    if (dest === 'corridor' && st.place === 'corridor') return
    travelling = true
    try {
      dialogue.stop()
      closeAll()
      releasePointer()
      useJourney.setState({ resume: null })
      st.setExperience('ERA_TRANSITION')
      rt.inputBlocked = true
      const from = st.place
      if (isEra(dest)) void preloadEra(dest)
      const era = isEra(dest) ? ERAS[dest] : null
      // 1. NOUR announces the destination
      const text = era ? T().travel.destination(dest, era.text[lang()].title) : T().travel.corridor
      caption(text, 3600)
      sayAside(text, 'pointing', 'idle')
      audio.travel()

      if (from !== 'corridor') {
        // out of the era, back into the corridor in front of its marker
        await veil.to(1, reduced() ? 0.3 : 0.45, PLACES[from].tint)
        const m = isEra(from) ? MARKERS[from] : { z: 3.4, side: 1 as const }
        const dir = era && MARKERS[era.id].z < m.z ? -1 : 1
        placePlayer(m.side * 0.6, m.z, dest === 'corridor' ? yawToward(m.side * 0.6, m.z, 0, m.z + 4) : dir < 0 ? 0 : Math.PI)
        st.setReady(false)
        st.setPlace('corridor')
        audio.setEra('corridor')
        await waitReady()
        if (dest === 'corridor') {
          materializeNour(true)
          await veil.to(0, reduced() ? 0.35 : 0.7)
          journeyFlow.explore()
          return
        }
        if (!reduced()) await veil.to(0, 0.4)
      }
      if (!era) return

      const crossing = !st.progress.thresholdSeen && era.kind === 'speculative'
      if (reduced()) {
        if (crossing) await journeyFlow.threshold(true)
        await veil.to(1, 0.3, PLACES[era.id].tint)
      } else {
        await corridorGlide(era.id, crossing)
      }

      // 7. the environment transitions into the selected era
      st.setExperience('ERA_LOADING')
      veil.note(T().travel.arriving(era.id))
      veil.waiting(true)
      st.setReady(false)
      st.setPlace(era.id)
      await waitReady()
      veil.waiting(false)
      veil.note(null)
      journeyFlow.arrive(era.id)
    } finally {
      travelling = false
    }
  },

  /** The narrative threshold between documented history and imagined futures. */
  threshold(fade: boolean) {
    return new Promise<void>((resolve) => {
      const st = J()
      st.setExperience('NOUR_DIALOGUE')
      if (fade) {
        placePlayer(0, THRESHOLD_Z + 3, 0)
        void veil.to(0, 0.3)
      }
      gsap.to(rt, { branches: 1, ringSpin: 0.15, duration: reduced() ? 0.2 : 1.2 })
      st.setBanner('speculative')
      dialogue.play('threshold', () => T().threshold, {
        anims: ['speaking', 'explaining', 'explaining', 'speaking'],
        after: 'idle',
        onDone: () => {
          st.update(() => ({ thresholdSeen: true }))
          st.setExperience('ERA_TRANSITION')
          resolve()
        },
      })
    })
  },

  /** 8. The camera settles at the era's safe spawn point while the room lights up. */
  arrive(era: EraId) {
    const st = J()
    const cfg = PLACES[era]
    const first = !st.progress.visited.includes(era)
    st.setExperience('ERA_ARRIVAL')
    st.update((p) => ({ visited: addOnce(p.visited, era), last: era }))
    audio.setEra(era)
    const r = reduced()
    placePlayer(cfg.spawn.x, cfg.spawn.z + (r ? 0 : 1.2), cfg.spawn.yaw, r ? 0.02 : -0.12)
    rt.camMode = 'free'
    rt.guiding = true
    rt.lift = r ? 0 : 0.9
    rt.lights = r ? 1 : 0.3
    materializeNour(!first)
    describe(ERAS[era].text[lang()].arrival)
    void veil.to(0, r ? 0.35 : 0.9)
    const settle = gsap
      .timeline()
      .to(director, { warp: 0, duration: 0.8 }, 0)
      .to(rt, { ringSpin: 0, fragments: 0.25, speed: 0, duration: 0.6 }, 0)
      .to(rt, { lights: 1, duration: r ? 0.1 : 1.6, ease: 'sine.inOut' }, 0)
      .to(rt, { lift: 0, duration: r ? 0.1 : 1.5, ease: 'power2.out' }, 0)
      .to(rt.player, { z: cfg.spawn.z, pitch: 0.02, duration: r ? 0.1 : 1.5, ease: 'power2.out' }, 0)
    void play(settle).then(() => {
      rt.litMarker = null
      journeyFlow.explore()
      const n = nextEra(era)
      if (n) window.setTimeout(() => void preloadEra(n), 1500)
      if (first || st.progress.autoNarration) journeyFlow.narrate(era)
    })
  },

  /** NOUR's arrival narration (optional: replay, pause, skip, or turn off). */
  narrate(era: EraId) {
    const center = rt.interactables.find((i) => i.id === 'installation')
    const target: [number, number, number] | null = center ? [center.x, center.y + 0.6, center.z] : null
    dialogue.play(`arrive-${era}`, () => ERAS[era].text[lang()].narration, {
      anims: ['greeting', 'speaking', 'explaining', 'pointing', 'speaking'],
      after: 'idle',
    })
    if (target) window.setTimeout(() => dialogue.id === `arrive-${era}` && nour('pointing', target), 5000)
  },

  /** Activate something in the place (keyboard, prompt, 3D click, guided navigation). */
  interact(id: string) {
    const st = J()
    const exp = st.experience
    if (exp !== 'ERA_EXPLORATION' && exp !== 'CORRIDOR' && exp !== 'JOURNEY_COMPLETED') return
    if (st.panel !== 'none') return
    audio.select()
    if (isThemePlace(st.place) && themeHooks.interact?.(id)) return
    if (id === 'nour') return journeyFlow.openAsk()
    if (id === 'installation') return journeyFlow.openPanel('installation')
    if (id === 'experience' && isEra(st.place)) return journeyFlow.openExperience(ERAS[st.place].experience)
    if (id.startsWith('artifact:')) return journeyFlow.openArtifact(id.slice(9))
    if (id.startsWith('marker:')) return void journeyFlow.travelTo(id.slice(7) as EraId)
    if (id === 'door') return void journeyFlow.travelTo('corridor')
    if (id === 'next' && isEra(st.place)) {
      const n = nextEra(st.place)
      return n ? void journeyFlow.travelTo(n) : journeyFlow.finale()
    }
    if (id === 'atrium') return void journeyFlow.returnToAtrium()
    if (id.startsWith('demo:')) return journeyFlow.demo(id.slice(5))
  },

  /** A hands-on exhibit: starts its animation in the scene and NOUR explains it. */
  demo(name: string) {
    rt.demos[name] = performance.now() / 1000
    const line = (T().scene.demos as Record<string, string>)[name]
    if (line) {
      sayAside(line, 'explaining', 'idle')
      announcer(line)
    }
  },

  openPanel(p: JourneyPanel) {
    const st = J()
    releasePointer()
    rt.inputBlocked = true
    st.setPanel(p)
    if (p === 'installation' && isEra(st.place)) {
      const e = ERAS[st.place].text[lang()]
      describe(`${e.installation.title}. ${e.installation.body}`)
      const c = rt.interactables.find((i) => i.id === 'installation')
      if (c) nour('pointing', [c.x, c.y + 0.5, c.z])
    }
  },

  openArtifact(id: string) {
    const a = artifactById(id)
    if (!a) return
    const st = J()
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    st.setArtifact(id)
    st.setPanel('artifact')
    st.setExperience('ARTIFACT_INSPECTION')
    st.update((p) => ({ discovered: addOnce(p.discovered, id) }))
    const it = rt.interactables.find((i) => i.id === `artifact:${id}`)
    nour('explaining', it ? [it.x, it.y, it.z] : null)
    window.setTimeout(() => useAtrium.getState().nour === 'explaining' && !useAtrium.getState().dialogue && nour('idle'), 2500)
    describe(a.text[lang()].access)
  },

  /** NOUR reads the artifact's narration aloud (subtitled). */
  listen(id: string) {
    const a = artifactById(id)
    if (!a) return
    dialogue.play(`artifact-${id}`, () => [artifactById(id)!.text[lang()].narration], { anims: ['explaining'], after: 'idle' })
  },

  stopListening() {
    dialogue.stop()
  },

  /** From a list (installation panel, navigation): walk to the artifact, then open it. */
  openArtifactFromList(id: string) {
    const st = J()
    if (rt.interactables.some((i) => i.id === `artifact:${id}`) && st.experience !== 'ARTIFACT_INSPECTION') {
      if (st.experience === 'NOUR_DIALOGUE' || st.experience === 'INTERACTIVE_EXPERIENCE') journeyFlow.explore()
      journeyFlow.guideTo(`artifact:${id}`)
    } else journeyFlow.openArtifact(id)
  },

  /** Leave the final panel to look around 2046 again (the journey stays completed). */
  closeFinal() {
    const st = J()
    st.setPanel('none')
    st.setExperience('JOURNEY_COMPLETED')
    rt.camMode = 'free'
    rt.inputBlocked = false
  },

  /** 360° inspection of a station's model (an artifact, or one side of a comparison). */
  inspect(id: string) {
    const o = stationObjects.get(id)
    if (!o) return
    const st = J()
    const p = o.pivot.getWorldPosition(new THREE.Vector3())
    const yaw = Math.atan2(rt.cam.x - p.x, rt.cam.z - p.z)
    Object.assign(rt.inspect, { x: p.x, y: p.y, z: p.z, yaw, pitch: 0.16, dist: Math.max(0.5, o.radius * 2.7), rotY: 0, rotX: 0, zoom: 1 })
    rt.inspectTarget = id
    rt.camMode = 'inspect'
    st.setInspecting(true)
    st.setExperience('ARTIFACT_INSPECTION')
    const a = artifactById(id)
    if (a) describe(a.text[lang()].access)
  },

  endInspect() {
    const st = J()
    st.setInspecting(false)
    rt.inspectTarget = null
    if (st.panel === 'compare') journeyFlow.frameCompare()
    else rt.camMode = 'free'
  },

  /** Then versus now: both objects on a lit platform in front of the visitor. */
  openCompare(id: string) {
    const c = comparisonById(id)
    if (!c) return
    const st = J()
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    // an open spot of the room, kept clear of furniture (in the corridor: in front of the visitor)
    const cfg = PLACES[st.place]
    if (st.place !== 'corridor') rt.compareAt = cfg.compare ?? { x: cfg.spawn.x, z: cfg.spawn.z - 2, yaw: cfg.spawn.yaw }
    else {
      const pl = rt.player
      rt.compareAt = { x: pl.x - Math.sin(pl.yaw) * 2.3, z: pl.z - Math.cos(pl.yaw) * 2.3, yaw: pl.yaw }
    }
    st.setInspecting(false)
    st.setArtifact(null)
    st.setCompare(id)
    st.setPanel('compare')
    st.setExperience('ARTIFACT_INSPECTION')
    window.setTimeout(() => journeyFlow.frameCompare(), 60)
  },

  frameCompare() {
    const c = rt.compareAt
    // aim beside the stage so both objects stay clear of the side panel (bottom sheet on phones)
    const narrow = window.innerWidth <= 760
    const side = narrow ? 0 : useStore.getState().lang === 'ar' ? -0.95 : 0.95
    const x = c.x + Math.cos(c.yaw) * side
    const z = c.z - Math.sin(c.yaw) * side
    Object.assign(rt.inspect, { x, y: narrow ? 0.75 : 1.05, z, yaw: c.yaw, pitch: 0.2, dist: narrow ? 3.9 : 3.3, rotY: 0, rotX: 0, zoom: 1 })
    rt.camMode = 'inspect'
  },

  openExperience(id: string) {
    const st = J()
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    st.setArtifact(null)
    st.setActivity(id)
    st.setPanel('experience')
    st.setExperience('INTERACTIVE_EXPERIENCE')
    const host = rt.interactables.some((i) => i.id === 'experience') ? 'experience' : 'installation'
    frameSpot(host)
    if (isEra(st.place)) sayAside(ERAS[st.place].text[lang()].experience.intro, 'explaining', 'idle')
  },

  completeExperience(id: string) {
    J().update((p) => ({ completed: addOnce(p.completed, id) }))
  },

  /** Future Priorities (2046): stored in the journey state, lit on the Tree of Humanity. */
  savePriorities(list: Priority[]) {
    J().update(() => ({ priorities: list }))
    rt.tree = new Set(list)
    journeyFlow.completeExperience('2046-priorities')
    window.dispatchEvent(new CustomEvent('museum2046:priorities', { detail: { priorities: list } }))
    if (J().place === '2046' && list.length) journeyFlow.treeCinematic()
  },

  /**
   * The Tree of Humanity answers the visitor's priorities: energy runs from the
   * roots up the trunk into the chosen branches, knowledge particles rise and
   * NOUR concludes. Skippable (NOUR's Skip button); instant with reduced motion.
   */
  treeCinematic() {
    const st = J()
    const tree = rt.interactables.find((i) => i.id === 'installation')
    closeAll()
    releasePointer()
    rt.inputBlocked = true
    st.setExperience('NOUR_DIALOGUE')
    if (tree) {
      Object.assign(rt.inspect, { x: tree.x, y: 6.2, z: tree.z, yaw: Math.atan2(rt.cam.x - tree.x, rt.cam.z - tree.z), pitch: 0.12, dist: (tree.view ?? 14) + 4, rotY: 0, rotX: 0, zoom: 1 })
      rt.camMode = 'inspect'
    }
    rt.treeFlow = 0
    tl?.kill()
    tl = gsap.timeline().to(rt, { treeFlow: 1, duration: reduced() ? 0.01 : 6.5, ease: 'power1.inOut' })
    audio.materialize()
    const end = () => {
      tl?.progress(1)
      rt.treeFlow = 1
      journeyFlow.explore()
    }
    dialogue.play('treeLit', () => T().scene.treeLit, { anims: ['explaining', 'speaking', 'greeting'], after: 'idle', onDone: end })
  },

  openAsk() {
    const st = J()
    releasePointer()
    dialogue.stop()
    rt.inputBlocked = true
    st.setPanel('ask')
    st.setExperience('NOUR_DIALOGUE')
    nour('listening')
  },

  /** Close the open panel (or inspection) and return to exploring. */
  closePanel() {
    const st = J()
    if (st.inspecting) {
      journeyFlow.endInspect()
      return
    }
    if (st.panel === 'final' || st.panel === 'thematic') return
    const wasCompleted = st.experience === 'JOURNEY_COMPLETED'
    journeyFlow.explore()
    if (wasCompleted) st.setExperience('JOURNEY_COMPLETED')
    if (useAtrium.getState().nour !== 'speaking') nour('idle')
  },

  /** Accessible navigation: glide (or fade) to a destination, then open it. */
  guideTo(id: string) {
    const st = J()
    if (st.experience !== 'ERA_EXPLORATION' && st.experience !== 'CORRIDOR' && st.experience !== 'JOURNEY_COMPLETED') return
    const it = rt.interactables.find((i) => i.id === id)
    if (!it) return
    closeAll()
    dialogue.stop()
    rt.inputBlocked = true
    rt.guiding = true
    const sp = PLACES[st.place].spawn
    const pl = rt.player
    // stand in front of it, on the side the visitor arrives from
    let dx = (id.startsWith('marker:') ? 0 : sp.x) - it.x
    let dz = (id.startsWith('marker:') ? it.z : sp.z) - it.z
    if (id.startsWith('marker:')) dx = -Math.sign(it.x) || 1
    const len = Math.hypot(dx, dz) || 1
    dx /= len
    dz /= len
    const standD = Math.min(it.range * 0.6, 1.8)
    const x = it.x + dx * standD
    const z = it.z + dz * standD
    const yaw = yawToward(x, z, it.x, it.z)
    const done = () => {
      rt.guiding = false
      rt.inputBlocked = false
      journeyFlow.interact(id)
    }
    if (reduced()) {
      void veil.to(1, 0.2).then(() => {
        placePlayer(x, z, yaw)
        void veil.to(0, 0.3)
        done()
      })
      return
    }
    const dur = Math.min(4, 0.9 + Math.hypot(x - pl.x, z - pl.z) / 3)
    tl?.kill()
    tl = gsap
      .timeline({ onComplete: done })
      .to(pl, { x, z, duration: dur, ease: 'sine.inOut' }, 0)
      .to(pl, { yaw: nearestAngle(pl.yaw, yaw), pitch: -0.05, duration: Math.min(dur, 1.4), ease: 'sine.inOut' }, 0)
  },

  resetPosition() {
    tl?.kill()
    rt.guiding = false
    const sp = PLACES[J().place].spawn
    placePlayer(sp.x, sp.z, sp.yaw)
  },

  pause() {
    const st = J()
    if (st.experience === 'ERA_TRANSITION' || st.experience === 'ERA_LOADING' || st.experience === 'ERA_ARRIVAL') return
    dialogue.pause()
    releasePointer()
    rt.inputBlocked = true
    st.setPanel('pause')
  },

  resume() {
    const st = J()
    st.setPanel('none')
    dialogue.resume()
    if (st.experience === 'ERA_EXPLORATION' || st.experience === 'CORRIDOR' || st.experience === 'JOURNEY_COMPLETED') rt.inputBlocked = false
  },

  replayNarration() {
    const st = J()
    st.setPanel('none')
    if (isThemePlace(st.place)) themeHooks.narrate?.(st.place)
    else if (isEra(st.place)) journeyFlow.narrate(st.place)
    else dialogue.play('corridor-welcome', () => T().corridorWelcome, { anims: ['greeting', 'pointing'], after: 'idle' })
    rt.inputBlocked = false
  },

  /** Clear local progress and begin again from 2006. */
  restart() {
    J().restart()
    rt.tree = new Set()
    rt.treeFlow = 0
    rt.branches = 0.08
    useJourney.setState({ resume: null })
    closeAll()
    void journeyFlow.travelTo('2006')
  },

  /** The final scene before the Tree of Humanity. */
  finale() {
    const st = J()
    if (st.place !== '2046') {
      void journeyFlow.travelTo('2046')
      return
    }
    closeAll()
    dialogue.stop()
    releasePointer()
    st.setExperience('NOUR_DIALOGUE')
    rt.inputBlocked = true
    const tree = rt.interactables.find((i) => i.id === 'installation')
    const finish = () => {
      dialogue.play('finale', () => T().finale, {
        anims: ['speaking', 'explaining', 'speaking', 'explaining', 'greeting'],
        after: 'idle',
        onDone: () => {
          st.update(() => ({ finished: true }))
          st.setExperience('JOURNEY_COMPLETED')
          st.setPanel('final')
        },
      })
    }
    if (!tree) return finish()
    const x = tree.x
    const z = tree.z + (tree.view ?? 5.2)
    rt.guiding = true
    rt.camMode = 'free'
    const pl = rt.player
    tl?.kill()
    tl = gsap
      .timeline({
        onComplete: () => {
          rt.guiding = false
          finish()
        },
      })
      .to(pl, { x, z, duration: reduced() ? 0.1 : 2.2, ease: 'sine.inOut' }, 0)
      .to(pl, { yaw: nearestAngle(pl.yaw, 0), pitch: 0.28, duration: reduced() ? 0.1 : 2.2, ease: 'sine.inOut' }, 0)
    nour('pointing', [tree.x, 4, tree.z])
  },

  /** Back to the Grand Atrium, in front of the first gate. */
  async returnToAtrium() {
    const { exitJourneyToAtrium } = await import('../transition/SceneTransitionManager')
    await exitJourneyToAtrium()
  },

  /** Gate II from the end of the Chronos journey (kept for the text version and host hooks). */
  continueThematic() {
    window.dispatchEvent(new CustomEvent('museum2046:thematic-worlds', { detail: { priorities: J().progress.priorities } }))
    thematicHandler?.()
    J().setPanel('none')
    void import('../themes/flow').then((m) => m.themesFlow.enterFromJourney())
  },

  teardown() {
    tl?.kill()
    window.clearTimeout(captionTimer)
    dialogue.stop()
    closeAll()
    const st = J()
    st.setExperience(null)
    st.setPrompt(null)
    st.setBanner(null)
    st.setReady(false)
    useJourney.setState({ caption: null, resume: null })
    Object.assign(rt, { guiding: false, inputBlocked: true, camMode: 'still', ringSpin: 0, fragments: 0.25, lift: 0, speed: 0, litMarker: null, highlight: null })
    rt.interactables = []
    rt.boxes = []
    rt.circles = []
    director.warp = 0
    veil.note(null)
  },
}

/** Steps 2–6 and the move into the marker: the camera travels along the corridor. */
async function corridorGlide(dest: EraId, crossing: boolean) {
  const m = MARKERS[dest]
  const pl = rt.player
  const dir = m.z < pl.z ? -1 : 1
  const faceDir = dir < 0 ? 0 : Math.PI
  rt.litMarker = dest
  rt.guiding = true
  rt.camMode = 'free'
  // 2–3. the year lights up, the rings begin to turn, fragments gather
  const rise = gsap.timeline()
  rise.to(rt, { ringSpin: 1, fragments: 1, duration: 0.6, ease: 'power1.in' }, 0)
  rise.to(director, { warp: 0.45, duration: 0.8, ease: 'power1.in' }, 0.2)
  rise.to(pl, { x: 0, yaw: nearestAngle(pl.yaw, faceDir), pitch: 0, duration: 0.55, ease: 'sine.inOut' }, 0)
  await play(rise)

  const stopAt = (z: number) => {
    const dist = Math.abs(z - pl.z)
    const dur = Math.min(2.2, Math.max(0.6, 0.5 + dist / 26))
    return gsap
      .timeline()
      .to(rt, { speed: 1, duration: dur * 0.35, ease: 'power1.in' }, 0)
      .to(pl, { z, duration: dur, ease: 'power2.inOut' }, 0)
      .to(rt, { speed: 0.2, duration: dur * 0.4, ease: 'power1.out' }, dur * 0.6)
  }
  // 4–5. through the corridor (pausing at the threshold the first time)
  if (crossing && pl.z > THRESHOLD_Z + 3) {
    await play(stopAt(THRESHOLD_Z + 3))
    await play(gsap.timeline().to(director, { warp: 0, duration: 0.4 }).to(rt, { speed: 0, ringSpin: 0.2, duration: 0.4 }, 0))
    await journeyFlow.threshold(false)
    await play(gsap.timeline().to(director, { warp: 0.45, duration: 0.5 }).to(rt, { ringSpin: 1, duration: 0.5 }, 0))
  }
  await play(stopAt(m.z))
  // 6. the destination year comes into view: turn to its window and step into it
  const tx = m.side * 1.35
  const face = yawToward(0, m.z, m.side * 2.5, m.z)
  const into = gsap
    .timeline()
    .to(pl, { yaw: nearestAngle(pl.yaw, face), pitch: 0.06, duration: 0.55, ease: 'sine.inOut' }, 0)
    .to(pl, { x: tx, duration: 0.75, ease: 'power2.in' }, 0.35)
    .to(rt, { ringSpin: 0.4, speed: 0, duration: 0.6 }, 0.3)
    .to(director, { warp: 0.15, duration: 0.6 }, 0.3)
  await play(into)
  await veil.to(1, 0.38, PLACES[dest].tint)
  rt.guiding = false
}

// development only: test scripts set viewpoints and trigger interactions directly
if (import.meta.env.DEV) Object.assign(window, { __jflow: journeyFlow, __jrt: rt })
