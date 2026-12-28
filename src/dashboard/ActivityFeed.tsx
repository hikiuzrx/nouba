import { CalendarCheck, CheckCircle2, Mail, Palette, PlusCircle, Sparkles, UserPlus } from 'lucide-react'
import type { ReactNode } from 'react'
import { KIND_LABEL } from '../chores/activity'
import { useChores } from '../chores/store'
import type { Activity, ActivityKind } from '../chores/types'
import { areaName, Avatar, AvatarStack } from '../chores/ui'

const ICON: Record<ActivityKind, ReactNode> = {
  chore_done: <CheckCircle2 size={14} />,
  clean_task_done: <Sparkles size={14} />,
  chore_created: <PlusCircle size={14} />,
  clean_day_planned: <CalendarCheck size={14} />,
  member_invited: <Mail size={14} />,
  member_joined: <UserPlus size={14} />,
  avatar_updated: <Palette size={14} />,
}

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

/**
 * Activity card: the actor's avatar, and for group activities (several participants) the
 * other members' avatars stacked beside it.
 */
export function ActivityCard({ a, highlight }: { a: Activity; highlight?: boolean }) {
  const { member } = useChores()
  const actor = member(a.actorId)
  const others = a.participantIds.filter((id) => id !== a.actorId).map(member).filter(Boolean)
  const group = others.length > 0 && (a.kind === 'chore_done' || a.kind === 'clean_task_done' || a.kind === 'clean_day_planned')
  return (
    <li className={`acard kind-${a.kind}${highlight ? ' is-mine' : ''}${group ? ' is-group' : ''}`}>
      <div className="acard-avatars">
        <Avatar member={actor} size={40} />
        {group && <AvatarStack members={others} />}
      </div>
      <div className="acard-body">
        <p>
          <strong>{actor?.name ?? 'Someone'}</strong> {KIND_LABEL[a.kind]}
          {group && <> with {others.map((m) => m!.name).join(', ')}</>}
        </p>
        <span className="acard-title">{ICON[a.kind]} {a.title}{a.areaId && <span className="tag">{areaName(a.areaId)}</span>}</span>
      </div>
      <time className="muted small">{timeAgo(a.at)}</time>
    </li>
  )
}

export function ActivityFeed({ activities, meId, limit = 12 }: { activities: Activity[]; meId?: string | null; limit?: number }) {
  if (!activities.length) return <p className="empty">No activity yet — tick off a chore to get things going.</p>
  return (
    <ul className="afeed">
      {activities.slice(0, limit).map((a) => (
        <ActivityCard key={a.id} a={a} highlight={!!meId && (a.actorId === meId || a.participantIds.includes(meId))} />
      ))}
    </ul>
  )
}
