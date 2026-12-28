import { ChevronLeft, ChevronRight, Flame, Palette, Timer, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AvatarEditor } from '../avatar/AvatarEditor'
import { activityDate, involves, useChoreActions, WORK_KINDS } from '../chores/activity'
import { addDays, monthGrid, prettyDate, today } from '../chores/dates'
import { occurrencesBetween } from '../chores/logic'
import { useChores } from '../chores/store'
import { areaName, Avatar, AvatarStack, CheckRow } from '../chores/ui'
import { ActivityFeed } from './ActivityFeed'
import { ActivityGrid } from './ActivityGrid'

/** Personal dashboard for the member this device is "viewing as". */
export function MyDashboard() {
  const { state, member } = useChores()
  const act = useChoreActions()
  const me = member(state.meId) ?? state.members[0]
  const [editing, setEditing] = useState(false)
  const [scope, setScope] = useState<'mine' | 'house'>('mine')
  const t = today()

  const stats = useMemo(() => {
    if (!me) return null
    const work = state.activities.filter((a) => WORK_KINDS.includes(a.kind) && involves(a, me.id))
    const days = new Set(work.map(activityDate))
    let streak = 0
    for (let d = days.has(t) ? t : addDays(t, -1); days.has(d); d = addDays(d, -1)) streak++
    const weekAgo = addDays(t, -6)
    const thisWeek = work.filter((a) => activityDate(a) >= weekAgo).length
    const upcoming = occurrencesBetween(state, t, addDays(t, 6)).filter((o) => o.assignees.includes(me.id))
    const minutes = upcoming.reduce((s, o) => s + o.chore.minutes, 0)
    const todayLeft = upcoming.filter((o) => o.date === t && !o.doneBy).length
    return { streak, thisWeek, minutes, todayLeft, total: work.length, upcoming }
  }, [state, me, t])

  if (!me || !stats) return <div className="page page-scroll"><p className="empty">Invite someone on the Family page to get started.</p></div>

  const feed = scope === 'mine' ? state.activities.filter((a) => involves(a, me.id)) : state.activities

  return (
    <div className="page page-scroll dash">
      <section className="dash-hero">
        <div className="dash-avatar">
          <Avatar member={me} size={128} animated />
          <button className="btn btn-sm" onClick={() => setEditing(true)}><Palette size={14} /> Edit avatar</button>
        </div>
        <div className="dash-hello">
          <span className="muted">{greeting()}</span>
          <h1>{me.name}</h1>
          <p className="muted">{stats.todayLeft ? `${stats.todayLeft} chore${stats.todayLeft > 1 ? 's' : ''} left today` : 'All done for today 🎉'}</p>
        </div>
        <div className="dash-stats">
          <Stat icon={<Flame size={16} />} label="Day streak" value={stats.streak} />
          <Stat icon={<Trophy size={16} />} label="Done this week" value={stats.thisWeek} />
          <Stat icon={<Timer size={16} />} label="Planned · next 7 days" value={`${stats.minutes} min`} />
        </div>
      </section>

      <section className="card">
        <header className="card-head"><h2>Activity</h2></header>
        <ActivityGrid activities={state.activities} memberId={me.id} weeks={52} />
      </section>

      <div className="dash-cols">
        <section className="card">
          <PersonalCalendar memberId={me.id} />
        </section>

        <section className="card">
          <header className="card-head">
            <h2>Recent activity</h2>
            <div className="seg seg-sm">
              <button className={`seg-btn${scope === 'mine' ? ' is-on' : ''}`} onClick={() => setScope('mine')}>Mine</button>
              <button className={`seg-btn${scope === 'house' ? ' is-on' : ''}`} onClick={() => setScope('house')}>Whole house</button>
            </div>
          </header>
          <ActivityFeed activities={feed} meId={me.id} limit={10} />
        </section>
      </div>

      <section className="card">
        <header className="card-head"><h2>Up next for you</h2></header>
        {stats.upcoming.length === 0 && <p className="empty">Nothing assigned in the next 7 days.</p>}
        <ul className="chore-list chore-grid">
          {stats.upcoming.slice(0, 9).map((o) => (
            <li key={o.chore.id + o.date} className={`chore${o.doneBy ? ' is-done' : ''}`}>
              <CheckRow checked={!!o.doneBy} onChange={() => act.toggleChore(o)}>
                <span className="chore-title">{o.chore.title}</span>
              </CheckRow>
              <span className="muted small">{o.date === t ? 'Today' : prettyDate(o.date)}</span>
              <div className="chore-meta">
                <span className="tag">{areaName(o.chore.areaId)}</span>
                <AvatarStack members={o.assignees.map(member)} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {editing && <AvatarEditor member={me} onClose={() => setEditing(false)} />}
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="dash-stat">
      <span className="dash-stat-icon">{icon}</span>
      <span className="dash-stat-value">{value}</span>
      <span className="muted small">{label}</span>
    </div>
  )
}

/** Month calendar of this member's chores: progress ring per day, clean days with avatars. */
function PersonalCalendar({ memberId }: { memberId: string }) {
  const { state, member } = useChores()
  const t = today()
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const [selected, setSelected] = useState(t)
  const grid = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const mine = useMemo(() => occurrencesBetween(state, grid[0], grid[41]).filter((o) => o.assignees.includes(memberId)), [state, grid, memberId])
  const byDate = useMemo(() => {
    const m = new Map<string, typeof mine>()
    for (const o of mine) m.set(o.date, [...(m.get(o.date) ?? []), o])
    return m
  }, [mine])
  const clean = new Map(state.cleanDays.filter((d) => d.memberIds.includes(memberId)).map((d) => [d.date, d]))
  const shift = (n: number) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const dayList = byDate.get(selected) ?? []

  return (
    <div className="pcal">
      <header className="card-head">
        <h2>{new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
        <div className="pcal-nav">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
      </header>
      <div className="pcal-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="pcal-dow">{d}</span>)}
        {grid.map((d) => {
          const list = byDate.get(d) ?? []
          const done = list.filter((o) => o.doneBy).length
          const pct = list.length ? done / list.length : 0
          const inMonth = Number(d.slice(5, 7)) - 1 === cursor.m
          const cd = clean.get(d)
          return (
            <button
              key={d}
              className={`pcal-day${inMonth ? '' : ' is-out'}${d === t ? ' is-today' : ''}${d === selected ? ' is-selected' : ''}${cd ? ' has-clean' : ''}`}
              onClick={() => setSelected(d)}
              style={{ ['--pct' as string]: `${pct * 360}deg` }}
              title={`${list.length} chores${cd ? ` · ${cd.title}` : ''}`}
            >
              <span className={`pcal-ring${list.length ? '' : ' is-empty'}`}><span>{Number(d.slice(8))}</span></span>
              {list.length > 0 && <span className="pcal-count">{list.length}</span>}
            </button>
          )
        })}
      </div>
      <div className="pcal-detail">
        <strong>{prettyDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</strong>
        {clean.get(selected) && (
          <div className="pcal-clean">
            🧹 {clean.get(selected)!.title} · {clean.get(selected)!.time}
            <AvatarStack members={clean.get(selected)!.memberIds.map(member)} />
          </div>
        )}
        {dayList.length === 0 ? <span className="muted small">Nothing for you this day.</span> : (
          <ul className="pcal-list">
            {dayList.map((o) => (
              <li key={o.chore.id} className={o.doneBy ? 'is-done' : ''}>
                <span>{o.chore.title}</span>
                <span className="muted small">{areaName(o.chore.areaId)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
