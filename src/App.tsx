import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { CalendarDays, Home, ListChecks, Users } from 'lucide-react'
import { useState } from 'react'
import { HomeProvider } from './state/home'
import { House3D } from './scene/House3D'
import { Dashboard, FloorSwitcher } from './components/Dashboard'
import { ChoreProvider, useChores } from './chores/store'
import { ChoresPanel } from './chores/ChoresPanel'
import { CalendarPage } from './chores/CalendarPage'
import { FamilyPage } from './chores/FamilyPage'
import { Avatar } from './chores/ui'

type Page = 'home' | 'chores' | 'calendar' | 'family'

function initialPage(): Page {
  const p = new URLSearchParams(window.location.search).get('page')
  if (p === 'chores' || p === 'calendar' || p === 'family') return p
  // someone opening an invite link lands on the chores
  return new URLSearchParams(window.location.search).get('invite') ? 'chores' : 'home'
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
          <Toggle className="nav-btn" value="home"><Home size={15} /> House</Toggle>
          <Toggle className="nav-btn" value="chores"><ListChecks size={15} /> Chores</Toggle>
          <Toggle className="nav-btn" value="calendar"><CalendarDays size={15} /> Calendar</Toggle>
          <Toggle className="nav-btn" value="family"><Users size={15} /> Family</Toggle>
        </ToggleGroup>
        <div className="topbar-right">
          {with3D && <FloorSwitcher />}
          {me && <Avatar member={me} size={28} />}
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
    </div>
  )
}

export default function App() {
  return (
    <HomeProvider>
      <ChoreProvider>
        <Shell />
      </ChoreProvider>
    </HomeProvider>
  )
}
