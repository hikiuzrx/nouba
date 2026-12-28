import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { CalendarDays, Home, LayoutDashboard, ListChecks, Users } from 'lucide-react'
import { useState } from 'react'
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

function initialPage(): Page {
  const p = new URLSearchParams(window.location.search).get('page')
  if (p === 'home' || p === 'chores' || p === 'calendar' || p === 'family' || p === 'me') return p
  // everyone starts on their own dashboard (including people opening an invite link)
  return 'me'
}

function Shell() {
  const [page, setPage] = useState<Page>(initialPage)
  const { state, member } = useChores()
  const me = member(state.meId)
  const with3D = page === 'home' || page === 'chores'

  return (
    <div className={`app${with3D ? '' : ' app-full'}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <strong>HQHM</strong>
          <span className="muted">Smart House · Chores</span>
        </div>
        <ToggleGroup className="nav" value={[page]} onValueChange={(v) => v.length && setPage(v[0] as Page)}>
          <Toggle className="nav-btn" value="me"><LayoutDashboard size={15} /> Me</Toggle>
          <Toggle className="nav-btn" value="home"><Home size={15} /> House</Toggle>
          <Toggle className="nav-btn" value="chores"><ListChecks size={15} /> Chores</Toggle>
          <Toggle className="nav-btn" value="calendar"><CalendarDays size={15} /> Calendar</Toggle>
          <Toggle className="nav-btn" value="family"><Users size={15} /> Family</Toggle>
        </ToggleGroup>
        <div className="topbar-right">
          {with3D && <FloorSwitcher />}
          <ThemeToggle />
          {me && <button className="avatar-btn" onClick={() => setPage('me')} title="My dashboard"><Avatar member={me} size={32} animated /></button>}
        </div>
      </header>
      {with3D && (
        <main className="viewport">
          <House3D />
          <p className="hint">Drag to orbit · scroll to zoom · click a room to {page === 'chores' ? 'filter its chores' : 'inspect'}</p>
        </main>
      )}
      {page === 'home' && <Dashboard />}
      {page === 'chores' && <ChoresPanel />}
      {page === 'calendar' && <CalendarPage />}
      {page === 'family' && <FamilyPage />}
      {page === 'me' && <MyDashboard />}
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
