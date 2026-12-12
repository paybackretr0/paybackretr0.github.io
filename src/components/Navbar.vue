<template>
  <header
    class="fixed inset-x-0 top-0 z-50 transition-all duration-500"
    :class="[
      scrolled ? 'nav-glass py-2.5' : 'border-b border-transparent bg-transparent py-4',
      hidden ? '-translate-y-full' : 'translate-y-0',
    ]"
  >
    <!-- pt-[env(...)] only adds space on notched iPhones (0 elsewhere),
         keeping the logo row clear of the status bar with viewport-fit=cover. -->
    <nav
      class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)] sm:gap-4 sm:px-6"
      aria-label="Main navigation"
    >
      <!-- Logo -->
      <a
        href="#home"
        class="group flex shrink-0 items-center gap-3"
        aria-label="Back to top"
        @click.prevent="scrollTo('#home')"
      >
        <span class="text-base font-bold tracking-tight text-copy">
          Khalied<span class="accent-serif accent-text">.</span>
        </span>
      </a>

      <!-- Desktop links -->
      <ul class="hidden items-center gap-1 md:flex">
        <li v-for="link in links" :key="link.id">
          <a
            :href="`#${link.id}`"
            class="relative px-3 py-2 font-mono text-[11px] tracking-[0.2em] uppercase transition-colors duration-300"
            :class="activeId === link.id ? 'text-copy' : 'text-muted hover:text-copy'"
            @click.prevent="scrollTo(`#${link.id}`)"
          >
            {{ t.nav[link.key] }}
            <span
              class="absolute inset-x-3 -bottom-0.5 h-px bg-accent transition-opacity duration-300"
              :class="activeId === link.id ? 'opacity-100' : 'opacity-0'"
            />
          </a>
        </li>
      </ul>

      <!-- Right actions -->
      <div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          class="nav-action inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-line text-copy transition-colors duration-300 hover:border-[var(--bronze-line)] hover:text-accent"
          :aria-label="theme === 'dark' ? t.nav.lightMode : t.nav.darkMode"
          @click="onThemeToggle"
        >
          <Transition name="icon-morph" mode="out-in">
            <Sun v-if="theme === 'dark'" key="sun" class="h-[18px] w-[18px]" />
            <Moon v-else key="moon" class="h-[18px] w-[18px]" />
          </Transition>
        </button>

        <button
          type="button"
          class="nav-action lang-pill hidden md:flex"
          :style="{ '--i': 1 }"
          :aria-label="locale === 'en' ? 'Switch to Indonesian' : 'Switch to English'"
          @click="toggleLang"
        >
          <span :class="locale === 'en' ? 'is-active' : ''">EN</span>
          <span :class="locale === 'id' ? 'is-active' : ''">ID</span>
        </button>

        <!-- Mobile language picker: on a phone the pill has no room to name a
             language, so it becomes a menu that lists both. -->
        <div ref="langWrap" class="relative md:hidden">
          <button
            ref="langBtn"
            type="button"
            class="nav-action inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 font-mono text-[11px] font-semibold tracking-[0.1em] text-copy uppercase transition-colors duration-300 hover:border-[var(--bronze-line)] hover:text-accent"
            :style="{ '--i': 1 }"
            :aria-expanded="langOpen"
            aria-haspopup="listbox"
            aria-label="Change language"
            @click="toggleLangMenu"
          >
            {{ locale }}
            <ChevronDown
              class="h-3 w-3 transition-transform duration-300"
              :class="langOpen ? 'rotate-180' : ''"
            />
          </button>

          <Transition name="menu">
            <div
              v-if="langOpen"
              class="lang-menu glass-strong absolute right-0 z-50 mt-2 w-44 rounded-[14px] p-1"
              role="listbox"
              aria-label="Language"
            >
              <button
                v-for="(option, i) in langOptions"
                :key="option.value"
                type="button"
                role="option"
                :aria-selected="locale === option.value"
                class="lang-option flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[12.5px] font-medium transition-colors"
                :class="locale === option.value ? 'text-copy' : 'text-muted hover:text-copy'"
                :style="{ '--i': i }"
                @click="chooseLang(option.value)"
              >
                {{ option.label }}
                <Check v-if="locale === option.value" class="h-3.5 w-3.5 text-accent" />
              </button>
            </div>
          </Transition>
        </div>

        <button
          type="button"
          class="nav-action inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-copy transition hover:border-[var(--bronze-line)] hover:text-accent md:hidden"
          :style="{ '--i': 2 }"
          :aria-expanded="open"
          aria-label="Toggle navigation"
          @click="toggleMenu"
        >
          <Menu v-if="!open" class="h-5 w-5" />
          <X v-else class="h-5 w-5" />
        </button>
      </div>
    </nav>

    <!-- Mobile panel -->
    <Transition name="menu">
      <div v-if="open" class="nav-panel px-5 pt-4 pb-6 md:hidden">
        <ul class="space-y-1">
          <li v-for="(link, i) in links" :key="link.id" class="menu-item" :style="{ '--i': i }">
            <a
              :href="`#${link.id}`"
              class="block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
              :class="activeId === link.id ? 'neu-inset text-copy' : 'text-muted'"
              @click="onMobileNav(link.id)"
            >
              {{ t.nav[link.key] }}
            </a>
          </li>
        </ul>
        <div
          class="menu-item mt-4 flex items-center gap-2.5 border-t border-line/60 pt-4"
          :style="{ '--i': links.length }"
        >
          <a
            :href="portfolioFile.url"
            target="_blank"
            rel="noopener"
            class="btn btn-ghost flex-1 px-3"
          >
            <FileText class="h-4 w-4" />
            {{ t.nav.portfolio }}
          </a>
          <a :href="cvFile.url" :download="cvFile.file" class="btn btn-primary flex-1 px-3">
            <Download class="h-4 w-4" />
            {{ t.nav.resume }}
          </a>
        </div>
      </div>
    </Transition>
  </header>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, ChevronDown, Download, FileText, Menu, Moon, Sun, X } from 'lucide-vue-next'
