<template>
  <div class="reseller-console flex min-h-screen flex-col bg-background">
    <ResellerConsoleTopbar :title="currentTitle" :nav-groups="navGroups" />

    <div class="mx-auto flex w-full max-w-7xl flex-1 gap-5 px-0 lg:px-6 lg:py-6">
      <aside class="hidden w-56 shrink-0 lg:block">
        <div class="sticky top-20 rounded-xl border bg-card p-2">
          <ResellerConsoleNavigation :nav-groups="navGroups" />
        </div>
      </aside>

      <main class="reseller-main min-w-0 flex-1 px-4 py-6 lg:px-0 lg:py-0">
        <ResellerPageState v-if="!profileReady || profileLoading" loading :title="t('resellerConsole.common.loading')" />
        <RouterView v-else-if="canRenderCurrentModule" />
        <Card v-else class="p-6 sm:p-8">
          <div class="mx-auto max-w-xl text-center">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ClipboardCheck class="h-6 w-6" />
            </span>
            <h2 class="mt-4 text-lg font-bold text-foreground">{{ t('resellerConsole.dashboard.inactiveTitle') }}</h2>
            <p class="mt-2 text-sm text-muted-foreground">{{ t('resellerConsole.dashboard.inactiveDescription') }}</p>
            <Button as-child class="mt-5">
              <RouterLink to="/reseller/apply">{{ t('resellerConsole.nav.apply') }}</RouterLink>
            </Button>
          </div>
        </Card>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import {
  Banknote,
  ClipboardCheck,
  FileText,
  Globe,
  LayoutGrid,
  Settings,
  ShoppingBag,
  Tag,
  Upload,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import ResellerConsoleNavigation from '../../components/reseller-console/ResellerConsoleNavigation.vue'
import ResellerConsoleTopbar from '../../components/reseller-console/ResellerConsoleTopbar.vue'
import ResellerPageState from '../../components/reseller-console/ResellerPageState.vue'
import { useResellerProfile } from '../../composables/reseller/useResellerProfile'
import { canRenderResellerConsoleModule } from '../../utils/resellerConsole'

const { t } = useI18n()
const route = useRoute()
const { loading: profileLoading, state: profileState, load: loadProfile } = useResellerProfile()
const profileReady = ref(false)

type NavDef = { to: string; label: string; icon: Component }

const groupDefs: Array<{ key: string; titleKey: string; items: NavDef[] }> = [
  {
    key: 'operations',
    titleKey: 'resellerConsole.navGroups.operations',
    items: [
      { to: '/reseller', label: 'resellerConsole.nav.dashboard', icon: LayoutGrid },
      { to: '/reseller/orders', label: 'resellerConsole.nav.orders', icon: ShoppingBag },
      { to: '/reseller/finance', label: 'resellerConsole.nav.finance', icon: Banknote },
      { to: '/reseller/ledger', label: 'resellerConsole.nav.ledger', icon: FileText },
      { to: '/reseller/withdraws', label: 'resellerConsole.nav.withdraws', icon: Upload },
    ],
  },
  {
    key: 'config',
    titleKey: 'resellerConsole.navGroups.config',
    items: [
      { to: '/reseller/domains', label: 'resellerConsole.nav.domains', icon: Globe },
      { to: '/reseller/site', label: 'resellerConsole.nav.site', icon: Settings },
      { to: '/reseller/products', label: 'resellerConsole.nav.products', icon: Tag },
    ],
  },
  {
    key: 'account',
    titleKey: 'resellerConsole.navGroups.account',
    items: [{ to: '/reseller/apply', label: 'resellerConsole.nav.apply', icon: ClipboardCheck }],
  },
]

const navGroups = computed(() =>
  groupDefs.map((group) => ({
    key: group.key,
    title: t(group.titleKey),
    items: group.items.map((item) => ({ ...item, label: t(item.label) })),
  })),
)

const isActive = (path: string) => {
  if (path === '/reseller') return route.path === path
  return route.path === path || route.path.startsWith(`${path}/`)
}

const currentTitle = computed(() => {
  for (const group of navGroups.value) {
    const hit = group.items.find((item) => isActive(item.to))
    if (hit) return hit.label
  }
  return t('resellerConsole.title')
})

const canRenderCurrentModule = computed(() => canRenderResellerConsoleModule(route.path, profileState.value))

const initializeProfile = async () => {
  await loadProfile()
  profileReady.value = true
}

onMounted(initializeProfile)
</script>

<style scoped>
/* custom: 控制台所有路由共用紧凑尺度，保留各页的状态、表单和权限控制。 */
.reseller-console { --ui-radius-md: 12px; --ui-radius-lg: 12px; }
.reseller-main :deep(.rounded-xl.border.bg-card), .reseller-main :deep(.rounded-2xl.border.bg-card), .reseller-main :deep(.theme-float) {
  --ui-radius-md: 12px; --ui-radius-lg: 12px; min-width: 0; border: 1px solid var(--ui-border); border-radius: 12px; box-shadow: none;
}
.reseller-main :deep(.rounded-xl.border.bg-card .rounded-xl.border.bg-card),
.reseller-main :deep(.rounded-xl.border.bg-card .rounded-2xl.border.bg-card) { box-shadow: none; background: var(--ui-bg-soft); }
.reseller-main :deep(.theme-float) { border-radius: 12px; }
.reseller-main :deep(.p-5), .reseller-main :deep(.p-6), .reseller-main :deep(.p-7) { padding: 20px; }
.reseller-main :deep([data-slot='button']) { --ui-radius-sm: 6px; --ui-radius-md: 6px; height: 32px; min-height: 32px; gap: 6px; padding: 6px 10px; border-radius: 6px; font-size: 12px; line-height: 18px; font-weight: 600; box-shadow: none; }
.reseller-console .reseller-main :deep([data-slot='button'].bg-primary) { --ui-radius-sm: 6px; --ui-radius-md: 6px; border-radius: 6px; }
.reseller-main :deep([data-slot='button'] svg) { width: 14px; height: 14px; }
.reseller-main :deep(input:not([type='checkbox']):not([type='radio']):not([type='file'])),
.reseller-main :deep([role='combobox']) { min-width: 0; height: 32px; padding: 6px 10px; border-radius: 6px; font-size: 12px; box-shadow: none; }
.reseller-main :deep(textarea) { border-radius: 6px; font-size: 12px; box-shadow: none; }
.reseller-main :deep(label) { font-size: 12px; }
.reseller-main :deep(h2.text-xl), .reseller-main :deep(h2.text-lg) { font-size: 16px; line-height: 24px; }
.reseller-main :deep(.reseller-data-table table) { min-width: 640px; }
.reseller-main :deep(th) { height: 40px; padding: 10px 12px; font-size: 12px; white-space: nowrap; }
.reseller-main :deep(td) { padding: 12px; font-size: 12px; font-variant-numeric: tabular-nums; }
.reseller-main :deep(td.text-right) { white-space: nowrap; }
.reseller-main :deep(.reseller-record-card > div:first-child) { align-items: center; padding-bottom: 12px; border-bottom: 1px solid var(--ui-border); }
.reseller-main :deep(.reseller-record-card dl > div) { min-width: 0; overflow-wrap: anywhere; }
.reseller-main :deep(.reseller-filter-fields) { align-items: end; }
.reseller-main :deep(.reseller-filter-fields > *) { min-width: 0; }
.reseller-main :deep(.reseller-withdraw-form) { align-items: start; }
.reseller-main :deep(.reseller-page > .grid > *), .reseller-main :deep(.reseller-site-editor .grid > *) { min-width: 0; }
.reseller-main :deep(.reseller-site-editor form > div > div:first-child) { background: transparent; }
.reseller-main :deep(.reseller-site-editor form section.rounded-2xl.border.bg-card) { border: 0; padding-inline: 0; background: transparent; }
.reseller-main :deep(.reseller-site-editor form > .sticky) { margin-inline: -20px; padding-inline: 20px; }
@media (max-width: 767px) {
  .reseller-main :deep(.p-5), .reseller-main :deep(.p-6), .reseller-main :deep(.p-7) { padding: 16px; }
  .reseller-main :deep(.reseller-site-editor form > .sticky) { margin-inline: -16px; padding-inline: 16px; }
  .reseller-main :deep(.reseller-filter-fields) { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
}
@media (pointer: coarse) {
  .reseller-main :deep([data-slot='button']), .reseller-main :deep(input:not([type='checkbox']):not([type='radio']):not([type='file'])), .reseller-main :deep([role='combobox']) { min-height: 44px; }
}
</style>
