import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { logger } from 'hono/logger'
import type { Action } from '../src/chores/actions'
import { AuthError, COOKIE, createSession, deleteSession, inviteInfo, signIn, signUp, userFromToken, type SessionUser } from './auth.js'
import { applyAction, loadState } from './store.js'

/**
 * HQHM API — accounts, chores, family, groups and clean days stored in Neon Postgres via Drizzle.
 * Runs as a Vercel function in production and inside the Vite dev server locally.
 */
type Env = { Variables: { user: SessionUser } }

export const app = new Hono<Env>().basePath('/api')
app.use(logger())

app.get('/health', (c) => c.json({ ok: true }))

async function startSession(c: Context, user: SessionUser) {
  const { token, expiresAt } = await createSession(user.id)
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: new URL(c.req.url).protocol === 'https:',
    path: '/',
    expires: expiresAt,
  })
  return c.json({ user })
}

const body = async <T>(c: Context) => ((await c.req.json().catch(() => ({}))) ?? {}) as Partial<T>

app.post('/auth/signup', async (c) => {
  const b = await body<{ name: string; email: string; password: string; invite: string }>(c)
  const user = await signUp({ name: String(b.name ?? ''), email: String(b.email ?? ''), password: String(b.password ?? ''), invite: b.invite ? String(b.invite) : undefined })
  return startSession(c, user)
})

app.post('/auth/login', async (c) => {
  const b = await body<{ email: string; password: string }>(c)
  return startSession(c, await signIn(String(b.email ?? ''), String(b.password ?? '')))
})

app.post('/auth/logout', async (c) => {
  await deleteSession(getCookie(c, COOKIE))
  deleteCookie(c, COOKIE, { path: '/' })
  return c.json({ ok: true })
})

app.get('/auth/me', async (c) => c.json({ user: await userFromToken(getCookie(c, COOKIE)) }))

app.get('/invites/:token', async (c) => {
  const inv = await inviteInfo(c.req.param('token'))
  if (!inv) return c.json({ error: 'invite not found' }, 404)
  return c.json({ name: inv.name, email: inv.email, household: inv.household, claimed: inv.claimed })
})

// everything below needs a signed-in user and only touches their household
app.use('/state', requireUser)
app.use('/actions', requireUser)

async function requireUser(c: Context<Env>, next: () => Promise<void>) {
  const user = await userFromToken(getCookie(c, COOKIE))
  if (!user) return c.json({ error: 'not signed in' }, 401)
  c.set('user', user)
  await next()
}

app.get('/state', async (c) => c.json(await loadState(c.get('user').householdId)))

app.post('/actions', async (c) => {
  const action = (await c.req.json()) as Action
  if (!action || typeof action.type !== 'string') return c.json({ error: 'invalid action' }, 400)
  await applyAction(c.get('user').householdId, action)
  return c.json({ ok: true })
})

app.onError((err, c) => {
  if (err instanceof AuthError) return c.json({ error: err.message }, err.status)
  console.error(err)
  return c.json({ error: 'server error' }, 500)
})
