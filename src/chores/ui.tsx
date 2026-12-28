import { Checkbox } from '@base-ui/react/checkbox'
import { Dialog } from '@base-ui/react/dialog'
import { Select } from '@base-ui/react/select'
import { Check, ChevronDown, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { FLOORS, ROOMS } from '../data/house'
import type { Member } from './types'
import { AvatarSvg } from '../avatar/AvatarSvg'
import { defaultAvatar } from '../avatar/types'

export function Modal({ open, onOpenChange, title, children, footer }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="modal-backdrop" />
        <Dialog.Popup className="modal">
          <header className="modal-head">
            <Dialog.Title className="modal-title">{title}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close"><X size={16} /></Dialog.Close>
          </header>
          <div className="modal-body">{children}</div>
          {footer && <footer className="modal-foot">{footer}</footer>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export interface Option {
  value: string
  label: string
  hint?: string
}

export function SelectField({ label, value, onChange, options, placeholder = 'Select…' }: {
  label: string
  value: string
  onChange: (v: string) => void
  options: Option[]
  placeholder?: string
}) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <Select.Root value={value} onValueChange={(v) => v !== null && onChange(String(v))} items={options}>
        <Select.Trigger className="select-trigger">
          <Select.Value placeholder={placeholder} />
          <Select.Icon className="select-icon"><ChevronDown size={14} /></Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="select-positioner" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className="select-popup">
              <Select.List>
                {options.map((o) => (
                  <Select.Item key={o.value} value={o.value} className="select-item">
                    <Select.ItemIndicator className="select-check"><Check size={13} /></Select.ItemIndicator>
                    <Select.ItemText>{o.label}</Select.ItemText>
                    {o.hint && <span className="select-hint">{o.hint}</span>}
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  )
}

export function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    // not a <label>: Base UI's checkbox would receive the click twice and toggle back
    <div className="check-row">
      <Checkbox.Root className="checkbox" checked={checked} onCheckedChange={onChange}>
        <Checkbox.Indicator className="checkbox-indicator"><Check size={12} /></Checkbox.Indicator>
      </Checkbox.Root>
      <span className="check-row-text" onClick={() => onChange(!checked)}>{children}</span>
    </div>
  )
}

export function TextField({ label, value, onChange, type = 'text', placeholder }: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input className="input" type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Avatar({ member, size = 24, animated }: { member?: Member; size?: number; animated?: boolean }) {
  if (!member) return null
  const config = member.avatar ?? defaultAvatar(member.id)
  return (
    <span
      className={`avatar${member.status === 'invited' ? ' is-invited' : ''}`}
      style={{ width: size, height: size }}
      title={member.status === 'invited' ? `${member.name} (invited)` : member.name}
    >
      <AvatarSvg config={config} size={size} animated={animated ?? size >= 40} title={member.name} />
    </span>
  )
}

export function AvatarStack({ members }: { members: (Member | undefined)[] }) {
  return <span className="avatar-stack">{members.map((m, i) => <Avatar key={m?.id ?? i} member={m} size={22} />)}</span>
}

/** Room choices for chores, grouped by floor; null id = whole house. */
export const AREA_OPTIONS: Option[] = [
  { value: 'house', label: 'Whole house' },
  ...ROOMS.map((r) => ({ value: r.id, label: r.name, hint: FLOORS[r.floor].name })),
]

export function areaName(id: string | null): string {
  if (!id) return 'Whole house'
  return ROOMS.find((r) => r.id === id)?.name ?? 'Area'
}
