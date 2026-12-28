import { ArrowRight, Box, CalendarDays, Check, Flame, Mail, Moon, Palette, Repeat, Sparkles, Users } from 'lucide-react'
import { lazy, Suspense, useMemo, type ReactNode } from 'react'
import { AvatarSvg } from '../avatar/AvatarSvg'
import { defaultAvatar } from '../avatar/types'
import { Logo } from '../brand/Logo'
import { navigate } from '../router'
import { HomeProvider } from '../state/home'
import { ThemeToggle } from '../theme'

const House3D = lazy(() => import('../scene/House3D').then((m) => ({ default: m.House3D })))

const FACES = ['ramzi', 'lina', 'yanis', 'sara', 'adam', 'maya']

export function Landing({ signedIn }: { signedIn: boolean }) {
  const go = (to: string) => navigate(to)
  const cta = signedIn ? { label: 'Open my dashboard', to: '/app' } : { label: 'Get started — it’s free', to: '/signup' }

  return (
    <div className="landing">
      <div className="orbs" aria-hidden="true"><span /><span /><span /><span /></div>

      <header className="land-nav glass">
        <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
        <nav className="land-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#preview">Preview</a>
        </nav>
        <div className="land-actions">
          <ThemeToggle />
          {signedIn ? (
            <button className="btn btn-primary" onClick={() => go('/app')}>Dashboard <ArrowRight size={15} /></button>
          ) : (
            <>
              <button className="btn btn-ghost hide-sm" onClick={() => go('/login')}>Sign in</button>
              <button className="btn btn-primary" onClick={() => go('/signup')}>Get started</button>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow glass"><Sparkles size={14} /> Smart house · chore planner</span>
          <h1>
            Your home,<br />
            <span className="grad">shared fairly.</span>
          </h1>
          <p className="hero-sub">
            HQHM turns housework into a shared plan. Invite the family, split chores by person, room or group,
            plan clean days together and watch everyone’s streaks grow — on a 3D model of your actual house.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary btn-lg" onClick={() => go(cta.to)}>{cta.label} <ArrowRight size={17} /></button>
            {!signedIn && <button className="btn btn-glass btn-lg" onClick={() => go('/login')}>I have an account</button>}
          </div>
          <div className="hero-faces">
            <div className="face-stack">
              {FACES.slice(0, 5).map((s, i) => (
                <span key={s} style={{ zIndex: 10 - i }}><AvatarSvg config={defaultAvatar(s)} size={40} animated={i === 0} /></span>
              ))}
            </div>
            <span className="muted">Animated avatars for every family member</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-frame glass">
            <Suspense fallback={<div className="hero-loading"><span className="spinner" /></div>}>
              <HomeProvider>
                <House3D showcase />
              </HomeProvider>
            </Suspense>
          </div>
          <div className="float-card glass fc-1">
            <span className="fc-check"><Check size={14} /></span>
            <div>
              <strong>Wash the dishes</strong>
              <span className="muted small">Lina · just now</span>
            </div>
            <AvatarSvg config={defaultAvatar('lina')} size={34} />
          </div>
          <div className="float-card glass fc-2">
            <Flame size={18} className="fc-flame" />
            <div>
              <strong>12-day streak</strong>
              <span className="muted small">Yanis is on fire</span>
            </div>
          </div>
          <div className="float-card glass fc-3">
            <div>
              <strong>🧹 Saturday clean</strong>
              <span className="muted small">4 people · 6 areas</span>
            </div>
            <div className="face-stack sm">
              {FACES.slice(1, 5).map((s) => <span key={s}><AvatarSvg config={defaultAvatar(s)} size={26} animated={false} /></span>)}
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="land-section">
        <SectionHead kicker="Features" title="Everything a busy house needs" sub="Built for families, flatmates and anyone tired of arguing over the dishes." />
        <div className="feature-grid">
          <Feature icon={<Users size={20} />} title="Invite the family" text="Send a personal sign-up link by e-mail. Everyone gets their own account, dashboard and avatar." />
          <Feature icon={<Repeat size={20} />} title="Split it fairly" text="Assign chores to a person, a room or a group — together or taking turns, daily, weekly or monthly." />
          <Feature icon={<CalendarDays size={20} />} title="Clean days" text="Plan a big clean, pick who joins and HQHM divides the rooms between them automatically." />
          <Feature icon={<Box size={20} />} title="Your house in 3D" text="Click a room on the 3D model of your home to see exactly what needs doing there." />
          <Feature icon={<Flame size={20} />} title="Streaks & activity" text="A year-long activity grid, live KPIs and a feed where group chores show everyone who helped." />
          <Feature icon={<Palette size={20} />} title="Avatars & themes" text="Fully customizable animated avatars, plus light, dark and a warm night mode for late evenings." />
        </div>
      </section>

      <section id="how" className="land-section">
        <SectionHead kicker="How it works" title="Up and running in a minute" />
        <ol className="steps">
          <Step n={1} icon={<Sparkles size={18} />} title="Create your home" text="Sign up — your household starts with a few example chores you can keep or change." />
          <Step n={2} icon={<Mail size={18} />} title="Invite everyone" text="Add family members on the Family page; each one gets a link to create their account." />
          <Step n={3} icon={<Check size={18} />} title="Tick things off" text="Everyone sees their own day, ticks chores off and the whole house stays in sync." />
        </ol>
      </section>

      <section id="preview" className="land-section">
        <SectionHead kicker="Preview" title="A dashboard for every member" sub="Live KPIs, a big calendar and a GitHub-style activity grid." />
        <MiniDashboard />
      </section>

      <section className="land-cta glass">
        <div className="cta-faces">
          {FACES.map((s, i) => <span key={s} style={{ animationDelay: `${i * 0.3}s` }}><AvatarSvg config={defaultAvatar(s)} size={56} /></span>)}
        </div>
        <h2>Ready for a fairer house?</h2>
        <p className="muted">Free, private to your household, and works on phone and desktop.</p>
        <button className="btn btn-primary btn-lg" onClick={() => go(cta.to)}>{cta.label} <ArrowRight size={17} /></button>
      </section>

      <footer className="land-foot">
        <Logo size={24} />
        <span className="muted small"><Moon size={12} /> Made for homes that share the work · {new Date().getFullYear()}</span>
      </footer>
    </div>
  )
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <header className="sec-head">
      <span className="kicker">{kicker}</span>
      <h2>{title}</h2>
      {sub && <p className="muted">{sub}</p>}
    </header>
  )
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <article className="feature glass hoverable">
      <span className="feature-icon">{icon}</span>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
    </article>
  )
}

