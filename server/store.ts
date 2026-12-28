import { and, desc, eq } from 'drizzle-orm'
import type { Action } from '../src/chores/actions'
import { seed } from '../src/chores/seed.js'
import { EVERYONE, type ChoreState, type Member } from '../src/chores/types.js'
import { db, schema } from './db/client.js'

const { households, members, groups, chores, completions, cleanDays, activities } = schema

function toMember(r: typeof members.$inferSelect): Member {
  return { id: r.id, name: r.name, email: r.email, role: r.role, color: r.color, status: r.status, inviteToken: r.inviteToken, invitedAt: r.invitedAt ?? undefined, avatar: r.avatar ?? null }
}

/** Create the household with starter data the first time it is requested. */
async function ensureHousehold(hh: string) {
  const existing = await db.select({ id: households.id }).from(households).where(eq(households.id, hh))
  if (existing.length) return
  const s = seed()
  await db.insert(households).values({ id: hh, name: 'Our home' })
  await db.insert(members).values(s.members.map((m) => ({ ...m, householdId: hh, invitedAt: m.invitedAt ?? null, avatar: m.avatar ?? null })))
  if (s.chores.length) await db.insert(chores).values(s.chores.map((c) => ({ ...c, householdId: hh })))
  if (s.cleanDays.length) await db.insert(cleanDays).values(s.cleanDays.map((d) => ({ ...d, householdId: hh })))
}

export async function loadState(hh: string): Promise<Omit<ChoreState, 'meId'>> {
  await ensureHousehold(hh)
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

export async function acceptInvite(hh: string, token: string): Promise<string | null> {
  const [m] = await db.update(members).set({ status: 'active' }).where(and(eq(members.householdId, hh), eq(members.inviteToken, token))).returning({ id: members.id, name: members.name })
  if (!m) return null
  await db.insert(activities).values({ id: `a-join-${m.id}-${Date.now()}`, householdId: hh, kind: 'member_joined', actorId: m.id, participantIds: [m.id], title: m.name, areaId: null, at: new Date().toISOString() })
  return m.id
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
      await db.insert(members).values(v).onConflictDoUpdate({ target: members.id, set: { name: v.name, email: v.email, role: v.role, color: v.color, status: v.status, avatar: v.avatar } })
      return
    }
    case 'member/accept':
      await acceptInvite(hh, a.token)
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
      return
    }
    case 'group/save': {
      const v = { ...a.group, householdId: hh }
      await db.insert(groups).values(v).onConflictDoUpdate({ target: groups.id, set: { name: v.name, color: v.color, memberIds: v.memberIds } })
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
      })
      return
    }
    case 'chore/remove':
      await db.delete(chores).where(and(eq(chores.householdId, hh), eq(chores.id, a.id)))
      return
    case 'chore/toggle': {
      const where = and(eq(completions.choreId, a.choreId), eq(completions.date, a.date))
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
