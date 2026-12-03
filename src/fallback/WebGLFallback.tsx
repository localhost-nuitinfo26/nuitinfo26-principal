import { useT } from '../lib/useT'

/**
 * Shown when WebGL is unavailable or the GPU context is lost: a still, drawn
 * view of the entrance so the page stays complete and usable.
 */
export function WebGLFallback() {
  const t = useT()
  const ticks = Array.from({ length: 82 }, (_, i) => i)
  return (
    <div className="fallback" role="img" aria-label={t.sceneDescription}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#03050b" />
            <stop offset=".55" stopColor="#101C30" />
            <stop offset=".75" stopColor="#0d1828" />
            <stop offset="1" stopColor="#050810" />
          </linearGradient>
          <radialGradient id="fb-portal" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#020409" />
            <stop offset=".62" stopColor="#04121b" />
            <stop offset=".92" stopColor="#1f6f86" />
            <stop offset="1" stopColor="#62D9F5" />
          </radialGradient>
          <radialGradient id="fb-glow" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#62D9F5" stopOpacity=".22" />
            <stop offset="1" stopColor="#62D9F5" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fb-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b111b" />
            <stop offset="1" stopColor="#04060a" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#fb-sky)" />
        <g transform="translate(800 290) scale(0.78) translate(-800 -410)">
        <g fill="#0a0f17">
          <rect x="80" y="330" width="1440" height="300" />
          <rect x="560" y="150" width="480" height="480" />
          <rect x="640" y="110" width="320" height="44" />
        </g>
        <g fill="#141d28">
          {Array.from({ length: 16 }, (_, i) => {
            const x = i < 8 ? 120 + i * 55 : 1480 - (i - 8) * 55 - 22
            return <rect key={i} x={x} y="340" width="22" height="285" />
          })}
        </g>
        <g fill="#c99a5b" opacity=".35">
          {Array.from({ length: 14 }, (_, i) => {
            const x = i < 7 ? 150 + i * 55 : 1450 - (i - 7) * 55 - 30
            return <rect key={i} x={x} y="370" width="26" height="200" />
          })}
        </g>
        <g stroke="#D4B477" strokeWidth="1.4" opacity=".9">
          <line x1="80" y1="332" x2="560" y2="332" />
          <line x1="1040" y1="332" x2="1520" y2="332" />
          <line x1="590" y1="180" x2="590" y2="600" />
          <line x1="1010" y1="180" x2="1010" y2="600" />
          <line x1="660" y1="150" x2="940" y2="150" />
        </g>
        <circle cx="800" cy="410" r="240" fill="url(#fb-glow)" />
        <circle cx="800" cy="410" r="176" fill="#141d28" stroke="#2b3846" strokeWidth="6" />
        <circle cx="800" cy="410" r="178" fill="none" stroke="#D4B477" strokeWidth="1.2" />
        <g stroke="#D4B477" opacity=".75">
          {ticks.map((i) => {
            const a = (i / ticks.length) * Math.PI * 2
            const r0 = i % 2 ? 160 : 152
            return <line key={i} x1={800 + Math.cos(a) * r0} y1={410 + Math.sin(a) * r0} x2={800 + Math.cos(a) * 168} y2={410 + Math.sin(a) * 168} strokeWidth={i % 2 ? 0.6 : 1.1} />
          })}
        </g>
        <circle cx="800" cy="410" r="140" fill="none" stroke="#2b3846" strokeWidth="9" strokeDasharray="60 12" />
        <circle cx="800" cy="410" r="124" fill="url(#fb-portal)" />
        <circle cx="800" cy="410" r="124" fill="none" stroke="#D4B477" strokeWidth="1.6" />
        <rect x="80" y="610" width="1440" height="22" fill="#06090f" />
        </g>
        <rect x="0" y="465" width="1600" height="435" fill="url(#fb-floor)" />
        <g stroke="#D4B477" strokeWidth="1.2" opacity=".55">
          <line x1="700" y1="470" x2="420" y2="900" />
          <line x1="900" y1="470" x2="1180" y2="900" />
          <line x1="640" y1="470" x2="80" y2="900" />
          <line x1="960" y1="470" x2="1520" y2="900" />
        </g>
      </svg>
      <p className="fallback-note">{t.fallbackNote}</p>
    </div>
  )
}
