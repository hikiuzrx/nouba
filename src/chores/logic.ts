import { addDays, daysBetween, parse, weekday } from './dates.js'
import { EVERYONE, type Assignment, type Chore, type ChoreState, type Group, type Occurrence, type Repeat } from './types.js'

export function occursOn(repeat: Repeat, start: string, date: string): boolean {
  if (date < start) return false
  switch (repeat.kind) {
    case 'once':
      return date === start
    case 'daily':
      return true
    case 'weekly':
      return repeat.days.includes(weekday(date))
    case 'monthly':
      return parse(date).getDate() === repeat.day
  }
}

/** How many times the chore occurred before `date` — drives rotation through a group. */
function ordinal(chore: Chore, date: string): number {
  const { repeat, start } = chore
  switch (repeat.kind) {
    case 'once':
      return 0
    case 'daily':
      return daysBetween(start, date)
    case 'monthly': {
      const a = parse(start)
      const b = parse(date)
      return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
    }
    case 'weekly': {
      const span = Math.min(daysBetween(start, date), 731)
      let n = 0
      for (let i = 0; i < span; i++) if (repeat.days.includes(weekday(addDays(start, i)))) n++
      return n
    }
  }
}

export function groupMembers(state: Pick<ChoreState, 'members' | 'groups'>, groupId: string): string[] {
  if (groupId === EVERYONE) return state.members.map((m) => m.id)
  return state.groups.find((g) => g.id === groupId)?.memberIds.filter((id) => state.members.some((m) => m.id === id)) ?? []
}

export function assigneesOn(state: ChoreState, chore: Chore, date: string): string[] {
  const a = chore.assignment
  if (a.kind === 'person') return [a.memberId]
  const ids = groupMembers(state, a.groupId)
  if (!ids.length) return []
  if (!a.rotate) return ids
  return [ids[ordinal(chore, date) % ids.length]]
}

export function occurrencesBetween(state: ChoreState, from: string, to: string): Occurrence[] {
  const out: Occurrence[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const chore of state.chores) {
      if (!occursOn(chore.repeat, chore.start, d)) continue
      out.push({ chore, date: d, assignees: assigneesOn(state, chore, d), doneBy: state.completions[`${chore.id}@${d}`] ?? null })
    }
  }
  return out
}

/** Split areas between participants round-robin, longest-standing order kept stable. */
export function splitAreas(areaIds: string[], memberIds: string[]) {
  return areaIds.map((areaId, i) => ({ areaId, memberId: memberIds[i % memberIds.length], done: false }))
}

export function describeRepeat(r: Repeat): string {
  switch (r.kind) {
    case 'once':
      return 'Once'
    case 'daily':
      return 'Every day'
    case 'weekly': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      return r.days.length === 7 ? 'Every day' : 'Weekly · ' + [...r.days].sort().map((d) => names[d]).join(', ')
    }
    case 'monthly':
      return `Monthly · day ${r.day}`
  }
}

export function describeAssignment(state: ChoreState, a: Assignment): string {
  if (a.kind === 'person') return state.members.find((m) => m.id === a.memberId)?.name ?? 'Unassigned'
  const name = a.groupId === EVERYONE ? 'Everyone' : state.groups.find((g: Group) => g.id === a.groupId)?.name ?? 'Group'
  return a.rotate ? `${name} (rotating)` : name
}

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export const MEMBER_COLORS = ['#4f7cff', '#3ccf91', '#ffb547', '#f45b8c', '#8f7bff', '#2fd3c7', '#ff7a59', '#c7d05a']
