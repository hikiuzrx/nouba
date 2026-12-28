import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { useState } from 'react'
import { FLOORS, ROOMS } from '../data/house'
import { today, WEEKDAYS_SHORT } from './dates'
import { splitAreas, uid } from './logic'
import { useChores } from './store'
import { useChoreActions } from './activity'
import { EVERYONE, type Chore, type Repeat } from './types'
import { AREA_OPTIONS, CheckRow, Modal, SelectField, TextField } from './ui'

/** Create or edit a chore: what, where (area), who (person or group, optionally rotating), when. */
export function ChoreDialog({ open, onOpenChange, initial, defaultArea, defaultDate }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial?: Chore
  defaultArea?: string | null
  defaultDate?: string
}) {
  const { state, dispatch } = useChores()
  const act = useChoreActions()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [area, setArea] = useState(initial ? initial.areaId ?? 'house' : defaultArea ?? 'house')
  const [who, setWho] = useState<'person' | 'group'>(initial?.assignment.kind ?? 'person')
  const [memberId, setMemberId] = useState(initial?.assignment.kind === 'person' ? initial.assignment.memberId : state.meId ?? state.members[0]?.id ?? '')
  const [groupId, setGroupId] = useState(initial?.assignment.kind === 'group' ? initial.assignment.groupId : EVERYONE)
  const [rotate, setRotate] = useState(initial?.assignment.kind === 'group' ? initial.assignment.rotate : true)
  const [repeatKind, setRepeatKind] = useState<Repeat['kind']>(initial?.repeat.kind ?? 'weekly')
  const [days, setDays] = useState<number[]>(initial?.repeat.kind === 'weekly' ? initial.repeat.days : [6])
  const [start, setStart] = useState(initial?.start ?? defaultDate ?? today())
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 15))

  const save = () => {
    if (!title.trim()) return
    const repeat: Repeat =
      repeatKind === 'weekly' ? { kind: 'weekly', days: days.length ? days : [6] }
        : repeatKind === 'monthly' ? { kind: 'monthly', day: Number(start.slice(8, 10)) }
          : { kind: repeatKind }
    act.saveChore({
        id: initial?.id ?? uid('c'),
        title: title.trim(),
        areaId: area === 'house' ? null : area,
        assignment: who === 'person' ? { kind: 'person', memberId } : { kind: 'group', groupId, rotate },
        repeat,
        start,
        minutes: Math.max(1, Number(minutes) || 15),
      }, !initial)
    onOpenChange(false)
  }

  const groupOptions = [{ value: EVERYONE, label: 'Everyone' }, ...state.groups.map((g) => ({ value: g.id, label: g.name }))]

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? 'Edit chore' : 'New chore'}
      footer={
        <>
          {initial && (
            <button className="btn btn-danger" onClick={() => { dispatch({ type: 'chore/remove', id: initial.id }); onOpenChange(false) }}>Delete</button>
          )}
          <span className="spacer" />
          <button className="btn" onClick={() => onOpenChange(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={!title.trim()}>Save chore</button>
        </>
      }
    >
      <TextField label="Chore" value={title} onChange={setTitle} placeholder="e.g. Vacuum the living room" />
      <SelectField label="Area" value={area} onChange={setArea} options={AREA_OPTIONS} />

      <div className="field">
        <span className="field-label">Assign to</span>
        <ToggleGroup className="seg" value={[who]} onValueChange={(v) => v.length && setWho(v[0] as 'person' | 'group')}>
          <Toggle className="seg-btn" value="person">A person</Toggle>
          <Toggle className="seg-btn" value="group">A group</Toggle>
        </ToggleGroup>
      </div>
      {who === 'person' ? (
        <SelectField label="Person" value={memberId} onChange={setMemberId} options={state.members.map((m) => ({ value: m.id, label: m.name, hint: m.status === 'invited' ? 'invited' : undefined }))} />
      ) : (
        <>
          <SelectField label="Group" value={groupId} onChange={setGroupId} options={groupOptions} />
          <CheckRow checked={rotate} onChange={setRotate}>Take turns — one person each time, rotating through the group</CheckRow>
        </>
      )}

      <div className="field">
        <span className="field-label">Repeats</span>
        <ToggleGroup className="seg" value={[repeatKind]} onValueChange={(v) => v.length && setRepeatKind(v[0] as Repeat['kind'])}>
          <Toggle className="seg-btn" value="once">Once</Toggle>
          <Toggle className="seg-btn" value="daily">Daily</Toggle>
          <Toggle className="seg-btn" value="weekly">Weekly</Toggle>
          <Toggle className="seg-btn" value="monthly">Monthly</Toggle>
        </ToggleGroup>
      </div>
      {repeatKind === 'weekly' && (
        <ToggleGroup className="seg seg-days" multiple value={days.map(String)} onValueChange={(v) => setDays(v.map(Number))}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <Toggle key={d} className="seg-btn" value={String(d)}>{WEEKDAYS_SHORT[d]}</Toggle>)}
        </ToggleGroup>
      )}
      <div className="field-row">
        <TextField label={repeatKind === 'once' ? 'Date' : 'Starting'} type="date" value={start} onChange={setStart} />
        <TextField label="Minutes" type="number" value={minutes} onChange={setMinutes} />
      </div>
    </Modal>
  )
}

