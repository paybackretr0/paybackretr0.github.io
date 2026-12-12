import { ref } from 'vue'
import { isLowPower } from '@/composables/usePerfMode'
import { triggerStagePulse } from '@/composables/useStageFocus'
import { runThemeShutters } from '@/composables/useTransitionFx'

export type Theme = 'dark' | 'light'

/** Optional viewport point kept for API compatibility with Navbar. */
export type ThemeOrigin = { x: number; y: number }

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
   * Switch themes with the 5-column Architectural Gallery Shutters.
   * Swaps the theme cleanly behind the closed shutters while firing a 3D
   * gyroscopic burst on the background sculpture. Reduced motion and low-power
   * devices keep the plain instant swap.
   */
  const toggleTheme = (_origin?: ThemeOrigin) => {
    const next: Theme = theme.value === 'dark' ? 'light' : 'dark'

    const animated =
      !isLowPower() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!animated) {
      paint(next)
      return
    }

    void runThemeShutters(next, () => {
      paint(next)
      triggerStagePulse('theme')
    })
  }

  return { theme, toggleTheme }
}

// Apply on first import (App mounts) so the attribute is present even if
// the inline <head> script is stripped (e.g. during tests).
apply(theme.value)
