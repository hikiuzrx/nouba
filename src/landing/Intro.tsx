import { useEffect, useRef } from 'react'
import { LogoMark } from '../brand/Logo'

const KEY = 'nouba.intro.v3'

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

const STORY_MS = 2450 // the mark's own intro (seed → the four of you → the turn → the house opens)
const ease = 'cubic-bezier(0.65, 0, 0.35, 1)'

/**
 * Opening: the logo tells its story on paper, then comes apart into the page. Its sun rises out of
 * the window and lands on the hero's sun, its sea spreads into the hero's sea, and the logo flies
 * into its place in the nav while the paper fades away. `onRelease` starts the hero animations,
 * `onEnd` removes the intro. Click or any key skips.
 */
export function Intro({ onRelease, onEnd }: { onRelease: () => void; onEnd: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    const mk = mark.current
    if (!el || !mk) return
    const timers: number[] = []
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      onRelease()
      onEnd()
    }

    const breakApart = () => {
      const svg = mk.querySelector('svg')
      const sunEl = svg?.querySelector<SVGGraphicsElement>('.nb-sun')
      const seaEl = svg?.querySelector<SVGGraphicsElement>('.nb-sea rect')
      const sea = document.querySelector<HTMLElement>('.l-sea')
      const navMark = document.querySelector<HTMLElement>('.l-nav .logo svg')
      if (!svg || !sunEl || !seaEl || !sea || !navMark) return finish()

      const dark = document.documentElement.dataset.theme !== 'light'
      const S = sea.getBoundingClientRect()
      const horizon = (S.width < 720 ? 0.22 : 0.27) * S.height
      const sunR = 0.068 * S.height
      const sunTarget = { x: S.left + 0.515 * S.width, y: S.bottom - horizon - 0.075 * S.height }

      // clones of the window's sun and sea, placed exactly over the originals
      const piece = (r: DOMRect, css: string) => {
        const d = document.createElement('div')
        d.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;${css}`
        el.appendChild(d)
        return d
      }
      const sr = sunEl.getBoundingClientRect()
      const sun = piece(sr, `border-radius:50%;background:${dark ? '#f06a43' : '#e8552d'};z-index:3`)
      const wr = svg.querySelector<SVGGraphicsElement>('.nb-window')!.getBoundingClientRect()
      const seaR = seaEl.getBoundingClientRect()
      const seaClip = new DOMRect(Math.max(seaR.left, wr.left), seaR.top, Math.min(seaR.right, wr.right) - Math.max(seaR.left, wr.left), Math.min(seaR.bottom, wr.bottom) - seaR.top)
      const seaPiece = piece(seaClip, `background:radial-gradient(40% 60% at 51.5% 0%, ${dark ? 'rgba(255,122,69,.35)' : 'rgba(255,154,98,.45)'}, transparent 70%),linear-gradient(${dark ? '#183a52,#0a1a26' : '#4a95c4,#1d5f8f'});box-shadow:inset 0 2px 0 rgba(255,255,255,.35);border-radius:3px;z-index:2`)
      sunEl.style.opacity = '0'
      seaEl.style.opacity = '0'

      // 1 · the sun lifts out of the window, then glides to the hero's sun
      const scale = (sunR * 2) / sr.width
      const dx = sunTarget.x - (sr.left + sr.width / 2)
      const dy = sunTarget.y - (sr.top + sr.height / 2)
      sun.animate(
        [{ transform: 'none' }, { transform: `translate(0, ${-sr.height * 1.6}px) scale(1.5)`, offset: 0.3 }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }],
        { duration: 1400, easing: ease, fill: 'forwards' },
      )
      // 2 · the sea spreads from the window to the whole horizon
      seaPiece.animate(
        [
          { left: `${seaClip.left}px`, top: `${seaClip.top}px`, width: `${seaClip.width}px`, height: `${seaClip.height}px`, borderRadius: '3px' },
          { left: `${S.left}px`, top: `${S.bottom - horizon}px`, width: `${S.width}px`, height: `${horizon}px`, borderRadius: '0px' },
        ],
        { duration: 1150, delay: 280, easing: ease, fill: 'forwards' },
      )
      // 3 · the logo flies into the nav
      const m = mk.getBoundingClientRect()
      const n = navMark.getBoundingClientRect()
      mk.animate(
        [{ transform: 'none' }, { transform: `translate(${n.left + n.width / 2 - (m.left + m.width / 2)}px, ${n.top + n.height / 2 - (m.top + m.height / 2)}px) scale(${n.width / m.width})` }],
        { duration: 1000, delay: 200, easing: ease, fill: 'forwards' },
      )
      // 4 · the paper fades and the real page takes over; the pieces melt into the live sea
      el.animate([{ backgroundColor: getComputedStyle(el).backgroundColor }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 700, delay: 450, easing: 'ease', fill: 'forwards' })
      timers.push(window.setTimeout(onRelease, 700))
      ;[sun, seaPiece].forEach((p) => p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: 1400, fill: 'forwards' }))
      timers.push(window.setTimeout(finish, 1800))
    }

    timers.push(window.setTimeout(breakApart, STORY_MS))
    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => { timers.forEach(clearTimeout); window.removeEventListener('keydown', finish); window.removeEventListener('pointerdown', finish) }
  }, [onRelease, onEnd])

  return (
    <div className="l-intro" ref={root} aria-hidden="true">
      <div className="l-intro-logo" ref={mark}>
        <LogoMark size={150} mode="intro" />
      </div>
    </div>
  )
}
