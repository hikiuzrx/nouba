import { ArrowRight, RotateCw, Shuffle } from 'lucide-react'
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AvatarSvg } from '../avatar/AvatarSvg'
import { defaultAvatar, randomAvatar, type AvatarConfig } from '../avatar/types'
import { Logo } from '../brand/Logo'
import { navigate } from '../router'
import { HomeProvider } from '../state/home'
import { ThemeToggle } from '../theme'
import { HeroSea } from './HeroSea'
import { Intro, shouldPlayIntro } from './Intro'
import './landing.css'

const House3D = lazy(() => import('../scene/House3D').then((m) => ({ default: m.House3D })))

/* ── demo family ──────────────────────────────────────────────────────────── */
const FAMILY = [
  { id: 'lina', name: 'Lina', color: '#e8552d' },
  { id: 'yanis', name: 'Yanis', color: '#2f7d55' },
  { id: 'sara', name: 'Sara', color: '#3b5bdb' },
  { id: 'adam', name: 'Adam', color: '#b7791f' },
] as const
type Person = (typeof FAMILY)[number]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const todayIdx = (new Date().getDay() + 6) % 7 // Monday = 0

/** who does what on each weekday: dishes rotate daily, the rest on set days */
const ROTA: { chore: string; on: (d: number) => Person | null }[] = [
  { chore: 'Dishes', on: (d) => FAMILY[(d + 4 - todayIdx + 1) % 4] }, // Yanis tonight
  { chore: 'Trash', on: (d) => (d === 0 || d === 3 ? FAMILY[d === 0 ? 3 : 0] : null) },
  { chore: 'Plants', on: (d) => (d === 1 || d === 4 ? FAMILY[d === 1 ? 0 : 1] : null) },
  { chore: 'Bathroom', on: (d) => (d === 2 ? FAMILY[2] : null) },
  { chore: 'Hoover', on: (d) => (d === 5 ? FAMILY[3] : d === 6 ? FAMILY[1] : null) },
]

/* ── small helpers ────────────────────────────────────────────────────────── */

