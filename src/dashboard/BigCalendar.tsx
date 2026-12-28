import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { activityDate, involves, useChoreActions } from '../chores/activity'
import { monthGrid, prettyDate, today } from '../chores/dates'
import { occurrencesBetween } from '../chores/logic'
import { useChores } from '../chores/store'
import type { Occurrence } from '../chores/types'
import { areaName, Avatar, AvatarStack, CheckRow } from '../chores/ui'
import { ActivityCard } from './ActivityFeed'

/**
 * Large month calendar for the dashboard: chore chips with the assignee's avatar, clean
 * days with every participant, the faces of who did something that day, and a day agenda
 * (tick chores and read that day's activity cards).
 */
export function BigCalendar({ memberId }: { memberId: string }) {
  const { state, member } = useChores()
  const act = useChoreActions()
  const t = today()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const [selected, setSelected] = useState(t)
  const [scope, setScope] = useState<'mine' | 'all'>('mine')

  const grid = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const occ = useMemo(() => {
    const all = occurrencesBetween(state, grid[0], grid[41])
    return scope === 'mine' ? all.filter((o) => o.assignees.includes(memberId)) : all
  }, [state, grid, scope, memberId])
  const byDate = useMemo(() => {
    const m = new Map<string, Occurrence[]>()
    for (const o of occ) m.set(o.date, [...(m.get(o.date) ?? []), o])
    return m
  }, [occ])
  const actByDate = useMemo(() => {
    const m = new Map<string, typeof state.activities>()
    for (const a of state.activities) {
      if (scope === 'mine' && !involves(a, memberId)) continue
      const d = activityDate(a)
      m.set(d, [...(m.get(d) ?? []), a])
    }
    return m
  }, [state.activities, scope, memberId])
  const clean = useMemo(() => new Map(state.cleanDays.filter((d) => scope === 'all' || d.memberIds.includes(memberId)).map((d) => [d.date, d])), [state.cleanDays, scope, memberId])

  const shift = (n: number) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const goToday = () => { const d = new Date(); setCursor({ y: d.getFullYear(), m: d.getMonth() }); setSelected(t) }
  const dayChores = byDate.get(selected) ?? []
  const dayActs = actByDate.get(selected) ?? []
  const dayClean = clean.get(selected)

  return (
    <div className="bcal">
      <div className="bcal-main">
        <header className="bcal-head">
          <h2>{new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <div className="bcal-tools">
            <div className="seg seg-sm">
              <button className={`seg-btn${scope === 'mine' ? ' is-on' : ''}`} onClick={() => setScope('mine')}>Mine</button>
              <button className={`seg-btn${scope === 'all' ? ' is-on' : ''}`} onClick={() => setScope('all')}>Everyone</button>
            </div>
            <button className="btn btn-sm" onClick={goToday}>Today</button>
            <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
            <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18} /></button>
          </div>
        </header>
        <div className="bcal-grid" key={`${cursor.y}-${cursor.m}`}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="bcal-dow">{d}</span>)}
          {grid.map((d, i) => {
            const list = byDate.get(d) ?? []
            const done = list.filter((o) => o.doneBy).length
            const cd = clean.get(d)
            const faces = [...new Set((actByDate.get(d) ?? []).flatMap((a) => [a.actorId]))]
            const inMonth = Number(d.slice(5, 7)) - 1 === cursor.m
            const weekend = i % 7 >= 5
            return (
              <button
                key={d}
                className={`bcal-day${inMonth ? '' : ' is-out'}${d === t ? ' is-today' : ''}${d === selected ? ' is-selected' : ''}${weekend ? ' is-weekend' : ''}${list.length && done === list.length ? ' is-complete' : ''}`}
                onClick={() => setSelected(d)}
                style={{ animationDelay: `${i * 8}ms` }}
              >
                <span className="bcal-top">
                  <span className="bcal-num">{Number(d.slice(8))}</span>
                  {list.length > 0 && <span className="bcal-progress">{done}/{list.length}</span>}
                </span>
                {cd && (
                  <span className="bcal-clean">
                    <span>🧹 {cd.title}</span>
                    <AvatarStack members={cd.memberIds.map(member)} />
                  </span>
                )}
                {list.slice(0, cd ? 2 : 3).map((o) => (
                  <span key={o.chore.id} className={`bcal-chip${o.doneBy ? ' is-done' : ''}`}>
                    <Avatar member={member(o.doneBy ?? o.assignees[0])} size={16} animated={false} />
                    <span className="bcal-chip-text">{o.chore.title}</span>
                    {o.doneBy && <Check size={11} />}
                  </span>
                ))}
                {list.length > (cd ? 2 : 3) && <span className="bcal-more">+{list.length - (cd ? 2 : 3)} more</span>}
                {faces.length > 0 && (
                  <span className="bcal-faces" title="Active that day">
                    <AvatarStack members={faces.map(member)} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <aside className="bcal-agenda" key={selected}>
        <h3>{selected === t ? 'Today' : prettyDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        {dayClean && (
          <div className="bcal-agenda-clean">
            <strong>🧹 {dayClean.title}</strong>
            <span className="muted small">{dayClean.time} · {dayClean.tasks.filter((x) => x.done).length}/{dayClean.tasks.length} areas done</span>
            <AvatarStack members={dayClean.memberIds.map(member)} />
          </div>
        )}
        <span className="section-title">Chores</span>
        {dayChores.length === 0 && <p className="muted small">Nothing scheduled.</p>}
        <ul className="chore-list">
          {dayChores.map((o) => (
            <li key={o.chore.id} className={`chore${o.doneBy ? ' is-done' : ''}`}>
              <CheckRow checked={!!o.doneBy} onChange={() => act.toggleChore(o)}>
                <span className="chore-title">{o.chore.title}</span>
              </CheckRow>
              <AvatarStack members={o.assignees.map(member)} />
              <span className="chore-meta"><span className="tag">{areaName(o.chore.areaId)}</span><span className="muted small">{o.chore.minutes} min</span></span>
            </li>
          ))}
        </ul>
        <span className="section-title">Activity</span>
        {dayActs.length === 0 ? <p className="muted small">No activity this day.</p> : (
          <ul className="afeed">
            {dayActs.slice(0, 6).map((a) => <ActivityCard key={a.id} a={a} highlight={involves(a, memberId)} />)}
          </ul>
        )}
      </aside>
    </div>
  )
}
