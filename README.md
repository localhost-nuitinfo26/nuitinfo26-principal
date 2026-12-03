# MUSEUM 2046 — Entrance

The cinematic entrance of MUSEUM 2046 (La Nuit de l'Info 2026). Only the entrance is built: the
galleries, the NOUR guide and the rest come later.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview
```

## URL options (for testing)

| Option | Effect |
|---|---|
| `?quality=high\|medium\|low` | Force a quality tier (turns off automatic adaptation) |
| `?lang=en\|fr\|ar` | Force the language |
| `?intro=full` | Play the full cinematic even after a previous visit |
| `?nowebgl` | Show the non-WebGL fallback |

## Hand-over point

`<IntroPage onEntranceComplete={…} />` is called after the entrance transition has
faded to black. The page also dispatches `window` event `museum2046:entrance-complete`.
Replace the temporary `EnteredPlaceholder` with the NOUR introduction scene.

## Structure

```
src/
  config/       theme (palette, world layout, timings), i18n (EN/FR/AR), quality tiers
  state/        store (zustand: phase, language, a11y prefs, tier) · director (animated numbers)
  intro/        IntroPage (orchestrator) · IntroSequence (GSAP: intro, skip, entrance, replay)
  scene/        MuseumScene (lazy chunk) · MuseumArchitecture · TimePortal · PortalEnergy
                MuseumPlaza · SkyEnvironment · AtmosphericParticles · SceneLighting
                CinematicCamera · PostFX · DirectorDriver · materials · textures · shaders/
  ui/           HeroOverlay · EntranceButton · AccessibilityControls · LoadingScreen
                EnteredPlaceholder · Emblem · Icons
  audio/        AudioController (Web Audio synthesis)
  perf/         PerformanceManager (measured FPS → DPR → tier)
  fallback/     WebGLFallback
scripts/        shoot.mjs, perf.mjs, a11y-check.mjs (Playwright checks against a running preview)
```

## Assets and licences

- No 3D models, images or audio files are downloaded: the architecture is procedural
  geometry, surface detail is generated on canvas at runtime, and every sound is synthesised.
- Fonts (bundled through Fontsource, SIL Open Font License): Cinzel, Cormorant Garamond,
  Manrope, Amiri, IBM Plex Sans Arabic.
- `three` is pinned to r182: r183+ logs a `THREE.Clock` deprecation warning that
  React Three Fiber 9.8 triggers internally.
