import type { Directive } from 'vue'

import { isLowPower } from '@/composables/usePerfMode'

export interface ParallaxOptions {
  /**
   * Peak scroll travel in px. Positive makes the layer travel further than the
   * page (reads as foreground); negative makes it trail behind (background).
   */
  speed?: number
  /**
   * Peak pointer travel in px. The layer slides towards the cursor, so a larger
   * value makes the layer read as closer to the viewer. 0 disables tracking.
   */
  depth?: number
}

interface ParallaxEntry {
  el: HTMLElement
  speed: number
  depth: number
  inView: boolean
  /** Animated values, eased towards their targets every frame. */
  scrollY: number
  pointerX: number
  pointerY: number
  /** Last values written to the DOM, so unchanged frames skip style writes. */
  writtenY: number
  writtenX: number
  writtenDY: number
}

/** How quickly a layer catches its target — lower is softer, but lags more. */
const SCROLL_EASE = 0.16
const POINTER_EASE = 0.09
/** Below this many px the layer is considered settled and the loop stops. */
const SETTLED = 0.05

const registry = new Map<HTMLElement, ParallaxEntry>()

const reducedQuery =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
const finePointerQuery = typeof window !== 'undefined' ? window.matchMedia('(pointer: fine)') : null
const coarseQuery = typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)') : null

/**
 * Touch screens scroll with the page pinned under the finger, so a large
 * travel reads as the content lagging behind the gesture. Keep the layering,
 * lose most of the distance.
 */
const TOUCH_TRAVEL = 0.45
/** Low-power keeps the composition but halves the motion budget. */
const LOW_POWER_TRAVEL = 0.6
/** Depth is transform-only, but it still writes on every scroll frame. */
const LOW_POWER_POINTER = 0.5

/** Scroll travel multiplier — the two accessibility/perf reductions compose. */
function travelScale(): number {
  let scale = 1
  if (coarseQuery?.matches) scale *= TOUCH_TRAVEL
  if (isLowPower()) scale *= LOW_POWER_TRAVEL
  return scale
}

/** Pointer depth multiplier. A finger has no hover position to track. */
function pointerScale(): number {
  if (!finePointerQuery?.matches) return 0
  return isLowPower() ? LOW_POWER_POINTER : 1
}

/** Pointer position in −1 … 1, with 0 at the viewport centre. */
const pointer = { x: 0, y: 0 }

let observer: IntersectionObserver | null = null
let frameId = 0

function write(entry: ParallaxEntry) {
  const y = Math.round(entry.scrollY * 10) / 10
  const x = Math.round(entry.pointerX * 10) / 10
  const dy = Math.round(entry.pointerY * 10) / 10

  if (entry.writtenY !== y) {
    entry.writtenY = y
    entry.el.style.setProperty('--parallax-y', `${y}px`)
  }
  if (entry.writtenX !== x) {
    entry.writtenX = x
    entry.el.style.setProperty('--depth-x', `${x}px`)
  }
  if (entry.writtenDY !== dy) {
    entry.writtenDY = dy
    entry.el.style.setProperty('--depth-y', `${dy}px`)
  }
}

function reset(entry: ParallaxEntry) {
  entry.scrollY = 0
  entry.pointerX = 0
  entry.pointerY = 0
  write(entry)
  delete entry.el.dataset.parallaxActive
}

