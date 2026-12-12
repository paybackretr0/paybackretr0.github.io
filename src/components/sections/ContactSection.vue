<template>
  <section id="contact" ref="contactEl" class="section section-loose scroll-mt-24">
    <div
      data-contact-card
      v-spotlight
      class="glass relative overflow-hidden rounded-[26px] bg-surface/90 px-6 py-16 text-center sm:px-14 sm:py-20"
    >
      <!-- Scrubbed bronze top accent hairline -->
      <span
        data-contact-rule
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-10 top-0 h-px origin-center bg-gradient-to-r from-transparent via-accent/70 to-transparent"
      />
      <!-- Blueprint grid inside the CTA, masked to the top edge. It trails the
           card on scroll, so it reads as a surface behind the copy. -->
      <div
        v-parallax="{ speed: -34 }"
        aria-hidden="true"
        class="grid-lines pointer-events-none absolute inset-0 opacity-60"
      />

      <div class="relative">
        <p
          class="flex items-center justify-center gap-3 font-mono text-[11px] tracking-[0.28em] text-accent uppercase"
        >
          <span class="text-muted-2">06</span>
          <span class="h-px w-8 bg-accent/40" />
          <span>{{ t.contact.eyebrow }}</span>
        </p>
        <h2
          class="mx-auto mt-5 max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight text-copy sm:text-5xl lg:text-6xl"
        >
          <template v-if="titleParts.length > 1">
            <span v-for="(part, i) in titleParts" :key="i">
              <em v-if="i % 2 === 1" class="accent-serif accent-text">{{ part }}</em>
              <template v-else>{{ part }}</template>
            </span>
          </template>
          <template v-else>{{ t.contact.title }}</template>
        </h2>
        <p class="mx-auto mt-5 max-w-xl text-base leading-7 text-muted">{{ t.contact.desc }}</p>

        <div class="mt-10 flex justify-center">
          <MagneticButton>
            <a :href="`mailto:${site.email}`" class="btn btn-primary px-8 py-4 text-base">
              <Mail class="h-4.5 w-4.5" />
              {{ t.contact.emailCta }}
            </a>
          </MagneticButton>
        </div>

        <p class="mt-5 flex items-center justify-center gap-2 text-xs text-muted-2">
          <Clock class="h-3.5 w-3.5" />
          {{ t.contact.reply }}
        </p>

        <div class="mt-10 flex justify-center">
          <SocialLinks />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import gsap from 'gsap'
import { Clock, Mail } from 'lucide-vue-next'
import { useLang } from '@/composables/useLang'
import { useSectionChoreography } from '@/composables/useScrollChoreography'
import { site } from '@/data/site'
import SocialLinks from '@/components/SocialLinks.vue'
import MagneticButton from '@/components/MagneticButton.vue'

const { t } = useLang()
const contactEl = ref<HTMLElement | null>(null)

useSectionChoreography(contactEl, (root) => {
  const card = root.querySelector('[data-contact-card]')
  const rule = root.querySelector('[data-contact-rule]')

  if (card) {
    // Editorial curtain expand + scale zoom-in (zero backdrop-filter → 60fps)
    gsap.fromTo(
      card,
      {
        scale: 0.94,
        y: 32,
        clipPath: 'inset(8% 4% 8% 4% round 26px)',
      },
      {
        scale: 1,
        y: 0,
        clipPath: 'inset(0% 0% 0% 0% round 26px)',
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top 90%',
          end: 'center 62%',
          scrub: 0.65,
        },
      },
    )
  }

  if (rule) {
    gsap.fromTo(
      rule,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top 82%',
          end: 'center 60%',
          scrub: 0.65,
        },
      },
    )
  }
})

/** Split the title around the serif-accented word (mirrors SectionHeading).
    Falls back to the full title when the accent isn't found. */
const titleParts = computed(() => {
  const accent = t.value.contact.accent
  const title = t.value.contact.title
  if (!accent || !title.includes(accent)) return [title]
  const at = title.indexOf(accent)
  return [title.slice(0, at), accent, title.slice(at + accent.length)]
})
</script>