function Step({ n, icon, title, text }: { n: number; icon: ReactNode; title: string; text: string }) {
  return (
    <li className="step glass hoverable">
      <span className="step-n">{n}</span>
      <span className="step-icon">{icon}</span>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
    </li>
  )
}

/** Static preview of the member dashboard (no data needed). */
function MiniDashboard() {
  const cells = useMemo(() => {
    let x = 7
    return Array.from({ length: 26 * 7 }, (_, i) => {
      x = (x * 9301 + 49297) % 233280
      const r = x / 233280
      const recent = i / (26 * 7)
      return r < 0.25 ? 0 : Math.min(4, Math.ceil(r * 4 * (0.4 + recent)))
    })
  }, [])
  return (
    <div className="mini-dash glass">
      <div className="mini-hero">
        <AvatarSvg config={defaultAvatar('ramzi')} size={72} />
        <div>
          <span className="muted small">Good evening</span>
          <strong className="mini-name">Ramzi</strong>
          <span className="muted small">1 of 3 chores left today</span>
        </div>
        <div className="mini-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" className="arc" /></svg><strong>67%</strong></div>
      </div>
      <div className="mini-kpis">
        {[['Finished today', '2'], ['Still to do', '1'], ['Day streak', '12 days'], ['This week', '17']].map(([l, v]) => (
          <div key={l} className="mini-kpi"><span className="muted small">{l}</span><strong>{v}</strong></div>
        ))}
      </div>
      <div className="mini-grid">
        {cells.map((l, i) => <span key={i} className={`agrid-cell l${l}`} />)}
      </div>
    </div>
  )
}
