import { HomeProvider } from './state/home'
import { House3D } from './scene/House3D'
import { Dashboard, FloorSwitcher } from './components/Dashboard'

export default function App() {
  return (
    <HomeProvider>
      <div className="app">
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" />
            <strong>HQHM</strong>
            <span className="muted">Smart House Management</span>
          </div>
          <FloorSwitcher />
        </header>
        <main className="viewport">
          <House3D />
          <p className="hint">Drag to orbit · scroll to zoom · click a room to inspect · click a device dot to toggle it</p>
        </main>
        <Dashboard />
      </div>
    </HomeProvider>
  )
}
