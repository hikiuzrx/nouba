import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, User as UserIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { AvatarSvg } from '../avatar/AvatarSvg'
import { defaultAvatar } from '../avatar/types'
import { Logo } from '../brand/Logo'
import { navigate } from '../router'
import { ThemeToggle } from '../theme'
import { useAuth } from './AuthProvider'

interface Invite { name: string; email: string; household: string; claimed: boolean }

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { signIn, signUp } = useAuth()
  const params = new URLSearchParams(window.location.search)
  const inviteToken = params.get('invite') ?? undefined
  const [invite, setInvite] = useState<Invite | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!inviteToken) return
    fetch(`/api/invites/${encodeURIComponent(inviteToken)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((inv: Invite | null) => {
        if (!inv) return setError('This invite link is not valid any more. You can still create your own account.')
        setInvite(inv)
        setName((n) => n || inv.name)
        setEmail((e) => e || inv.email)
      })
      .catch(() => {})
  }, [inviteToken])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'login') await signIn(email, password)
      else await signUp({ name, email, password, invite: invite && !invite.claimed ? inviteToken : undefined })
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  const strength = useMemo(() => {
    let s = 0
    if (password.length >= 8) s++
    if (password.length >= 12) s++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) s++
    if (/\d/.test(password) || /[^\w]/.test(password)) s++
    return s
  }, [password])

  const swap = mode === 'login' ? `/signup${inviteToken ? `?invite=${inviteToken}` : ''}` : `/login${inviteToken ? `?invite=${inviteToken}` : ''}`

  return (
    <div className="auth">
      <div className="orbs" aria-hidden="true"><span /><span /><span /><span /></div>
      <header className="auth-top">
        <button className="btn btn-ghost" onClick={() => navigate('/', { dir: 'back' })}><ArrowLeft size={16} /> Home</button>
        <ThemeToggle />
      </header>

      <main className="auth-main">
        <form className="auth-card glass" onSubmit={submit} noValidate>
          <Logo size={40} onClick={() => navigate('/', { dir: 'back' })} />
          {invite && !invite.claimed ? (
            <div className="auth-invite">
              <Sparkles size={16} />
              <span>You're invited to join <strong>{invite.household}</strong>. Create your account to get started.</span>
            </div>
          ) : null}
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="muted">{mode === 'login' ? 'Sign in to see your chores, calendar and family.' : 'Split the housework fairly, plan clean days and keep a streak going.'}</p>

          {mode === 'signup' && (
            <Field icon={<UserIcon size={16} />} label="Your name">
              <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ramzi" required />
            </Field>
          )}
          <Field icon={<Mail size={16} />} label="E-mail">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          </Field>
          <Field icon={<Lock size={16} />} label="Password">
            <input
              type={show ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'}
              required
              minLength={8}
            />
            <button type="button" className="field-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </Field>
          {mode === 'signup' && password && (
            <div className={`pw-meter s${strength}`} aria-label="Password strength">
              <span /><span /><span /><span />
              <em>{['Too short', 'Weak', 'Okay', 'Good', 'Strong'][strength]}</em>
            </div>
          )}

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="btn btn-primary btn-lg auth-submit" disabled={busy}>
            {busy ? <span className="spinner" /> : <>{mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></>}
          </button>

          <p className="auth-swap muted">
            {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
            <a href={swap} onClick={(e) => { e.preventDefault(); navigate(swap, { dir: 'fade' }) }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </a>
          </p>
        </form>

        <aside className="auth-side" aria-hidden="true">
          <div className="auth-faces">
            {['ramzi', 'lina', 'yanis', 'sara', 'adam'].map((s, i) => (
              <span key={s} className="auth-face" style={{ animationDelay: `${i * 0.35}s` }}>
                <AvatarSvg config={defaultAvatar(s)} size={i === 0 ? 120 : 84} />
              </span>
            ))}
          </div>
          <h2>The whole family, one plan.</h2>
          <p className="muted">Everyone gets their own animated avatar, dashboard and streak. Chores rotate fairly, clean days split the house between whoever joins.</p>
        </aside>
      </main>
    </div>
  )
}

function Field({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <label className="field2">
      <span className="field2-label">{label}</span>
      <span className="field2-box">
        <span className="field2-icon">{icon}</span>
        {children}
      </span>
    </label>
  )
}
