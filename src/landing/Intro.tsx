import { useEffect, useState } from 'react'
import { LogoMark } from '../brand/Logo'

const KEY = 'nouba.intro.v2'

/** Play the intro once per visit (and never for people who prefer reduced motion). */
// eslint-disable-next-line react-refresh/only-export-components
export function shouldPlayIntro() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  try {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: still play */
  }
  return true
}

type Phase = 'appear' | 'turn' | 'dive'

/**
 * Opening: only the logo, still, on paper. The arrow takes its turn, then we fly into the
 * house's window: its sky, sun and sea fill the screen and dissolve into the live sea of the
 * hero. `onRelease` fires mid-dive (hero animations start), `onEnd` when the intro is gone.
 * Click or any key jumps straight to the dive.
 */
export function Intro({ onRelease, onEnd }: { onRelease: () => void; onEnd: () => void }) {
  const [phase, setPhase] = useState<Phase>('appear')
  useEffect(() => {
    const timers: number[] = []
    let diving = false
    const dive = () => {
      if (diving) return
      diving = true
      setPhase('dive')
      timers.push(window.setTimeout(onRelease, 450), window.setTimeout(onEnd, 1150))
    }
    timers.push(window.setTimeout(() => setPhase('turn'), 900), window.setTimeout(dive, 2000))
    window.addEventListener('keydown', dive)
    window.addEventListener('pointerdown', dive)
    return () => { timers.forEach(clearTimeout); window.removeEventListener('keydown', dive); window.removeEventListener('pointerdown', dive) }
  }, [onRelease, onEnd])

  return (
    <div className={`l-intro is-${phase}`} aria-hidden="true">
      <div className="l-intro-logo">
        <LogoMark size={148} mode="static" />
      </div>
    </div>
  )
}
