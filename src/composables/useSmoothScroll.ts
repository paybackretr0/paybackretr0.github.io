import { onBeforeUnmount, onMounted } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

import { isLowPower } from '@/composables/usePerfMode'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null
let tickerFn: ((time: number) => void) | null = null
let nativeScrollListener: (() => void) | null = null

/** Shared normalized scroll telemetry for the 3D stage and reactive motion. */
const metrics = {
  progress: 0,
  velocity: 0,
}

let lastScrollY = 0
let lastScrollTime = 0

function updateMetricsFromNative() {
  const doc = document.documentElement
  const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight)
  const y = window.scrollY
  const now = performance.now()
  const dt = Math.max(16, now - lastScrollTime)
  const rawVelocity = ((y - lastScrollY) / dt) * 16

  metrics.progress = Math.min(Math.max(y / maxScroll, 0), 1)
  metrics.velocity = Math.max(-1, Math.min(1, rawVelocity / 60))

  lastScrollY = y
  lastScrollTime = now
}

/** Returns current normalized page scroll progress (0..1) and clamped velocity (-1..1). */
export function getScrollMetrics(): { progress: number; velocity: number } {
  if (typeof window === 'undefined') return { progress: 0, velocity: 0 }

  if (lenis) {
    const limit = Math.max(1, lenis.limit || document.documentElement.scrollHeight - window.innerHeight)
    metrics.progress = Math.min(Math.max(lenis.scroll / limit, 0), 1)
    metrics.velocity = Math.max(-1, Math.min(1, lenis.velocity / 55))
  } else {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    metrics.progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1)
    metrics.velocity *= 0.88
    if (Math.abs(metrics.velocity) < 0.002) metrics.velocity = 0
  }

  return { progress: metrics.progress, velocity: metrics.velocity }
}

/** Initializes Lenis smooth scrolling synced with GSAP ScrollTrigger (App.vue). */
export function useSmoothScroll() {
  onMounted(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Always track native scroll as a fallback for low-power or reduced-motion devices.
    if (reduced || isLowPower()) {
      lastScrollY = window.scrollY
      lastScrollTime = performance.now()
      nativeScrollListener = () => updateMetricsFromNative()
      window.addEventListener('scroll', nativeScrollListener, { passive: true })
      updateMetricsFromNative()
      return
    }

    lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })

    // Keep GSAP ScrollTrigger frame-locked with Lenis.
    lenis.on('scroll', ScrollTrigger.update)

    tickerFn = (time: number) => {
      lenis?.raf(time * 1000)
    }
    gsap.ticker.add(tickerFn)
    gsap.ticker.lagSmoothing(0)
  })

  onBeforeUnmount(() => {
    if (tickerFn) {
      gsap.ticker.remove(tickerFn)
      tickerFn = null
    }
    if (nativeScrollListener) {
      window.removeEventListener('scroll', nativeScrollListener)
      nativeScrollListener = null
    }
    lenis?.destroy()
    lenis = null
  })
}

/**
 * Smooth-scroll to a target (selector string or pixel offset).
 * Uses Lenis when available; falls back to native smooth scrolling.
 * `offset` compensates for the fixed navbar (e.g. -96).
 */
/** Pause smooth scrolling (e.g. while a modal/drawer is open). */
export function stopSmoothScroll() {
  lenis?.stop()
}

/** Resume smooth scrolling after it was paused. */
export function startSmoothScroll() {
  lenis?.start()
}

export function scrollToTarget(target: string | number, offset = 0) {
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.2 })
  } else if (typeof target === 'string') {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })
  } else {
    window.scrollTo({ top: target, behavior: 'smooth' })
  }
}
