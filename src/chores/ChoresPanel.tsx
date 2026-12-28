import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'
import { CalendarPlus, Plus, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useHome } from '../state/home'
import { addDays, prettyDate, today } from './dates'
import { describeAssignment, describeRepeat, groupMembers, occurrencesBetween } from './logic'
import { ChoreDialog, CleanDayDialog } from './ChoreDialog'
import { useChores } from './store'
import { EVERYONE, type Chore, type Occurrence } from './types'
import { areaName, AvatarStack, CheckRow, SelectField } from './ui'

type Filter = 'all' | 'mine' | 'person' | 'group'

/** Side panel for the Chores view: next 7 days, filterable by person / group / area (3D selection). */
export function ChoresPanel() {
  const { state, dispatch, member } = useChores()
  const { selectedRoom, dispatch: homeDispatch } = useHome()
  const [filter, setFilter] = useState<Filter>('all')
  const [personId, setPersonId] = useState(state.meId ?? state.members[0]?.id ?? '')
  const [groupId, setGroupId] = useState(EVERYONE)
  const [editing, setEditing] = useState<Chore | null>(null)
  const [creating, setCreating] = useState(false)
  const [planning, setPlanning] = useState(false)

  const t = today()
  const occurrences = useMemo(() => {
    let list = occurrencesBetween(state, t, addDays(t, 6))
    if (selectedRoom) list = list.filter((o) => o.chore.areaId === selectedRoom.id)
    if (filter === 'mine' && state.meId) list = list.filter((o) => o.assignees.includes(state.meId!))
    if (filter === 'person') list = list.filter((o) => o.assignees.includes(personId))
    if (filter === 'group') {
      const ids = groupMembers(state, groupId)
      list = list.filter((o) => o.assignees.some((a) => ids.includes(a)))
    }
    return list
  }, [state, t, selectedRoom, filter, personId, groupId])

  const byDay = useMemo(() => {
    const m = new Map<string, Occurrence[]>()
    for (const o of occurrences) m.set(o.date, [...(m.get(o.date) ?? []), o])
    return [...m.entries()]
  }, [occurrences])

  const todays = occurrences.filter((o) => o.date === t)
  const doneToday = todays.filter((o) => o.doneBy).length
  const upcomingClean = state.cleanDays.filter((d) => d.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0]

  return (
    <aside className="panel">
      <div className="panel-actions">
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> New chore</button>
        <button className="btn" onClick={() => setPlanning(true)}><CalendarPlus size={15} /> Plan clean day</button>
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <span className="kpi-label">Today</span>
          <span className="kpi-value">{doneToday}/{todays.length}</span>
          <span className="kpi-hint">chores done</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Next clean day</span>
          <span className="kpi-value kpi-value-sm">{upcomingClean ? prettyDate(upcomingClean.date) : '—'}</span>
          <span className="kpi-hint">{upcomingClean ? `${upcomingClean.tasks.filter((x) => x.done).length}/${upcomingClean.tasks.length} areas done` : 'nothing planned'}</span>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Show chores for</span>
        <ToggleGroup className="seg" value={[filter]} onValueChange={(v) => v.length && setFilter(v[0] as Filter)}>
          <Toggle className="seg-btn" value="all">Everyone</Toggle>
          <Toggle className="seg-btn" value="mine">Me</Toggle>
          <Toggle className="seg-btn" value="person">Person</Toggle>
          <Toggle className="seg-btn" value="group">Group</Toggle>
        </ToggleGroup>
      </div>
      {filter === 'person' && (
        <SelectField label="Person" value={personId} onChange={setPersonId} options={state.members.map((m) => ({ value: m.id, label: m.name }))} />
      )}
      {filter === 'group' && (
        <SelectField label="Group" value={groupId} onChange={setGroupId} options={[{ value: EVERYONE, label: 'Everyone' }, ...state.groups.map((g) => ({ value: g.id, label: g.name }))]} />
      )}
      {selectedRoom ? (
        <div className="area-filter">
          <span>Area: <strong>{selectedRoom.name}</strong></span>
          <button className="link-btn" onClick={() => homeDispatch({ type: 'select', roomId: null })}>Show all areas</button>
        </div>
      ) : (
        <p className="muted small">Tip: click a room in the 3D house to see only that area's chores.</p>
      )}

      {byDay.length === 0 && <p className="empty">No chores match. Add one with “New chore”.</p>}
      {byDay.map(([date, list]) => (
        <section key={date} className="day-block">
          <h3 className="section-title">{date === t ? 'Today' : date === addDays(t, 1) ? 'Tomorrow' : prettyDate(date)}</h3>
          <ul className="chore-list">
            {list.map((o) => (
              <li key={o.chore.id + o.date} className={`chore${o.doneBy ? ' is-done' : ''}`}>
                <CheckRow checked={!!o.doneBy} onChange={() => dispatch({ type: 'chore/toggle', choreId: o.chore.id, date: o.date, memberId: state.meId ?? o.assignees[0] })}>
                  <span className="chore-title">{o.chore.title}</span>
                </CheckRow>
                <button className="chore-meta" onClick={() => setEditing(o.chore)} title="Edit chore">
                  <span className="tag">{areaName(o.chore.areaId)}</span>
                  <span className="muted small">{describeRepeat(o.chore.repeat)} · {o.chore.minutes} min</span>
                  <AvatarStack members={o.assignees.map(member)} />
                </button>
                {o.doneBy && <span className="muted small done-by">done by {member(o.doneBy)?.name}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section>
        <h3 className="section-title"><Sparkles size={12} /> All chores</h3>
        <ul className="chore-index">
          {state.chores.map((c) => (
            <li key={c.id}>
              <button className="room-row" onClick={() => setEditing(c)}>
                <span className="room-row-name">{c.title}</span>
                <span className="muted small">{areaName(c.areaId)} · {describeAssignment(state, c.assignment)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {creating && <ChoreDialog open onOpenChange={setCreating} defaultArea={selectedRoom?.id ?? null} />}
      {editing && <ChoreDialog open initial={editing} onOpenChange={(o) => !o && setEditing(null)} />}
      {planning && <CleanDayDialog open onOpenChange={setPlanning} />}
    </aside>
  )
}
