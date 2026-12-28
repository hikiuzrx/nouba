import { boolean, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'
import type { AvatarConfig } from '../../src/avatar/types'
import type { ActivityKind, Assignment, CleanTask, Repeat } from '../../src/chores/types'

/** One family / house. Everything else is scoped to a household. */
export const households = pgTable('households', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const members = pgTable(
  'members',
  {
    id: text('id').primaryKey(),
    householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    email: text('email').notNull().default(''),
    role: text('role', { enum: ['parent', 'child', 'other'] }).notNull(),
    color: text('color').notNull(),
    status: text('status', { enum: ['active', 'invited'] }).notNull(),
    inviteToken: text('invite_token').notNull(),
    invitedAt: timestamp('invited_at', { withTimezone: true, mode: 'string' }),
    avatar: jsonb('avatar').$type<AvatarConfig>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('members_invite_token_idx').on(t.inviteToken)],
)

export const groups = pgTable('groups', {
  id: text('id').primaryKey(),
  householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  color: text('color').notNull(),
  memberIds: text('member_ids').array().notNull().default([]),
})

export const chores = pgTable('chores', {
  id: text('id').primaryKey(),
  householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  /** room id from src/data/house.ts; null = whole house */
  areaId: text('area_id'),
  assignment: jsonb('assignment').$type<Assignment>().notNull(),
  repeat: jsonb('repeat').$type<Repeat>().notNull(),
  start: date('start', { mode: 'string' }).notNull(),
  minutes: integer('minutes').notNull().default(15),
  notes: text('notes'),
})

export const completions = pgTable(
  'completions',
  {
    choreId: text('chore_id').notNull().references(() => chores.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    memberId: text('member_id').notNull(),
    householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
    doneAt: timestamp('done_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.choreId, t.date] })],
)

export const cleanDays = pgTable('clean_days', {
  id: text('id').primaryKey(),
  householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  time: text('time').notNull(),
  memberIds: text('member_ids').array().notNull().default([]),
  areaIds: text('area_ids').array().notNull().default([]),
  tasks: jsonb('tasks').$type<CleanTask[]>().notNull().default([]),
  archived: boolean('archived').notNull().default(false),
})

/** Household activity feed: chores done, clean-day areas done, plans, joins, avatar changes. */
export const activities = pgTable(
  'activities',
  {
    id: text('id').primaryKey(),
    householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<ActivityKind>().notNull(),
    actorId: text('actor_id').notNull(),
    participantIds: text('participant_ids').array().notNull().default([]),
    title: text('title').notNull(),
    areaId: text('area_id'),
    at: timestamp('at', { withTimezone: true, mode: 'string' }).notNull(),
  },
  (t) => [index('activities_household_at_idx').on(t.householdId, t.at)],
)

/** A login. Each user belongs to one household and is one of its members. */
export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    /** scrypt: `salt:hash`, both hex */
    passwordHash: text('password_hash').notNull(),
    householdId: text('household_id').notNull().references(() => households.id, { onDelete: 'cascade' }),
    memberId: text('member_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_idx').on(t.email)],
)

/** Sessions store only a SHA-256 of the cookie token, never the token itself. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
)
