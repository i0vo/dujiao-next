<template>
  <nav :aria-label="t('resellerConsole.title')">
    <MengFeifeiHighlight class="reseller-navigation rounded-lg">
      <template v-for="group in navGroups" :key="group.key">
        <p class="reseller-nav-group">{{ group.title }}</p>
        <RouterLink v-for="item in group.items" :key="item.to" :to="item.to"
          class="reseller-nav-item" :aria-current="isActive(item.to) ? 'page' : undefined"
          @click="$emit('navigate')">
          <component :is="item.icon" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </template>
    </MengFeifeiHighlight>
  </nav>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import MengFeifeiHighlight from '../../templates/mengfeifei/components/MengFeifeiHighlight.vue'

// custom: 桌面侧栏和手机菜单共享选中定位，跨分组切换也沿当前位置滑动。
defineProps<{ navGroups: Array<{ key: string; title: string; items: Array<{ to: string; label: string; icon: Component }> }> }>()
defineEmits<{ navigate: [] }>()
const { t } = useI18n()
const route = useRoute()
const isActive = (path: string) => path === '/reseller' ? route.path === path : route.path === path || route.path.startsWith(`${path}/`)
</script>

<style scoped>
.reseller-navigation { display: flex; flex-direction: column; gap: 4px; }
.reseller-nav-group { padding: 16px 12px 4px; font-size: 12px; color: var(--ui-text-muted); }
.reseller-nav-group:first-of-type { padding-top: 8px; }
.reseller-nav-item { display: flex; min-height: 40px; min-width: 0; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 8px; font-size: 12px; color: var(--ui-text-secondary); transition: color 180ms ease; }
.reseller-nav-item svg { width: 16px; height: 16px; flex-shrink: 0; }
.reseller-nav-item span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reseller-nav-item:hover, .reseller-nav-item[aria-current="page"] { color: var(--ui-text-primary); font-weight: 600; }
.reseller-nav-item:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: -2px; }
@media (pointer: coarse) { .reseller-nav-item { min-height: 44px; } }
@media (prefers-reduced-motion: reduce) { .reseller-nav-item { transition: none; } }
</style>
