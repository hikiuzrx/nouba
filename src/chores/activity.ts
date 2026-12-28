import { useMemo } from 'react'
import type { AvatarConfig } from '../avatar/types.js'
import { iso } from './dates.js'
import { groupMembers, uid } from './logic.js'
import { useChores } from './store.js'
import type { Activity, ActivityKind, Chore, CleanDay, Member, Occurrence } from './types.js'

/** Activity kinds that count as work done (activity grid, streaks). */
export const WORK_KINDS: ActivityKind[] = ['chore_done', 'clean_task_done']

export const KIND_LABEL: Record<ActivityKind, string> = {
  chore_done: 'finished a chore',
  clean_task_done: 'cleaned an area',
  chore_created: 'added a chore',
  clean_day_planned: 'planned a clean day',
  member_invited: 'invited a family member',
  member_joined: 'joined the family',
  avatar_updated: 'updated their avatar',
}

export function activityDate(a: Activity) {
  return iso(new Date(a.at))
}

/** Was this member part of the activity (as actor or participant)? */
export function involves(a: Activity, memberId: string) {
  return a.actorId === memberId || a.participantIds.includes(memberId)
}

/**
 * Actions that also write an activity entry. Use these from the UI instead of raw dispatch
 * so the feed, the dashboard and the activity grid stay complete.
 */
export function useChoreActions() {
  const { state, dispatch } = useChores()

  return useMemo(() => {
    const me = state.meId ?? state.members[0]?.id ?? ''
    const log = (kind: ActivityKind, title: string, participants: string[], areaId: string | null = null, id = uid('a')) =>
      dispatch({
        type: 'activity/log',
        activity: { id, kind, actorId: me, participantIds: [...new Set([me, ...participants])], title, areaId, at: new Date().toISOString() },
      })

    return {
      toggleChore(o: Occurrence) {
        const wasDone = !!o.doneBy
        dispatch({ type: 'chore/toggle', choreId: o.chore.id, date: o.date, memberId: me || o.assignees[0] })
        // a stable id per occurrence: unticking removes the entry instead of leaving a stale one
        const id = `done-${o.chore.id}@${o.date}`
        if (!wasDone) {
          // a group chore done together credits everyone it was assigned to
          const a = o.chore.assignment
          const together = a.kind === 'group' && !a.rotate ? groupMembers(state, a.groupId) : []
          log('chore_done', o.chore.title, together, o.chore.areaId, id)
        } else dispatch({ type: 'activity/remove', id })
      },
      toggleCleanTask(day: CleanDay, index: number, areaName: string) {
        const task = day.tasks[index]
        dispatch({ type: 'clean/toggleTask', dayId: day.id, index })
        const id = `clean-${day.id}#${index}`
        if (task && !task.done) log('clean_task_done', `${areaName} · ${day.title}`, day.memberIds, task.areaId, id)
        else if (task) dispatch({ type: 'activity/remove', id })
      },
      saveChore(chore: Chore, isNew: boolean) {
        dispatch({ type: 'chore/save', chore })
        if (isNew) {
          const a = chore.assignment
          log('chore_created', chore.title, a.kind === 'person' ? [a.memberId] : groupMembers(state, a.groupId), chore.areaId)
        }
      },
      planCleanDay(day: CleanDay) {
        dispatch({ type: 'clean/save', day })
        log('clean_day_planned', day.title, day.memberIds)
      },
      invite(member: Member) {
        dispatch({ type: 'member/invite', member })
        log('member_invited', member.name, [member.id])
      },
      updateAvatar(member: Member, avatar: AvatarConfig) {
        dispatch({ type: 'member/update', member: { ...member, avatar } })
        log('avatar_updated', member.name, [])
      },
    }
  }, [state, dispatch])
}
