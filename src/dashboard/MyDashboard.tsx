import { CalendarClock, CheckCircle2, Flame, ListTodo, Palette, Trophy } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AvatarEditor } from '../avatar/AvatarEditor'
import { involves, useChoreActions } from '../chores/activity'
import { addDays, prettyDate, today } from '../chores/dates'
import { occurrencesBetween } from '../chores/logic'
import { useChores } from '../chores/store'
import { areaName, Avatar, AvatarStack, Burst, CheckRow, Seg } from '../chores/ui'
import { ActivityFeed } from './ActivityFeed'
import { ActivityGrid } from './ActivityGrid'
import { BigCalendar } from './BigCalendar'
import { AnimatedNumber, KpiCard, Ring } from './Kpi'

/** Personal dashboard for the member this device is "viewing as". */
export function MyDashboard() {
  const { state, member, sync } = useChores()
  const act = useChoreActions()
  const me = member(state.meId) ?? state.members[0]
  const [editing, setEditing] = useState(false)
  const [scope, setScope] = useState<'mine' | 'house'>('mine')
  const t = today()

  // live KPIs — derived from completions, so ticking / unticking updates them instantly
  const k = useMemo(() => {
    if (!me) return null
    const doneDays = new Set<string>()
    for (const [key, who] of Object.entries(state.completions)) if (who === me.id) doneDays.add(key.slice(key.lastIndexOf('@') + 1))
    for (const d of state.cleanDays) if (d.tasks.some((x) => x.memberId === me.id && x.done)) doneDays.add(d.date)
    let streak = 0
    for (let d = doneDays.has(t) ? t : addDays(t, -1); doneDays.has(d); d = addDays(d, -1)) streak++

    const todays = occurrencesBetween(state, t, t).filter((o) => o.assignees.includes(me.id))
    const doneToday = todays.filter((o) => o.doneBy).length
    const week = occurrencesBetween(state, addDays(t, -6), t)
    const doneWeek = week.filter((o) => o.doneBy === me.id).length
    const upcoming = occurrencesBetween(state, t, addDays(t, 6)).filter((o) => o.assignees.includes(me.id))
    const minutesLeft = upcoming.filter((o) => !o.doneBy).reduce((s, o) => s + o.chore.minutes, 0)
    return { streak, doneToday, todoToday: todays.length - doneToday, totalToday: todays.length, doneWeek, upcoming, minutesLeft }
  }, [state, me, t])

  if (!me || !k) {
    // first load after signing in: show the shape of the page, not an empty state
    if (sync === 'loading') {
      return (
        <div className="page page-scroll dash" aria-busy="true">
          <div className="skel skel-hero" />
          <div className="kpi2-row">{[0, 1, 2, 3].map((i) => <div key={i} className="skel skel-kpi" />)}</div>
          <div className="skel skel-cal" />
        </div>
      )
    }
    return <div className="page page-scroll"><p className="empty">Invite someone on the Family page to get started.</p></div>
  }

  const feed = scope === 'mine' ? state.activities.filter((a) => involves(a, me.id)) : state.activities
  const pct = k.totalToday ? k.doneToday / k.totalToday : 0

  return (
    <div className="page page-scroll dash">
      <section className="dash-hero">
        <div className="dash-avatar">
          <div className="dash-avatar-glow" />
          <Avatar member={me} size={136} animated />
          <button className="btn btn-sm btn-glass" onClick={() => setEditing(true)}><Palette size={14} /> Edit avatar</button>
        </div>
        <div className="dash-hello">
          <span className="muted">{greeting()}</span>
          <h1>{me.name}</h1>
          <p className="muted">
            {k.totalToday === 0 ? 'Nothing on your list today.' : k.todoToday ? `${k.todoToday} of ${k.totalToday} chores left today · ~${k.minutesLeft} min this week` : 'All done for today 🎉'}
          </p>
        </div>
        <div className="dash-today">
          <DayDone pct={pct} />
          <Ring value={pct} size={118} stroke={10}>
            <strong><AnimatedNumber value={Math.round(pct * 100)} suffix="%" /></strong>
            <span className="muted small">today</span>
          </Ring>
        </div>
      </section>

      <section className="kpi2-row">
        <KpiCard icon={<CheckCircle2 size={16} />} label="Finished today" value={k.doneToday} hint={`of ${k.totalToday} assigned`} tone="on" />
        <KpiCard icon={<ListTodo size={16} />} label="Still to do" value={k.todoToday} hint={k.todoToday ? 'keep going' : 'nothing left'} tone="warn" />
        <KpiCard icon={<Flame size={16} />} label="Day streak" value={k.streak} suffix={k.streak === 1 ? ' day' : ' days'} hint="days in a row with a chore done" tone="hot" />
        <KpiCard icon={<Trophy size={16} />} label="Finished this week" value={k.doneWeek} hint="last 7 days" tone="accent" />
      </section>

      <section className="card">
        <BigCalendar memberId={me.id} />
      </section>

      <section className="card">
        <header className="card-head"><h2>Activity</h2><CalendarClock size={16} className="muted" /></header>
        <ActivityGrid activities={state.activities} memberId={me.id} weeks={52} />
      </section>

      <div className="dash-cols">
        <section className="card">
          <header className="card-head">
            <h2>Recent activity</h2>
            <Seg value={scope} onChange={setScope} options={[{ value: 'mine', label: 'Mine' }, { value: 'house', label: 'Whole house' }]} />
          </header>
          <ActivityFeed activities={feed} meId={me.id} limit={8} />
        </section>

        <section className="card">
          <header className="card-head"><h2>Up next for you</h2></header>
          {k.upcoming.length === 0 && <p className="empty">Nothing assigned in the next 7 days.</p>}
          <ul className="chore-list">
            {k.upcoming.slice(0, 7).map((o) => (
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
      </div>

      {editing && <AvatarEditor member={me} onClose={() => setEditing(false)} />}
    </div>
  )
}

/** Confetti around the ring the moment today's list is finished. */
function DayDone({ pct }: { pct: number }) {
  const prev = useRef(pct)
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (pct >= 1 && prev.current < 1) setRun((r) => r + 1)
    prev.current = pct
  }, [pct])
  return <Burst run={run} size="lg" />
}

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}
