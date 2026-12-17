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
      <MengFeifeiHighlight class="feifei-menu hidden lg:flex items-center space-x-1 min-w-0 overflow-x-auto scrollbar-hide">
        <template v-for="item in menuItems" :key="item.key">
          <Button v-if="item.type === 'route'" as-child variant="ghost" size="sm"
            class="gap-1.5 text-muted-foreground whitespace-nowrap shrink-0">
            <router-link :to="item.path" active-class="!text-foreground">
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
      </MengFeifeiHighlight>

      <!-- Right Side Actions -->
      <MengFeifeiHighlight class="feifei-actions flex items-center shrink-0 gap-2 lg:gap-4">
        <!-- Cart (desktop only, mobile has bottom nav) -->
        <Button as-child variant="ghost" size="sm" class="hidden lg:flex relative gap-2 text-muted-foreground">
          <router-link to="/cart" data-cart-target>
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
        <MengFeifeiAppearanceControls desktop-language-only />

        <!-- Mobile Menu Button (more menu, not main nav) -->
        <Button variant="ghost" size="icon" class="feifei-more-toggle lg:hidden text-muted-foreground [&_svg]:size-4"
          :aria-label="t('navbar.more')" :aria-expanded="showMobileMenu" aria-controls="feifei-mobile-menu"
          @click="toggleMobileMenu">
          <EllipsisVertical />
        </Button>
      </MengFeifeiHighlight>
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
                type="button"
                :aria-pressed="appStore.locale === lang.code"
                class="feifei-mobile-language w-full text-left px-4 py-2.5 rounded-xl text-sm transition-colors min-h-[44px] flex items-center justify-between"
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
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '../../../stores/app'
import { useCartStore } from '../../../stores/cart'
import { useUserAuthStore } from '../../../stores/userAuth'
import { getImageUrl } from '../../../utils/image'
import { useNavConfig } from '../../../composables/useNavConfig'
import {
  ShoppingCart, ClipboardList, LogIn, User, LogOut,
  EllipsisVertical, X,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import MengFeifeiAppearanceControls from './MengFeifeiAppearanceControls.vue'
import MengFeifeiHighlight from './MengFeifeiHighlight.vue'

const { t } = useI18n()
const appStore = useAppStore()
const cartStore = useCartStore()
const userAuthStore = useUserAuthStore()
const { primaryNavItems, secondaryNavItems } = useNavConfig()

const showMobileMenu = ref(false)
const scrolled = ref(false)
const cartBounce = ref(false)
let cartBounceTimer: ReturnType<typeof setTimeout> | undefined

const menuItems = primaryNavItems

// Mobile drawer only shows items NOT in the bottom nav (Home, Products, Cart, Me are in bottom nav)
const mobileDrawerItems = secondaryNavItems

const languages = [
  { code: 'zh-CN', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'en-US', name: 'English' },
]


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
  window.removeEventListener('scroll', handleScroll)
  clearTimeout(cartBounceTimer)
})
</script>

<style scoped>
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
.feifei-menu { border-radius: var(--ui-radius-xl); }
.feifei-menu :deep(a) {
  border-radius: var(--ui-radius-xl);
  transition: background-color var(--ui-duration-normal), color var(--ui-duration-normal);
}
.feifei-actions :deep(> a:focus-visible), .feifei-actions :deep(> button:focus-visible) {
  outline: 2px solid var(--ui-accent);
  outline-offset: 3px;
}
.feifei-actions :deep(.is-open) { background: var(--ui-bg-elevated); color: var(--ui-text-primary); }
.feifei-actions { gap: 6px; border-radius: 12px; }
.feifei-actions :deep(> a), .feifei-actions :deep(> button) {
  border-radius: 12px;
  transition: background-color 180ms ease, color 180ms ease, transform 160ms ease;
}
.feifei-actions :deep(> a) { padding-inline: 8px; gap: 5px; }
.feifei-menu :deep(a) { padding-inline: 10px; gap: 5px; }
@media (min-width: 1024px) { .feifei-actions :deep(> button) { padding-inline: 8px; } }
.feifei-actions :deep(> a:hover), .feifei-actions :deep(> button:hover),
.feifei-actions :deep(> a:focus-visible), .feifei-actions :deep(> button:focus-visible),
.feifei-actions :deep(> [aria-current="page"]), .feifei-actions :deep(> [aria-expanded="true"]) { color: var(--ui-text-primary); }
.feifei-menu :deep(a), .feifei-actions :deep(> a), .feifei-actions :deep(> button) {
  transition: color 180ms ease, transform 160ms ease;
}
.feifei-menu :deep(a:active), .feifei-actions :deep(> a:active), .feifei-actions :deep(> button:active:not(:disabled)) {
  transform: translateY(1px);
}
.feifei-menu :deep(a svg), .feifei-actions :deep(> a svg) { transition: opacity 180ms ease; }
.feifei-menu :deep(a:hover svg), .feifei-menu :deep(a:focus-visible svg),
.feifei-actions :deep(> a:hover svg), .feifei-actions :deep(> a:focus-visible svg) { opacity: 1; }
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
#feifei-mobile-menu .feifei-mobile-language[aria-pressed="true"] {
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
  font-weight: 600;
}
#feifei-mobile-menu .feifei-mobile-language[aria-pressed="true"] > span { background: currentColor; }
#feifei-mobile-menu .feifei-mobile-language:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: 2px; }
#feifei-mobile-menu .feifei-drawer-close {
  width: 44px;
  padding: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
}
#feifei-mobile-menu .feifei-drawer-close:hover { background: transparent; color: var(--ui-accent); }
@media (max-width: 1023px) {
  .feifei-navbar-inner { min-height: 64px; gap: 8px; }
  .feifei-brand { gap: 8px; max-width: calc(100% - 132px); }
  .feifei-brand img { height: 26px; max-width: 100%; }
  .feifei-brand .theme-wordmark-text { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .feifei-actions { gap: 0; border-radius: 6px; }
  .feifei-actions :deep(> button) { width: 44px; height: 44px; padding: 0; border-radius: 6px; align-items: center; justify-content: center; }
  .feifei-actions :deep(.feifei-highlight-background) { clip-path: inset(5px round 6px); border-radius: 6px; }
  .feifei-navbar-inner { backdrop-filter: none; -webkit-backdrop-filter: none; }
  .is-scrolled .feifei-navbar-inner { backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); }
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
