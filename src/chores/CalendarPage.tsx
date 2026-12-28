import { CalendarPlus, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { addDays, monthGrid, prettyDate, today } from './dates'
import { occurrencesBetween } from './logic'
import { ChoreDialog, CleanDayDialog } from './ChoreDialog'
import { useChores } from './store'
import { useChoreActions } from './activity'
import { areaName, Avatar, AvatarStack, CheckRow } from './ui'

/** Month calendar of chore occurrences and clean days, with a day detail panel. */
export function CalendarPage() {
  const { state, dispatch, member } = useChores()
  const act = useChoreActions()
  const t = today()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const [selected, setSelected] = useState(t)
  const [adding, setAdding] = useState(false)
  const [planning, setPlanning] = useState(false)

  const grid = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const occ = useMemo(() => occurrencesBetween(state, grid[0], grid[41]), [state, grid])
  const byDate = useMemo(() => {
    const m = new Map<string, typeof occ>()
    for (const o of occ) m.set(o.date, [...(m.get(o.date) ?? []), o])
    return m
  }, [occ])
  const cleanByDate = useMemo(() => new Map(state.cleanDays.map((d) => [d.date, d])), [state.cleanDays])

  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const shift = (n: number) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const dayList = byDate.get(selected) ?? []
  const clean = cleanByDate.get(selected)

  return (
    <div className="page page-split">
      <section className="calendar">
        <header className="cal-head">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
          <h2>{monthLabel}</h2>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18} /></button>
          <button className="btn btn-sm" onClick={() => { const d = new Date(); setCursor({ y: d.getFullYear(), m: d.getMonth() }); setSelected(t) }}>Today</button>
          <span className="spacer" />
          <div className="legend-row">
            {state.members.map((m) => <span key={m.id} className="legend-item"><Avatar member={m} size={16} /> {m.name}</span>)}
          </div>
        </header>
        <div className="cal-grid">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
          {grid.map((d) => {
            const list = byDate.get(d) ?? []
            const cd = cleanByDate.get(d)
            const inMonth = Number(d.slice(5, 7)) - 1 === cursor.m
            return (
              <button
                key={d}
                className={`cal-cell${inMonth ? '' : ' is-out'}${d === t ? ' is-today' : ''}${d === selected ? ' is-selected' : ''}${[0, 6].includes(new Date(d + 'T00:00').getDay()) ? ' is-weekend' : ''}`}
                onClick={() => setSelected(d)}
              >
                <span className="cal-num">{Number(d.slice(8))}</span>
                {cd && <span className="cal-clean">🧹 {cd.title}</span>}
                {list.slice(0, 3).map((o) => (
                  <span key={o.chore.id} className={`cal-item${o.doneBy ? ' is-done' : ''}`} style={{ borderLeftColor: member(o.assignees[0])?.color ?? '#888' }}>
                    {o.chore.title}
                  </span>
                ))}
                {list.length > 3 && <span className="cal-more">+{list.length - 3} more</span>}
                {cd && <AvatarStack members={cd.memberIds.map(member)} />}
              </button>
            )
          })}
        </div>
      </section>

      <aside className="panel">
        <h2 className="day-title">{prettyDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <div className="panel-actions">
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={15} /> Chore</button>
          <button className="btn" onClick={() => setPlanning(true)}><CalendarPlus size={15} /> Clean day</button>
        </div>

        {clean && (
          <section className="clean-card">
            <header>
              <strong>🧹 {clean.title}</strong>
              <span className="muted small">{clean.time} · {clean.tasks.filter((x) => x.done).length}/{clean.tasks.length} done</span>
              <button className="icon-btn" aria-label="Delete clean day" onClick={() => dispatch({ type: 'clean/remove', id: clean.id })}><Trash2 size={14} /></button>
            </header>
            <ul className="chore-list">
              {clean.tasks.map((task, i) => (
                <li key={task.areaId} className={`chore${task.done ? ' is-done' : ''}`}>
                  <CheckRow checked={task.done} onChange={() => act.toggleCleanTask(clean, i, areaName(task.areaId))}>
                    <span className="chore-title">{areaName(task.areaId)}</span>
                  </CheckRow>
                  <AvatarStack members={[member(task.memberId)]} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <h3 className="section-title">Chores</h3>
        {dayList.length === 0 && <p className="empty">Nothing scheduled.</p>}
        <ul className="chore-list">
          {dayList.map((o) => (
            <li key={o.chore.id} className={`chore${o.doneBy ? ' is-done' : ''}`}>
              <CheckRow checked={!!o.doneBy} onChange={() => act.toggleChore(o)}>
                <span className="chore-title">{o.chore.title}</span>
              </CheckRow>
              <span className="tag">{areaName(o.chore.areaId)}</span>
              <AvatarStack members={o.assignees.map(member)} />
            </li>
          ))}
        </ul>

        <h3 className="section-title">This week ahead</h3>
        <ul className="week-list">
          {Array.from({ length: 7 }, (_, i) => addDays(selected, i + 1)).map((d) => {
            const n = (byDate.get(d) ?? []).length
            return (
              <li key={d}>
                <button className="room-row" onClick={() => setSelected(d)}>
                  <span className="room-row-name">{prettyDate(d)}</span>
                  <span className="muted small">{n} chores{cleanByDate.get(d) ? ' · clean day' : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>

        {adding && <ChoreDialog open onOpenChange={setAdding} defaultDate={selected} />}
        {planning && <CleanDayDialog open onOpenChange={setPlanning} defaultDate={selected} />}
      </aside>
    </div>
  )
}
