import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

/** Tiny pathname router: '/', '/login', '/signup', '/app'. */
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
window.addEventListener('popstate', () => withTransition(emit, 'back'))

export function useLocation() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => window.location.pathname + window.location.search,
  )
}

export const pathname = () => window.location.pathname

export function navigate(to: string, { replace = false, dir = 'forward' as Direction } = {}) {
  if (to === window.location.pathname + window.location.search) return
  withTransition(() => {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', to)
    emit()
  }, dir)
}

export type Direction = 'forward' | 'back' | 'fade'

/**
 * Run a UI update inside a View Transition (Chrome, Edge, Safari 18+), so the old page slides
 * and blurs out while the new one slides in. Falls back to an instant update elsewhere.
 */
export function withTransition(update: () => void, dir: Direction = 'forward') {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce) return update()
  document.documentElement.dataset.vt = dir
  doc.startViewTransition(() => flushSync(update))
}
