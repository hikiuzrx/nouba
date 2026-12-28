/** Chore-management data model. Areas are the house's rooms (ids from src/data/house.ts). */
import type { AvatarConfig } from '../avatar/types.js'

export type MemberRole = 'parent' | 'child' | 'other'

export interface Member {
  id: string
  name: string
  email: string
  role: MemberRole
  color: string
  status: 'active' | 'invited'
  /** token used in the invite link (?invite=…) */
  inviteToken: string
  invitedAt?: string
  /** customizable animated avatar (null = generated default) */
  avatar?: AvatarConfig | null
}

export interface Group {
  id: string
  name: string
  memberIds: string[]
  color: string
}

/** Special group that always means "every family member". */
export const EVERYONE = 'everyone'

export type Assignment =
  | { kind: 'person'; memberId: string }
  | { kind: 'group'; groupId: string; rotate: boolean }

export type Repeat =
  | { kind: 'once' }
  | { kind: 'daily' }
  | { kind: 'weekly'; days: number[] } // 0 = Sunday … 6 = Saturday
  | { kind: 'monthly'; day: number }

export interface Chore {
  id: string
  title: string
  /** room id, or null for the whole house */
  areaId: string | null
  assignment: Assignment
  repeat: Repeat
  /** first date (yyyy-mm-dd) */
  start: string
  minutes: number
  notes?: string
}

export interface CleanTask {
  areaId: string
  memberId: string
  done: boolean
}

/** A planned group cleaning session: areas split between participants. */
export interface CleanDay {
  id: string
  title: string
  date: string
  time: string
  memberIds: string[]
  areaIds: string[]
  tasks: CleanTask[]
}

export interface ChoreState {
  members: Member[]
  groups: Group[]
  chores: Chore[]
  cleanDays: CleanDay[]
  /** `${choreId}@${date}` → id of the member who completed it */
  completions: Record<string, string>
  /** recent household activity, newest first */
  activities: Activity[]
  /** member whose view this device shows ("Viewing as") */
  meId: string | null
}

export type ActivityKind =
  | 'chore_done'
  | 'clean_task_done'
  | 'chore_created'
  | 'clean_day_planned'
  | 'member_invited'
  | 'member_joined'
  | 'avatar_updated'

/** Something that happened in the house — the feed and the activity grid are built from these. */
export interface Activity {
  id: string
  kind: ActivityKind
  /** who did it */
  actorId: string
  /** everyone involved (group chores / clean days), actor included */
  participantIds: string[]
  title: string
  areaId: string | null
  /** ISO timestamp */
  at: string
}

/** One chore on one date, with the people responsible that day. */
export interface Occurrence {
  chore: Chore
  date: string
  assignees: string[]
  doneBy: string | null
}
