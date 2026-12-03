const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false }

export const SoundOnIcon = () => (
  <svg {...base}>
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
    <path d="M18 6.5a7.8 7.8 0 0 1 0 11" />
  </svg>
)

export const SoundOffIcon = () => (
  <svg {...base}>
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
    <path d="M16 9.5l5 5M21 9.5l-5 5" />
  </svg>
)

export const AccessibilityIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="7.4" r="1.1" />
    <path d="M7.5 10h9M12 10v4.2M12 14.2l-2.4 4M12 14.2l2.4 4" />
  </svg>
)

export const ArrowIcon = () => (
  <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true" focusable="false" className="arrow-icon">
    <path d="M0 6h20M15 1l5 5-5 5" />
  </svg>
)

export const SkipIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true" focusable="false">
    <path d="M1.5 2l5 4-5 4zM10 2v8" />
  </svg>
)

export const PauseIcon = () => (
  <svg {...base}>
    <path d="M9 6v12M15 6v12" />
  </svg>
)

export const PlayIcon = () => (
  <svg {...base}>
    <path d="M8 5.5l11 6.5-11 6.5z" />
  </svg>
)

export const CloseIcon = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const ReplayIcon = () => (
  <svg {...base}>
    <path d="M5 12a7 7 0 1 0 2.1-5" />
    <path d="M5 4.5V8h3.5" />
  </svg>
)

export const ChatIcon = () => (
  <svg {...base}>
    <path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5h-2.5z" />
  </svg>
)

export const CompassIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M14.8 9.2l-1.6 4-4 1.6 1.6-4z" />
  </svg>
)

export const NextIcon = () => (
  <svg {...base}>
    <path d="M5 12h13M13 7l5 5-5 5" />
  </svg>
)
