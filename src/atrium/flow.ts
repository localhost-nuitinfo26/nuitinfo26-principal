import gsap from 'gsap'
import { audio } from '../audio/AudioController'
import { ATRIUM, type Journey } from '../config/atriumI18n'
import { atriumRuntime, useAtrium, type InteractableId, type NourState } from '../state/atrium'
import { director } from '../state/director'
import { useStore } from '../state/store'
import { veil } from '../transition/veil'
import { ARRIVAL_DURATION, collide } from './AtriumCamera'
import { dialogue, sayAside } from './dialogue'
import { JOURNEY_UI } from '../journey/content/strings'
import { gateById, standFor, yawTo, GATE_R, polar } from './layout'

/**
 * The Grand Atrium's experience flow, as explicit state transitions:
 *
 *   PORTAL_TRANSITION → ATRIUM_ARRIVAL → NOUR_MATERIALIZATION → NOUR_INTRODUCTION
 *   → PERSONALIZATION → FREE_ATRIUM_EXPLORATION ⇄ JOURNEY_SELECTION → JOURNEY_TRANSITION
 *
 * Every step can be skipped; returning visitors get a short arrival and go
 * straight to exploration.
 */

let arrivalTl: gsap.core.Timeline | null = null
let materializeTl: gsap.core.Timeline | null = null
let moveTl: gsap.core.Tween | gsap.core.Timeline | null = null
let greetTimer = 0

const S = () => useAtrium.getState()
const T = () => ATRIUM[useStore.getState().lang]
const reduced = () => director.reduced

/** Optional callback for future chapters (set by the host app). */
let journeyHandler: ((j: Journey) => void) | undefined
export function onJourneySelected(fn: ((j: Journey) => void) | undefined) {
  journeyHandler = fn
}

/** Announcements for screen readers and audio descriptions. */
type Announcer = (text: string) => void
let announcer: Announcer = () => {}
export function setAnnouncer(fn: Announcer) {
  announcer = fn
}
function describe(text: string) {
  if (!useStore.getState().prefs.audioDescriptions) return
  announcer(text)
}

function setExp(e: Parameters<ReturnType<typeof useAtrium.getState>['setExperience']>[0]) {
  S().setExperience(e)
}

function animations(lines: number, simple: boolean): NourState[] {
  if (simple) return ['greeting', 'speaking', 'explaining', 'listening'].slice(0, lines) as NourState[]
  return ['greeting', 'speaking', 'speaking', 'explaining', 'explaining', 'speaking', 'explaining', 'speaking', 'listening']
}

