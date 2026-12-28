import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { Action } from './actions'
import { seed } from './seed'
import { EVERYONE, type ChoreState, type Member } from './types'

/**
 * Chore store. The source of truth is the API server (Neon Postgres via Drizzle, see
 * /server). Every change is applied locally first (instant UI), then sent to the server
 * as the same action. A copy is cached in localStorage so the app still opens offline;
 * "Viewing as" (meId) is per device and never leaves the browser.
 */
const KEY = 'hqhm.chores.v1'
const ME_KEY = 'hqhm.me'

export type SyncStatus = 'loading' | 'synced' | 'saving' | 'offline'

function load(): ChoreState {
  try {
    const raw = localStorage.getItem(KEY)
    const me = localStorage.getItem(ME_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ChoreState
      const s: ChoreState = { ...parsed, activities: parsed.activities ?? [] }
      return me ? { ...s, meId: me } : s
    }
  } catch {
    /* storage unavailable — fall back to seed */
  }
  return seed()
}

function reducer(s: ChoreState, a: Action): ChoreState {
  switch (a.type) {
    case 'hydrate': {
      const meId = s.meId && a.state.members.some((m) => m.id === s.meId) ? s.meId : a.state.members[0]?.id ?? null
      return { ...a.state, meId }
    }
    case 'member/invite':
      return { ...s, members: [...s.members, a.member] }
    case 'member/update':
      return { ...s, members: s.members.map((m) => (m.id === a.member.id ? a.member : m)) }
    case 'member/remove':
      return {
        ...s,
        members: s.members.filter((m) => m.id !== a.id),
        groups: s.groups.map((g) => ({ ...g, memberIds: g.memberIds.filter((id) => id !== a.id) })),
        chores: s.chores.filter((c) => !(c.assignment.kind === 'person' && c.assignment.memberId === a.id)),
        meId: s.meId === a.id ? s.members.find((m) => m.id !== a.id)?.id ?? null : s.meId,
      }
    case 'member/accept': {
      const m = s.members.find((x) => x.inviteToken === a.token)
      if (!m) return s
      return { ...s, members: s.members.map((x) => (x.id === m.id ? { ...x, status: 'active' } : x)), meId: m.id }
    }
    case 'me':
      return { ...s, meId: a.id }
    case 'group/save':
      return { ...s, groups: s.groups.some((g) => g.id === a.group.id) ? s.groups.map((g) => (g.id === a.group.id ? a.group : g)) : [...s.groups, a.group] }
    case 'group/remove':
      return {
        ...s,
        groups: s.groups.filter((g) => g.id !== a.id),
        chores: s.chores.map((c) => (c.assignment.kind === 'group' && c.assignment.groupId === a.id ? { ...c, assignment: { ...c.assignment, groupId: EVERYONE } } : c)),
      }
    case 'chore/save':
      return { ...s, chores: s.chores.some((c) => c.id === a.chore.id) ? s.chores.map((c) => (c.id === a.chore.id ? a.chore : c)) : [...s.chores, a.chore] }
    case 'chore/remove':
      return { ...s, chores: s.chores.filter((c) => c.id !== a.id) }
    case 'chore/toggle': {
      const k = `${a.choreId}@${a.date}`
      const completions = { ...s.completions }
      if (completions[k]) delete completions[k]
      else completions[k] = a.memberId
      return { ...s, completions }
    }
    case 'clean/save': {
      const day = a.day
      return { ...s, cleanDays: s.cleanDays.some((d) => d.id === day.id) ? s.cleanDays.map((d) => (d.id === day.id ? day : d)) : [...s.cleanDays, day] }
    }
    case 'clean/toggleTask':
      return {
        ...s,
        cleanDays: s.cleanDays.map((d) => (d.id === a.dayId ? { ...d, tasks: d.tasks.map((t, i) => (i === a.index ? { ...t, done: !t.done } : t)) } : d)),
      }
    case 'clean/remove':
      return { ...s, cleanDays: s.cleanDays.filter((d) => d.id !== a.id) }
    case 'activity/log':
      return { ...s, activities: [a.activity, ...s.activities.filter((x) => x.id !== a.activity.id)].slice(0, 500) }
    case 'activity/remove':
      return { ...s, activities: s.activities.filter((x) => x.id !== a.id) }
  }
}

interface Ctx {
  state: ChoreState
  dispatch: (a: Action) => void
  member: (id: string | null | undefined) => Member | undefined
  sync: SyncStatus
}

const ChoreContext = createContext<Ctx | null>(null)

/** Actions that only matter on this device. */
const LOCAL_ONLY = new Set<Action['type']>(['me', 'hydrate'])

export function ChoreProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, load)
  const [sync, setSync] = useState<SyncStatus>('loading')
  const pending = useRef(0)

  // initial load from the server (and accept an invite link: ?invite=<token>)
  useEffect(() => {
    let cancelled = false
    const token = new URLSearchParams(window.location.search).get('invite')
    ;(async () => {
      try {
        if (token) {
          const r = await fetch('/api/invites/accept', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) })
          if (r.ok) {
            const { memberId } = (await r.json()) as { memberId: string }
            try { localStorage.setItem(ME_KEY, memberId) } catch { /* ignore */ }
            rawDispatch({ type: 'me', id: memberId })
          }
        }
        const res = await fetch('/api/state')
        if (!res.ok) throw new Error(String(res.status))
        const server = (await res.json()) as Omit<ChoreState, 'meId'>
        if (!cancelled) {
          rawDispatch({ type: 'hydrate', state: server })
          setSync('synced')
        }
      } catch {
        if (!cancelled) {
          if (token) rawDispatch({ type: 'member/accept', token })
          setSync('offline')
        }
      }
    })()
    return () => { cancelled = true }
  }, [])

  // cache locally
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      if (state.meId) localStorage.setItem(ME_KEY, state.meId)
    } catch {
      /* ignore quota / private mode */
    }
  }, [state])

  const dispatch = useCallback((a: Action) => {
    rawDispatch(a)
    if (LOCAL_ONLY.has(a.type)) return
    pending.current++
    setSync('saving')
    fetch('/api/actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(a) })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        pending.current--
        if (pending.current === 0) setSync('synced')
      })
      .catch(() => {
        pending.current--
        setSync('offline')
      })
  }, [])

  const value = useMemo<Ctx>(() => ({ state, dispatch, sync, member: (id) => state.members.find((m) => m.id === id) }), [state, dispatch, sync])
  return <ChoreContext.Provider value={value}>{children}</ChoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChores() {
  const ctx = useContext(ChoreContext)
  if (!ctx) throw new Error('useChores must be used inside <ChoreProvider>')
  return ctx
}

/** Build the invite e-mail (opens the user's mail app) for a member. */
// eslint-disable-next-line react-refresh/only-export-components
export function inviteMailto(m: Member, from: string): string {
  const link = `${window.location.origin}${window.location.pathname}?invite=${m.inviteToken}`
  const subject = `${from} invited you to our family chore planner`
  const body = [
    `Hi ${m.name},`,
    '',
    `${from} added you to HQHM, our smart-home chore planner, so we can split the housework, plan clean days and see everything on one calendar.`,
    '',
    `Open this link to join: ${link}`,
    '',
    'See you there!',
  ].join('\n')
  return `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
