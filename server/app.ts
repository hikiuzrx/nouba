import { Hono } from 'hono'
import { logger } from 'hono/logger'
import type { Action } from '../src/chores/actions'
import { acceptInvite, applyAction, loadState } from './store.js'

/**
 * HQHM API — chores, family, groups and clean days stored in Neon Postgres via Drizzle.
 * Single household for now (HOUSEHOLD_ID, default "home"); accounts/auth come next.
 */
const HOUSEHOLD = process.env.HOUSEHOLD_ID ?? 'home'

export const app = new Hono().basePath('/api')
app.use(logger())

app.get('/health', (c) => c.json({ ok: true }))

app.get('/state', async (c) => c.json(await loadState(HOUSEHOLD)))

app.post('/actions', async (c) => {
  const action = (await c.req.json()) as Action
  if (!action || typeof action.type !== 'string') return c.json({ error: 'invalid action' }, 400)
  await applyAction(HOUSEHOLD, action)
  return c.json({ ok: true })
})

app.post('/invites/accept', async (c) => {
  const { token } = (await c.req.json()) as { token?: string }
  if (!token) return c.json({ error: 'missing token' }, 400)
  const memberId = await acceptInvite(HOUSEHOLD, token)
  return memberId ? c.json({ memberId }) : c.json({ error: 'invite not found' }, 404)
})

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'server error' }, 500)
})

