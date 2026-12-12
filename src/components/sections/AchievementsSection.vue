<template>
  <section id="achievements" ref="achievementsEl" class="section section-tight scroll-mt-24">
    <SectionHeading
      index="05"
      centered
      :eyebrow="t.achievements.eyebrow"
      :title="t.achievements.title"
      :desc="t.achievements.desc"
    />

    <!-- Bento: Bangkit is the featured card with deeper elevation parallax -->
    <div class="perspective-stage mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
      <div
        v-for="(item, i) in achievements"
        :key="item.id"
        data-ach-card
        v-parallax="{ speed: item.id === 'bangkit' ? 22 : i % 2 === 0 ? -12 : 12, depth: 6 }"
        v-tilt="{ max: 4 }"
        v-spotlight
        class="glass card-glow relative flex flex-col overflow-hidden rounded-[22px]"
        :class="[spans[item.id] ?? '', item.id === 'bangkit' ? 'p-7 sm:p-9' : 'p-6']"
      >
        <div class="flex items-center justify-between">
          <span
            class="neu-raised-sm flex h-11 w-11 items-center justify-center rounded-[14px] text-muted-2"
          >
            <component :is="typeIcons[item.type]" class="h-5 w-5" />
          </span>
          <span
            class="neu-inset rounded-full px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] uppercase"
            :class="typeStyles[item.type]"
          >
            {{ t.achievements[item.type] }}
          </span>
        </div>

        <h3
          class="mt-5 font-bold tracking-tight text-copy"
          :class="item.id === 'bangkit' ? 'text-xl sm:text-2xl' : 'text-base leading-snug'"
        >
          {{ item.title[locale] }}
        </h3>
        <p class="mt-1.5 text-xs font-medium text-primary-soft">{{ item.org[locale] }}</p>
        <p
          class="mt-3 text-[13px] leading-6 text-muted"
          :class="item.id === 'bangkit' ? 'sm:text-sm' : ''"
        >
          {{ item.desc[locale] }}
        </p>

        <a
          v-if="item.href"
          :href="item.href"
          target="_blank"
          rel="noreferrer"
          class="mt-4 inline-flex w-fit items-center gap-1.5 text-[12px] font-semibold text-accent transition-colors duration-300 hover:text-copy"
        >
          {{ t.achievements.verify }}
          <ArrowUpRight class="h-3.5 w-3.5" />
        </a>

        <span class="mt-auto pt-5 font-mono text-xs text-muted-2">{{ item.year }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import gsap from 'gsap'
import { ArrowUpRight, Award, BadgeCheck, Trophy, type LucideIcon } from 'lucide-vue-next'
import { useLang } from '@/composables/useLang'
import { applyChapterDepth, useSectionChoreography } from '@/composables/useScrollChoreography'
import { achievements, type AchievementType } from '@/data/achievements'
import SectionHeading from '@/components/SectionHeading.vue'

const { t, locale } = useLang()
const achievementsEl = ref<HTMLElement | null>(null)

useSectionChoreography(achievementsEl, (root) => {
  applyChapterDepth(root)

  const cards = gsap.utils.toArray<HTMLElement>('[data-ach-card]', root)
  if (!cards.length) return

  gsap.from(cards, {
    y: 36,
    scale: 0.93,
    rotateX: 6,
    opacity: 0,
    duration: 0.85,
    stagger: 0.08,
    ease: 'expo.out',
    transformOrigin: 'top center',
    scrollTrigger: {
      trigger: root,
      start: 'top 76%',
      once: true,
    },
  })
})

const typeIcons: Record<AchievementType, LucideIcon> = {
  certification: BadgeCheck,
  award: Award,
  hackathon: Trophy,
}

/** Soft UI keeps colour in the text only — the chip itself is pressed. */
const typeStyles: Record<AchievementType, string> = {
  certification: 'text-primary-soft',
  award: 'text-warn',
  hackathon: 'text-fuchsia',
}

/**
 * Bento spans — Bangkit spans a wide featured cell. The order groups the
 * certifications first, then the award, then the hackathons; each full row adds
 * up to 6 columns on lg.
 */
const spans: Record<string, string> = {
  bangkit: 'sm:col-span-2 lg:col-span-4',
  'red-team-leaders-ccep': 'sm:col-span-2 lg:col-span-2',
  'dta-network-administrator': 'sm:col-span-2 lg:col-span-3',
  'gold-medal-dampak': 'sm:col-span-2 lg:col-span-3',
  'impact-hackathon': 'lg:col-span-3',
  'cybertech-hackathon': 'lg:col-span-3',
}
</script>
