import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Number that counts toward its new value and pulses when it changes. */
export function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(value)
  const [bump, setBump] = useState(0)
  const current = useRef(value)

  useEffect(() => {
    // start from whatever is on screen, so a change mid-animation continues smoothly
    const start = current.current
    if (start === value) return
    setBump((b) => b + 1)
    const t0 = performance.now()
    const dur = 650
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur)
      const eased = 1 - Math.pow(1 - k, 3)
      const n = Math.round(start + (value - start) * eased)
      current.current = n
      setShown(n)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])

  return (
    <span key={bump} className={bump ? 'num-bump' : undefined}>
      {shown}
      {suffix}
    </span>
  )
}

/** Circular progress ring with an animated sweep. */
export function Ring({ value, size = 64, stroke = 7, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <span className={`ring${v >= 1 ? ' is-full' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          className="ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--on)" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
      </svg>
      <span className="ring-label">{children}</span>
    </span>
  )
}

export function KpiCard({ icon, label, value, suffix, hint, tone = 'accent', children }: {
  icon: ReactNode
  label: string
  value: number
  suffix?: string
  hint?: string
  tone?: 'accent' | 'on' | 'warn' | 'hot'
  children?: ReactNode
}) {
  return (
    <div className={`kpi2 tone-${tone}`}>
      <div className="kpi2-top">
        <span className="kpi2-icon">{icon}</span>
        <span className="kpi2-label">{label}</span>
      </div>
      <div className="kpi2-main">
        <span className="kpi2-value"><AnimatedNumber value={value} suffix={suffix} /></span>
        {children}
      </div>
      {hint && <span className="kpi2-hint">{hint}</span>}
    </div>
  )
}
