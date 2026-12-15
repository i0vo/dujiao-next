<template>
  <nav
    class="feifei-navbar fixed inset-x-0 top-0 z-50"
    :class="{ 'is-scrolled': scrolled }">
    <div class="container mx-auto px-4">
    <div class="feifei-navbar-inner flex items-center justify-between gap-4">
      <!-- Logo -->
      <router-link to="/" class="feifei-brand inline-flex items-center gap-3" :title="brandSiteName">
        <img
          v-if="brandLogo"
          :src="brandLogo"
          :alt="brandSiteName"
          decoding="async"
          fetchpriority="high"
          class="h-8 max-w-[180px] shrink-0 object-contain"
        />
        <span class="theme-wordmark-text">{{ brandSiteName }}</span>
      </router-link>

      <!-- Desktop Menu -->
      <div class="feifei-menu hidden lg:flex items-center space-x-1 min-w-0 overflow-x-auto scrollbar-hide">
        <template v-for="item in menuItems" :key="item.key">
          <Button v-if="item.type === 'route'" as-child variant="ghost" size="sm"
            class="gap-1.5 text-muted-foreground whitespace-nowrap shrink-0">
            <router-link :to="item.path" active-class="!bg-secondary !text-foreground">
              <component :is="item.icon" class="w-4 h-4 shrink-0 opacity-70" />
              <span>{{ item.label }}</span>
            </router-link>
          </Button>
          <Button v-else as-child variant="ghost" size="sm"
            class="gap-1.5 text-muted-foreground whitespace-nowrap shrink-0">
            <a :href="item.path" :target="item.target" rel="noopener noreferrer">
              <component :is="item.icon" class="w-4 h-4 shrink-0 opacity-70" />
              <span>{{ item.label }}</span>
            </a>
          </Button>
        </template>
      </div>

      <!-- Right Side Actions -->
      <div class="feifei-actions flex items-center shrink-0 gap-2 lg:gap-4">
        <!-- Cart (desktop only, mobile has bottom nav) -->
        <Button as-child variant="ghost" size="sm" class="hidden lg:flex relative gap-2 text-muted-foreground">
          <router-link to="/cart">
            <ShoppingCart class="w-4 h-4 shrink-0" />
            <span class="text-xs font-medium">{{ t('navbar.cart') }}</span>
            <span v-if="cartCount > 0"
              class="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none min-w-[1.1rem] bg-foreground text-background"
              :class="{ 'theme-bounce-in': cartBounce }">
              {{ cartCount }}
            </span>
          </router-link>
        </Button>

        <Button v-if="!userAuthStore.isAuthenticated" as-child variant="ghost" size="sm"
          class="hidden lg:inline-flex gap-1.5 text-muted-foreground whitespace-nowrap">
          <router-link to="/guest/orders">
            <ClipboardList class="w-4 h-4 shrink-0 opacity-70" />
            {{ t('navbar.guestOrders') }}
          </router-link>
        </Button>
        <Button v-if="!userAuthStore.isAuthenticated" as-child variant="ghost" size="sm"
          class="hidden lg:inline-flex gap-1.5 text-muted-foreground whitespace-nowrap">
          <router-link to="/auth/login">
            <LogIn class="w-4 h-4 shrink-0 opacity-70" />
            {{ t('navbar.login') }}
          </router-link>
        </Button>
        <Button v-if="userAuthStore.isAuthenticated" as-child variant="ghost" size="sm"
          class="hidden lg:inline-flex gap-1.5 text-muted-foreground whitespace-nowrap">
          <router-link to="/me">
            <User class="w-4 h-4 shrink-0 opacity-70" />
            {{ t('navbar.personalCenter') }}
          </router-link>
        </Button>
        <Button v-if="userAuthStore.isAuthenticated" variant="ghost" size="sm"
          class="hidden lg:inline-flex gap-1.5 whitespace-nowrap text-destructive hover:text-destructive hover:bg-destructive/10"
          @click="userAuthStore.logout()">
          <LogOut class="w-4 h-4 shrink-0 opacity-70" />
          {{ t('navbar.logout') }}
        </Button>
        <!-- Theme Switcher -->
        <Button variant="ghost" size="icon" class="feifei-theme-toggle text-muted-foreground"
          :aria-label="t('navbar.toggleTheme')" :title="t('navbar.toggleTheme')" :disabled="themeTransitioning" @click="changeTheme">
          <svg class="feifei-theme-glyph h-4 w-4" :class="{ 'is-moon': theme !== 'dark' }" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <defs>
              <mask :id="themeMaskId" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                <path fill="white" d="M0 0h24v24H0z" />
                <circle class="feifei-moon-cutout" cx="18" cy="6" r="8" fill="black" />
              </mask>
            </defs>
            <g :mask="`url(#${themeMaskId})`"><circle class="feifei-sun-core" cx="12" cy="12" r="8" fill="currentColor" /></g>
            <g class="feifei-sun-rays" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
            </g>
          </svg>
        </Button>

        <!-- Language Switcher (Desktop) -->
        <Popover v-model:open="langOpen">
          <PopoverTrigger as-child>
            <Button variant="ghost" size="icon" class="feifei-language-trigger hidden lg:inline-flex text-muted-foreground"
              :aria-label="`${t('navbar.selectLanguage')} · ${currentLocale}`" :title="currentLocale" :class="{ 'is-open': langOpen }">
              <MengFeifeiLanguageFlag :code="appStore.locale" class="feifei-language-flag" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" :side-offset="8" :aria-label="t('navbar.selectLanguage')" class="feifei-language-menu w-44 rounded-xl p-1">
            <button v-for="lang in languages" :key="lang.code" @click="changeLanguage(lang.code)"
              class="feifei-language-option flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left"
              :aria-pressed="appStore.locale === lang.code">
              <MengFeifeiLanguageFlag :code="lang.code" class="feifei-language-flag h-4 w-6" />
              <span class="min-w-0 flex-1 text-xs font-medium">{{ lang.name }}</span>
              <Check v-if="appStore.locale === lang.code" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </PopoverContent>
        </Popover>

        <!-- Mobile Menu Button (more menu, not main nav) -->
        <Button variant="ghost" size="icon" class="lg:hidden text-muted-foreground [&_svg]:size-5"
          :aria-label="t('navbar.more')" :aria-expanded="showMobileMenu" aria-controls="feifei-mobile-menu"
          @click="toggleMobileMenu">
          <EllipsisVertical />
        </Button>
      </div>
    </div>
    </div>

  </nav>

  <!-- Teleport drawer outside nav to avoid backdrop-filter containing block bug -->
  <Teleport to="body">
    <!-- Mobile Drawer Overlay -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0">
      <div v-if="showMobileMenu" class="lg:hidden fixed inset-0 z-[60] bg-black/50" @click="showMobileMenu = false" style="overscroll-behavior: none;"></div>
    </Transition>

    <!-- Mobile Drawer (only items NOT in bottom nav) -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full">
      <div v-if="showMobileMenu" id="feifei-mobile-menu"
        class="lg:hidden fixed right-0 top-0 bottom-0 z-[70] w-72 max-w-[80vw] bg-card/95 backdrop-blur-xl border-l overflow-y-auto"
        style="overscroll-behavior: none; border-radius: 0 !important;">
        <div class="p-5 space-y-1">
          <!-- Header -->
          <div class="flex items-center justify-between mb-4">
            <span class="text-xs font-semibold text-muted-foreground">{{ t('navbar.more') }}</span>
            <Button variant="ghost" size="icon" class="feifei-drawer-close [&_svg]:size-5" :aria-label="t('announcement.close')" @click="showMobileMenu = false">
              <X />
            </Button>
          </div>

          <!-- Navigation items not in bottom nav -->
          <template v-for="item in mobileDrawerItems" :key="item.key">
            <Button v-if="item.type === 'route'" as-child variant="ghost"
              class="w-full justify-start gap-3 h-auto py-3 rounded-xl text-sm text-muted-foreground [&_svg]:size-5">
              <router-link :to="item.path" @click="showMobileMenu = false" active-class="!bg-secondary !text-foreground">
                <component :is="item.icon" class="shrink-0 opacity-60" />
                {{ item.label }}
              </router-link>
            </Button>
            <Button v-else as-child variant="ghost"
              class="w-full justify-start gap-3 h-auto py-3 rounded-xl text-sm text-muted-foreground [&_svg]:size-5">
              <a :href="item.path" :target="item.target" rel="noopener noreferrer" @click="showMobileMenu = false">
                <component :is="item.icon" class="shrink-0 opacity-60" />
                {{ item.label }}
              </a>
            </Button>
          </template>

          <!-- Guest orders (not in bottom nav) -->
          <Button v-if="!userAuthStore.isAuthenticated" as-child variant="ghost"
            class="w-full justify-start gap-3 h-auto py-3 rounded-xl text-sm text-muted-foreground [&_svg]:size-5">
            <router-link to="/guest/orders" @click="showMobileMenu = false" active-class="!bg-secondary !text-foreground">
              <ClipboardList class="shrink-0 opacity-60" />
              {{ t('navbar.guestOrders') }}
            </router-link>
          </Button>

          <!-- Logout (login/me already in bottom nav) -->
          <Button v-if="userAuthStore.isAuthenticated" variant="ghost"
            class="w-full justify-start gap-3 h-auto py-3 rounded-xl text-sm text-destructive hover:text-destructive hover:bg-destructive/10 [&_svg]:size-5"
            @click="userAuthStore.logout(); showMobileMenu = false">
            <LogOut class="shrink-0 opacity-60" />
            {{ t('navbar.logout') }}
          </Button>

          <!-- Language Switcher -->
          <div class="mt-4 pt-4 border-t">
            <span class="text-xs text-muted-foreground font-semibold px-4">{{ t('navbar.selectLanguage') }}</span>
            <div class="mt-2 space-y-1">
              <button v-for="lang in languages" :key="lang.code" @click="changeLanguage(lang.code)"
                class="w-full text-left px-4 py-2.5 rounded-xl text-sm transition-colors min-h-[44px] flex items-center justify-between"
                :class="appStore.locale === lang.code
                  ? 'text-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'">
                {{ lang.name }}
                <span v-if="appStore.locale === lang.code"
                  class="w-1.5 h-1.5 rounded-full bg-foreground"></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted, watch, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '../../../stores/app'
