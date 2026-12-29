import { CalendarDays, Home, LayoutDashboard, ListChecks, LogOut, Users } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AuthPage } from './auth/AuthPage'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { Logo, LogoMark } from './brand/Logo'
import { Landing } from './landing/Landing'
import { navigate, useLocation, withTransition } from './router'
import { HomeProvider } from './state/home'
import { House3D } from './scene/House3D'
import { Dashboard, FloorSwitcher } from './components/Dashboard'
import { ChoreProvider, useChores } from './chores/store'
import { ChoresPanel } from './chores/ChoresPanel'
import { CalendarPage } from './chores/CalendarPage'
import { FamilyPage } from './chores/FamilyPage'
import { Avatar } from './chores/ui'
import { MyDashboard } from './dashboard/MyDashboard'
import { ThemeProvider, ThemeToggle } from './theme'

type Page = 'me' | 'home' | 'chores' | 'calendar' | 'family'

const NAV: { id: Page; label: string; icon: ReactNode }[] = [
  { id: 'me', label: 'Me', icon: <LayoutDashboard size={16} /> },
  { id: 'home', label: 'House', icon: <Home size={16} /> },
  { id: 'chores', label: 'Chores', icon: <ListChecks size={16} /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={16} /> },
  { id: 'family', label: 'Family', icon: <Users size={16} /> },
]

function initialPage(): Page {
  const p = new URLSearchParams(window.location.search).get('page')
  return NAV.some((n) => n.id === p) ? (p as Page) : 'me'
}

/** Pill navigation with an indicator that slides to the active tab. */
function NavBar({ page, onChange, className = '' }: { page: Page; onChange: (p: Page) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState({ left: 0, width: 0 })

  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current?.querySelector<HTMLElement>(`[data-id="${page}"]`)
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [page])

  return (
    <nav className={`nav2 ${className}`} ref={ref} aria-label="Main">
      <span className="nav2-pill" style={{ transform: `translateX(${pill.left}px)`, width: pill.width }} />
      {NAV.map((n) => (
        <button key={n.id} data-id={n.id} className={`nav2-btn${page === n.id ? ' is-active' : ''}`} onClick={() => onChange(n.id)} aria-current={page === n.id ? 'page' : undefined}>
          {n.icon}
          <span>{n.label}</span>
        </button>
      ))}
    </nav>
  )
}

/** Avatar button with a small glass menu (dashboard, sign out). */
function AccountMenu({ onDashboard }: { onDashboard: () => void }) {
  const { state, member } = useChores()
  const { user, signOut } = useAuth()
  const me = member(state.meId)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  if (!me) return null
  return (
    <div className="account" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title="Account">
        <Avatar member={me} size={36} animated />
      </button>
      {open && (
        <div className="account-menu glass" role="menu">
          <div className="account-who">
            <strong>{me.name}</strong>
            <span className="muted small">{user?.email}</span>
          </div>
          <button role="menuitem" onClick={() => { setOpen(false); onDashboard() }}><LayoutDashboard size={15} /> My dashboard</button>
          <button role="menuitem" className="danger" onClick={() => { navigate('/', { dir: 'back' }); void signOut() }}><LogOut size={15} /> Sign out</button>
        </div>
      )}
    </div>
  )
}

function Shell() {
  const [page, setPage] = useState<Page>(initialPage)
  const { sync } = useChores()
  const with3D = page === 'home' || page === 'chores'

  const go = (p: Page) => {
    if (p === page) return
    const from = NAV.findIndex((n) => n.id === page)
    const to = NAV.findIndex((n) => n.id === p)
    withTransition(() => {
      const url = new URL(window.location.href)
      url.searchParams.set('page', p)
      window.history.replaceState(null, '', url)
      setPage(p)
    }, to > from ? 'forward' : 'back')
  }

  return (
    <div className="app2">
      <div className="orbs" aria-hidden="true"><span /><span /><span /><span /></div>
      <header className="topbar2">
        <div className="brand">
          <Logo size={30} onClick={() => navigate('/', { dir: 'back' })} />
          <span className={`sync-dot sync-${sync}`} title={sync === 'offline' ? 'Offline — changes are kept on this device' : sync === 'saving' ? 'Saving…' : 'Synced'} />
        </div>
        <NavBar page={page} onChange={go} />
        <div className="topbar-right">
          {with3D && <FloorSwitcher />}
          <ThemeToggle />
          <AccountMenu onDashboard={() => go('me')} />
        </div>
      </header>

      <main className={`stage ${with3D ? 'stage-split' : 'stage-full'}`}>
        {with3D && (
          <div className="viewport stage-view">
            <House3D />
            <p className="hint">Drag to orbit · scroll to zoom · click a room to {page === 'chores' ? 'filter its chores' : 'inspect'}</p>
          </div>
        )}
        <div key={page} className="page-anim" data-page={page}>
          {page === 'home' && <Dashboard />}
          {page === 'chores' && <ChoresPanel />}
          {page === 'calendar' && <CalendarPage />}
          {page === 'family' && <FamilyPage />}
          {page === 'me' && <MyDashboard />}
        </div>
      </main>
      <NavBar page={page} onChange={go} className="tabbar" />
    </div>
  )
}

function Splash() {
  return (
    <div className="splash">
      <LogoMark size={132} mode="intro" />
    </div>
  )
}

/** '/' landing · '/login' · '/signup' · '/app' (signed in only). */
function Root() {
  const { status, user, expired } = useAuth()
  const loc = useLocation()
  const path = loc.split('?')[0]
  const isAuthPage = path === '/login' || path === '/signup'
  const isApp = path === '/app'

  useEffect(() => {
    if (status === 'signed-out' && isApp) navigate('/login', { replace: true, dir: 'fade' })
    if (status === 'signed-in' && isAuthPage) navigate('/app', { replace: true, dir: 'fade' })
  }, [status, isApp, isAuthPage])

  if (status === 'loading' && (isApp || isAuthPage)) return <Splash />
  if (isAuthPage && status !== 'signed-in') return <AuthPage key={path} mode={path === '/login' ? 'login' : 'signup'} />
  if (isApp && user) {
    return (
      <HomeProvider>
        <ChoreProvider key={user.id} userId={user.id} meId={user.memberId} onSignedOut={expired}>
          <Shell />
        </ChoreProvider>
      </HomeProvider>
    )
  }
  if (isApp || isAuthPage) return <Splash />
  return <Landing signedIn={status === 'signed-in'} />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ThemeProvider>
  )
}
