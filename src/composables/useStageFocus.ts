/**
 * Lightweight, allocation-free focus bus between interactive UI cards (e.g.
 * hovering a project commit) and the full-page 3D sculpture loop.
 *
 * Intentionally plain state rather than Vue refs so the 60fps WebGL loop can
 * read it every frame with zero reactive proxy overhead.
 */
export interface StageFocusState {
  /** Optional project accent hex colour for the 3D rim light and core glow. */
  accent: string | null
  /** 0 = idle, 1 = macro focus zoom-in active. */
  zoom: number
}

const state: StageFocusState = {
  accent: null,
  zoom: 0,
}

const pauseListeners = new Set<(paused: boolean) => void>()
let paused = false

export type StagePulseKind = 'theme' | 'lang'
let pendingPulse: StagePulseKind | null = null

export function setStageFocus(accent: string | null) {
  state.accent = accent
  state.zoom = accent ? 1 : 0
}

export function getStageFocus(): StageFocusState {
  return state
}

/** Fire a one-shot kinetic burst on the 3D sculpture (consumed on next frame). */
export function triggerStagePulse(kind: StagePulseKind) {
  pendingPulse = kind
}

export function consumeStagePulse(): StagePulseKind | null {
  const pulse = pendingPulse
  pendingPulse = null
  return pulse
}

/** Pause/resume the background 3D WebGL loop (e.g. while a modal/drawer is open). */
export function setStagePaused(next: boolean) {
  if (paused === next) return
  paused = next
  for (const fn of pauseListeners) fn(next)
}

export function onStagePauseChange(fn: (paused: boolean) => void): () => void {
  pauseListeners.add(fn)
  return () => pauseListeners.delete(fn)
}
