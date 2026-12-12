<template>
  <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <!-- Static CSS stand-in: unmounted once WebGL is ready so its blurred
         pseudo-elements never composite behind the live 60fps canvas. -->
    <div v-if="!ready" class="stage-poster absolute inset-0" />

    <canvas
      v-if="enabled"
      ref="canvas"
      class="absolute inset-0 h-full w-full transition-opacity duration-700"
      :class="ready ? 'opacity-100' : 'opacity-0'"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type {
  SculpturePalette,
  SculptureSceneHandle,
} from '@/components/three/sculptureScene.three'
import { isLowPower } from '@/composables/usePerfMode'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { getScrollMetrics } from '@/composables/useSmoothScroll'
import { consumeStagePulse, getStageFocus, onStagePauseChange } from '@/composables/useStageFocus'
import { useTheme } from '@/composables/useTheme'
import { useWebGLSupport } from '@/composables/useWebGLSupport'

const { reducedMotion } = useReducedMotion()
const { theme } = useTheme()
const { supported, lowPower } = useWebGLSupport()

const lowPowerMode = isLowPower()
const canvas = ref<HTMLCanvasElement | null>(null)
const ready = ref(false)

const enabled = computed(() => supported && !reducedMotion.value && !lowPowerMode)

let handle: SculptureSceneHandle | null = null
let onWindowResize: (() => void) | null = null
let onVisibility: (() => void) | null = null
let stopPauseWatch: (() => void) | null = null
let externalPaused = false
let disposed = false

function cssColor(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function readPalette(): SculpturePalette {
  return {
    ink: cssColor('--ink', '#0c0a08'),
    wall: cssColor('--room-wall', '#1d1913'),
    core: cssColor('--sculpture-core', '#181410'),
    metal: cssColor('--sculpture-metal', '#c9a96a'),
    rim: cssColor('--sculpture-rim', '#b08d57'),
    beam: cssColor('--room-beam', '#ffe3b0'),
    dust: cssColor('--room-dust', '#ffefd2'),
    fog: cssColor('--room-fog', '#0b0a08'),
  }
}

async function boot() {
  if (disposed || handle || !canvas.value) return

  try {
    const { createSculptureScene } = await import('@/components/three/sculptureScene.three')
    if (disposed || !canvas.value) return

    handle = createSculptureScene(canvas.value, {
      palette: readPalette(),
      mobile: lowPower,
      readScroll: getScrollMetrics,
      readFocus: getStageFocus,
      consumePulse: consumeStagePulse,
    })
    handle.start()
    ready.value = true

    onWindowResize = () => handle?.resize()
    window.addEventListener('resize', onWindowResize, { passive: true })

    onVisibility = () => {
      if (document.hidden || externalPaused) handle?.stop()
      else handle?.start()
    }
    document.addEventListener('visibilitychange', onVisibility)

    stopPauseWatch = onStagePauseChange((paused) => {
      externalPaused = paused
      if (paused || document.hidden) handle?.stop()
      else handle?.start()
    })
  } catch (error) {
    console.warn('[sculpture] WebGL scene unavailable:', error)
    handle = null
    ready.value = false
  }
}

function teardown() {
  if (onWindowResize) window.removeEventListener('resize', onWindowResize)
  if (onVisibility) document.removeEventListener('visibilitychange', onVisibility)
  onWindowResize = null
  onVisibility = null
  stopPauseWatch?.()
  stopPauseWatch = null

  handle?.dispose()
  handle = null
  ready.value = false
}

watch(theme, () => {
  requestAnimationFrame(() => {
    handle?.setPalette(readPalette())
  })
})

watch(reducedMotion, (reduced) => {
  if (reduced) teardown()
  else void boot()
})

onMounted(() => {
  if (!enabled.value) return
  void boot()
})

onBeforeUnmount(() => {
  disposed = true
  teardown()
})
</script>
