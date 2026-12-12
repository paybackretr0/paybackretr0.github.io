import { reactive } from 'vue'
import type { SiteLang } from '@/data/seo'

export type CurtainPhase = 'idle' | 'in' | 'hold' | 'out'

export interface ThemeShutterState {
  phase: CurtainPhase
  target: 'dark' | 'light'
}

export interface LangCurtainState {
  phase: CurtainPhase
  from: SiteLang
  to: SiteLang
}

export const themeShutters = reactive<ThemeShutterState>({
  phase: 'idle',
  target: 'dark',
})

export const langCurtain = reactive<LangCurtainState>({
  phase: 'idle',
  from: 'en',
  to: 'id',
})

let shutterBusy = false
let curtainBusy = false

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

/**
 * Runs the 5-column staggered Architectural Gallery Shutters for theme switches.
 * Swaps the theme cleanly at the midpoint so there is never a flash or seam.
 */
export async function runThemeShutters(
  target: 'dark' | 'light',
  onMidpoint: () => void,
) {
  if (shutterBusy || typeof window === 'undefined') {
    onMidpoint()
    return
  }

  shutterBusy = true
  themeShutters.target = target
  themeShutters.phase = 'in'

  try {
    // 320ms blade + 160ms stagger across 5 blades
    await wait(440)
    themeShutters.phase = 'hold'

    onMidpoint()
    await wait(170)

    themeShutters.phase = 'out'
    await wait(460)
  } finally {
    themeShutters.phase = 'idle'
    shutterBusy = false
  }
}

/**
 * Runs the pure-GPU architectural shutter curtain for language switches.
 * Swaps the route cleanly at the midpoint while the editorial stamp is shown.
 */
export async function runLangCurtain(
  from: SiteLang,
  to: SiteLang,
  onMidpoint: () => Promise<unknown> | void,
) {
  if (curtainBusy || typeof window === 'undefined') {
    await onMidpoint()
    return
  }

  curtainBusy = true
  langCurtain.from = from
  langCurtain.to = to
  langCurtain.phase = 'in'

  try {
    // Wait for curtain to sweep cleanly across the viewport
    await wait(340)
    langCurtain.phase = 'hold'

    await onMidpoint()
    // Brief editorial beat so the monogram stamp reads intentionally
    await wait(220)

    langCurtain.phase = 'out'
    await wait(420)
  } finally {
    langCurtain.phase = 'idle'
    curtainBusy = false
  }
}
