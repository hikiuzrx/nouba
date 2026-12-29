import { useId, useState } from 'react'
import './logo.css'

/**
 * Nouba mark: a "your turn" arrow around a house whose window looks onto El Marsa
 * (sky, the sun on the sea, its reflection).
 *
 * mode
 *  - intro:  the full story. A seed dot warms into the sun, spins and splits into the four of
 *            you, the four become the turn arrow, and the house opens onto the sea. Then idles.
 *  - idle:   finished mark with the quiet loop (wave, shimmer, an occasional spin).
 *  - static: finished mark, no motion (favicons and tiny sizes).
 */
export type MarkMode = 'intro' | 'idle' | 'static'

/** The house: a roof peak over a rounded box, sized to sit inside the turn ring. */
const HOUSE = 'M32 15.5 L46.5 27.5 V43.5 a3.5 3.5 0 0 1 -3.5 3.5 H21 a3.5 3.5 0 0 1 -3.5 -3.5 V27.5 Z'

export function LogoMark({ size = 32, mode = 'idle' }: { size?: number; mode?: MarkMode }) {
  const u = useId().replace(/:/g, '')
  return (
    <svg className={`nb nb-${mode}`} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Nouba">
      <defs>
        <clipPath id={`w${u}`}><path d={HOUSE} /></clipPath>
      </defs>

      {/* the house, its window onto El Marsa */}
      <g className="nb-window">
        <g clipPath={`url(#w${u})`}>
          <rect x="14" y="12" width="36" height="40" fill="#ffe2c4" />
          <circle className="nb-sun" cx="32" cy="37.5" r="6.5" fill="#e8552d" />
          <g className="nb-sea">
            <rect x="12" y="37.5" width="40" height="14" fill="#2a7ab0" />
            <rect className="nb-ref r1" x="28" y="40.4" width="8" height="1.4" rx=".7" fill="#ff8a5c" />
            <rect className="nb-ref r2" x="29.8" y="42.6" width="4.4" height="1.3" rx=".65" fill="#ff8a5c" opacity=".8" />
            <path className="nb-wave" d="M8 44.6 q2.4 -1.8 4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0 t4.8 0" fill="none" stroke="#fffdf8" strokeWidth="1.4" strokeLinecap="round" opacity=".75" />
          </g>
        </g>
        <path d={HOUSE} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      </g>

      {/* the turn ring */}
      <g className="nb-ring">
        <path className="nb-arc" pathLength={1} d="M44 11.2 A24 24 0 1 1 20 11.2" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
        <path className="nb-tail" pathLength={1} d="M44 11.2 A24 24 0 1 1 20 11.2" fill="none" stroke="#e8552d" strokeWidth="4.2" strokeLinecap="round" />
        <path className="nb-head" d="M26.4 7.9 L19.6 16.9 L16.2 6.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      </g>

      {/* intro only: the seed and the four of you */}
      {mode === 'intro' && (
        <>
          <g className="nb-orbit">
            {[0, 90, 180, 270].map((deg, i) => (
              <g key={deg} style={{ transform: `rotate(${deg}deg)` }}>
                <circle className={`nb-pt${i === 0 ? ' p0' : ''}`} cx="32" cy="32" r="3.6" fill="currentColor" />
              </g>
            ))}
          </g>
          <circle className="nb-seed" cx="32" cy="32" r="4.5" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

/** Logo + wordmark. Hovering replays the intro. */
export function Logo({ size = 30, onClick, intro = true }: { size?: number; onClick?: () => void; intro?: boolean }) {
  const [run, setRun] = useState(0)
  return (
    <button
      type="button"
      className="logo"
      onClick={onClick}
      onMouseEnter={() => setRun((r) => r + 1)}
      aria-label="Nouba home"
    >
      <LogoMark key={run} size={size} mode={intro || run > 0 ? 'intro' : 'idle'} />
      <span className="logo-word">nouba</span>
    </button>
  )
}
