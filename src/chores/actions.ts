import type { Activity, Chore, CleanDay, Group, Member } from './types'

/** Every change to the chore data. Actions carry full payloads (ids included) so the
 *  browser and the API server apply exactly the same change. */
export type Action =
  | { type: 'member/invite'; member: Member }
  | { type: 'member/update'; member: Member }
  | { type: 'member/remove'; id: string }
  | { type: 'member/accept'; token: string }
  | { type: 'me'; id: string }
  | { type: 'group/save'; group: Group }
  | { type: 'group/remove'; id: string }
  | { type: 'chore/save'; chore: Chore }
  | { type: 'chore/remove'; id: string }
  | { type: 'chore/toggle'; choreId: string; date: string; memberId: string }
  | { type: 'clean/save'; day: CleanDay }
  | { type: 'clean/toggleTask'; dayId: string; index: number }
  | { type: 'clean/remove'; id: string }
  | { type: 'activity/log'; activity: Activity }
  | { type: 'activity/remove'; id: string }
  | { type: 'hydrate'; state: Omit<ChoreStateLike, 'meId'> }

type ChoreStateLike = import('./types').ChoreState
