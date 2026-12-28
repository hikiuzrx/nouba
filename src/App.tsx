import { CalendarDays, Home, LayoutDashboard, ListChecks, Users } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
function NavBar({ page, onChange }: { page: Page; onChange: (p: Page) => void }) {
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
    <nav className="nav2" ref={ref} aria-label="Main">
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

function Shell() {
  const [page, setPage] = useState<Page>(initialPage)
  const { state, member, sync } = useChores()
  const me = member(state.meId)
  const with3D = page === 'home' || page === 'chores'

  const go = (p: Page) => {
    if (p === page) return
    const url = new URL(window.location.href)
    url.searchParams.set('page', p)
    url.searchParams.delete('invite')
    window.history.replaceState(null, '', url)
    setPage(p)
  }

  return (
    <div className="app2">
      <header className="topbar2">
        <div className="brand">
          <span className="brand-mark" />
          <strong>HQHM</strong>
          <span className={`sync-dot sync-${sync}`} title={sync === 'offline' ? 'Offline — changes are kept on this device' : 'Synced'} />
        </div>
        <NavBar page={page} onChange={go} />
        <div className="topbar-right">
          {with3D && <FloorSwitcher />}
          <ThemeToggle />
          {me && (
            <button className="avatar-btn" onClick={() => go('me')} title="My dashboard">
              <Avatar member={me} size={36} animated />
            </button>
          )}
        </div>
      </header>

      <main className={`stage ${with3D ? 'stage-split' : 'stage-full'}`}>
        {with3D && (
          <div className="viewport stage-view">
            <House3D />
            <p className="hint">Drag to orbit · scroll to zoom · click a room to {page === 'chores' ? 'filter its chores' : 'inspect'}</p>
          </div>
        )}
        <div key={page} className="page-anim">
          {page === 'home' && <Dashboard />}
          {page === 'chores' && <ChoresPanel />}
          {page === 'calendar' && <CalendarPage />}
          {page === 'family' && <FamilyPage />}
          {page === 'me' && <MyDashboard />}
        </div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <HomeProvider>
        <ChoreProvider>
          <Shell />
        </ChoreProvider>
      </HomeProvider>
    </ThemeProvider>
  )
}
