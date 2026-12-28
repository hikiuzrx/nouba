import { Slider } from '@base-ui/react/slider'
import { Switch } from '@base-ui/react/switch'
import {
  AirVent, Camera, Flame, Lightbulb, Lock, LockOpen, PanelTop, Radar, Tv, type LucideIcon,
} from 'lucide-react'
import type { Device } from '../data/house'
import { useHome } from '../state/home'

const ICONS: Record<Device['kind'], LucideIcon> = {
  light: Lightbulb,
  ac: AirVent,
  radiator: Flame,
  tv: Tv,
  lock: Lock,
  shutter: PanelTop,
  sensor: Radar,
  camera: Camera,
}

function levelSpec(d: Device) {
  switch (d.kind) {
    case 'light':
      return { min: 5, max: 100, unit: '%', label: 'Brightness' }
    case 'shutter':
      return { min: 0, max: 100, unit: '%', label: 'Open' }
    case 'ac':
    case 'radiator':
      return { min: 16, max: 30, unit: '°C', label: 'Target' }
    default:
      return null
  }
}

function statusText(d: Device) {
  if (d.kind === 'lock') return d.on ? 'Locked' : 'Unlocked'
  if (d.kind === 'shutter') return `${d.level ?? 0}% open`
  if (d.kind === 'sensor' || d.kind === 'camera') return d.on ? 'Armed' : 'Disarmed'
  return d.on ? 'On' : 'Off'
}

export function DeviceRow({ device }: { device: Device }) {
  const { dispatch } = useHome()
  const Icon = device.kind === 'lock' && !device.on ? LockOpen : ICONS[device.kind]
  const spec = levelSpec(device)
  const hasSwitch = device.kind !== 'shutter'
  const active = device.kind === 'shutter' ? (device.level ?? 0) > 0 : device.on

  return (
    <div className={`device${active ? ' is-on' : ''}`} data-kind={device.kind}>
      <div className="device-head">
        <span className="device-icon"><Icon size={16} /></span>
        <div className="device-meta">
          <span className="device-name">{device.name}</span>
          <span className="device-status">{statusText(device)}</span>
        </div>
        {hasSwitch && (
          <Switch.Root
            className="switch"
            checked={device.on}
            onCheckedChange={(on) => dispatch({ type: 'toggle', deviceId: device.id, on })}
            aria-label={`${device.name} power`}
          >
            <Switch.Thumb className="switch-thumb" />
          </Switch.Root>
        )}
      </div>
      {spec && device.level !== undefined && (
        <Slider.Root
          className="slider"
          min={spec.min}
          max={spec.max}
          value={device.level}
          disabled={hasSwitch && !device.on}
          onValueChange={(v) => dispatch({ type: 'level', deviceId: device.id, level: v })}
        >
          <div className="slider-label">
            <span>{spec.label}</span>
            <span>{device.level}{spec.unit}</span>
          </div>
          <Slider.Control className="slider-control">
            <Slider.Track className="slider-track">
              <Slider.Indicator className="slider-indicator" />
              <Slider.Thumb className="slider-thumb" aria-label={spec.label} />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      )}
    </div>
  )
}
