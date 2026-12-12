<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      <!-- Theme switch: 5-column staggered Architectural Gallery Shutters -->
      <div
        v-if="themeShutters.phase !== 'idle'"
        class="fx-shutters"
        :data-phase="themeShutters.phase"
        :data-target="themeShutters.target"
      >
        <span
          v-for="i in 5"
          :key="i"
          class="fx-shutter-blade"
          :style="{ '--blade': i - 1 }"
        />
        <div class="fx-shutter-stamp">
          <p class="fx-shutter-eyebrow font-mono text-[10.5px] tracking-[0.36em] uppercase">
            {{ themeShutters.target === 'light' ? 'Studio · Midday' : 'Studio · Night' }}
          </p>
          <p class="fx-shutter-title mt-2.5 font-serif text-4xl tracking-[-0.02em] sm:text-5xl">
            {{ themeShutters.target === 'light' ? 'Daylight' : 'Nocturne' }}
          </p>
          <span class="fx-shutter-rule" />
        </div>
      </div>

      <!-- Language switch: pure-GPU architectural shutter curtain + editorial monogram stamp -->
      <div
        v-if="langCurtain.phase !== 'idle'"
        class="fx-lang-curtain"
        :data-phase="langCurtain.phase"
      >
        <span class="fx-lang-curtain__edge" />
        <div class="fx-lang-stamp">
          <p class="font-mono text-[11px] tracking-[0.34em] text-accent uppercase">
            {{ langCurtain.from.toUpperCase() }}
            <span class="mx-3 inline-block h-px w-6 align-middle bg-accent/60" />
            {{ langCurtain.to.toUpperCase() }}
          </p>
          <p class="mt-3 font-serif text-4xl tracking-[-0.02em] text-copy sm:text-5xl">
            {{ langCurtain.to === 'id' ? 'Bahasa Indonesia' : 'English' }}
          </p>
          <span class="fx-lang-stamp__rule" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { langCurtain, themeShutters } from '@/composables/useTransitionFx'
</script>

<style scoped>
/* ── 5-column Architectural Gallery Shutters (Theme switch) ── */
.fx-shutters {
  position: fixed;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
}

.fx-shutter-blade {
  position: relative;
  height: 100%;
  background: #100e0b;
  border-right: 1px solid rgb(176 141 87 / 0.24);
  will-change: transform;
  transform: scaleY(0);
}

.fx-shutter-blade:last-of-type {
  border-right: 0;
}

.fx-shutters[data-target='light'] .fx-shutter-blade {
  background: #f3efe7;
  border-right-color: rgb(122 92 51 / 0.22);
}

/* Nightfall drops from the top and opens downward; Daylight rises from the
   bottom and opens upward — echoing gallery skylight shutters. */
.fx-shutters[data-target='dark'][data-phase='in'] .fx-shutter-blade {
  transform-origin: top;
  animation: fx-blade-in 320ms cubic-bezier(0.76, 0, 0.24, 1) both;
  animation-delay: calc(var(--blade) * 34ms);
}

.fx-shutters[data-target='dark'][data-phase='out'] .fx-shutter-blade {
  transform-origin: bottom;
  animation: fx-blade-out 340ms cubic-bezier(0.76, 0, 0.24, 1) both;
  animation-delay: calc(var(--blade) * 32ms);
}

.fx-shutters[data-target='light'][data-phase='in'] .fx-shutter-blade {
  transform-origin: bottom;
  animation: fx-blade-in 320ms cubic-bezier(0.76, 0, 0.24, 1) both;
  animation-delay: calc(var(--blade) * 34ms);
}

.fx-shutters[data-target='light'][data-phase='out'] .fx-shutter-blade {
  transform-origin: top;
  animation: fx-blade-out 340ms cubic-bezier(0.76, 0, 0.24, 1) both;
  animation-delay: calc(var(--blade) * 32ms);
}

.fx-shutters[data-phase='hold'] .fx-shutter-blade {
  transform: scaleY(1);
}

@keyframes fx-blade-in {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}

@keyframes fx-blade-out {
  from {
    transform: scaleY(1);
  }
  to {
    transform: scaleY(0);
  }
}

.fx-shutter-stamp {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  opacity: 0;
  transform: translate3d(0, 8px, 0);
  transition:
    opacity 180ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.fx-shutters[data-phase='hold'] .fx-shutter-stamp {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

.fx-shutter-eyebrow {
  color: #c9ae86;
}

.fx-shutter-title {
  color: #efeae1;
}

.fx-shutters[data-target='light'] .fx-shutter-eyebrow {
  color: #7a5c33;
}

.fx-shutters[data-target='light'] .fx-shutter-title {
  color: #141210;
}

.fx-shutter-rule {
  margin-top: 1rem;
  height: 1px;
  width: 4.5rem;
  background: linear-gradient(90deg, transparent, #b08d57, transparent);
  transform: scaleX(0);
  transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.fx-shutters[data-phase='hold'] .fx-shutter-rule {
  transform: scaleX(1);
}

/* ── Language editorial architectural curtain ────────────── */
.fx-lang-curtain {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface);
  will-change: transform;
  transform: translate3d(-100%, 0, 0);
}

.fx-lang-curtain__edge {
  position: absolute;
  inset-y: 0;
  right: 0;
  width: 1px;
  background: linear-gradient(
    180deg,
    transparent,
    color-mix(in srgb, var(--accent) 75%, transparent) 30%,
    color-mix(in srgb, var(--primary) 85%, transparent) 70%,
    transparent
  );
}

.fx-lang-curtain[data-phase='in'] {
  animation: fx-curtain-in 340ms cubic-bezier(0.76, 0, 0.24, 1) forwards;
}

.fx-lang-curtain[data-phase='hold'] {
  transform: translate3d(0, 0, 0);
}

.fx-lang-curtain[data-phase='out'] {
  animation: fx-curtain-out 400ms cubic-bezier(0.76, 0, 0.24, 1) forwards;
}

@keyframes fx-curtain-in {
  from {
    transform: translate3d(-100%, 0, 0);
  }
  to {
    transform: translate3d(0, 0, 0);
  }
}

@keyframes fx-curtain-out {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(100%, 0, 0);
  }
}

.fx-lang-stamp {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  opacity: 0;
  transform: translate3d(0, 10px, 0);
  transition:
    opacity 220ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 320ms cubic-bezier(0.16, 1, 0.3, 1);
}

.fx-lang-curtain[data-phase='hold'] .fx-lang-stamp {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

.fx-lang-stamp__rule {
  margin-top: 1.25rem;
  height: 1px;
  width: 5.5rem;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
  transform: scaleX(0);
  transition: transform 320ms cubic-bezier(0.16, 1, 0.3, 1);
}

.fx-lang-curtain[data-phase='hold'] .fx-lang-stamp__rule {
  transform: scaleX(1);
}
</style>
