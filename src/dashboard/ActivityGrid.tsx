import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { activityDate, involves, WORK_KINDS } from '../chores/activity'
import { addDays, parse, prettyDate, today, weekday } from '../chores/dates'
import type { Activity } from '../chores/types'

/**
 * Contribution-style activity grid: one column per week (Mon → Sun), one cell per day,
 * shaded by how much work the member did that day (chores + clean-day areas).
 */
export function ActivityGrid({ activities, memberId, weeks = 52 }: { activities: Activity[]; memberId: string; weeks?: number }) {
  const { columns, counts, max, total, months } = useMemo(() => {
    const t = today()
    const end = addDays(t, (7 - ((weekday(t) + 6) % 7) - 1)) // Sunday of this week
    const start = addDays(end, -(weeks * 7) + 1) // a Monday
    const counts = new Map<string, number>()
    for (const a of activities) {
      if (!WORK_KINDS.includes(a.kind) || !involves(a, memberId)) continue
      const d = activityDate(a)
      counts.set(d, (counts.get(d) ?? 0) + 1)
    }
    const columns: string[][] = []
    for (let w = 0; w < weeks; w++) columns.push(Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)))
    const months = columns.map((col, i) => {
      const m = parse(col[0]).getMonth()
      const prev = i ? parse(columns[i - 1][0]).getMonth() : -1
      return m !== prev ? parse(col[0]).toLocaleDateString(undefined, { month: 'short' }) : ''
    })
    let max = 0
    let total = 0
    for (const [d, n] of counts) if (d >= start && d <= t) { max = Math.max(max, n); total += n }
    return { columns, counts, max, total, months }
  }, [activities, memberId, weeks])

  const t = today()
  const level = (n: number) => (n === 0 ? 0 : max <= 1 ? 4 : Math.min(4, Math.ceil((n / max) * 4)))

  // on narrow screens the grid scrolls sideways: start at the most recent weeks
  const scroller = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [weeks])

  // cells wave in column by column once the grid is on screen
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect() } }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div className="agrid" ref={root}>
      <div className="agrid-scroll" ref={scroller}>
        <div className="agrid-months" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(10px, 18px))` }}>
          {months.map((m, i) => <span key={i}>{m}</span>)}
        </div>
        <div className="agrid-body">
          <div className="agrid-dows"><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /><span /></div>
          <div className="agrid-cols" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(10px, 18px))` }}>
            {columns.map((col, i) => (
              <div key={i} className="agrid-col" style={{ ['--col' as string]: i }}>
                {col.map((d, r) => {
                  const n = counts.get(d) ?? 0
                  return (
                    <span
                      key={d}
                      className={`agrid-cell l${d > t ? 'x' : level(n)}${d === t ? ' is-today' : ''}`}
                      style={{ ['--row' as string]: r }}
                      title={`${prettyDate(d)} — ${n} ${n === 1 ? 'task' : 'tasks'} done`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <footer className="agrid-foot">
        <span className="muted small">{total} tasks done in the last {weeks} weeks</span>
        <span className="agrid-legend">
          Less {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`agrid-cell l${l}`} />)} More
        </span>
      </footer>
    </div>
  )
}