function frame() {
  frameId = 0
  if (reducedQuery?.matches) return

  const viewport = window.innerHeight
  const travel = travelScale()
  const depth = pointerScale()
  let animating = false

  // Phase 1 — reads only. Every layer is measured before anything is written:
  // a rect read after a style write forces the browser to lay the page out
  // again, so interleaving the two makes the frame cost one layout per layer.
  const measured: Array<{ entry: ParallaxEntry; baseTop: number; height: number }> = []
  for (const entry of registry.values()) {
    if (!entry.inView) continue

    const rect = entry.el.getBoundingClientRect()
    if (rect.height === 0 && rect.width === 0) continue

    // The rect already includes the translate written last frame, so measure
    // from the untranslated position — otherwise every layer feeds its own
    // drift back into its target, and pointer depth on a scroll layer gets
    // amplified into a vertical slide.
    measured.push({
      entry,
      baseTop: rect.top - entry.scrollY - entry.pointerY,
      height: rect.height,
    })
  }

  // Phase 2 — ease towards the target, then write.
  for (const { entry, baseTop, height } of measured) {
    // Scroll: centre relative to the viewport, normalised to how far the
    // element actually travels through it. Clamped, because the observer's
    // rootMargin keeps layers alive slightly outside the viewport and an
    // unclamped progress would start them from an exaggerated offset.
    const raw = (baseTop + height / 2 - viewport / 2) / (viewport + height)
    const progress = Math.max(-0.5, Math.min(0.5, raw))
    const targetY = progress * 2 * entry.speed * travel
    const targetX = pointer.x * entry.depth * depth
    const targetDY = pointer.y * entry.depth * depth

    // Ease instead of setting the value directly: a little inertia is what
    // separates a soft parallax from the layer jittering with the scrollbar.
    entry.scrollY += (targetY - entry.scrollY) * SCROLL_EASE
    entry.pointerX += (targetX - entry.pointerX) * POINTER_EASE
    entry.pointerY += (targetDY - entry.pointerY) * POINTER_EASE

    if (Math.abs(targetY - entry.scrollY) < SETTLED) entry.scrollY = targetY
    else animating = true
    if (Math.abs(targetX - entry.pointerX) < SETTLED) entry.pointerX = targetX
    else animating = true
    if (Math.abs(targetDY - entry.pointerY) < SETTLED) entry.pointerY = targetDY
    else animating = true

    write(entry)
  }

  // Keep animating only while something is still catching up: at rest the
  // page costs nothing.
  if (animating) frameId = requestAnimationFrame(frame)
}

function schedule() {
  if (frameId || reducedQuery?.matches) return
  frameId = requestAnimationFrame(frame)
}

/** One observer for every layer, shared like the reveal directive's check. */
function ensureObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return

  observer = new IntersectionObserver(
    (records) => {
      for (const record of records) {
        const entry = registry.get(record.target as HTMLElement)
        if (!entry) continue

        entry.inView = record.isIntersecting
        if (record.isIntersecting) entry.el.dataset.parallaxActive = 'true'
        else reset(entry)
      }
      schedule()
    },
    { rootMargin: '20% 0px' },
  )

  for (const el of registry.keys()) observer.observe(el)
}

function resetPointer() {
  pointer.x = 0
  pointer.y = 0
  schedule()
}

if (typeof window !== 'undefined') {
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })

  window.addEventListener(
    'pointermove',
    (event) => {
      // A finger dragging to scroll is not a camera move.
      if (!finePointerQuery?.matches) return
      pointer.x = (event.clientX / window.innerWidth - 0.5) * 2
      pointer.y = (event.clientY / window.innerHeight - 0.5) * 2
      schedule()
    },
    { passive: true },
  )

  document.documentElement.addEventListener('pointerleave', resetPointer, { passive: true })
  window.addEventListener('blur', resetPointer)

  // A hybrid device can gain or lose its mouse (touchscreen laptop, tablet
  // with a trackpad): re-evaluate the travel and let the layers settle.
  coarseQuery?.addEventListener('change', schedule)

  // Flipping the OS preference must freeze the layers already on screen.
  reducedQuery?.addEventListener('change', (event) => {
    if (!event.matches) {
      schedule()
      return
    }
    for (const entry of registry.values()) reset(entry)
  })
}

/**
 * `v-parallax` — scroll-linked depth plus pointer-linked tilt-in-depth.
 *
 * The directive only writes CSS custom properties (`--parallax-y`, `--depth-x`,
 * `--depth-y`); the actual `translate` lives in style.css. That composes with
 * `transform`, so GSAP entrances, `rotate` on the portrait and hover states all
 * keep working, and reduced motion can switch the whole layer off in CSS.
 */
export const vParallax: Directive<HTMLElement, ParallaxOptions | undefined> = {
  mounted(el, binding) {
    if (reducedQuery?.matches) return

    el.classList.add('parallax-layer')

    registry.set(el, {
      el,
      speed: binding.value?.speed ?? 60,
      depth: binding.value?.depth ?? 0,
      inView: false,
      scrollY: 0,
      pointerX: 0,
      pointerY: 0,
      writtenY: 0,
      writtenX: 0,
      writtenDY: 0,
    })

    ensureObserver()
    observer?.observe(el)
    schedule()
  },

  unmounted(el) {
    registry.delete(el)
    observer?.unobserve(el)
    el.classList.remove('parallax-layer')
    delete el.dataset.parallaxActive
    el.style.removeProperty('--parallax-y')
    el.style.removeProperty('--depth-x')
    el.style.removeProperty('--depth-y')

    // The listeners are app-lifetime, the observer is not.
    if (registry.size === 0) {
      observer?.disconnect()
      observer = null
    }
  },
}
