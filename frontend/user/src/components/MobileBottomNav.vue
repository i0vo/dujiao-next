<template>
  <nav class="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/90 backdrop-blur-xl border-t" :class="appStyle ? 'app-tabbar' : 'theme-safe-bottom'">
    <div class="flex items-stretch h-14" :style="appStyle ? { '--tabs': navItems.length, '--active': activeIndex } : undefined">
      <span v-if="appStyle && activeIndex >= 0" class="tab-indicator" aria-hidden="true" />
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="flex-1 flex flex-col items-center justify-center gap-0.5 text-xs transition-colors min-h-[44px]"
        :class="isActive(item.path) ? 'text-foreground font-semibold' : 'text-muted-foreground'"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        :aria-label="t(item.label)"
      >
        <span class="tab-icon" :class="appStyle && isActive(item.path) && 'tab-icon-active'">
        <!-- Home -->
        <Home v-if="item.icon === 'home'" class="w-5 h-5" />
        <!-- Products -->
        <LayoutGrid v-else-if="item.icon === 'products'" class="w-5 h-5" />
        <!-- Cart -->
        <div v-else-if="item.icon === 'cart'" class="relative">
          <ShoppingCart class="w-5 h-5" />
          <span v-if="cartCount > 0"
            class="absolute -top-1.5 -right-2.5 bg-foreground text-background font-bold text-[10px] min-w-[16px] h-4 flex items-center justify-center rounded-full px-1">
            {{ cartCount > 99 ? '99+' : cartCount }}
          </span>
        </div>
        <!-- Me -->
        <User v-else-if="item.icon === 'me'" class="w-5 h-5" />
        </span>
        <span v-if="!appStyle">{{ t(item.label) }}</span>
      </router-link>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Home, LayoutGrid, ShoppingCart, User } from 'lucide-vue-next'
import { useCartStore } from '../stores/cart'
import { useUserAuthStore } from '../stores/userAuth'
import { useAppStore } from '../stores/app'

const route = useRoute()
defineProps<{ appStyle?: boolean }>()
const { t } = useI18n()
const cartStore = useCartStore()
const userAuthStore = useUserAuthStore()
const appStore = useAppStore()

const cartCount = computed(() => cartStore.totalItems)
const isListMode = computed(() => appStore.config?.template_mode === 'list')

const navItems = computed(() => {
  const items = [
    { path: '/', icon: 'home', label: 'bottomNav.home' },
    ...(!isListMode.value ? [{ path: '/products', icon: 'products', label: 'bottomNav.products' }] : []),
    { path: '/cart', icon: 'cart', label: 'bottomNav.cart' },
    { path: userAuthStore.isAuthenticated ? '/me' : '/auth/login', icon: 'me', label: 'bottomNav.me' },
  ]
  return items
})

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
const activeIndex = computed(() => navItems.value.findIndex(item => isActive(item.path)))
</script>

<style scoped>
.tab-icon { display: inline-flex; align-items: center; justify-content: center; }
/* custom: Meng菲菲 H5 底栏，保留共享导航的数据与跳转逻辑。 */
.app-tabbar {
  left: 12px;
  right: 12px;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  transform: translateY(calc(-1 * var(--feifei-footer-offset, 0px)));
  max-width: 288px;
  margin-inline: auto;
  padding: 6px;
  border: 1px solid color-mix(in srgb, var(--ui-border) 65%, transparent);
  border-radius: 999px !important;
  background: color-mix(in srgb, var(--ui-bg-elevated) 48%, transparent);
  box-shadow: var(--ui-shadow-2);
  backdrop-filter: blur(28px) saturate(140%);
  -webkit-backdrop-filter: blur(28px) saturate(140%);
}
.app-tabbar > div { position: relative; height: 44px; }
.app-tabbar .tab-indicator {
  position: absolute;
  top: 0;
  left: 0;
  width: calc(100% / var(--tabs));
  height: 44px;
  border-radius: 16px;
  background: var(--ui-accent);
  transform: translateX(calc(var(--active) * 100%));
  transition: transform 460ms cubic-bezier(.22, 1.28, .36, 1);
  pointer-events: none;
}
.app-tabbar a {
  position: relative;
  z-index: 1;
  flex-direction: row;
  gap: 6px;
  border-radius: 16px;
  font-size: 12px;
  line-height: 18px;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 200ms ease, color 200ms ease, transform 180ms ease;
}
.app-tabbar .tab-icon {
  position: relative;
  width: 24px;
  height: 24px;
  transition: background-color 220ms ease, color 220ms ease, transform 180ms ease;
}
.app-tabbar a[aria-current='page'] { color: var(--ui-text-on-accent); }
.app-tabbar a[aria-current='page'] .tab-icon { transform: translateY(-1px) scale(1.08); }
.app-tabbar a:active { transform: scale(.95); }
.app-tabbar a:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: -3px; border-radius: 12px; }
.app-tabbar .tab-icon :deep(svg) { width: 21px; height: 21px; stroke-width: 1.8; }
.app-tabbar .tab-icon-active :deep(svg) { stroke-width: 2.2; }
.app-tabbar .tab-icon > div > span {
  background: var(--ui-accent);
  color: var(--ui-text-on-accent);
  box-shadow: 0 0 0 2px var(--ui-bg-elevated);
}
@media (prefers-reduced-motion: reduce) {
  .app-tabbar a, .app-tabbar .tab-icon, .app-tabbar .tab-indicator { transition: none; }
}
</style>
