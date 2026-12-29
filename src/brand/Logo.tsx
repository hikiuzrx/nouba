/** HQHM mark: a tomato tile with a cream house and an ink check, like a fridge sticker. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="4" y="5" width="58" height="57" rx="16" fill="#1d1b18" />
      <rect x="2" y="2" width="58" height="57" rx="16" fill="#e8552d" />
      <path d="M12 29.5 L31 14 L50 29.5 V45 a5 5 0 0 1 -5 5 H17 a5 5 0 0 1 -5 -5 Z" fill="#fffdf8" />
      <path d="M22.5 34 L28.5 40 L40 28" fill="none" stroke="#1d1b18" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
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
