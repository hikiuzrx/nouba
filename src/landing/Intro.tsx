import { useEffect, useState } from 'react'
import { LogoMark } from '../brand/Logo'

const KEY = 'nouba.intro.v1'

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

/**
 * Opening curtain: the logo plays its story (seed → the four of you → the turn → the house opens
 * onto the sea), the name rises under it, then the curtain lifts with a wave for an edge and
 * uncovers the live sea. `onRelease` fires as the curtain starts lifting (hero animations go),
 * `onEnd` when it's gone. Click or any key skips ahead.
 */
export function Intro({ onRelease, onEnd }: { onRelease: () => void; onEnd: () => void }) {
  const [lifting, setLifting] = useState(false)
  useEffect(() => {
    let released = false
    const lift = () => {
      if (released) return
      released = true
      setLifting(true)
      onRelease()
      window.setTimeout(onEnd, 950)
    }
    const timer = window.setTimeout(lift, 2500)
    window.addEventListener('keydown', lift)
    window.addEventListener('pointerdown', lift)
    return () => { window.clearTimeout(timer); window.removeEventListener('keydown', lift); window.removeEventListener('pointerdown', lift) }
  }, [onRelease, onEnd])

  return (
    <div className={`l-intro${lifting ? ' is-lifting' : ''}`} aria-hidden="true">
      <div className="l-intro-inner">
        <LogoMark size={132} mode="intro" />
        <div className="l-intro-name">
          {'nouba'.split('').map((ch, i) => <span key={i} style={{ animationDelay: `${1.55 + i * 0.06}s` }}>{ch}</span>)}
        </div>
        <p className="l-intro-tag">whose turn is it?</p>
      </div>
      <svg className="l-intro-wave" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M0 0 H1440 V30 C1260 80 1080 80 900 46 C720 12 540 12 360 46 C180 80 60 70 0 40 Z" />
      </svg>
    </div>
  )
}
