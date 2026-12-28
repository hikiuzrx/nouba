import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { ROOMS, type Device, type Room } from '../data/house'

interface HomeState {
  rooms: Room[]
  selectedRoomId: string | null
  /** which floors are rendered in 3D: 'all' or a level */
  floorView: 'all' | number
}

type Action =
  | { type: 'select'; roomId: string | null }
  | { type: 'floorView'; value: HomeState['floorView'] }
  | { type: 'toggle'; deviceId: string; on?: boolean }
  | { type: 'level'; deviceId: string; level: number }
  | { type: 'scene'; scene: SceneName }

export type SceneName = 'away' | 'home' | 'night'

function mapDevices(rooms: Room[], fn: (d: Device, r: Room) => Device): Room[] {
  return rooms.map((r) => ({ ...r, devices: r.devices.map((d) => fn(d, r)) }))
}

function reducer(state: HomeState, action: Action): HomeState {
  switch (action.type) {
    case 'select':
      return { ...state, selectedRoomId: action.roomId }
    case 'floorView':
      return { ...state, floorView: action.value }
    case 'toggle':
      return {
        ...state,
        rooms: mapDevices(state.rooms, (d) =>
          d.id === action.deviceId ? { ...d, on: action.on ?? !d.on } : d,
        ),
      }
    case 'level':
      return {
        ...state,
        rooms: mapDevices(state.rooms, (d) => (d.id === action.deviceId ? { ...d, level: action.level } : d)),
      }
    case 'scene':
      return {
        ...state,
        rooms: mapDevices(state.rooms, (d, r) => {
          switch (action.scene) {
            case 'away':
              if (d.kind === 'lock' || d.kind === 'camera' || d.kind === 'sensor') return { ...d, on: true }
              if (d.kind === 'shutter') return { ...d, level: 0 }
              return { ...d, on: false }
            case 'night':
              if (d.kind === 'lock' || d.kind === 'sensor' || d.kind === 'camera') return { ...d, on: true }
              if (d.kind === 'shutter') return { ...d, level: 0 }
              if (d.kind === 'light') return { ...d, on: r.outdoor === true, level: 30 }
              if (d.kind === 'tv') return { ...d, on: false }
              return d
            case 'home':
              if (d.kind === 'lock') return { ...d, on: false }
              if (d.kind === 'shutter') return { ...d, level: 80 }
              if (d.kind === 'light') return { ...d, on: !r.outdoor, level: 80 }
              return d
          }
        }),
      }
  }
}

interface HomeContextValue extends HomeState {
  dispatch: React.Dispatch<Action>
  selectedRoom: Room | null
  stats: {
    powerWatts: number
    lightsOn: number
    devicesOn: number
    devicesTotal: number
    allLocked: boolean
    avgTemp: number
  }
}

const HomeContext = createContext<HomeContextValue | null>(null)

/** `?view=0` / `?view=1` opens a floor directly; anything else shows the exterior. */
function initialFloorView(): HomeState['floorView'] {
  const v = new URLSearchParams(window.location.search).get('view')
  return v === '0' || v === '1' ? Number(v) : 'all'
}

export function HomeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    rooms: ROOMS,
    selectedRoomId: null,
    floorView: initialFloorView(),
  })

  const value = useMemo<HomeContextValue>(() => {
    const devices = state.rooms.flatMap((r) => r.devices)
    const indoor = state.rooms.filter((r) => !r.outdoor)
    return {
      ...state,
      dispatch,
      selectedRoom: state.rooms.find((r) => r.id === state.selectedRoomId) ?? null,
      stats: {
        powerWatts: devices.reduce((s, d) => {
          if (!d.on) return s
          // lights scale with brightness
          return s + (d.kind === 'light' ? (d.watts * (d.level ?? 100)) / 100 : d.watts)
        }, 0),
        lightsOn: devices.filter((d) => d.kind === 'light' && d.on).length,
        devicesOn: devices.filter((d) => d.on && d.kind !== 'shutter').length,
        devicesTotal: devices.filter((d) => d.kind !== 'shutter').length,
        allLocked: devices.filter((d) => d.kind === 'lock').every((d) => d.on),
        avgTemp: indoor.reduce((s, r) => s + r.temperature, 0) / indoor.length,
      },
    }
  }, [state])

  return <HomeContext.Provider value={value}>{children}</HomeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHome() {
  const ctx = useContext(HomeContext)
  if (!ctx) throw new Error('useHome must be used inside <HomeProvider>')
  return ctx
}
