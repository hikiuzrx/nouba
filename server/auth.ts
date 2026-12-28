import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { and, eq, gt } from 'drizzle-orm'
import { db, schema } from './db/client.js'
import { createHousehold, LEGACY_HOUSEHOLD, logActivity } from './store.js'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>
const { users, sessions, members, households } = schema

export const COOKIE = 'hqhm_session'
const SESSION_DAYS = 30

export interface SessionUser {
  id: string
  email: string
  name: string
  householdId: string
  memberId: string
}

const id = (prefix: string) => `${prefix}-${randomBytes(9).toString('base64url')}`
const sha = (s: string) => createHash('sha256').update(s).digest('hex')
export const normalizeEmail = (e: string) => e.trim().toLowerCase()

export async function hashPassword(pw: string) {
  const salt = randomBytes(16)
  const hash = await scrypt(pw, salt, 64)
  return `${salt.toString('hex')}:${hash.toString('hex')}`
}

export async function verifyPassword(pw: string, stored: string) {
  const [saltHex, hashHex] = stored.split(':')
  if (!saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = await scrypt(pw, Buffer.from(saltHex, 'hex'), expected.length)
  return timingSafeEqual(expected, actual)
}

/** Returns the raw token for the cookie; only its hash is stored. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5)
  await db.insert(sessions).values({ id: sha(token), userId, expiresAt })
  return { token, expiresAt }
}

export async function userFromToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null
  const [row] = await db
    .select({ id: users.id, email: users.email, name: users.name, householdId: users.householdId, memberId: users.memberId })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha(token)), gt(sessions.expiresAt, new Date())))
  return row ?? null
}

export async function deleteSession(token: string | undefined) {
  if (token) await db.delete(sessions).where(eq(sessions.id, sha(token)))
}

export async function findUserByEmail(email: string) {
  const [u] = await db.select().from(users).where(eq(users.email, normalizeEmail(email)))
  return u ?? null
}

/** Public details of an invite so the sign-up page can greet the person. */
export async function inviteInfo(token: string) {
  const [m] = await db
    .select({ name: members.name, email: members.email, status: members.status, household: households.name, householdId: members.householdId, memberId: members.id })
    .from(members)
    .innerJoin(households, eq(households.id, members.householdId))
    .where(eq(members.inviteToken, token))
  if (!m) return null
  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.memberId, m.memberId))
  return { ...m, claimed: !!taken }
}

export class AuthError extends Error {
  constructor(public status: 400 | 401 | 404 | 409, message: string) {
    super(message)
  }
}

/**
 * Create an account.
 * - With an invite token: join that household as the invited member.
 * - The very first account (no users yet) takes over the original household, so existing data is kept.
 * - Otherwise: a fresh household with starter chores.
 */
export async function signUp(input: { name: string; email: string; password: string; invite?: string }): Promise<SessionUser> {
  const name = input.name.trim()
  const email = normalizeEmail(input.email)
  if (!name) throw new AuthError(400, 'Please enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AuthError(400, 'That e-mail address does not look right.')
  if (input.password.length < 8) throw new AuthError(400, 'Use at least 8 characters for your password.')
  if (await findUserByEmail(email)) throw new AuthError(409, 'An account with this e-mail already exists. Sign in instead.')

  let householdId: string
  let memberId: string

  if (input.invite) {
    const inv = await inviteInfo(input.invite)
    if (!inv) throw new AuthError(404, 'This invite link is not valid any more.')
    if (inv.claimed) throw new AuthError(409, 'This invite was already used. Sign in instead.')
    householdId = inv.householdId
    memberId = inv.memberId
    await db.update(members).set({ status: 'active', name, email }).where(eq(members.id, memberId))
    await logActivity(householdId, { kind: 'member_joined', actorId: memberId, participantIds: [memberId], title: name, areaId: null })
  } else {
    const [anyUser] = await db.select({ id: users.id }).from(users).limit(1)
    const [legacy] = anyUser ? [] : await db.select({ id: members.id }).from(members).where(eq(members.householdId, LEGACY_HOUSEHOLD)).orderBy(members.createdAt).limit(1)
    if (legacy) {
      householdId = LEGACY_HOUSEHOLD
      memberId = legacy.id
      await db.update(members).set({ name, email, status: 'active' }).where(eq(members.id, memberId))
    } else {
      householdId = id('h')
      memberId = id('m')
      await createHousehold(householdId, `${name}'s home`, { id: memberId, name, email })
    }
  }

  const user = { id: id('u'), email, name, householdId, memberId }
  await db.insert(users).values({ ...user, passwordHash: await hashPassword(input.password) })
  return user
}

export async function signIn(emailIn: string, password: string): Promise<SessionUser> {
  const u = await findUserByEmail(emailIn)
  // same message and similar timing either way, so the form does not reveal which e-mails have accounts
  if (!u) {
    await hashPassword(password)
    throw new AuthError(401, 'Wrong e-mail or password.')
  }
  if (!(await verifyPassword(password, u.passwordHash))) throw new AuthError(401, 'Wrong e-mail or password.')
  return { id: u.id, email: u.email, name: u.name, householdId: u.householdId, memberId: u.memberId }
}
