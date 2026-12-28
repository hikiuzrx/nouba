import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearChoreCache } from '../chores/store'

export interface User {
  id: string
  email: string
  name: string
  householdId: string
  memberId: string
}

type Status = 'loading' | 'signed-in' | 'signed-out'

interface Ctx {
  status: Status
  user: User | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: { name: string; email: string; password: string; invite?: string }) => Promise<void>
  signOut: () => Promise<void>
  /** the server said the session is gone */
  expired: () => void
}

const AuthContext = createContext<Ctx | null>(null)

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await r.json().catch(() => ({}))) as T & { error?: string }
  if (!r.ok) throw new Error(data.error ?? 'Something went wrong. Try again.')
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then(({ user }: { user: User | null }) => { setUser(user); setStatus(user ? 'signed-in' : 'signed-out') })
      .catch(() => setStatus('signed-out'))
  }, [])

  const done = (u: User) => { setUser(u); setStatus('signed-in') }
  const signIn = useCallback(async (email: string, password: string) => done((await post<{ user: User }>('/api/auth/login', { email, password })).user), [])
  const signUp = useCallback(async (input: { name: string; email: string; password: string; invite?: string }) => done((await post<{ user: User }>('/api/auth/signup', input)).user), [])
  const expired = useCallback(() => { clearChoreCache(); setUser(null); setStatus('signed-out') }, [])
  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    expired()
  }, [expired])

  const value = useMemo(() => ({ status, user, signIn, signUp, signOut, expired }), [status, user, signIn, signUp, signOut, expired])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