/** Adds .is-in once the element scrolls into view (one-shot). */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) return el.classList.add('is-in')
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect() } }, { threshold: 0.18 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

function Reveal({ children, className = '', as: Tag = 'section', id }: { children: ReactNode; className?: string; as?: 'section' | 'div'; id?: string }) {
  const ref = useReveal<HTMLElement>()
  return <Tag ref={ref as never} id={id} data-spy={id ? true : undefined} className={`l-reveal ${className}`}>{children}</Tag>
}

/** Paper card that tilts a little toward the pointer. */
function Tilt({ children, className = '', style, par = false }: { children: ReactNode; className?: string; style?: CSSProperties; par?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`)
  }
  const leave = () => { ref.current?.style.removeProperty('--rx'); ref.current?.style.removeProperty('--ry') }
  return <div ref={ref} className={`l-tilt ${className}`} style={style} data-par={par || undefined} onPointerMove={move} onPointerLeave={leave}>{children}</div>
}

/** A hand-drawn tick that draws itself in. */
function Tick({ on, delay = 0 }: { on: boolean; delay?: number }) {
  return (
    <svg className={`l-tick${on ? ' is-on' : ''}`} viewBox="0 0 24 24" style={{ ['--d' as string]: `${delay}ms` }} aria-hidden="true">
      <path d="M4.5 12.5 C6.5 14 8.2 16 9.6 18.4 C12.4 12.6 15.8 8.6 20 5.2" />
    </svg>
  )
}

function Face({ p, size = 28, animated = false, config }: { p: Person; size?: number; animated?: boolean; config?: AvatarConfig }) {
  return (
    <span className="l-face" style={{ ['--ring' as string]: p.color }} title={p.name}>
      <AvatarSvg config={config ?? defaultAvatar(p.id)} size={size} animated={animated} />
    </span>
  )
}

/** Headline words slide up one after another. */
function Words({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <Fragment key={i}>
          <span className="l-word"><span style={{ animationDelay: `${start + i * 70}ms` }}>{w}</span></span>{' '}
        </Fragment>
      ))}
    </>
  )
}

/**
 * Scroll-driven effects for the whole page, written as CSS variables so the browser does the
 * animating: --progress (0..1) on the page, --sp on every [data-par] element (its distance
 * from the middle of the screen, in screen heights) for parallax, and --vel (scroll speed)
 * for the marquee lean. Also reports which section is in view for the nav.
 */
function useScrollFx(onSection: (id: string) => void, portal: React.RefObject<SVGPolygonElement | null>) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const page = ref.current
    if (!page) return
    let frame = 0
    let last = page.scrollTop
    let vel = 0
    let current = ''
    const update = () => {
      frame = 0
      const vh = page.clientHeight
      const top = page.scrollTop
      vel = vel * 0.8 + (top - last) * 0.2
      last = top
      page.style.setProperty('--progress', String(Math.min(1, top / Math.max(1, page.scrollHeight - vh))))
      page.style.setProperty('--lean', `${Math.max(-7, Math.min(7, vel * -0.4)).toFixed(2)}deg`)
      page.querySelectorAll<HTMLElement>('[data-par]').forEach((el) => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--sp', ((r.top + r.height / 2 - vh / 2) / vh).toFixed(3))
      })
      // sections: each new one opens through a house-shaped portal that grows with the scroll,
      // while the one it replaces sinks back and dims
      const panels = page.querySelectorAll<HTMLElement>('[data-stack]')
      const vw = page.clientWidth
      let outline = ''
      panels.forEach((el, i) => {
        const h = el.offsetHeight
        el.style.top = `${Math.min(0, vh - h)}px`
        const r = el.getBoundingClientRect()
        const enter = i === 0 ? 1 : Math.min(1, Math.max(0, 1 - r.top / vh))
        el.style.setProperty('--enter', enter.toFixed(3))
        const next = panels[i + 1]
        const cover = next ? Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / vh)) : 0
        el.style.setProperty('--cover', cover.toFixed(3))
        if (i === 0 || reduceMotion) return
        if (enter >= 0.999 || enter <= 0) { el.style.clipPath = enter <= 0 ? 'polygon(50% 0, 50% 0, 50% 0)' : ''; return }
        const visible = Math.max(1, vh - Math.max(0, r.top))
        const cx = vw / 2
        const cy = visible * 0.55
        const k = Math.pow(enter, 2.1) * 1.7 * Math.max(vw, vh) + 6
        const pts = [[cx, cy - 1.08 * k], [cx + k, cy - 0.22 * k], [cx + k, cy + k], [cx - k, cy + k], [cx - k, cy - 0.22 * k]]
        el.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
        // a thin tomato outline traces the portal while it opens
        // it fades as the roof grows past the top of the section, so it never draws over the old one
        const roomAbove = Math.min(1, Math.max(0, (cy - 1.08 * k) / 90))
        if (enter < 0.92 && roomAbove > 0) outline = pts.map(([x, y]) => `${(x + r.left).toFixed(1)},${(y + Math.max(0, r.top)).toFixed(1)}`).join(' ') + `|${(roomAbove * (1 - enter / 0.92)).toFixed(3)}`
      })
      const ring = portal.current
      if (ring) {
        const [pts, o] = outline ? outline.split('|') : ['', '0']
        ring.setAttribute('points', pts)
        ring.style.opacity = o
      }
      let active = ''
      page.querySelectorAll<HTMLElement>('[data-spy]').forEach((el) => { if (el.getBoundingClientRect().top < vh * 0.45) active = el.id })
      if (active !== current) { current = active; onSection(active) }
      if (Math.abs(vel) > 0.05) frame = requestAnimationFrame(update) // let the lean settle back
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    page.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { page.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame) }
  }, [onSection, portal, reduceMotion])
  return ref
}

/** Buttons marked data-magnet lean toward the pointer when it comes close. */
function useMagnets(page: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = page.current
    if (!root || !window.matchMedia?.('(hover: hover)').matches) return
    let frame = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        root.querySelectorAll<HTMLElement>('[data-magnet]').forEach((el) => {
          const r = el.getBoundingClientRect()
          const dx = e.clientX - (r.left + r.width / 2)
          const dy = e.clientY - (r.top + r.height / 2)
          const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.9
          el.style.translate = near ? `${(dx * 0.18).toFixed(1)}px ${(dy * 0.3).toFixed(1)}px` : ''
        })
      })
    }
    root.addEventListener('pointermove', onMove, { passive: true })
    return () => { root.removeEventListener('pointermove', onMove); cancelAnimationFrame(frame) }
  }, [page])
}

/** Jagged paper edge for the ink band (deterministic, so it doesn't change between renders). */
function Torn({ flip = false }: { flip?: boolean }) {
  const d = useMemo(() => {
    let x = 0
    let seed = flip ? 7 : 3
    const pts: string[] = []
    while (x <= 1440) {
      seed = (seed * 9301 + 49297) % 233280
      pts.push(`${x},${(10 + (seed / 233280) * 22).toFixed(1)}`)
      x += 18 + ((seed >> 3) % 26)
    }
    return `M0,40 L${pts.join(' L')} L1440,40 Z`
  }, [flip])
  return (
    <svg className={`l-torn${flip ? ' is-bottom' : ''}`} viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/* ── page ─────────────────────────────────────────────────────────────────── */

export function Landing({ signedIn }: { signedIn: boolean }) {
  const start = () => navigate(signedIn ? '/app' : '/signup')
  const startLabel = signedIn ? 'Open your house' : 'Start your house'
  const dishes = ROTA[0]
  const tonight = dishes.on(todayIdx)!
  const yesterday = dishes.on((todayIdx + 6) % 7)!
  const tomorrow = dishes.on((todayIdx + 1) % 7)!
  const [section, setSection] = useState('')
  const portal = useRef<SVGPolygonElement>(null)
  const page = useScrollFx(setSection, portal)
  useMagnets(page)
  // opening curtain: hero animations wait until it lifts
  const [intro, setIntro] = useState(shouldPlayIntro)
  const [held, setHeld] = useState(intro)
  const release = useCallback(() => setHeld(false), [])
  const end = useCallback(() => setIntro(false), [])
  // when the opening plays, the nav logo is where it lands, so it shouldn't play its own story too
  const [hadIntro] = useState(intro)
  const link = (id: string, label: string) => (
    <a href={`#${id}`} className={section === id ? 'is-active' : ''} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }}>{label}</a>
  )

  return (
    <div className={`l-page${held ? ' is-held' : ''}${intro ? ' has-intro' : ''}`} ref={page}>
      {intro && <Intro onRelease={release} onEnd={end} />}
      <svg className="l-portal" aria-hidden="true"><polygon ref={portal} points="" /></svg>
      <header className="l-nav">
        <Logo intro={!hadIntro} onClick={() => page.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
        <nav className="l-links">
          {link('rota', 'The rota')}
          {link('house', 'The house')}
          {link('saturday', 'Saturdays')}
        </nav>
        <span className="l-progress" aria-hidden="true" />
        <div className="l-nav-end">
          <ThemeToggle />
          {!signedIn && <button className="l-btn l-btn-quiet hide-sm" onClick={() => navigate('/login')}>Sign in</button>}
          <button className="l-btn l-btn-ink" onClick={start}>{startLabel}</button>
        </div>
      </header>

      {/* ── hero ── */}
      <div className="l-panel l-panel-hero" data-stack>
      <div className="l-hero-wrap">
      <HeroSea scrollRef={page} />
      <section className="l-hero">
        <div className="l-hero-copy" data-par>
          <p className="l-kicker l-fade" style={{ animationDelay: '0ms' }}>{DAY_NAMES[todayIdx]} evening, 7:42 pm</p>
          <h1 className="l-title">
            <Words text="Who's doing the" />
            <br />
            <span className="l-word"><span className="l-scribble" style={{ animationDelay: '280ms' }}>dishes<svg viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true"><path d="M3 15 C40 6 90 20 130 11 S200 8 217 14" /></svg></span></span>{' '}
            <Words text="tonight?" start={350} />
          </h1>
          <p className="l-answer l-fade" style={{ animationDelay: '700ms' }}>
            <span className="l-answer-name"><Face p={tonight} size={36} animated /> <strong>{tonight.name}.</strong></span>{' '}
            {yesterday.name} did them yesterday, {tomorrow.name} has them tomorrow. Nouba keeps the family rota so nobody has to.
          </p>
          <div className="l-cta l-fade" style={{ animationDelay: '900ms' }}>
            <button className="l-btn l-btn-ink l-btn-lg" data-magnet onClick={start}>{startLabel} <ArrowRight size={17} /></button>
            {!signedIn && <button className="l-btn l-btn-line l-btn-lg" data-magnet onClick={() => navigate('/login')}>I already have one</button>}
          </div>
        </div>

        <RotaCard />
      </section>
      </div>
      </div>

      <div className="l-panel" data-stack>
      <Marquee />

      {/* ── 3 ways to split ── */}
      <Reveal id="rota" className="l-section">
        <div className="l-head">
          <span className="l-num" data-par>01</span>
          <h2><Words text="Turns, not arguments." /></h2>
          <p>Every chore belongs to someone, a room or a group. You pick how once, the rota handles every week after.</p>
        </div>
        <div className="l-ways">
          <Tilt className="l-paper l-way" style={{ ['--tilt' as string]: '-1deg' }}>
            <span className="l-way-label">To a person</span>
            <div className="l-chip"><span>Tidy your room</span><ArrowRight size={14} /><Face p={FAMILY[2]} size={26} /> Sara</div>
            <p>Daily, weekly on chosen days, or monthly.</p>
          </Tilt>
          <Tilt className="l-paper l-way" style={{ ['--tilt' as string]: '0.8deg' }}>
            <span className="l-way-label">To a group, taking turns</span>
            <RotationQueue />
            <p>The group does it in order. Next time, the next person is up.</p>
          </Tilt>
          <Tilt className="l-paper l-way" style={{ ['--tilt' as string]: '-0.6deg' }}>
            <span className="l-way-label">To a room</span>
            <div className="l-rooms-mini">
              {['Kitchen', 'Bathroom', 'Courtyard', 'Living room'].map((r, i) => <span key={r} style={{ animationDelay: `${i * 120}ms` }}>{r}</span>)}
            </div>
            <p>Click a room on the 3D house to see only its jobs.</p>
          </Tilt>
        </div>
      </Reveal>

      {/* ── the house ── */}
      </div>

      <div className="l-panel l-panel-band" data-stack>
      <Reveal id="house" className="l-band" as="div">
        <Torn />
        <div className="l-band-fill">
        <section className="l-section l-house">
        <div className="l-house-3d" data-par>
          <Suspense fallback={<div className="l-loading">Building the house…</div>}>
            <HomeProvider>
              <House3D showcase />
            </HomeProvider>
          </Suspense>
          <span className="l-note l-note-a">drag me</span>
        </div>
        <div className="l-house-copy">
          <span className="l-num" data-par>02</span>
          <h2><Words text="Every room has a job." /></h2>
          <p>Nouba is built on a 3D model of the actual house, both floors, the courtyard and the garage. Chores live in the rooms they belong to.</p>
          <ul className="l-inventory">
            {[
              ['Kitchen', 'dishes every night, mop on Saturday'],
              ['Bathroom', 'scrub on Wednesday'],
              ['Courtyard', 'sweep and mop, weekly'],
              ['Balcony', 'water the plants Tue and Fri'],
              ['Bedrooms', 'tidy your own, every day'],
            ].map(([room, what], i) => (
              <li key={room} style={{ transitionDelay: `${200 + i * 90}ms` }}><strong>{room}</strong><span className="l-dots" /><span>{what}</span></li>
            ))}
          </ul>
        </div>
        </section>
        </div>
        <Torn flip />
      </Reveal>
      </div>

      <div className="l-panel" data-stack>
      {/* ── saturday ── */}
      <Reveal id="saturday" className="l-section">
        <div className="l-head">
          <span className="l-num" data-par>03</span>
          <h2><Words text="Saturday, 10 am. Big clean." /></h2>
          <p>Pick who's in and which rooms need it. Nouba deals the rooms out evenly so everyone knows their part before the music goes on.</p>
        </div>
        <CleanDayDealer />
      </Reveal>

      </div>

      <div className="l-panel" data-stack>
      {/* ── streaks & avatars ── */}
      <Reveal className="l-section l-score">
        <div className="l-score-copy">
          <span className="l-num" data-par>04</span>
          <h2><Words text="Keeps score, quietly." /></h2>
          <p>Everyone gets a dashboard: what's left today, a streak, and a year of work as a grid. Group chores credit everyone who helped.</p>
          <StreakCounter />
        </div>
        <Tilt className="l-paper l-grid-card" style={{ ['--tilt' as string]: '0.6deg' }} par>
          <span className="l-way-label">Lina · the last 20 weeks</span>
          <ActivityDemo />
        </Tilt>
      </Reveal>

      <Reveal className="l-section l-faces-section">
        <div className="l-head l-head-center">
          <span className="l-num" data-par>05</span>
          <h2><Words text="Everyone gets a face." /></h2>
          <p>Animated avatars you can change down to the eyebrows. Go on, click one.</p>
        </div>
        <AvatarPlayground />
      </Reveal>

      </div>

      <div className="l-panel l-panel-last" data-stack>
      {/* ── end ── */}
      <Reveal className="l-end">
        <Tilt className="l-paper l-end-card" style={{ ['--tilt' as string]: '-1.2deg' }}>
          <span className="l-magnet" aria-hidden="true" />
          <h2><Words text="Put the rota on the fridge." /></h2>
          <p>Free for your household. Works on phones and laptops. Takes a minute to set up.</p>
          <button className="l-btn l-btn-ink l-btn-lg" data-magnet onClick={start}>{startLabel} <ArrowRight size={17} /></button>
        </Tilt>
      </Reveal>

      <footer className="l-foot">
        <Logo size={24} />
        <span>Made by hiki for the Gueracha family · Jean Bart, El Marsa, Algiers</span>
      </footer>
      </div>
    </div>
  )
}

/* ── hero rota card (interactive) ─────────────────────────────────────────── */

function RotaCard() {
  // past days are done; today's jobs can be ticked by the visitor
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const todays = ROTA.filter((r) => r.on(todayIdx))
  const done = todays.filter((r) => ticked[r.chore]).length

  return (
    <Tilt className="l-paper l-rota" style={{ ['--tilt' as string]: '1.6deg' }} par>
      <span className="l-tape" aria-hidden="true" />
      <header className="l-rota-head">
        <strong>This week</strong>
        <span className={`l-rota-count${done === todays.length && done > 0 ? ' is-all' : ''}`} key={done}>
          {done === todays.length && done > 0 ? 'All done tonight 🎉' : `${done} of ${todays.length} done tonight`}
        </span>
      </header>
      <table className="l-rota-table">
        <thead>
          <tr>
            <th />
            {DAYS.map((d, i) => <th key={d} className={i === todayIdx ? 'is-today' : ''}>{d.slice(0, 2)}</th>)}
          </tr>
        </thead>
        <tbody>
          {ROTA.map((row, r) => (
            <tr key={row.chore}>
              <th>{row.chore}</th>
              {DAYS.map((_, d) => {
                const who = row.on(d)
                const past = d < todayIdx
                const isToday = d === todayIdx
                const on = past || (isToday && !!ticked[row.chore])
                return (
                  <td key={d} className={`${isToday ? 'is-today' : ''}${d > todayIdx ? ' is-future' : ''}`}>
                    {who && (
                      <button
                        className={`l-cell${on ? ' is-done' : ''}`}
                        disabled={!isToday}
                        onClick={() => setTicked((t) => ({ ...t, [row.chore]: !t[row.chore] }))}
                        aria-label={`${row.chore}, ${who.name}${isToday ? (on ? ', done' : ', tap to tick') : ''}`}
                        style={{ animationDelay: `${300 + (r * 7 + d) * 28}ms` }}
                      >
                        <Face p={who} size={24} />
                        <Tick on={on} delay={past ? 900 + (r * 7 + d) * 30 : 0} />
                      </button>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="l-hand l-rota-hint">← tap tonight's jobs</p>
    </Tilt>
  )
}

/* ── marquee of chores ────────────────────────────────────────────────────── */

function Marquee() {
  const items = ['Wash the dishes', 'Take out the trash', 'Water the plants', 'Scrub the bathroom', 'Hoover the stairs', 'Mop the courtyard', 'Fold the laundry', 'Tidy your room', 'Wipe the fridge', 'Sweep the garage']
  return (
    <div className="l-marquee" aria-hidden="true">
      <div className="l-marquee-track">
        {[...items, ...items].map((t, i) => <span key={i}>{t}<i>✓</i></span>)}
      </div>
    </div>
  )
}

/* ── rotation queue: whoever's up moves to the back ───────────────────────── */

function RotationQueue() {
  const [order, setOrder] = useState<Person[]>([FAMILY[1], FAMILY[0], FAMILY[3]])
  useEffect(() => {
    const id = setInterval(() => setOrder((o) => [...o.slice(1), o[0]]), 2200)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="l-queue">
      <span className="l-queue-chore">Dishes</span>
      <div className="l-queue-row">
        {order.map((p, i) => (
          <span key={p.id} className={`l-queue-item${i === 0 ? ' is-up' : ''}`} style={{ transform: `translateX(${i * 46}px)` }}>
            <Face p={p} size={34} animated={i === 0} />
            {i === 0 && <em>up now</em>}
          </span>
        ))}
      </div>
      <RotateCw size={14} className="l-queue-icon" />
    </div>
  )
}

/* ── clean-day dealer ─────────────────────────────────────────────────────── */

const ROOMS = ['Kitchen', 'Living room', 'Bathroom', 'Stairs', 'Courtyard', 'Bedrooms', 'Balcony', 'Garage']

function CleanDayDealer() {
  const [round, setRound] = useState(0)
  const [who, setWho] = useState<string[]>(FAMILY.map((p) => p.id))
  const people = FAMILY.filter((p) => who.includes(p.id))
  // same rule as the app: rooms go round-robin; a re-deal starts from someone else
  const rooms = useMemo(() => ROOMS.map((_, i) => ROOMS[(i * 3 + round) % ROOMS.length]), [round])
  const hands = people.map((p, i) => ({ p, rooms: rooms.filter((_, r) => r % people.length === (i + round) % people.length) }))

  return (
    <div className="l-dealer">
      <div className="l-dealer-bar">
        <span className="l-way-label">Who's in?</span>
        <div className="l-dealer-who">
          {FAMILY.map((p) => (
            <button key={p.id} className={`l-toggle${who.includes(p.id) ? ' is-on' : ''}`} onClick={() => setWho((w) => (w.includes(p.id) ? (w.length > 1 ? w.filter((x) => x !== p.id) : w) : [...w, p.id]))}>
              <Face p={p} size={24} /> {p.name}
            </button>
          ))}
        </div>
        <button className="l-btn l-btn-line" onClick={() => setRound((r) => r + 1)}><Shuffle size={15} /> Deal again</button>
      </div>
      <div className="l-hands" style={{ gridTemplateColumns: `repeat(${people.length}, minmax(0, 1fr))` }}>
        {hands.map(({ p, rooms: rs }, i) => (
          <div key={p.id} className="l-hand-col">
            <div className="l-hand-who"><Face p={p} size={40} animated /> <strong>{p.name}</strong><span>{rs.length} rooms</span></div>
            {rs.map((room, j) => (
              <span key={`${round}-${who.join()}-${room}`} className="l-card" style={{ animationDelay: `${(j * people.length + i) * 70}ms`, ['--c' as string]: p.color, ['--r' as string]: `${((i + j) % 3) - 1}deg` }}>
                {room}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── streak + activity demo ───────────────────────────────────────────────── */

function StreakCounter() {
  const ref = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      let v = 0
      const id = setInterval(() => { v++; setN(v); if (v >= 14) clearInterval(id) }, 70)
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className="l-streak" ref={ref}>
      <span className="l-streak-n">{n}</span>
      <span className="l-streak-l">day streak<br /><em className="l-hand">and counting</em></span>
    </div>
  )
}

function ActivityDemo() {
  const cells = useMemo(() => {
    let x = 11
    return Array.from({ length: 20 * 7 }, (_, i) => {
      x = (x * 9301 + 49297) % 233280
      const r = x / 233280
      const recent = i / 140
      return r < 0.22 - recent * 0.15 ? 0 : Math.min(4, 1 + Math.floor(r * 4 * (0.45 + recent * 0.7)))
    })
  }, [])
  return (
    <div className="l-agrid">
      {cells.map((l, i) => <span key={i} className={`l-ag l${l}`} style={{ transitionDelay: `${Math.floor(i / 7) * 35 + (i % 7) * 12}ms` }} />)}
    </div>
  )
}

/* ── avatar playground ────────────────────────────────────────────────────── */

function AvatarPlayground() {
  const [faces, setFaces] = useState<AvatarConfig[]>(() => ['lina', 'yanis', 'sara', 'adam', 'maya', 'omar'].map(defaultAvatar))
  const [spin, setSpin] = useState<number | null>(null)
  return (
    <div className="l-faces">
      {faces.map((f, i) => (
        <button
          key={i}
          className={`l-face-btn${spin === i ? ' is-spin' : ''}`}
          onClick={() => {
            setSpin(i)
            setTimeout(() => setFaces((fs) => fs.map((x, j) => (j === i ? randomAvatar() : x))), 180)
            setTimeout(() => setSpin(null), 520)
          }}
          aria-label="Give this avatar a new look"
          style={{ animationDelay: `${i * 0.4}s` }}
        >
          <AvatarSvg config={f} size={i % 2 ? 92 : 108} />
        </button>
      ))}
    </div>
  )
}
