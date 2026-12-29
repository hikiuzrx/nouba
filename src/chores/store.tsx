import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { Action } from './actions'
import { EVERYONE, type ChoreState, type Member } from './types'

/**
 * Chore store for the signed-in member. The source of truth is the API (Neon Postgres via
 * Drizzle, see /server), scoped to the user's household by their session cookie. Every
 * change is applied locally first (instant UI), then sent to the server as the same action.
 * A copy is cached per user in localStorage so the app opens instantly and works offline.
 */
const cacheKey = (userId: string) => `hqhm.chores.v2.${userId}`

export type SyncStatus = 'loading' | 'synced' | 'saving' | 'offline'

function load({ userId, meId }: { userId: string; meId: string }): ChoreState {
  try {
    const raw = localStorage.getItem(cacheKey(userId))
    if (raw) {
      const parsed = JSON.parse(raw) as ChoreState
      return { ...parsed, activities: parsed.activities ?? [], meId }
    }
  } catch {
    /* storage unavailable */
  }
  return { members: [], groups: [], chores: [], cleanDays: [], completions: {}, activities: [], meId }
}

/** Drop every cached household (used on sign-out). */
export function clearChoreCache() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('hqhm.chores') || k === 'hqhm.me') localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
}

function reducer(s: ChoreState, a: Action): ChoreState {
  switch (a.type) {
    case 'hydrate':
      return { ...a.state, meId: s.meId }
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

export function ChoreProvider({ userId, meId, onSignedOut, children }: { userId: string; meId: string; onSignedOut: () => void; children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, { userId, meId }, load)
  const [sync, setSync] = useState<SyncStatus>('loading')
  const pending = useRef(0)
  const signedOut = useRef(onSignedOut)
  signedOut.current = onSignedOut

  // initial load from the server, plus a refresh whenever the tab comes back into view
  useEffect(() => {
    let cancelled = false
    const pull = async () => {
      try {
        const res = await fetch('/api/state')
        if (res.status === 401) return signedOut.current()
        if (!res.ok) throw new Error(String(res.status))
        const server = (await res.json()) as Omit<ChoreState, 'meId'>
        if (!cancelled) {
          rawDispatch({ type: 'hydrate', state: server })
          setSync('synced')
        }
      } catch {
        if (!cancelled) setSync('offline')
      }
    }
    pull()
    const onVisible = () => { if (document.visibilityState === 'visible' && pending.current === 0) pull() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible) }
  }, [])

  // cache locally
  useEffect(() => {
    try {
      localStorage.setItem(cacheKey(userId), JSON.stringify(state))
    } catch {
      /* ignore quota / private mode */
    }
  }, [state, userId])

  const dispatch = useCallback((a: Action) => {
    rawDispatch(a)
    if (LOCAL_ONLY.has(a.type)) return
    pending.current++
    setSync('saving')
    fetch('/api/actions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(a) })
      .then((r) => {
        if (r.status === 401) signedOut.current()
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
  const link = `${window.location.origin}/signup?invite=${m.inviteToken}`
  const subject = `${from} invited you to our family chore planner`
  const body = [
    `Hi ${m.name},`,
    '',
    `${from} added you to Nouba, our family chore rota, so we can take turns with the housework, plan clean days and see everything on one calendar.`,
    '',
    `Create your account with this link to join: ${link}`,
    '',
    'See you there!',
  ].join('\n')
  return `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
