import { and, desc, eq } from 'drizzle-orm'
import type { Action } from '../src/chores/actions'
import type { Activity } from '../src/chores/types'
import { seed } from '../src/chores/seed.js'
import { EVERYONE, type ChoreState, type Member } from '../src/chores/types.js'
import { db, schema } from './db/client.js'

const { households, members, groups, chores, completions, cleanDays, activities } = schema

function toMember(r: typeof members.$inferSelect): Member {
  return { id: r.id, name: r.name, email: r.email, role: r.role, color: r.color, status: r.status, inviteToken: r.inviteToken, invitedAt: r.invitedAt ?? undefined, avatar: r.avatar ?? null }
}

/** The household that existed before accounts; the first account to sign up takes it over. */
export const LEGACY_HOUSEHOLD = 'home'

/** Create a household with its owner and a few starter chores. */
export async function createHousehold(hh: string, name: string, owner: { id: string; name: string; email: string }) {
  const s = seed(owner)
  await db.insert(households).values({ id: hh, name })
  await db.insert(members).values(s.members.map((m) => ({ ...m, householdId: hh, invitedAt: m.invitedAt ?? null, avatar: m.avatar ?? null })))
  if (s.chores.length) await db.insert(chores).values(s.chores.map((c) => ({ ...c, householdId: hh })))
  if (s.cleanDays.length) await db.insert(cleanDays).values(s.cleanDays.map((d) => ({ ...d, householdId: hh })))
}

export async function logActivity(hh: string, a: Omit<Activity, 'id' | 'at'>) {
  await db.insert(activities).values({ ...a, id: `a-${a.kind}-${a.actorId}-${Date.now()}`, householdId: hh, at: new Date().toISOString() })
}

export async function loadState(hh: string): Promise<Omit<ChoreState, 'meId'>> {
  const [m, g, c, done, d, act] = await Promise.all([
    db.select().from(members).where(eq(members.householdId, hh)).orderBy(members.createdAt),
    db.select().from(groups).where(eq(groups.householdId, hh)),
    db.select().from(chores).where(eq(chores.householdId, hh)),
    db.select().from(completions).where(eq(completions.householdId, hh)),
    db.select().from(cleanDays).where(and(eq(cleanDays.householdId, hh), eq(cleanDays.archived, false))),
    db.select().from(activities).where(eq(activities.householdId, hh)).orderBy(desc(activities.at)).limit(500),
  ])
  return {
    members: m.map(toMember),
    groups: g.map(({ id, name, color, memberIds }) => ({ id, name, color, memberIds })),
    chores: c.map(({ id, title, areaId, assignment, repeat, start, minutes, notes }) => ({ id, title, areaId, assignment, repeat, start, minutes, notes: notes ?? undefined })),
    completions: Object.fromEntries(done.map((x) => [`${x.choreId}@${x.date}`, x.memberId])),
    cleanDays: d.map(({ id, title, date, time, memberIds, areaIds, tasks }) => ({ id, title, date, time, memberIds, areaIds, tasks })),
    activities: act.map(({ id, kind, actorId, participantIds, title, areaId, at }) => ({ id, kind, actorId, participantIds, title, areaId, at: new Date(at).toISOString() })),
  }
}