import { useCartStore } from '../../../stores/cart'
import { useUserAuthStore } from '../../../stores/userAuth'
import { useTheme } from '../../../utils/theme'
import { getImageUrl } from '../../../utils/image'
import { useNavConfig } from '../../../composables/useNavConfig'
import {
  ShoppingCart, ClipboardList, LogIn, User, LogOut,
  EllipsisVertical, X, Check,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import MengFeifeiLanguageFlag from './MengFeifeiLanguageFlag.vue'

const { t } = useI18n()
const appStore = useAppStore()
const cartStore = useCartStore()
const userAuthStore = useUserAuthStore()
const { theme, toggleTheme } = useTheme()
const { primaryNavItems, secondaryNavItems } = useNavConfig()

const showMobileMenu = ref(false)
const langOpen = ref(false)
const scrolled = ref(false)
const cartBounce = ref(false)
let cartBounceTimer: ReturnType<typeof setTimeout> | undefined
const themeTransitioning = ref(false)
const themeMaskId = `feifei-theme-${useId()}`
let revealOrigin: { x: number; y: number } | undefined
let themeExpanded = false
let activeThemeTransition: ViewTransition | undefined
let themeAnimation: Animation | undefined

// custom: 用新旧页面快照做圆形揭示；第二次沿首次点击的圆心反向收回。
const changeTheme = async (event: MouseEvent) => {
  if (themeTransitioning.value) return
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    toggleTheme()
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const clicked = event.detail > 0
    ? { x: event.clientX, y: event.clientY }
    : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  const retract = themeExpanded && revealOrigin !== undefined
  const origin = retract ? revealOrigin! : clicked
  if (!retract) revealOrigin = origin
  const radius = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y))
  const circle = [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${radius}px at ${origin.x}px ${origin.y}px)`]
  const root = document.documentElement
  root.classList.add('feifei-theme-transition')
  root.classList.toggle('feifei-theme-retract', retract)
  themeTransitioning.value = true
  try {
    const transition = document.startViewTransition(async () => {
      toggleTheme()
      await nextTick()
      themeExpanded = !retract
    })
    activeThemeTransition = transition
    // ready 可因浏览器跳过快照而拒绝；仍等待主题更新，真正的更新错误继续向外传播。
    await Promise.all([
      transition.updateCallbackDone,
      transition.finished,
      transition.ready.then(() => {
        themeAnimation = root.animate({ clipPath: retract ? [...circle].reverse() : circle }, {
          duration: 500,
          easing: retract ? 'cubic-bezier(0.8, 0, 0.6, 1)' : 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: retract ? '::view-transition-old(root)' : '::view-transition-new(root)',
          fill: 'forwards',
        })
      }, () => undefined),
    ])
  } finally {
    activeThemeTransition?.skipTransition()
    // forwards 的裁剪效果会保留在 root 上，必须释放，避免污染下一轮同名快照。
    themeAnimation?.cancel()
    themeAnimation = undefined
    activeThemeTransition = undefined
    root.classList.remove('feifei-theme-transition', 'feifei-theme-retract')
    themeTransitioning.value = false
  }
}

const menuItems = primaryNavItems

// Mobile drawer only shows items NOT in the bottom nav (Home, Products, Cart, Me are in bottom nav)
const mobileDrawerItems = secondaryNavItems

const languages = [
  { code: 'zh-CN', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'en-US', name: 'English' },
]

const currentLocale = computed(() => {
  const lang = languages.find(l => l.code === appStore.locale)
  return lang?.name ?? appStore.locale
})

const cartCount = computed(() => cartStore.totalItems)

const brandSiteName = computed(() => {
  const text = String(appStore.config?.brand?.site_name || '').trim()
  return text !== '' ? text : 'Dujiao-Next'
})

const brandLogo = computed(() => {
  const raw = String(appStore.config?.brand?.site_logo || '').trim()
  return raw ? getImageUrl(raw) : ''
})

const toggleMobileMenu = () => {
  showMobileMenu.value = !showMobileMenu.value
}

const changeLanguage = (langCode: string) => {
  appStore.setLocale(langCode)
  langOpen.value = false
}

const handleScroll = () => {
  // custom: 阈值留出缓冲，触控板在临界位置滚动时不会反复收放。
  if (window.scrollY > 32) scrolled.value = true
  else if (window.scrollY < 12) scrolled.value = false
}

// Cart badge bounce animation on count change
watch(cartCount, (newVal, oldVal) => {
  if (newVal > oldVal) {
    cartBounce.value = true
    clearTimeout(cartBounceTimer)
    cartBounceTimer = setTimeout(() => { cartBounce.value = false }, 400)
  }
})

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  activeThemeTransition?.skipTransition()
  window.removeEventListener('scroll', handleScroll)
  clearTimeout(cartBounceTimer)
})
</script>

<style scoped>
.feifei-language-trigger :deep(svg) { width: 24px; height: 16px; }
.feifei-language-menu {
  background: color-mix(in srgb, var(--ui-bg-elevated) 68%, transparent);
  border-color: color-mix(in srgb, var(--ui-border) 65%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  backdrop-filter: blur(24px) saturate(140%);
  box-shadow: 0 8px 28px -12px color-mix(in srgb, var(--ui-text-primary) 24%, transparent);
}
.feifei-language-option { color: var(--ui-text-secondary); transition: background-color 180ms ease, color 180ms ease; }
.feifei-language-option:hover, .feifei-language-option[aria-pressed="true"] { background: var(--ui-bg-muted); color: var(--ui-text-primary); }
.feifei-language-option:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: -2px; }
.feifei-language-flag { box-shadow: 0 0 0 1px var(--ui-border); }
@media (prefers-reduced-motion: reduce) { .feifei-language-option { transition: none; } .feifei-language-menu { animation: none !important; } }
/* custom: 滚动时整条顶栏收为悬浮毛玻璃胶囊，工具区保留原布局。 */
.feifei-navbar {
  background: color-mix(in srgb, var(--ui-bg-elevated) 88%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--ui-border) 65%, transparent);
  transition: background-color 420ms var(--ui-ease-out), border-color 420ms var(--ui-ease-out);
}
.feifei-navbar-inner {
  width: 100%;
  min-height: 80px;
  margin-top: 0;
  border: 1px solid transparent;
  border-radius: 0;
  background: transparent;
  backdrop-filter: blur(28px) saturate(140%);
  -webkit-backdrop-filter: blur(28px) saturate(140%);
  padding-inline: 0;
  transition: min-height 420ms var(--ui-ease-out), padding 420ms var(--ui-ease-out), margin-top 420ms var(--ui-ease-out), border-radius 420ms var(--ui-ease-out), background-color 420ms var(--ui-ease-out), border-color 420ms var(--ui-ease-out), box-shadow 420ms var(--ui-ease-out);
}
.feifei-navbar.is-scrolled {
  background: transparent;
  border-color: transparent;
}
.is-scrolled .feifei-navbar-inner {
  padding-inline: 16px;
  min-height: 64px;
  margin-top: 12px;
  border-radius: 999px;
  border-color: color-mix(in srgb, var(--ui-border) 65%, transparent);
  background: color-mix(in srgb, var(--ui-bg-elevated) 48%, transparent);
  box-shadow: var(--ui-shadow-2);
}
.feifei-brand {
  flex-shrink: 1;
  min-width: 0;
  max-width: min(56vw, 20rem);
  color: var(--ui-text-primary);
}
.feifei-brand:focus-visible {
  outline: 2px solid var(--ui-accent);
  outline-offset: 4px;
}
.feifei-menu :deep(a) {
  border-radius: var(--ui-radius-xl);
  transition: background-color var(--ui-duration-normal), color var(--ui-duration-normal);
}
.feifei-actions :deep(> a:focus-visible), .feifei-actions :deep(> button:focus-visible) {
  outline: 2px solid var(--ui-accent);
  outline-offset: 3px;
}
.feifei-actions :deep(.is-open) { background: var(--ui-bg-elevated); color: var(--ui-text-primary); }
.feifei-actions { gap: 6px; }
.feifei-actions :deep(> a), .feifei-actions :deep(> button) {
  border-radius: 12px;
  transition: background-color 180ms ease, color 180ms ease;
}
.feifei-actions :deep(> a) { padding-inline: 8px; gap: 5px; }
.feifei-menu :deep(a) { padding-inline: 10px; gap: 5px; }
@media (min-width: 1024px) { .feifei-actions :deep(> button) { padding-inline: 8px; } }
.feifei-actions :deep(> a:hover), .feifei-actions :deep(> button:hover) { background: var(--ui-accent-soft); color: var(--ui-accent); }
#feifei-mobile-menu { isolation: isolate; padding-bottom: env(safe-area-inset-bottom, 0px); }
#feifei-mobile-menu::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: repeating-linear-gradient(135deg, transparent 0 27px, color-mix(in srgb, var(--ui-accent) 10%, transparent) 28px, transparent 29px 56px), radial-gradient(ellipse at top right, var(--ui-accent-soft), transparent 65%);
  mask-image: linear-gradient(to bottom, black, transparent 75%);
}
#feifei-mobile-menu :deep(a), #feifei-mobile-menu :deep(button) { min-height: 44px; padding-inline: 12px; gap: 10px; }
#feifei-mobile-menu :deep(a:hover), #feifei-mobile-menu :deep(button:hover) { background: var(--ui-accent-soft); color: var(--ui-accent); }
#feifei-mobile-menu .feifei-drawer-close {
  width: 44px;
  padding: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
}
#feifei-mobile-menu .feifei-drawer-close:hover { background: transparent; color: var(--ui-accent); }
.feifei-theme-glyph { view-transition-name: feifei-theme-icon; overflow: visible; }
.feifei-theme-glyph, .feifei-sun-core, .feifei-sun-rays, .feifei-moon-cutout {
  transform-origin: 12px 12px;
  transition: transform 420ms cubic-bezier(.22, 1, .36, 1), opacity 300ms ease;
}
.feifei-sun-core { transform: scale(.55); }
.feifei-moon-cutout { transform: translate(12px, -12px); }
.feifei-sun-rays { opacity: 1; }
.is-moon .feifei-sun-core { transform: scale(1); }
.is-moon .feifei-moon-cutout { transform: translate(0, 0); }
.is-moon .feifei-sun-rays { opacity: 0; transform: rotate(45deg) scale(.6); }
.feifei-theme-glyph.is-moon { transform: rotate(-15deg); }
@media (max-width: 1023px) {
  .feifei-navbar-inner { min-height: 72px; }
  .is-scrolled .feifei-navbar-inner { min-height: 60px; margin-top: 8px; padding-inline: 12px; }
  .feifei-actions :deep(> button) { min-height: 44px; min-width: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .feifei-navbar, .feifei-navbar :deep(*) { transition: none !important; animation: none !important; }
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
</style>

<style>
/* custom: 图标独立于整页快照，同时交叠淡入淡出，避免扩散期间图标被冻结。 */
html.feifei-theme-transition::view-transition-group(feifei-theme-icon) { animation: none; }
html.feifei-theme-transition::view-transition-old(feifei-theme-icon) {
  animation: feifei-icon-out 420ms cubic-bezier(.22, 1, .36, 1) both;
  mix-blend-mode: normal;
}
html.feifei-theme-transition::view-transition-new(feifei-theme-icon) {
  animation: feifei-icon-in 420ms cubic-bezier(.22, 1, .36, 1) both;
  mix-blend-mode: normal;
}
@keyframes feifei-icon-out { to { opacity: 0; transform: rotate(90deg) scale(.65); } }
@keyframes feifei-icon-in { from { opacity: 0; transform: rotate(-90deg) scale(.65); } }
@media (prefers-reduced-motion: reduce) {
  html::view-transition-old(feifei-theme-icon), html::view-transition-new(feifei-theme-icon) { animation: none !important; }
}
html.feifei-theme-transition::view-transition-group(root) {
  animation: none;
}
html.feifei-theme-transition::view-transition-image-pair(root) {
  isolation: isolate;
}
html.feifei-theme-transition::view-transition-old(root),
html.feifei-theme-transition::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
  opacity: 1;
}
html.feifei-theme-transition::view-transition-old(root) { z-index: 1; }
html.feifei-theme-transition::view-transition-new(root) { z-index: 2; }
html.feifei-theme-retract::view-transition-old(root) { z-index: 2; }
html.feifei-theme-retract::view-transition-new(root) { z-index: 1; }
html.feifei-theme-transition *, html.feifei-theme-transition *::before, html.feifei-theme-transition *::after {
  transition: none !important;
  animation-play-state: paused !important;
}
</style>