/** Plan a clean day: pick people (or a group) and areas; areas are split between them. */
export function CleanDayDialog({ open, onOpenChange, defaultDate }: { open: boolean; onOpenChange: (o: boolean) => void; defaultDate?: string }) {
  const { state } = useChores()
  const act = useChoreActions()
  const [title, setTitle] = useState('Family clean day')
  const [date, setDate] = useState(defaultDate ?? today())
  const [time, setTime] = useState('10:00')
  const [memberIds, setMemberIds] = useState<string[]>(state.members.map((m) => m.id))
  const [areaIds, setAreaIds] = useState<string[]>([])

  const toggle = (list: string[], id: string, on: boolean) => (on ? [...list, id] : list.filter((x) => x !== id))
  const save = () => {
    if (!memberIds.length || !areaIds.length) return
    act.planCleanDay({ id: uid('d'), title: title.trim() || 'Clean day', date, time, memberIds, areaIds, tasks: splitAreas(areaIds, memberIds) })
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Plan a clean day"
      footer={
        <>
          <span className="muted">{areaIds.length} areas split between {memberIds.length} {memberIds.length === 1 ? 'person' : 'people'}</span>
          <span className="spacer" />
          <button className="btn" onClick={() => onOpenChange(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={!memberIds.length || !areaIds.length}>Plan it</button>
        </>
      }
    >
      <TextField label="Name" value={title} onChange={setTitle} />
      <div className="field-row">
        <TextField label="Date" type="date" value={date} onChange={setDate} />
        <TextField label="Start" type="time" value={time} onChange={setTime} />
      </div>
      <div className="field">
        <span className="field-label">Who's cleaning</span>
        <div className="chip-row">
          <button className="chip" onClick={() => setMemberIds(state.members.map((m) => m.id))}>Everyone</button>
          {state.groups.map((g) => <button key={g.id} className="chip" onClick={() => setMemberIds(g.memberIds)}>{g.name}</button>)}
        </div>
        <div className="check-grid">
          {state.members.map((m) => (
            <CheckRow key={m.id} checked={memberIds.includes(m.id)} onChange={(on) => setMemberIds(toggle(memberIds, m.id, on))}>{m.name}</CheckRow>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">Areas to clean</span>
        {FLOORS.map((f) => (
          <div key={f.level} className="area-group">
            <span className="muted">{f.name}</span>
            <div className="check-grid">
              {ROOMS.filter((r) => r.floor === f.level).map((r) => (
                <CheckRow key={r.id} checked={areaIds.includes(r.id)} onChange={(on) => setAreaIds(toggle(areaIds, r.id, on))}>{r.name}</CheckRow>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}
