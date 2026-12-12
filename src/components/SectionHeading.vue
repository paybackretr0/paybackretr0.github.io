<template>
  <div ref="headingEl" class="perspective-stage relative max-w-3xl" :class="alignClasses">
    <!-- Oversized folio number behind the heading. It trails the scroll and
         leans away from the cursor, so the plane it sits on stays visibly
         behind the type in front of it. -->
    <span
      v-if="index"
      data-heading-folio
      v-parallax="{ speed: -110, depth: -18 }"
      aria-hidden="true"
      class="section-index"
      :class="`section-index--${effectiveAlign}`"
    >
      {{ index }}
    </span>

    <!-- Mono index + gradient rule + eyebrow -->
    <p
      class="flex items-center gap-3 font-mono text-[11px] tracking-[0.28em] text-accent uppercase"
      :class="eyebrowAlign"
    >
      <span v-if="index" class="text-muted-2">{{ index }}</span>
      <span data-heading-rule class="h-px w-10 origin-left bg-accent/55" />
      <span>{{ eyebrow }}</span>
    </p>

    <h2
      data-heading-title
      class="mt-5 font-serif text-[2.4rem] leading-[1.02] tracking-[-0.02em] text-copy sm:text-[3.1rem] lg:text-[3.7rem]"
    >
      <!-- Editorial serif accent: the matching word is set in italic serif -->
      <template v-if="parts.length > 1">
        <span v-for="(part, i) in parts" :key="i">
          <em v-if="i % 2 === 1" class="accent-serif accent-text">{{ part }}</em>
          <template v-else>{{ part }}</template>
        </span>
      </template>
      <template v-else>{{ title }}</template>
    </h2>

    <p
      v-if="desc"
      data-heading-desc
      class="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg"
      :class="descAlign"
    >
      {{ desc }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import gsap from 'gsap'
import { useSectionChoreography } from '@/composables/useScrollChoreography'

const headingEl = ref<HTMLElement | null>(null)

const props = withDefaults(
  defineProps<{
    eyebrow: string
    title: string
    desc?: string
    /** Mono index shown before the eyebrow, e.g. "01" */
    index?: string
    /** Substring of `title` to set in editorial serif italic */
    accent?: string
    /** Defaults to left — vary per section for asymmetric rhythm */
    align?: 'left' | 'center' | 'right'
    centered?: boolean
  }>(),
  { align: 'left', centered: false },
)

const effectiveAlign = computed(() => (props.centered ? 'center' : props.align))

const alignClasses = computed(() => {
  if (effectiveAlign.value === 'center') return 'mx-auto text-center'
  if (effectiveAlign.value === 'right') return 'ml-auto text-right'
  return ''
})

const eyebrowAlign = computed(() => {
  if (effectiveAlign.value === 'center') return 'justify-center'
  if (effectiveAlign.value === 'right') return 'justify-end'
  return ''
})

const descAlign = computed(() => {
  if (effectiveAlign.value === 'center') return 'mx-auto'
  if (effectiveAlign.value === 'right') return 'ml-auto'
  return ''
})

/** Split title around the accent word so it can be set in serif italic. */
const parts = computed(() => {
  const accent = props.accent?.trim()
  if (!accent || !props.title.includes(accent)) return [props.title]
  const at = props.title.indexOf(accent)
  return [props.title.slice(0, at), accent, props.title.slice(at + accent.length)]
})

useSectionChoreography(headingEl, (root) => {
  const folio = root.querySelector('[data-heading-folio]')
  const rule = root.querySelector('[data-heading-rule]')
  const title = root.querySelector('[data-heading-title]')
  const desc = root.querySelector('[data-heading-desc]')

  // Kinetic horizontal folio drift across scroll for multi-axis parallax
  if (folio) {
    const dir = effectiveAlign.value === 'right' ? -1 : 1
    gsap.fromTo(
      folio,
      { x: -45 * dir },
      {
        x: 55 * dir,
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.7,
        },
      },
    )
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: root,
      start: 'top 86%',
      once: true,
    },
  })

  if (rule) {
    tl.from(rule, { scaleX: 0, duration: 0.7, ease: 'expo.out' }, 0)
  }
  if (title) {
    tl.fromTo(
      title,
      {
        y: 36,
        opacity: 0,
        clipPath: 'inset(0% 0% 100% 0%)',
      },
      {
        y: 0,
        opacity: 1,
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.95,
        ease: 'expo.out',
      },
      0.06,
    )
  }
  if (desc) {
    tl.from(desc, { y: 20, opacity: 0, duration: 0.75, ease: 'expo.out' }, 0.2)
  }
})
</script>
