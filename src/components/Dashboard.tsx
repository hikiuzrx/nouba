import { Meter } from '@base-ui/react/meter'
import { Tabs } from '@base-ui/react/tabs'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { Droplets, Home, Moon, Plane, ShieldCheck, ShieldAlert, Thermometer, Zap, Lightbulb } from 'lucide-react'
import { FLOORS } from '../data/house'
import { useHome, type SceneName } from '../state/home'
import { DeviceRow } from './DeviceRow'

const MAX_POWER = 6000

function Kpi({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="kpi">
      <span className="kpi-icon">{icon}</span>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  )
}

function Overview() {
  const { stats, rooms, dispatch } = useHome()
  const kw = stats.powerWatts / 1000

  return (
    <div className="stack">
      <div className="kpi-grid">
        <Kpi icon={<Zap size={16} />} label="Power now" value={`${kw.toFixed(2)} kW`} />
        <Kpi icon={<Thermometer size={16} />} label="Avg indoor" value={`${stats.avgTemp.toFixed(1)}°C`} />
        <Kpi icon={<Lightbulb size={16} />} label="Lights on" value={`${stats.lightsOn}`} />
        <Kpi
          icon={stats.allLocked ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
          label="Security"
          value={stats.allLocked ? 'Secured' : 'Unlocked'}
          hint={`${stats.devicesOn}/${stats.devicesTotal} devices active`}
        />
      </div>

      <Meter.Root className="meter" value={stats.powerWatts} max={MAX_POWER}>
        <div className="meter-head">
          <Meter.Label>Load vs. {MAX_POWER / 1000} kW contract</Meter.Label>
          <Meter.Value />
        </div>
        <Meter.Track className="meter-track">
          <Meter.Indicator className="meter-indicator" />
        </Meter.Track>
      </Meter.Root>

      <section>
        <h3 className="section-title">Rooms</h3>
        <ul className="room-list">
          {rooms.map((r) => {
            const on = r.devices.filter((d) => d.on && d.kind !== 'shutter').length
            return (
              <li key={r.id}>
                <button className="room-row" onClick={() => dispatch({ type: 'select', roomId: r.id })}>
                  <span className="room-dot" style={{ background: r.color }} />
                  <span className="room-row-name">{r.name}</span>
                  <span className="room-row-floor">{FLOORS[r.floor].name.split(' ')[0]}</span>
                  <span className="room-row-temp">{r.temperature}°</span>
                  <span className={`room-row-count${on ? ' is-on' : ''}`}>{on}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function RoomDetail() {
  const { selectedRoom } = useHome()
  if (!selectedRoom) {
    return <p className="empty">Select a room in the 3D view or from the Overview list.</p>
  }
  return (
    <div className="stack">
      <header className="room-head">
        <div>
          <h2>{selectedRoom.name}</h2>
          <span className="muted">{FLOORS[selectedRoom.floor].name}{selectedRoom.outdoor ? ' · outdoor' : ''}</span>
        </div>
        <div className="room-climate">
          <span><Thermometer size={14} /> {selectedRoom.temperature}°C</span>
          <span><Droplets size={14} /> {selectedRoom.humidity}%</span>
        </div>
      </header>
      <div className="stack-sm">
        {selectedRoom.devices.map((d) => <DeviceRow key={d.id} device={d} />)}
      </div>
    </div>
  )
}

const SCENES: { id: SceneName; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <Home size={16} /> },
  { id: 'away', label: 'Away', icon: <Plane size={16} /> },
  { id: 'night', label: 'Night', icon: <Moon size={16} /> },
]

export function Dashboard() {
  const { selectedRoomId, dispatch } = useHome()
  return (
    <aside className="panel">
      <div className="scenes">
        {SCENES.map((s) => (
          <button key={s.id} className="scene-btn" onClick={() => dispatch({ type: 'scene', scene: s.id })}>
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>

      <Tabs.Root className="tabs" value={selectedRoomId ? 'room' : 'overview'}
        onValueChange={(v) => { if (v === 'overview') dispatch({ type: 'select', roomId: null }) }}>
        <Tabs.List className="tabs-list">
          <Tabs.Tab className="tab" value="overview">Overview</Tabs.Tab>
          <Tabs.Tab className="tab" value="room" disabled={!selectedRoomId}>Room</Tabs.Tab>
          <Tabs.Indicator className="tab-indicator" />
        </Tabs.List>
        <Tabs.Panel className="tab-panel" value="overview"><Overview /></Tabs.Panel>
        <Tabs.Panel className="tab-panel" value="room"><RoomDetail /></Tabs.Panel>
      </Tabs.Root>
    </aside>
  )
}

export function FloorSwitcher() {
  const { floorView, dispatch } = useHome()
  const value = [String(floorView)]
  return (
    <ToggleGroup
      className="floor-switch"
      value={value}
      onValueChange={(v) => {
        if (!v.length) return
        const next = v[v.length - 1]
        dispatch({ type: 'floorView', value: next === 'all' ? 'all' : Number(next) })
      }}
    >
      <Toggle className="floor-btn" value="all">All floors</Toggle>
      {FLOORS.map((f) => (
        <Toggle key={f.level} className="floor-btn" value={String(f.level)}>{f.name}</Toggle>
      ))}
    </ToggleGroup>
  )
}
