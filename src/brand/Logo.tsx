import { useId } from 'react'

/** HQHM mark: a glassy tile with a house outline and a check inside it. */
export function LogoMark({ size = 32 }: { size?: number }) {
  const u = useId().replace(/:/g, '')
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`lg${u}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7b6dff" />
          <stop offset="55%" stopColor="#4f7cff" />
          <stop offset="100%" stopColor="#1ec8a5" />
        </linearGradient>
        <linearGradient id={`lh${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#lg${u})`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#lh${u})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M15 31 L32 17 L49 31 V45 a4 4 0 0 1 -4 4 H19 a4 4 0 0 1 -4 -4 Z" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M24.5 35.5 L30 41 L40.5 30" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ size = 30, onClick }: { size?: number; onClick?: () => void }) {
  return (
    <button type="button" className="logo" onClick={onClick} aria-label="HQHM home">
      <LogoMark size={size} />
      <span className="logo-word">HQHM</span>
    </button>
  )
}