/** Apply the same action the browser applied, to the database. */
export async function applyAction(hh: string, a: Action): Promise<void> {
  switch (a.type) {
    case 'me':
    case 'hydrate':
      return
    case 'member/invite':
    case 'member/update': {
      const v = { ...a.member, householdId: hh, invitedAt: a.member.invitedAt ?? null, avatar: a.member.avatar ?? null }
      // status is never set from the browser: members become active only by signing up from their invite
      await db.insert(members).values({ ...v, status: 'invited' }).onConflictDoUpdate({ target: members.id, set: { name: v.name, email: v.email, role: v.role, color: v.color, avatar: v.avatar }, setWhere: eq(members.householdId, hh) })
      return
    }
    case 'member/accept':
      return
    case 'member/remove': {
      const own = await db.select().from(groups).where(eq(groups.householdId, hh))
      for (const g of own.filter((x) => x.memberIds.includes(a.id))) {
        await db.update(groups).set({ memberIds: g.memberIds.filter((id) => id !== a.id) }).where(eq(groups.id, g.id))
      }
      const all = await db.select({ id: chores.id, assignment: chores.assignment }).from(chores).where(eq(chores.householdId, hh))
      for (const c of all.filter((x) => x.assignment.kind === 'person' && x.assignment.memberId === a.id)) {
        await db.delete(chores).where(eq(chores.id, c.id))
      }
      await db.delete(members).where(and(eq(members.householdId, hh), eq(members.id, a.id)))
      // a removed member also loses their login (sessions cascade)
      await db.delete(schema.users).where(and(eq(schema.users.householdId, hh), eq(schema.users.memberId, a.id)))
      return
    }
    case 'group/save': {
      const v = { ...a.group, householdId: hh }
      await db.insert(groups).values(v).onConflictDoUpdate({ target: groups.id, set: { name: v.name, color: v.color, memberIds: v.memberIds }, setWhere: eq(groups.householdId, hh) })
      return
    }
    case 'group/remove': {
      const all = await db.select({ id: chores.id, assignment: chores.assignment }).from(chores).where(eq(chores.householdId, hh))
      for (const c of all) {
        if (c.assignment.kind === 'group' && c.assignment.groupId === a.id) {
          await db.update(chores).set({ assignment: { ...c.assignment, groupId: EVERYONE } }).where(eq(chores.id, c.id))
        }
      }
      await db.delete(groups).where(and(eq(groups.householdId, hh), eq(groups.id, a.id)))
      return
    }
    case 'chore/save': {
      const v = { ...a.chore, householdId: hh, notes: a.chore.notes ?? null }
      await db.insert(chores).values(v).onConflictDoUpdate({
        target: chores.id,
        set: { title: v.title, areaId: v.areaId, assignment: v.assignment, repeat: v.repeat, start: v.start, minutes: v.minutes, notes: v.notes },
        setWhere: eq(chores.householdId, hh),
      })
      return
    }
    case 'chore/remove':
      await db.delete(chores).where(and(eq(chores.householdId, hh), eq(chores.id, a.id)))
      return
    case 'chore/toggle': {
      const where = and(eq(completions.householdId, hh), eq(completions.choreId, a.choreId), eq(completions.date, a.date))
      const found = await db.select().from(completions).where(where)
      if (found.length) await db.delete(completions).where(where)
      else await db.insert(completions).values({ choreId: a.choreId, date: a.date, memberId: a.memberId, householdId: hh })
      return
    }
    case 'clean/save': {
      const v = { ...a.day, householdId: hh }
      await db.insert(cleanDays).values(v).onConflictDoUpdate({
        target: cleanDays.id,
        set: { title: v.title, date: v.date, time: v.time, memberIds: v.memberIds, areaIds: v.areaIds, tasks: v.tasks },
        setWhere: eq(cleanDays.householdId, hh),
      })
      return
    }
    case 'clean/toggleTask': {
      const [d] = await db.select().from(cleanDays).where(and(eq(cleanDays.householdId, hh), eq(cleanDays.id, a.dayId)))
      if (!d) return
      const tasks = d.tasks.map((t, i) => (i === a.index ? { ...t, done: !t.done } : t))
      await db.update(cleanDays).set({ tasks }).where(eq(cleanDays.id, d.id))
      return
    }
    case 'clean/remove':
      await db.delete(cleanDays).where(and(eq(cleanDays.householdId, hh), eq(cleanDays.id, a.id)))
      return
    case 'activity/log':
      await db.insert(activities).values({ ...a.activity, householdId: hh }).onConflictDoNothing()
      return
    case 'activity/remove':
      await db.delete(activities).where(and(eq(activities.householdId, hh), eq(activities.id, a.id)))
      return
  }
}
