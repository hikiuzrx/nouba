/**
 * Pointer-following spotlight for glass surfaces: writes the cursor position (relative to the
 * hovered surface) into --mx / --my, which the glass background uses for a soft highlight.
 * One passive listener for the whole page; nothing runs on touch devices.
 */
const SELECTOR = '.glass, .card, .dash-hero, .kpi2, .feature, .step, .member-card, .group-card, .bcal-agenda, .calendar'

export function installSpotlight() {
  if (!window.matchMedia?.('(hover: hover)').matches) return
  let last: HTMLElement | null = null
  let frame = 0
  window.addEventListener(
    'pointermove',
    (e) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const el = (e.target as Element | null)?.closest?.<HTMLElement>(SELECTOR) ?? null
        if (last && last !== el) {
          last.style.removeProperty('--mx')
          last.style.removeProperty('--my')
        }
        last = el
        if (!el) return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    },
    { passive: true },
  )
}