import { useLang } from '@/composables/useLang'
import { useScrollSpy } from '@/composables/useScrollSpy'
import { useTheme } from '@/composables/useTheme'
import { scrollToTarget } from '@/composables/useSmoothScroll'

const { t, locale, toggleLang, cvFile, portfolioFile } = useLang()
const { theme, toggleTheme } = useTheme()
const open = ref(false)

/** Opens the theme circle on the button itself, not at the page centre. */
function onThemeToggle(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement | null)?.getBoundingClientRect()
  toggleTheme(rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined)
}
const scrolled = ref(false)
const hidden = ref(false)

const langOpen = ref(false)
const langWrap = ref<HTMLElement | null>(null)
const langBtn = ref<HTMLButtonElement | null>(null)

const langOptions = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Indonesia' },
] as const

const links = [
  { id: 'about', key: 'about' },
  { id: 'experience', key: 'experience' },
  { id: 'projects', key: 'projects' },
  { id: 'stack', key: 'stack' },
  { id: 'contact', key: 'contact' },
] as const

const { activeId } = useScrollSpy([
  'home',
  'about',
  'experience',
  'projects',
  'stack',
  'achievements',
  'contact',
])

function scrollTo(hash: string) {
  // -96 compensates for the fixed navbar height.
  scrollToTarget(hash, -96)
}

function onMobileNav(id: string) {
  open.value = false
  scrollTo(`#${id}`)
}

/** The menu and the language picker share one slot under the bar. */
function toggleMenu() {
  open.value = !open.value
  if (open.value) langOpen.value = false
}

function toggleLangMenu() {
  langOpen.value = !langOpen.value
  if (langOpen.value) open.value = false
}

async function chooseLang(value: 'en' | 'id') {
  langOpen.value = false
  open.value = false
  if (value === locale.value) return
  // Let the menu leave before the view transition snapshots the page, or the
  // open dropdown is baked into the outgoing frame.
  await nextTick()
  toggleLang()
}

function onPointerDown(event: PointerEvent) {
  if (!langOpen.value) return
  if (!langWrap.value?.contains(event.target as Node)) langOpen.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !langOpen.value) return
  langOpen.value = false
  langBtn.value?.focus()
}

let lastY = 0

function onScroll() {
  const y = window.scrollY
  scrolled.value = y > 16

  // Hide while reading downwards, come back on the way up — and never hide
  // near the top, where the toggle would look like a glitch. The 4px slack
  // keeps trackpad jitter from flickering the bar.
  if (y > 520 && y > lastY + 4) hidden.value = true
  else if (y < lastY - 4 || y < 220) hidden.value = false

  lastY = y

  // A dropdown hanging off a bar that has slid away looks stranded.
  if (hidden.value) langOpen.value = false
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
/* Navbar controls and the mobile menu arrive the way every other surface on
   the site does: the shared `reveal-in` rise from style.css, one row after
   another. That puts the language picker and the menu on the drawer's clock
   instead of the two easing curves they each used before. */
.nav-action,
.menu-item {
  animation: reveal-in 620ms var(--ease-out-expo) both;
  animation-delay: calc(var(--i, 0) * 45ms + 80ms);
}

/* Picker options follow their panel on the shorter row reveal, one after the
   other — the drawer's list rhythm. */
.lang-option {
  animation: reveal-row 360ms var(--ease-out-expo) both;
  animation-delay: calc(var(--i, 0) * 40ms + 50ms);
}

/* Panel drop on the same expo curve — the old version used a 200ms
   slide-and-fade that read as faster than the rest of the site. */
.menu-enter-active {
  transition:
    opacity 260ms var(--ease-out-quint),
    translate 380ms var(--ease-out-expo),
    scale 380ms var(--ease-out-expo);
}
.menu-leave-active {
  transition:
    opacity 180ms ease-in,
    translate 180ms ease-in;
}
.menu-enter-from {
  opacity: 0;
  translate: 0 -10px;
  scale: 0.995;
}
.menu-leave-to {
  opacity: 0;
  translate: 0 -6px;
}
</style>
