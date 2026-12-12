import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { isLowPower } from '@/composables/usePerfMode'

gsap.registerPlugin(ScrollTrigger)

/**
 * True when scroll-scrubbed GSAP choreography should run.
 * Skipped on reduced motion and low-power mode so weak devices and prerender
 * snapshots stay crisp, immediate, and never stuck at intermediate states.
 */
export function canChoreograph(): boolean {
  if (typeof window === 'undefined') return false
  if (isLowPower()) return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Scopes a section's GSAP + ScrollTrigger animations to its root element and
 * automatically reverts them on unmount.
 */
export function useSectionChoreography(
  rootRef: Ref<HTMLElement | null>,
  setup: (root: HTMLElement) => void,
) {
  let ctx: gsap.Context | null = null

  onMounted(async () => {
    await nextTick()
    if (!canChoreograph() || !rootRef.value) return

    const el = rootRef.value
    ctx = gsap.context(() => {
      setup(el)
    }, el)
  })

  onBeforeUnmount(() => {
    ctx?.revert()
    ctx = null
  })
}

export function refreshScrollTriggers() {
  if (typeof window === 'undefined') return
  requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })
}

export interface ChapterDepthOptions {
  /** Also zoom out / recede when scrolling past the section (default true). */
  recede?: boolean
}

/**
 * Dogstudio-style chapter zoom-in / zoom-out depth choreography.
 * Pure GPU-composited `transform` + `opacity` scrub on desktop (`>= 768px`).
 * Note: do NOT apply directly to an ancestor of `position: sticky` elements.
 */
export function applyChapterDepth(el: HTMLElement, options: ChapterDepthOptions = {}) {
  if (typeof window === 'undefined' || window.innerWidth < 768) return
  const { recede = true } = options

  gsap.fromTo(
    el,
    { scale: 0.94, y: 28, opacity: 0.72 },
    {
      scale: 1,
      y: 0,
      opacity: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top 94%',
        end: 'top 42%',
        scrub: 0.65,
      },
    },
  )

  if (recede) {
    gsap.fromTo(
      el,
      { scale: 1, opacity: 1 },
      {
        scale: 0.95,
        opacity: 0.48,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: {
          trigger: el,
          start: 'bottom 44%',
          end: 'bottom top',
          scrub: 0.65,
        },
      },
    )
  }
}
