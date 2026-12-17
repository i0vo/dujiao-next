<template>
  <div class="personal-page relative min-h-screen bg-background text-foreground pt-24 pb-16">
    <div class="container relative z-10 mx-auto px-4">
      <header class="relative mb-5 overflow-hidden rounded-xl border bg-card lg:mb-6">
        <div class="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between lg:p-6">
          <div class="flex min-w-0 items-center gap-4">
            <div class="account-avatar flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border text-2xl font-bold" role="img" :aria-label="t('personalCenter.accountSummary.avatar', { name: userProfileStore.displayName })">
              {{ displayInitial }}
            </div>
            <div class="min-w-0">
              <p class="text-[13px] font-semibold text-muted-foreground">
                {{ t('personalCenter.title') }}
              </p>
              <h1 class="mt-1 truncate text-2xl font-bold tracking-tight lg:text-[28px]">{{ userProfileStore.displayName }}</h1>
              <p class="mt-1 truncate text-sm text-muted-foreground">{{ userProfileStore.profile?.email || t('personalCenter.subtitle') }}</p>
            </div>
          </div>

          <div class="relative flex flex-wrap items-center gap-2">
            <Badge :variant="emailVerifiedVariant" size="sm">{{ emailVerifiedLabel }}</Badge>

          </div>
        </div>
        <dl class="account-summary grid grid-cols-2 border-t lg:grid-cols-5" :aria-label="t('personalCenter.accountSummary.title')">
          <div class="account-stat">
            <dt><Wallet class="h-4 w-4" aria-hidden="true" />{{ t('personalCenter.wallet.balanceLabel') }}</dt>
            <dd class="tabular-nums">{{ walletBalance === null ? '—' : formatMoney(walletBalance, currency) }}</dd>
          </div>
          <div class="account-stat">
            <dt><Crown class="h-4 w-4" aria-hidden="true" />{{ t('personalCenter.memberLevel.currentLevel') }}</dt>
            <dd>{{ userProfileStore.loadingProfile ? '—' : levelName(userProfileStore.currentLevel) }}</dd>
          </div>
          <div class="account-stat">
            <dt><Percent class="h-4 w-4" aria-hidden="true" />{{ t('personalCenter.memberLevel.discountRate') }}</dt>
            <dd>{{ userProfileStore.loadingProfile ? '—' : discountText }}</dd>
          </div>
          <div class="account-stat" :title="t('personalCenter.accountSummary.paidHint')">
            <dt><ShoppingBag class="h-4 w-4" aria-hidden="true" />{{ t('personalCenter.accountSummary.paid') }}</dt>
            <dd class="tabular-nums">{{ userProfileStore.profile ? formatMoney(String(userProfileStore.profile.total_spent ?? 0), currency) : '—' }}</dd>
          </div>
          <div class="account-stat account-api" aria-live="polite">
            <dt><KeyRound class="h-4 w-4" aria-hidden="true" />{{ t('personalCenter.accountSummary.api') }}</dt>
            <dd><Badge :variant="apiActive === true ? 'success' : 'neutral'" size="sm" class="rounded-md">
              <span class="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span>
              {{ apiActive === null ? '—' : t(apiActive ? 'personalCenter.accountSummary.active' : 'personalCenter.accountSummary.inactive') }}
            </Badge></dd>
          </div>
        </dl>
        <p v-if="summaryError" role="status" class="border-t px-5 py-3 text-xs text-destructive lg:px-6">{{ summaryError }}</p>
      </header>

      <div class="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-6">
        <aside class="min-w-0">
          <nav :aria-label="t('personalCenter.title')" class="rounded-xl border bg-card p-2 lg:sticky lg:top-24">
            <MengFeifeiHighlight class="personal-navigation flex gap-1 overflow-x-auto rounded-lg scrollbar-hide lg:flex-col lg:overflow-visible">
              <button
                v-for="item in visibleSectionItems"
                :key="item.key"
                type="button"
                @click="switchSection(item.key)"
                class="personal-nav-item flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-left text-sm text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-primary lg:w-full"
                :aria-current="currentSection === item.key ? 'page' : undefined"
              >
                <component :is="item.icon" class="h-4 w-4 shrink-0" />
                <span class="truncate">{{ t(item.label) }}</span>
              </button>
            </MengFeifeiHighlight>
          </nav>
        </aside>

        <section class="pc-panels min-w-0 space-y-5">
          <Alert
            v-if="globalAlert"
            :variant="pageAlertVariant(globalAlert.level)"
            :class="pageAlertToneClass(globalAlert.level)"
          >
            <AlertDescription>{{ globalAlert.message }}</AlertDescription>
          </Alert>

          <template v-if="currentSection === 'overview'">
            <!-- 数据一览 -->
            <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard
                :label="t('personalCenter.tabs.orders')"
                :value="userProfileStore.loadingOrders ? '—' : userProfileStore.ordersTotal"
                :icon="ShoppingBag"
                tone="info"
                mono
              />
              <StatCard :label="t('personalCenter.memberLevel.currentLevel')" :icon="Crown" tone="accent">
                <template #value>
                  <span class="flex items-center gap-1.5">
                    <img v-if="isImagePath(userProfileStore.currentLevel?.icon)" :src="getImageUrl(userProfileStore.currentLevel!.icon)" class="h-5 w-5 shrink-0 object-contain" alt="" />
                    <span class="truncate">{{ levelName(userProfileStore.currentLevel) }}</span>
                  </span>
                </template>
              </StatCard>
              <StatCard
                :label="t('personalCenter.memberLevel.discountRate')"
                :value="discountText"
                :icon="Percent"
                tone="warning"
              />
              <StatCard
                :label="t('personalCenter.overview.accountLabel')"
                :icon="ShieldCheck"
                :tone="emailVerifiedVariant === 'success' ? 'success' : 'warning'"
              >
                <template #value>
                  <Badge :variant="emailVerifiedVariant" size="sm">{{ emailVerifiedLabel }}</Badge>
                </template>
              </StatCard>
            </div>

            <!-- Member level card -->
            <div v-if="userProfileStore.memberLevels.length > 0" class="theme-float rounded-[22px] bg-card p-5 md:p-6">
              <!-- Current level header -->
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-center gap-3.5">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-xl">
                    <img v-if="isImagePath(userProfileStore.currentLevel?.icon)" :src="getImageUrl(userProfileStore.currentLevel!.icon)" class="h-7 w-7 object-contain" alt="" />
                    <span v-else>{{ userProfileStore.currentLevel?.icon || '👤' }}</span>
                  </div>
                  <div class="min-w-0">
                    <p class="text-xs font-medium text-muted-foreground">{{ t('personalCenter.memberLevel.currentLevel') }}</p>
                    <p class="mt-0.5 truncate text-[17px] font-bold">{{ levelName(userProfileStore.currentLevel) }}</p>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <Badge variant="accent" class="rounded-full px-3 py-1">
                    {{ t('personalCenter.memberLevel.discountRate') }}
                    {{ userProfileStore.currentLevel && userProfileStore.currentLevel.discount_rate < 100
                      ? t('personalCenter.memberLevel.discountOff', { n: userProfileStore.currentLevel.discount_rate / 10 })
                      : t('personalCenter.memberLevel.noDiscount')
                    }}
                  </Badge>
                  <Badge
                    v-if="!userProfileStore.nextLevel && userProfileStore.currentLevel"
                    variant="success"
                    class="rounded-full px-3 py-1"
                  >
                    {{ t('personalCenter.memberLevel.highestLevel') }}
                  </Badge>
                </div>
              </div>

              <!-- Next level upgrade progress -->
              <div v-if="userProfileStore.nextLevel" class="mt-5 rounded-2xl bg-secondary/60 p-4">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <!-- Next level info -->
                  <div class="flex items-center gap-3">
                    <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-base opacity-60">
                      <img v-if="isImagePath(userProfileStore.nextLevel.icon)" :src="getImageUrl(userProfileStore.nextLevel.icon)" class="h-6 w-6 object-contain" alt="" />
                      <span v-else>{{ userProfileStore.nextLevel.icon || '⭐' }}</span>
                    </div>
                    <div class="min-w-0">
                      <p class="text-xs font-medium text-muted-foreground">{{ t('personalCenter.memberLevel.nextLevel') }}</p>
                      <div class="mt-0.5 flex items-center gap-2">
                        <span class="truncate text-sm font-bold text-muted-foreground">{{ levelName(userProfileStore.nextLevel) }}</span>
                        <span v-if="userProfileStore.nextLevel.discount_rate < 100" class="shrink-0 text-xs font-medium text-primary">
                          {{ t('personalCenter.memberLevel.discountOff', { n: userProfileStore.nextLevel.discount_rate / 10 }) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Progress bars -->
                <div v-if="userProfileStore.upgradeProgress" class="mt-3.5 space-y-3">
                  <div v-if="userProfileStore.upgradeProgress.rechargePercent !== null">
                    <div class="mb-1.5 flex items-center justify-between">
                      <span class="text-xs font-medium text-muted-foreground">{{ t('personalCenter.memberLevel.rechargeProgress') }}</span>
                      <span class="text-xs tabular-nums text-muted-foreground">
                        {{ userProfileStore.upgradeProgress.recharged.toFixed(2) }}
                        <span class="mx-0.5 opacity-40">/</span>
                        {{ userProfileStore.upgradeProgress.rechargeThreshold.toFixed(2) }}
                      </span>
                    </div>
                    <div class="relative h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                      <div
                        class="absolute inset-y-0 left-0 rounded-full bg-foreground transition-all duration-700 ease-out"
                        :style="{ width: userProfileStore.upgradeProgress.rechargePercent + '%' }"
                      ></div>
                    </div>
                  </div>
                  <div v-if="userProfileStore.upgradeProgress.spendPercent !== null">
                    <div class="mb-1.5 flex items-center justify-between">
                      <span class="text-xs font-medium text-muted-foreground">{{ t('personalCenter.memberLevel.spendProgress') }}</span>
                      <span class="text-xs tabular-nums text-muted-foreground">
                        {{ userProfileStore.upgradeProgress.spent.toFixed(2) }}
                        <span class="mx-0.5 opacity-40">/</span>
                        {{ userProfileStore.upgradeProgress.spendThreshold.toFixed(2) }}
                      </span>
                    </div>
                    <div class="relative h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                      <div
                        class="absolute inset-y-0 left-0 rounded-full bg-foreground transition-all duration-700 ease-out"
                        :style="{ width: userProfileStore.upgradeProgress.spendPercent + '%' }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 我的专属价：独立于会员等级，没有专属价时不渲染 -->
            <div v-if="exclusivePriceItems.length > 0" class="theme-float rounded-[22px] bg-card p-5 md:p-6">
              <div class="mb-1 flex items-center gap-2">
                <BadgePercent class="h-5 w-5 text-muted-foreground" />
                <h3 class="text-[17px] font-bold">{{ t('personalCenter.exclusivePrice.title') }}</h3>
                <span v-if="hasMoreExclusivePrices" class="text-xs text-muted-foreground">{{ t('personalCenter.exclusivePrice.total', { n: exclusivePriceItems.length }) }}</span>
              </div>
              <p class="mb-4 text-xs text-muted-foreground">{{ t('personalCenter.exclusivePrice.hint') }}</p>
              <div class="space-y-3">
                <div
                  v-for="item in visibleExclusivePriceItems"
                  :key="item.key"
                  class="flex flex-col gap-2 rounded-2xl bg-secondary/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="min-w-0">
                    <router-link
                      v-if="item.to"
                      :to="item.to"
                      class="block truncate text-sm font-semibold text-foreground hover:underline"
                    >{{ item.title }}</router-link>
                    <span v-else class="block truncate text-sm font-semibold text-muted-foreground">{{ item.title }}</span>
                    <div v-if="item.skuText" class="mt-0.5 truncate text-xs text-muted-foreground">{{ item.skuText }}</div>
                    <div v-if="item.unavailable" class="mt-0.5 text-xs text-muted-foreground">{{ t('personalCenter.exclusivePrice.unavailable') }}</div>
                  </div>
                  <div class="shrink-0 text-[17px] font-bold tabular-nums">{{ item.priceText }}</div>
                </div>
              </div>
              <div v-if="hasMoreExclusivePrices" class="mt-3 text-center">
                <Button variant="ghost" size="sm" class="rounded-full" @click="toggleExclusivePrices">
                  {{ exclusivePriceExpanded
                    ? t('personalCenter.exclusivePrice.collapse')
                    : t('personalCenter.exclusivePrice.showAll', { n: exclusivePriceItems.length }) }}
                </Button>
              </div>
            </div>

            <div class="theme-float rounded-[22px] bg-card p-5 md:p-6">
              <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 class="text-[17px] font-bold">{{ t('personalCenter.overview.recentOrdersTitle') }}</h3>
                <router-link to="/me/orders" class="theme-pill-link">{{ t('personalCenter.overview.viewAllOrders') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
              </div>

              <div v-if="userProfileStore.loadingOrders" class="space-y-3">
                <div
                  v-for="idx in 3"
                  :key="idx"
                  class="theme-skeleton h-16 rounded-2xl"
                ></div>
              </div>

              <div v-else-if="userProfileStore.recentOrders.length === 0" class="rounded-xl border border-dashed px-4 py-5 text-sm text-muted-foreground">
                {{ t('personalCenter.overview.emptyOrders') }}
              </div>

              <div v-else class="space-y-3">
                <div
                  v-for="order in userProfileStore.recentOrders"
                  :key="order.order_no"
                  class="rounded-2xl bg-secondary/60 px-4 py-3 transition-colors hover:bg-secondary"
                >
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div class="text-xs text-muted-foreground">{{ t('orders.orderNo') }}：{{ order.order_no }}</div>
                      <div class="mt-1 text-sm font-semibold text-foreground">
                        {{ formatMoney(order.total_amount, order.currency) }}
                      </div>
                      <div class="mt-1 text-xs text-muted-foreground">{{ formatDate(order.created_at) }}</div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      <Badge :variant="statusVariant(order.status)" size="sm">
                        {{ statusLabel(order.status) }}
                      </Badge>
                      <router-link :to="`/orders/${order.order_no}`" class="theme-pill-link">{{ t('orders.viewDetails') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
                      <Button v-if="order.status === 'pending_payment'" as-child size="sm">
                        <router-link :to="`/pay?order_no=${order.order_no}`">{{ t('orders.payNow') }}</router-link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <ProfilePanel v-else-if="currentSection === 'profile'" />
          <SecurityPanel v-else-if="currentSection === 'security'" />
          <OrdersPanel v-else-if="currentSection === 'orders'" />
          <WalletPanel v-else-if="currentSection === 'wallet'" />
          <AffiliatePanel v-else-if="currentSection === 'affiliate'" />
          <div v-else-if="currentSection === 'reseller' && canAccessResellerConsole" class="theme-float rounded-[22px] bg-card p-5 md:p-6">
            <h2 class="text-xl font-bold text-foreground">{{ t('resellerConsole.title') }}</h2>
            <p class="mt-2 text-sm text-muted-foreground">{{ t('resellerConsole.dashboard.description') }}</p>
            <Button as-child class="mt-5">
              <router-link to="/reseller">{{ t('resellerConsole.nav.dashboard') }}</router-link>
            </Button>
          </div>
          <GiftCardPanel v-else-if="currentSection === 'giftCard'" />
          <ApiPanel v-else-if="currentSection === 'api'" />
          <OrdersPanel v-else />
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import './styles/personalTools.css'
import { computed, onMounted, ref, watch } from 'vue'
import { apiCredentialAPI } from '../../api'
import { walletAPI } from '../../api/wallet'
import { useAppStore } from '../../stores/app'
import { useI18n } from 'vue-i18n'
import { ChevronRight, Crown, ShoppingBag, ShieldCheck, Percent, BadgePercent, Wallet, KeyRound } from 'lucide-vue-next'
import { getImageUrl } from '../../utils/image'
import { pageAlertVariant, pageAlertToneClass } from '../../utils/alerts'
import StatCard from '../../components/shared/StatCard.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import ProfilePanel from './personal/ProfilePanel.vue'
import SecurityPanel from './personal/SecurityPanel.vue'
import OrdersPanel from './personal/OrdersPanel.vue'
import MengFeifeiHighlight from './components/MengFeifeiHighlight.vue'
import WalletPanel from './personal/WalletPanel.vue'
import GiftCardPanel from './personal/GiftCardPanel.vue'
import AffiliatePanel from './personal/AffiliatePanel.vue'
import ApiPanel from './personal/ApiPanel.vue'
import { usePersonalCenter, type PersonalSection } from '../../composables/usePersonalCenter'

const { t } = useI18n()

const props = withDefaults(defineProps<{ section?: PersonalSection }>(), {
  section: 'overview',
})

const {
  userProfileStore, canAccessResellerConsole, visibleSectionItems, currentSection, globalAlert,
  displayInitial, switchSection, statusLabel, statusVariant, formatMoney, formatDate,
  emailVerifiedLabel, emailVerifiedVariant, discountText, isImagePath, levelName, exclusivePriceItems,
  visibleExclusivePriceItems, hasMoreExclusivePrices, exclusivePriceExpanded, toggleExclusivePrices,
} = usePersonalCenter(() => props.section)

// custom: 头部仅查询余额和 API 状态，不生成或激活凭证；切回相关面板后刷新摘要。
const appStore = useAppStore()
const currency = computed(() => String(appStore.config?.currency || 'CNY'))
const walletBalance = ref<string | null>(null)
const apiActive = ref<boolean | null>(null)
const summaryError = ref('')
let summaryRequest = 0
const loadAccountSummary = async () => {
  const request = ++summaryRequest
  const results = await Promise.allSettled([walletAPI.account(), apiCredentialAPI.getMy()])
  if (request !== summaryRequest) return
  const [wallet, credential] = results
  walletBalance.value = wallet.status === 'fulfilled' ? wallet.value.data.data.balance : null
  apiActive.value = credential.status === 'fulfilled'
    ? credential.value.data.data?.status === 'approved' && credential.value.data.data?.is_active === true
    : null
  summaryError.value = results.some(result => result.status === 'rejected') ? t('personalCenter.accountSummary.loadFailed') : ''
}
onMounted(loadAccountSummary)
watch(() => props.section, loadAccountSummary)
</script>

<style scoped>
.account-avatar { color: var(--ui-accent); background: var(--ui-accent-soft); border-color: color-mix(in srgb, var(--ui-accent) 20%, transparent); }
.account-stat { min-width: 0; padding: 20px 24px; }
.account-stat + .account-stat { border-left: 1px solid var(--ui-border); }
.account-stat dt { display: flex; align-items: center; gap: 8px; color: var(--ui-text-secondary); font-size: 12px; }
.account-stat dt svg { flex-shrink: 0; }
.account-stat dd { margin-top: 12px; overflow-wrap: anywhere; font-size: 16px; font-weight: 600; color: var(--ui-text-primary); }
@media (max-width: 1023px) {
  .account-stat { padding: 16px 20px; }
  .account-stat:nth-child(odd) { border-left: 0; }
  .account-stat:nth-child(n+3) { border-top: 1px solid var(--ui-border); }
  .account-api { grid-column: span 2; display: flex; align-items: center; justify-content: space-between; }
  .account-api dd { margin-top: 0; }
}

.personal-nav-item[aria-current="page"], .personal-nav-item:hover, .personal-nav-item:focus-visible {
  color: var(--ui-text-primary);
  font-weight: 600;
}
.personal-navigation :deep(.feifei-highlight-background) { border-radius: 8px; }
/* shortcut: 面板与 vault 共用，这里在外壳作用域内把主题色改指向墨色，面板里的按钮、选项卡、图标底随之变墨色；
   弹到 body 的弹窗不在作用域内，仍是主题蓝。 */
/* 面板主色改墨色的变量覆盖在 style.css（.pc-panels 与弹窗共用一份） */
/* shortcut: 各面板与 vault 模板共用，这里从外壳把它们的卡片改成浮起样式而不动面板文件；
   面板若改了卡片类名这里会失效，届时应给面板加样式开关。 */
.pc-panels :deep(.rounded-2xl.border.bg-card),
.pc-panels :deep(.rounded-xl.border.bg-card.shadow) {
  border-width: 0;
  border-radius: 22px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 10px 28px -14px rgba(0, 0, 0, 0.14);
}
:global(.dark) .pc-panels :deep(.rounded-2xl.border.bg-card),
:global(.dark) .pc-panels :deep(.rounded-xl.border.bg-card.shadow) {
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06);
}
</style>
