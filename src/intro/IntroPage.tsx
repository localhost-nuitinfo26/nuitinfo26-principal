import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { QUALITY } from '../config/quality'
import { hasWebGL } from '../lib/device'
import { useT } from '../lib/useT'
import { director } from '../state/director'
import { LOAD_STEPS, useStore } from '../state/store'
import { WebGLFallback } from '../fallback/WebGLFallback'
import type { Journey } from '../config/atriumI18n'
import { HeroOverlay } from '../ui/HeroOverlay'
import { LoadingScreen } from '../ui/LoadingScreen'
import { enterJourney, enterMuseum, exitToEntrance, preloadAtrium } from '../transition/SceneTransitionManager'
import { veil as veilCtl } from '../transition/veil'
import { playIntro } from './IntroSequence'

const AtriumOverlay = lazy(() => import('../atrium/ui/AtriumOverlay'))
const JourneyOverlay = lazy(() => import('../journey/ui/JourneyOverlay'))

let scenePromise: Promise<typeof import('../scene/MuseumScene')> | null = null
function loadScene() {
  if (!scenePromise)
    scenePromise = import('../scene/MuseumScene').then((m) => {
      useStore.getState().markLoaded('scene')
      return m
    })
  return scenePromise
}
const MuseumScene = lazy(loadScene)

const FONT_FACES: [string, string?][] = [
  ['500 1em Cinzel'],
  ['400 1em Cinzel'],
  ['italic 400 1em "Cormorant Garamond"'],
  ['400 1em Manrope'],
  ['500 1em Manrope'],
  ['400 1em Amiri', 'متحف'],
  ['400 1em "IBM Plex Sans Arabic"', 'متحف'],
]

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(e: unknown) {
    console.warn('[MUSEUM 2046] 3D scene unavailable, showing the still entrance.', e)
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export interface IntroPageProps {
  /** Called once the visitor has crossed into the Grand Atrium. */
  onEntranceComplete?: () => void
  /** Called when the visitor confirms a journey at one of the three gates (next chapters). */
  onJourneySelected?: (journey: Journey) => void
  /**
   * Called when the visitor chooses "Continue to the Thematic Worlds" at the end
   * of the Chronos journey. PLACEHOLDER: the Thematic Worlds are a later chapter.
   */
  onThematicWorlds?: () => void
}

/**
 * MUSEUM 2046 — the entrance. Orchestrates loading, the 3D scene, the overlay and
 * the entrance transition.
 */
export function IntroPage({ onEntranceComplete, onJourneySelected, onThematicWorlds }: IntroPageProps) {
  const t = useT()
  const phase = useStore((s) => s.phase)
  const world = useStore((s) => s.world)
  const loaded = useStore((s) => s.loaded)
  const webgl = useStore((s) => s.webgl)
  const setWebgl = useStore((s) => s.setWebgl)
  const markLoaded = useStore((s) => s.markLoaded)
  const [loadingGone, setLoadingGone] = useState(false)
  const veil = useRef<HTMLDivElement>(null)
  const cta = useRef<HTMLButtonElement>(null)
  const [announce, setAnnounce] = useState('')
  const started = useRef(false)

  // Real loading: WebGL check, fonts, scene code
  useEffect(() => {
    const ok = hasWebGL()
    if (!ok) setWebgl(false)
    else loadScene().catch(() => setWebgl(false))
    const s = useStore.getState()
    s.setDpr(Math.min(window.devicePixelRatio || 1, QUALITY[s.tier].dpr[1]))
    Promise.allSettled(FONT_FACES.map(([f, txt]) => document.fonts.load(f, txt))).then(() => markLoaded('fonts'))
  }, [setWebgl, markLoaded])

  // Without WebGL there is nothing more to load
  useEffect(() => {
    if (!webgl) (['scene', 'textures', 'gpu'] as const).forEach(markLoaded)
  }, [webgl, markLoaded])

  const allLoaded = LOAD_STEPS.every((s) => loaded[s])
  useEffect(() => {
    if (!allLoaded || started.current) return
    started.current = true
    const id = window.setTimeout(() => {
      setLoadingGone(true)
      const st = useStore.getState()
      // development shortcut for tests and screenshots: ?journey opens Chronos directly
      if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('journey')) {
        st.setPhase('ready')
        void enterJourney()
        return
      }
      const force = new URLSearchParams(window.location.search).get('intro')
      const mode = st.reducedMotion || !st.webgl ? 'reduced' : force === 'full' ? 'full' : st.introSeen ? 'quick' : 'full'
      playIntro(mode)
    }, 350)
    return () => window.clearTimeout(id)
  }, [allLoaded])

  // Pointer parallax input (touch-drag works too; nothing requires it)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      director.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      director.pointerY = (e.clientY / window.innerHeight) * 2 - 1
    }
    const leave = () => {
      director.pointerX = 0
      director.pointerY = 0
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
    }
  }, [])

  useEffect(() => {
    veilCtl.attach(veil.current)
    return () => veilCtl.attach(null)
  }, [])

  // fetch the atrium while the visitor is still at the entrance
  useEffect(() => {
    if (phase === 'ready') {
      const id = window.setTimeout(() => void preloadAtrium(), 600)
      return () => window.clearTimeout(id)
    }
  }, [phase])

  const enter = async () => {
    setAnnounce(t.entering)
    await enterMuseum()
    window.dispatchEvent(new CustomEvent('museum2046:entrance-complete'))
    onEntranceComplete?.()
  }

  const back = () => {
    setAnnounce('')
    void exitToEntrance(() => window.setTimeout(() => cta.current?.focus(), 80))
  }

  return (
    <div className="intro">
      <div className="stage">
        {webgl ? (
          loaded.fonts && (
            <SceneBoundary onError={() => setWebgl(false)}>
              <Suspense fallback={null}>
                <MuseumScene />
              </Suspense>
            </SceneBoundary>
          )
        ) : (
          <WebGLFallback />
        )}
        {webgl && <p className="sr-only">{t.sceneDescription}</p>}
      </div>

      {phase !== 'loading' && world === 'exterior' && <HeroOverlay ref={cta} onEnter={() => void enter()} />}
      {world === 'atrium' && (
        <Suspense fallback={null}>
          <AtriumOverlay onExit={back} onJourneySelected={onJourneySelected} />
        </Suspense>
      )}
      {world === 'journey' && (
        <Suspense fallback={null}>
          <JourneyOverlay onThematicWorlds={onThematicWorlds} />
        </Suspense>
      )}
      <div ref={veil} className="veil" aria-hidden="true">
        <span className="veil-note">{t.entering}</span>
      </div>
      {!loadingGone || phase === 'loading' ? <LoadingScreen leaving={loadingGone} /> : <LoadingFade />}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}

/** Keeps the loading screen mounted while it fades, then removes it. */
function LoadingFade() {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setGone(true), 1400)
    return () => window.clearTimeout(id)
  }, [])
  return gone ? null : <LoadingScreen leaving />
}
