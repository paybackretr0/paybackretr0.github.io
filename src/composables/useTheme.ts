import { ref } from 'vue'
import { isLowPower } from '@/composables/usePerfMode'

export type Theme = 'dark' | 'light'

/** Viewport point the theme circle opens from, in px — normally the toggle. */
export type ThemeOrigin = { x: number; y: number }

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> }
}

const STORAGE_KEY = 'theme'

/** Resolve initial theme — saved preference, fall back to dark. */
function resolveInitial(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* private mode / unavailable storage */
  }
  return 'dark'
}

const theme = ref<Theme>(resolveInitial())

function apply(t: Theme) {
  const root = document.documentElement
  root.setAttribute('data-theme', t)

  // Keep the browser UI (address bar) in sync on mobile.
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', t === 'light' ? '#f3efe7' : '#0c0a08')
  }
}

/** Swap the theme and remember it. */
function paint(t: Theme) {
  theme.value = t
  apply(t)
  try {
    localStorage.setItem(STORAGE_KEY, t)
  } catch {
    /* ignore */
  }
}

export function useTheme() {
  /**
   * Switch themes with a circle that opens from the button that was pressed.
   *
   * A colour swap only animates the properties someone remembered to put a
   * transition on, so half the page jumps while the rest fades. The View
   * Transitions API snapshots the whole frame instead: the old theme stays
   * painted and the new one is revealed through a growing clip-path, which
   * moves every surface, shadow and hairline together. Reduced motion and
   * low-power devices keep the plain instant swap.
   */
  const toggleTheme = (origin?: ThemeOrigin) => {
    const next: Theme = theme.value === 'dark' ? 'light' : 'dark'
    const doc = document as ViewTransitionDocument

    const animated =
      typeof doc.startViewTransition === 'function' &&
      !isLowPower() &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!animated) {
      paint(next)
      return
    }

    // The circle has to reach the farthest corner, or a strip of the old theme
    // in the opposite corner would never be covered.
    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? 0
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    const root = document.documentElement
    root.style.setProperty('--fx-x', `${x}px`)
    root.style.setProperty('--fx-y', `${y}px`)
    root.style.setProperty('--fx-r', `${radius}px`)
    root.dataset.fx = 'theme'

    const transition = doc.startViewTransition?.(() => paint(next))
    void transition?.finished.finally(() => {
      // A second switch can start before this one settles; never clear a mode
      // another transition has already claimed.
      if (root.dataset.fx === 'theme') delete root.dataset.fx
    })
  }

  return { theme, toggleTheme }
}

// Apply on first import (App mounts) so the attribute is present even if
// the inline <head> script is stripped (e.g. during tests).
apply(theme.value)