export const flow = {
  /** Called once the atrium is rendered behind the veil. */
  arrive() {
    const st = S()
    const returning = st.atriumSeen
    setExp('ATRIUM_ARRIVAL')
    st.setNour('dormant')
    atriumRuntime.materialize = 0
    atriumRuntime.platform = 0
    atriumRuntime.inputBlocked = true
    describe(T().descriptions.arrival)
    arrivalTl?.kill()
    if (reduced()) {
      atriumRuntime.camMode = 'still'
      atriumRuntime.lights = 1
      director.warp = 0
      flow.materialize(true)
      return
    }
    atriumRuntime.camMode = 'arrival'
    atriumRuntime.arrival = 0
    atriumRuntime.lights = 0.35
    const dur = returning ? ARRIVAL_DURATION.short : ARRIVAL_DURATION.full
    arrivalTl = gsap
      .timeline({ onComplete: () => flow.materialize(returning) })
      .to(director, { warp: 0, duration: 1.4, ease: 'power2.out' }, 0)
      .to(atriumRuntime, { lights: 1, duration: returning ? 1.2 : 3.2, ease: 'sine.inOut' }, 0.2)
      .to(atriumRuntime, { arrival: 1, duration: dur, ease: 'sine.inOut' }, 0)
      // the platform starts glowing as the camera turns toward NOUR
      .to(atriumRuntime, { platform: 0.35, duration: 1, ease: 'sine.out' }, dur * 0.8)
  },

  skipArrival() {
    if (S().experience !== 'ATRIUM_ARRIVAL') return
    arrivalTl?.kill()
    arrivalTl = null
    director.warp = 0
    atriumRuntime.lights = 1
    atriumRuntime.camMode = 'talk'
    flow.materialize(true)
  },

  materialize(fast: boolean) {
    setExp('NOUR_MATERIALIZATION')
    const st = S()
    st.setNour('materializing')
    audio.materialize()
    describe(T().descriptions.nour)
    materializeTl?.kill()
    if (atriumRuntime.camMode === 'arrival') atriumRuntime.camMode = 'talk'
    const r = reduced()
    materializeTl = gsap
      .timeline({ onComplete: () => flow.greet() })
      .to(atriumRuntime, { platform: 1, duration: r ? 0.3 : fast ? 0.5 : 0.8, ease: 'power2.out' }, 0)
      .to(atriumRuntime, { materialize: 1, duration: r ? 0.6 : fast ? 1.1 : 2.2, ease: r ? 'none' : 'power1.inOut' }, r ? 0.1 : fast ? 0.3 : 0.6)
  },

  greet() {
    const st = S()
    st.setNour('greeting')
    window.clearTimeout(greetTimer)
    greetTimer = window.setTimeout(() => flow.introduce(false), reduced() ? 400 : 1300)
  },

  /** NOUR's welcome. `replay` forces the full introduction even for returning visitors. */
  introduce(replay: boolean) {
    setExp('NOUR_INTRODUCTION')
    const returning = S().atriumSeen && !replay
    const simple = useStore.getState().prefs.mode === 'simple'
    if (returning) {
      dialogue.play('welcome-back', (t) => t.welcomeBack, { anims: ['greeting', 'speaking'], onDone: () => flow.explore() })
      return
    }
    dialogue.play('intro', (t) => (simple ? t.introSimple : t.intro), {
      anims: animations(simple ? 4 : 9, simple),
      after: 'listening',
      onDone: () => (replay ? flow.explore() : flow.personalize()),
    })
  },

  personalize() {
    setExp('PERSONALIZATION')
    const st = S()
    st.setPanel('personalize')
    st.setNour('listening')
    sayAside(T().personalizeAsk, 'speaking', 'listening')
  },

  /** Hand control to the visitor. */
  explore() {
    dialogue.stop()
    const st = S()
    st.setPanel('none')
    st.setGate(null)
    st.markSeen()
    setExp('FREE_ATRIUM_EXPLORATION')
    atriumRuntime.camMode = 'free'
    atriumRuntime.inputBlocked = false
    const touch = matchMedia('(pointer: coarse)').matches
    const hint = touch ? T().explorationHintTouch : T().explorationHint
    st.setNour('pointing', [0, 3.6, -GATE_R])
    dialogue.play('hint', () => [hint], { anims: ['pointing'], after: 'idle' })
  },

  /** Activate something in the hall (keyboard, prompt, 3D click, guided navigation). */
  interact(id: InteractableId) {
    const st = S()
    if (st.experience !== 'FREE_ATRIUM_EXPLORATION' && st.experience !== 'JOURNEY_SELECTION') return
    audio.select()
    if (id === 'core') {
      dialogue.stop()
      st.setPanel('core')
      describe(T().descriptions.core)
      sayAside(`${T().coreTitle}. ${T().coreBody}`, 'explaining')
      st.setNour('pointing', [0, 6.3, 0])
    } else if (id === 'nour') {
      dialogue.stop()
      st.setPanel('ask')
      st.setNour('listening')
    } else if (id === 'exit') {
      window.dispatchEvent(new CustomEvent('atrium:exit'))
    } else {
      const g = id.slice(5) as Journey
      if (g === 'guided') void import('../transition/SceneTransitionManager').then((m) => m.preloadJourney())
      if (g === 'personal') void import('../transition/SceneTransitionManager').then((m) => m.preloadThemes())
      dialogue.stop()
      setExp('JOURNEY_SELECTION')
      st.setGate(g)
      st.setPanel('gate')
      describe(T().descriptions.gates[g])
      const gt = T().gates[g]
      const simple = useStore.getState().prefs.mode === 'simple'
      const [gx, gz] = polar(GATE_R, gateById(g).phi)
      st.setNour('pointing', [gx, 3.4, gz])
      sayAside(simple ? gt.nourSimple : gt.nour, 'pointing', 'idle')
    }
    atriumRuntime.inputBlocked = true
    window.dispatchEvent(new CustomEvent('atrium:release-pointer'))
  },

  /** Close the open panel and return to exploring. */
  closePanel() {
    const st = S()
    const wasPersonalize = st.experience === 'PERSONALIZATION'
    if (wasPersonalize) {
      flow.explore()
      return
    }
    st.setPanel('none')
    if (st.experience === 'JOURNEY_SELECTION') {
      st.setGate(null)
      setExp('FREE_ATRIUM_EXPLORATION')
    }
    if (st.nour !== 'speaking') st.setNour('idle')
    if (st.experience === 'FREE_ATRIUM_EXPLORATION') atriumRuntime.inputBlocked = false
  },

  confirmJourney() {
    const st = S()
    const g = st.gate
    if (!g) return
    st.setJourney(g)
    st.setPanel('none')
    setExp('JOURNEY_TRANSITION')
    dialogue.stop()
    if (g === 'guided') {
      flow.enterGuidedJourney()
      return
    }
    if (g === 'personal') {
      flow.enterThemes()
      return
    }
    st.setNour('farewell')
    atriumRuntime.inputBlocked = true
    atriumRuntime.camMode = 'free'
    audio.gate()
    const def = gateById(g)
    const color = def.glow
    const pl = atriumRuntime.player
    moveTl?.kill()
    const done = () => {
      st.setDestination(g)
      window.dispatchEvent(new CustomEvent('museum2046:journey-selected', { detail: { journey: g } }))
      journeyHandler?.(g)
      // the destination page carries the gate's light; lift the veil onto it
      void veil.to(0, reduced() ? 0.3 : 0.8)
    }
    if (reduced()) {
      veil.to(1, 0.5, color).then(done)
      return
    }
    const stand = standFor(g)
    const [ix, iz] = polar(GATE_R + 3.5, def.phi)
    const yaw = yawTo(stand.x, stand.z, ix, iz)
    atriumRuntime.guiding = true
    moveTl = gsap
      .timeline()
      .to(pl, { x: stand.x, z: stand.z, yaw: nearestAngle(pl.yaw, yaw), pitch: 0.05, duration: 1.2, ease: 'power2.inOut' })
      .to(atriumRuntime, { journeyMove: 1, duration: 2.2, ease: 'power1.in' }, 0.4)
      .to(pl, { x: ix, z: iz, duration: 2, ease: 'power2.in' }, 1.1)
      .add(() => void veil.to(1, 0.6, color).then(done), 2.4)
  },

  /**
   * Gate I — the Guided Journey (Part 03): NOUR's words, the gate activates, the
   * visitor glides through it, and the Time Corridor is loaded behind the veil.
   */
  enterGuidedJourney() {
    const st = S()
    atriumRuntime.inputBlocked = true
    atriumRuntime.camMode = 'free'
    window.dispatchEvent(new CustomEvent('atrium:release-pointer'))
    void import('../transition/SceneTransitionManager').then((m) => m.preloadJourney())
    const go = () => {
      st.setNour('farewell')
      audio.gate()
      const def = gateById('guided')
      const done = () => {
        window.dispatchEvent(new CustomEvent('museum2046:journey-selected', { detail: { journey: 'guided' } }))
        journeyHandler?.('guided')
        void import('../transition/SceneTransitionManager').then((m) => m.enterJourney())
      }
      if (reduced()) {
        veil.to(1, 0.5, def.glow).then(done)
        return
      }
      const pl = atriumRuntime.player
      const stand = standFor('guided')
      const [ix, iz] = polar(GATE_R + 3.5, def.phi)
      const yaw = yawTo(stand.x, stand.z, ix, iz)
      atriumRuntime.guiding = true
      moveTl?.kill()
      moveTl = gsap
        .timeline()
        .to(pl, { x: stand.x, z: stand.z, yaw: nearestAngle(pl.yaw, yaw), pitch: 0.05, duration: 1.2, ease: 'power2.inOut' })
        .to(atriumRuntime, { journeyMove: 1, duration: 2.2, ease: 'power1.in' }, 0.4)
        .to(pl, { x: ix, z: iz, duration: 2, ease: 'power2.in' }, 1.1)
        .add(() => void veil.to(1, 0.6, def.glow).then(done), 2.4)
    }
    const [gx, gz] = polar(GATE_R, gateById('guided').phi)
    st.setNour('pointing', [gx, 3.4, gz])
    dialogue.play('guided-intro', () => JOURNEY_UI[useStore.getState().lang].guidedIntro, {
      anims: ['speaking', 'explaining', 'pointing'],
      after: 'idle',
      onDone: go,
    })
  },

  /**
   * Gate II — Your Own Story (Part 04): NOUR's words, the gate activates, the
   * visitor glides through it, and the Hall of Knowledge loads behind the veil.
   */
  enterThemes() {
    const st = S()
    atriumRuntime.inputBlocked = true
    atriumRuntime.camMode = 'free'
    window.dispatchEvent(new CustomEvent('atrium:release-pointer'))
    void import('../transition/SceneTransitionManager').then((m) => m.preloadThemes())
    const def = gateById('personal')
    const go = () => {
      st.setNour('farewell')
      audio.gate()
      const done = () => {
        window.dispatchEvent(new CustomEvent('museum2046:journey-selected', { detail: { journey: 'personal' } }))
        journeyHandler?.('personal')
        void import('../transition/SceneTransitionManager').then((m) => m.enterThemes())
      }
      if (reduced()) {
        veil.to(1, 0.5, def.glow).then(done)
        return
      }
      const pl = atriumRuntime.player
      const stand = standFor('personal')
      const [ix, iz] = polar(GATE_R + 3.5, def.phi)
      const yaw = yawTo(stand.x, stand.z, ix, iz)
      atriumRuntime.guiding = true
      moveTl?.kill()
      moveTl = gsap
        .timeline()
        .to(pl, { x: stand.x, z: stand.z, yaw: nearestAngle(pl.yaw, yaw), pitch: 0.05, duration: 1.2, ease: 'power2.inOut' })
        .to(atriumRuntime, { journeyMove: 1, duration: 2.2, ease: 'power1.in' }, 0.4)
        .to(pl, { x: ix, z: iz, duration: 2, ease: 'power2.in' }, 1.1)
        .add(() => void veil.to(1, 0.6, def.glow).then(done), 2.4)
    }
    const [gx, gz] = polar(GATE_R, def.phi)
    st.setNour('pointing', [gx, 3.4, gz])
    void import('../themes/strings').then(({ THEME_UI }) =>
      dialogue.play('themes-intro', () => [THEME_UI[useStore.getState().lang].hubIntro[0], THEME_UI[useStore.getState().lang].hubIntro[1]], {
        anims: ['speaking', 'pointing'],
        after: 'idle',
        onDone: go,
      }),
    )
  },

  /** Back from the Chronos journey (gate I) or the Thematic Worlds (gate II): in front of that gate, free to explore. */
  returnFromJourney(gate: 'guided' | 'personal' = 'guided') {
    const st = S()
    st.markSeen()
    st.setGate(null)
    st.setDestination(null)
    st.setPanel('none')
    atriumRuntime.journeyMove = 0
    atriumRuntime.guiding = false
    atriumRuntime.materialize = 1
    atriumRuntime.platform = 1
    atriumRuntime.lights = 1
    atriumRuntime.arrival = 1
    const stand = standFor(gate)
    const pl = atriumRuntime.player
    Object.assign(pl, { x: stand.x, z: stand.z, yaw: yawTo(stand.x, stand.z, 0, 0), pitch: 0.06, vx: 0, vz: 0 })
    atriumRuntime.placed = true
    atriumRuntime.camMode = 'free'
    atriumRuntime.inputBlocked = false
    director.warp = 0
    setExp('FREE_ATRIUM_EXPLORATION')
    st.setNour('greeting')
    window.setTimeout(() => S().nour === 'greeting' && S().setNour('idle'), 1600)
  },

  /** Back from the (placeholder) destination to the atrium, in front of the gate. */
  async backFromDestination() {
    const st = S()
    const g = st.destination ?? st.gate
    await veil.to(1, reduced() ? 0.2 : 0.4, g ? gateById(g).glow : undefined)
    st.setDestination(null)
    st.setGate(null)
    atriumRuntime.journeyMove = 0
    atriumRuntime.guiding = false
    if (g) {
      const stand = standFor(g)
      const pl = atriumRuntime.player
      pl.x = stand.x
      pl.z = stand.z
      pl.yaw = yawTo(stand.x, stand.z, 0, 0)
      pl.pitch = 0.08
      pl.vx = pl.vz = 0
    }
    setExp('FREE_ATRIUM_EXPLORATION')
    st.setNour('greeting')
    window.setTimeout(() => S().nour === 'greeting' && S().setNour('idle'), 1500)
    atriumRuntime.inputBlocked = false
    void veil.to(0, reduced() ? 0.3 : 0.9)
  },

  /** Accessible navigation: glide (or fade) to a destination, then open it. */
  guideTo(id: InteractableId) {
    const st = S()
    if (st.experience !== 'FREE_ATRIUM_EXPLORATION') return
    st.setPanel('none')
    dialogue.stop()
    const key = id.startsWith('gate:') ? (id.slice(5) as Journey) : (id as 'core' | 'nour' | 'exit')
    const stand = standFor(key)
    const pl = atriumRuntime.player
    const yaw = yawTo(stand.x, stand.z, stand.look[0], stand.look[2])
    const pitch = Math.atan2(stand.look[1] - 1.65, Math.hypot(stand.look[0] - stand.x, stand.look[2] - stand.z))
    atriumRuntime.inputBlocked = true
    atriumRuntime.guiding = true
    moveTl?.kill()
    const arrive = () => {
      atriumRuntime.guiding = false
      collide(pl)
      atriumRuntime.inputBlocked = false
      flow.interact(id)
    }
    if (reduced()) {
      void veil.to(1, 0.25).then(() => {
        Object.assign(pl, { x: stand.x, z: stand.z, yaw, pitch, vx: 0, vz: 0 })
        void veil.to(0, 0.3)
        arrive()
      })
      return
    }
    const dist = Math.hypot(stand.x - pl.x, stand.z - pl.z)
    // walk around the Core rather than through it
    const mid = midpointAroundCore(pl.x, pl.z, stand.x, stand.z)
    const tl = gsap.timeline({ onComplete: arrive })
    const dur = Math.min(4.5, 0.9 + dist / 3.2)
    if (mid) {
      tl.to(pl, { x: mid[0], z: mid[1], duration: dur / 2, ease: 'sine.in' })
      tl.to(pl, { x: stand.x, z: stand.z, duration: dur / 2, ease: 'sine.out' })
    } else tl.to(pl, { x: stand.x, z: stand.z, duration: dur, ease: 'sine.inOut' })
    tl.to(pl, { yaw: nearestAngle(pl.yaw, yaw), pitch, duration: Math.min(dur, 1.6), ease: 'sine.inOut' }, 0)
    moveTl = tl
  },

  resetPosition() {
    moveTl?.kill()
    atriumRuntime.guiding = false
    const pl = atriumRuntime.player
    Object.assign(pl, { x: 0, z: 13.4, yaw: 0, pitch: 0.02, vx: 0, vz: 0 })
  },

  replayIntroduction() {
    const st = S()
    st.setPanel('none')
    moveTl?.kill()
    atriumRuntime.inputBlocked = true
    atriumRuntime.camMode = 'talk'
    flow.introduce(true)
  },

  /** Leave the atrium entirely (stops speech, timelines and resets runtime values). */
  teardown() {
    arrivalTl?.kill()
    materializeTl?.kill()
    moveTl?.kill()
    window.clearTimeout(greetTimer)
    dialogue.stop()
    const st = S()
    st.setPanel('none')
    st.setPrompt(null)
    st.setGate(null)
    st.setDestination(null)
    st.setExperience(null)
    st.setNour('dormant')
    st.setReady(false)
    Object.assign(atriumRuntime, { materialize: 0, platform: 0, arrival: 0, journeyMove: 0, guiding: false, inputBlocked: true, camMode: 'still' })
    flow.resetPosition()
  },
}

/** Equivalent angle closest to `from` (so tweens turn the short way). */
function nearestAngle(from: number, to: number) {
  let d = to - from
  d = Math.atan2(Math.sin(d), Math.cos(d))
  return from + d
}

/** If the straight path crosses the Core's pedestal, return a detour point beside it. */
function midpointAroundCore(x0: number, z0: number, x1: number, z1: number): [number, number] | null {
  const dx = x1 - x0
  const dz = z1 - z0
  const len2 = dx * dx + dz * dz || 1
  const t = Math.max(0, Math.min(1, -(x0 * dx + z0 * dz) / len2))
  const px = x0 + dx * t
  const pz = z0 + dz * t
  const d = Math.hypot(px, pz)
  if (d > 4.2) return null
  // push the closest point out to a safe ring around the dais
  const nx = d > 1e-3 ? px / d : -dz / Math.sqrt(len2)
  const nz = d > 1e-3 ? pz / d : dx / Math.sqrt(len2)
  return [nx * 6, nz * 6]
}
