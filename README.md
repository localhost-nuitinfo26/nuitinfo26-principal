# MUSEUM 2046

An immersive 3D museum for La Nuit de l'Info 2026. You walk through a time portal into the
Grand Atrium. There, NOUR, the museum's holographic guide, welcomes you. Two monumental gates
stand on either side of the Humanity Core:

- **Gate I — The Guided Journey.** A walk through time, room by room: 2006 (the early web),
  2016 (the connected world), 2026 (the age of intelligence), 2036 (the great transition, an imagined
  scenario) and 2046 (the world we could build, an imagined scenario). It ends at the Tree of
  Humanity, where you choose your priorities for the future and light its branches.
- **Gate II — Your Own Story.** The Hall of Knowledge opens onto four worlds that you can explore
  in any order: the Intelligence Nexus, the Human Frontier, Beyond Earth (with a lunar mission) and
  the Living Planet.

Everything is first-person 3D, with physical portals between rooms, artifacts you can inspect and
scientific activities. It is available in English, French and Arabic (right to left). A full text
version is offered when WebGL is unavailable.

```bash
npm install
npm run dev       # http://localhost:5173  (NOUR's endpoint is served too)
npm run build     # type-check + production build into dist/
npm start         # production: serves dist/ and /api/nour on PORT (default 8046)
```

Requires Node 22 or later (the server runs TypeScript directly).

## NOUR and AI

NOUR answers visitors' questions. A live AI answer goes through `POST /api/nour` on **this
server**. The API key never reaches the browser.

- **Credentials** (optional, server only):
  ```bash
  ant auth login   # or set ANTHROPIC_API_KEY
  ```
  If Claude Code warns that its own `/login` is expiring or has ended, run `/login` first.
  Otherwise Claude Code can switch to this sign-in without asking, which sends the conversation
  so far to the Console organization and bills it.
- **Without credentials, or if the API is unreachable**, NOUR answers from the curated local
  knowledge in `src/config/knowledge.ts` and the scripted answers in `src/journey/scripted.ts`.
  These answers are labelled as scripted and never presented as live AI.
- The request enables the API's server-side refusal fallback (`fallbacks: 'default'`, beta
  `server-side-fallback-2026-07-01`): if the model declines a question, the API retries it on
  a fallback model.

## No database

The museum needs no database, account, sign-in or database credentials.

- All content is local TypeScript data, bundled with the site:
  - eras and artifacts: `src/journey/content/`
  - thematic worlds: `src/themes/content/`
  - NOUR's knowledge: `src/config/knowledge.ts`
  - translations: `src/config/*I18n.ts`, `src/journey/content/strings.ts`, `src/themes/strings.ts`
  - source references sit with each artifact.
- Visitor state is kept in `localStorage`. If storage is blocked (private mode, for example), the
  same state lives in memory for the visit.

  | Key | Contents |
  |---|---|
  | `m2046:chronos` | rooms visited, artifacts discovered, activities completed, future priorities, last place, worlds and badges |
  | `m2046:journey` | the gate last chosen in the Atrium |
  | `m2046:lang` | language |
  | `m2046:visitor-prefs`, `m2046:reduced-motion`, `m2046:high-contrast` | accessibility preferences |
  | `m2046:sound` | sound on/off (restored at your first click or key press, because browsers block audio until then) |
  | `m2046:intro-seen`, `m2046:atrium-seen` | skip the long introductions on later visits |

## Deployment

1. Run `npm run build`, then deploy the repository with `dist/` and run `npm start` (Node 22+).
2. Set `PORT` if needed.
3. Optionally provide AI credentials on the server.

No other configuration is required. `dist/` can also be hosted as a static site. NOUR then uses
its local answers, because there is no `/api/nour`.

## URL options (for testing)

| Option | Effect |
|---|---|
| `?quality=high\|medium\|low` | Force a quality tier (turns off automatic adaptation) |
| `?lang=en\|fr\|ar` | Force the language |
| `?intro=full` | Play the full cinematic even after a previous visit |
| `?nowebgl` | Show the text version (non-WebGL fallback) |
| `?journey` | Development only: jump straight to the Time Corridor |

## Structure

```
src/
  intro/ scene/ ui/   the cinematic entrance and the shared 3D canvas, post-processing, quality tiers
  atrium/             the Grand Atrium: architecture, Humanity Core, the two gates, NOUR, dialogue
  journey/            Gate I: Time Corridor, era rooms (scenes/Era20xx.tsx, loaded one at a time),
                      artifacts and inspection, experiences, the Tree of Humanity
  themes/             Gate II: Hall of Knowledge and the four worlds (+ the Moon), activities, badges
  transition/         scene transitions between the Atrium and the journeys
  state/              zustand stores (preferences, progress) with localStorage persistence
  audio/              Web Audio synthesis (no audio files)
  perf/               measured FPS → adaptive pixel ratio → quality tier
server/               production server and the NOUR endpoint
scripts/              Playwright checks: journey.mjs (Gate I end to end), themes.mjs (Gate II),
                      era.mjs (one room in depth), a11y-check.mjs, perf.mjs
```

## Assets and licences

- No 3D models, images or audio files are downloaded. All architecture and objects are procedural
  geometry, surface detail is drawn on canvas at runtime, and every sound is synthesised. No
  third-party environment (for example "Errie Dimension") is included.
- World map: `world-atlas` (ISC licence), derived from Natural Earth (public domain).
- Fonts (bundled through Fontsource, SIL Open Font License): Cinzel, Cormorant Garamond, Manrope,
  Amiri, IBM Plex Sans Arabic.
- `three` is pinned to r182, because r183+ logs a `THREE.Clock` deprecation warning that
  React Three Fiber 9.8 triggers internally.

## Honesty notes

- The 2036 and 2046 rooms, the future-health and energy pavilions and the spacecraft are
  **imagined**. Each is labelled as such, and none claims real capabilities or output figures.
- NOUR has no facial animation or lip sync. Its voice uses the browser's speech synthesis, when
  one is available.
