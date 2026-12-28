import { Mail, Palette, Plus, Send, Trash2, UserPlus, Users } from 'lucide-react'
import { AvatarEditor } from '../avatar/AvatarEditor'
import { useMemo, useState } from 'react'
import { addDays, today } from './dates'
import { MEMBER_COLORS, occurrencesBetween, uid } from './logic'
import { inviteMailto, useChores } from './store'
import { useChoreActions } from './activity'
import type { Group, Member } from './types'
import { Avatar, AvatarStack, CheckRow, Modal, SelectField, TextField } from './ui'

/** Family members (with e-mail invites) and groups used to split chores. */
export function FamilyPage() {
  const { state, dispatch, member } = useChores()
  const [inviting, setInviting] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [editingAvatar, setEditingAvatar] = useState(false)
  const me = member(state.meId)

  const week = useMemo(() => {
    const t = today()
    const occ = occurrencesBetween(state, t, addDays(t, 6))
    const load = new Map<string, { count: number; minutes: number }>()
    for (const o of occ) for (const a of o.assignees) {
      const cur = load.get(a) ?? { count: 0, minutes: 0 }
      load.set(a, { count: cur.count + 1, minutes: cur.minutes + o.chore.minutes })
    }
    return load
  }, [state])

  return (
    <div className="page page-scroll">
      <section className="family-section">
        <header className="section-head">
          <div>
            <h2>Family</h2>
            <p className="muted">Invite everyone who lives here — chores can then be split by person, by group or by area.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setInviting(true)}><UserPlus size={15} /> Invite by e-mail</button>
        </header>
        <div className="card-grid">
          {state.members.map((m) => {
            const load = week.get(m.id)
            return (
              <article key={m.id} className="member-card">
                <Avatar member={m} size={56} animated />
                <div className="member-info">
                  <strong>{m.name}{m.id === state.meId && <span className="tag tag-accent">you</span>}</strong>
                  <span className="muted small">{m.email || 'no e-mail'} · {m.role}</span>
                  <span className={`status ${m.status}`}>{m.status === 'invited' ? 'Invitation sent' : 'Active'}</span>
                  <span className="muted small">{load ? `${load.count} chores · ${load.minutes} min this week` : 'No chores this week'}</span>
                </div>
                <div className="member-actions">
                  {m.id === state.meId && (
                    <button className="icon-btn" title="Edit my avatar" onClick={() => setEditingAvatar(true)}><Palette size={15} /></button>
                  )}
                  {m.status === 'invited' && m.email && (
                    <a className="icon-btn" href={inviteMailto(m, me?.name ?? 'Your family')} title="Re-send invite"><Send size={15} /></a>
                  )}
                  {m.id !== state.meId && (
                    <button className="icon-btn" title="Remove" onClick={() => dispatch({ type: 'member/remove', id: m.id })}><Trash2 size={15} /></button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="family-section">
        <header className="section-head">
          <div>
            <h2>Groups</h2>
            <p className="muted">Assign a chore to a group — everyone together, or taking turns.</p>
          </div>
          <button className="btn" onClick={() => setEditingGroup({ id: uid('g'), name: '', memberIds: [], color: MEMBER_COLORS[(state.groups.length + 3) % MEMBER_COLORS.length] })}>
            <Plus size={15} /> New group
          </button>
        </header>
        <div className="card-grid">
          <article className="group-card">
            <Users size={18} />
            <div className="member-info">
              <strong>Everyone</strong>
              <span className="muted small">Always includes every family member</span>
            </div>
            <AvatarStack members={state.members} />
          </article>
          {state.groups.map((g) => (
            <button key={g.id} className="group-card" onClick={() => setEditingGroup(g)}>
              <span className="group-dot" style={{ background: g.color }} />
              <div className="member-info">
                <strong>{g.name}</strong>
                <span className="muted small">{g.memberIds.length} members</span>
              </div>
              <AvatarStack members={g.memberIds.map(member)} />
            </button>
          ))}
        </div>
      </section>

      <section className="family-section">
        <SelectField
          label="This device shows chores as"
          value={state.meId ?? ''}
          onChange={(id) => dispatch({ type: 'me', id })}
          options={state.members.map((m) => ({ value: m.id, label: m.name }))}
        />
        <p className="muted small">
          Chores, family and clean days are saved in the family database, so everyone sees the same plan.
          Invites open your e-mail app with a personal join link; sending them automatically needs an
          e-mail provider (for example Resend) connected to the server.
        </p>
      </section>

      {inviting && <InviteDialog onClose={() => setInviting(false)} fromName={me?.name ?? 'Your family'} />}
      {editingGroup && <GroupDialog group={editingGroup} onClose={() => setEditingGroup(null)} />}
      {editingAvatar && me && <AvatarEditor member={me} onClose={() => setEditingAvatar(false)} />}
    </div>
  )
}

function InviteDialog({ onClose, fromName }: { onClose: () => void; fromName: string }) {
  const { state } = useChores()
  const act = useChoreActions()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Member['role']>('child')
  const valid = name.trim() && /\S+@\S+\.\S+/.test(email)

  const send = () => {
    if (!valid) return
    const m: Member = {
      id: uid('m'), name: name.trim(), email: email.trim(), role,
      color: MEMBER_COLORS[state.members.length % MEMBER_COLORS.length],
      status: 'invited', inviteToken: uid('t'), invitedAt: new Date().toISOString(),
    }
    act.invite(m)
    onClose()
    // open the user's mail app with the invitation and the personal join link
    window.location.href = inviteMailto(m, fromName)
  }

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Invite a family member"
      footer={
        <>
          <span className="spacer" />
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={send} disabled={!valid}><Mail size={15} /> Send invite</button>
        </>
      }
    >
      <TextField label="Name" value={name} onChange={setName} placeholder="e.g. Sara" />
      <TextField label="E-mail" type="email" value={email} onChange={setEmail} placeholder="name@example.com" />
      <SelectField
        label="Role"
        value={role}
        onChange={(v) => setRole(v as Member['role'])}
        options={[{ value: 'parent', label: 'Parent' }, { value: 'child', label: 'Child' }, { value: 'other', label: 'Other' }]}
      />
      <p className="muted small">Your e-mail app opens with an invitation and a personal join link. They appear here as “invited” until they open it.</p>
    </Modal>
  )
}

function GroupDialog({ group, onClose }: { group: Group; onClose: () => void }) {
  const { state, dispatch } = useChores()
  const [name, setName] = useState(group.name)
  const [ids, setIds] = useState(group.memberIds)
  const exists = state.groups.some((g) => g.id === group.id)

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={exists ? 'Edit group' : 'New group'}
      footer={
        <>
          {exists && <button className="btn btn-danger" onClick={() => { dispatch({ type: 'group/remove', id: group.id }); onClose() }}>Delete</button>}
          <span className="spacer" />
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!name.trim()} onClick={() => { dispatch({ type: 'group/save', group: { ...group, name: name.trim(), memberIds: ids } }); onClose() }}>Save group</button>
        </>
      }
    >
      <TextField label="Group name" value={name} onChange={setName} placeholder="e.g. Kids, Weekend crew" />
      <div className="field">
        <span className="field-label">Members</span>
        <div className="check-grid">
          {state.members.map((m) => (
            <CheckRow key={m.id} checked={ids.includes(m.id)} onChange={(on) => setIds(on ? [...ids, m.id] : ids.filter((x) => x !== m.id))}>{m.name}</CheckRow>
          ))}
        </div>
      </div>
    </Modal>
  )
}
