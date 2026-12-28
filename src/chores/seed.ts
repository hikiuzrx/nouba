import { addDays, today, weekday } from './dates.js'
import { MEMBER_COLORS, splitAreas, uid } from './logic.js'
import { EVERYONE, type Chore, type ChoreState, type Member } from './types.js'

/** Starter data for a new household: the owner plus a few example chores and a clean day. */
export function seed(owner: { id: string; name: string; email: string } = { id: 'm-ramzi', name: 'Ramzi', email: '' }): ChoreState {
  const t = today()
  const me: Member = { ...owner, role: 'other', color: MEMBER_COLORS[0], status: 'active', inviteToken: uid('t') }
  const chores: Chore[] = [
    { id: uid('c'), title: 'Wash the dishes', areaId: 'kitchen-g', assignment: { kind: 'group', groupId: EVERYONE, rotate: true }, repeat: { kind: 'daily' }, start: t, minutes: 20 },
    { id: uid('c'), title: 'Take out the trash', areaId: 'entry-g', assignment: { kind: 'group', groupId: EVERYONE, rotate: true }, repeat: { kind: 'weekly', days: [1, 4] }, start: t, minutes: 5 },
    { id: uid('c'), title: 'Mop the courtyard', areaId: 'courtyard', assignment: { kind: 'person', memberId: me.id }, repeat: { kind: 'weekly', days: [6] }, start: t, minutes: 30 },
    { id: uid('c'), title: 'Clean the bathroom', areaId: 'bathroom', assignment: { kind: 'group', groupId: EVERYONE, rotate: true }, repeat: { kind: 'weekly', days: [3] }, start: t, minutes: 25 },
    { id: uid('c'), title: 'Tidy your room', areaId: 'bedroom-1', assignment: { kind: 'person', memberId: me.id }, repeat: { kind: 'daily' }, start: t, minutes: 10 },
  ]
  // next Saturday: a sample clean day
  let sat = t
  while (weekday(sat) !== 6) sat = addDays(sat, 1)
  const areas = ['salon', 'kitchen-f', 'corridor']
  return {
    members: [me],
    groups: [],
    chores,
    cleanDays: [{ id: uid('d'), title: 'Big Saturday clean', date: sat, time: '10:00', memberIds: [me.id], areaIds: areas, tasks: splitAreas(areas, [me.id]) }],
    completions: {},
    activities: [],
    meId: me.id,
  }
}

