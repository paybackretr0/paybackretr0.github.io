<template>
  <div ref="marqueeEl" class="marquee mask-fade-x overflow-hidden">
    <div data-marquee-shift>
      <div class="marquee-track" :style="{ '--marquee-duration': `${duration}s` }">
        <div class="flex shrink-0 items-center">
          <slot />
        </div>
        <!-- Duplicate track: the animation translates by -50%, so the copy makes
             the loop seamless. Hidden from assistive tech to avoid repeats. -->
        <div class="flex shrink-0 items-center" aria-hidden="true">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import gsap from 'gsap'
import { useSectionChoreography } from '@/composables/useScrollChoreography'

const props = withDefaults(
  defineProps<{
    /** Seconds for one full pass. Slower = calmer. */
    duration?: number
    /** When true, scrolling nudges the strip horizontally for tactile momentum. */
    scrollReactive?: boolean
  }>(),
  { duration: 34, scrollReactive: false },
)

const marqueeEl = ref<HTMLElement | null>(null)

useSectionChoreography(marqueeEl, (root) => {
  if (!props.scrollReactive) return
  const shift = root.querySelector('[data-marquee-shift]')
  if (!shift) return

  gsap.fromTo(
    shift,
    { x: 40 },
    {
      x: -110,
      ease: 'none',
      scrollTrigger: {
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.75,
      },
    },
  )
})
</script>
