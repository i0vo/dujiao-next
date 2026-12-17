<template>
  <div class="orders-panel space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold tracking-tight">{{ t('orders.title') }}</h2>
        <p class="mt-1 text-sm text-muted-foreground">{{ t('orders.subtitle') }}</p>
      </div>
      <Button size="sm" as-child variant="outline" class="order-button gap-1.5 rounded-md bg-card">
        <router-link to="/products">{{ t('orders.continueShopping') }}<ArrowUpRight class="h-4 w-4" aria-hidden="true" /></router-link>
      </Button>
    </header>
    <section class="orders-workspace overflow-hidden rounded-xl border bg-card">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
        <MengFeifeiHighlight class="orders-tabs flex max-w-full gap-1 rounded-lg bg-secondary/60 p-1">
          <button type="button" class="order-tab" :aria-pressed="activeTab === 'product'" @click="switchTab('product')">
            <ShoppingBag class="h-4 w-4" aria-hidden="true" />{{ t('orders.tabs.product') }}
          </button>
          <button type="button" class="order-tab" :aria-pressed="activeTab === 'recharge'" @click="switchTab('recharge')">
            <Wallet class="h-4 w-4" aria-hidden="true" />{{ t('orders.tabs.recharge') }}
          </button>
        </MengFeifeiHighlight>
        <span class="text-xs tabular-nums text-muted-foreground">{{ t('orders.pageInfo', { page: activePagination.page, total: Math.max(1, activePagination.total_page) }) }}</span>
      </div>
      <template v-if="activeTab === 'product'">
        <dl class="orders-metrics product-metrics grid grid-cols-2 border-b md:grid-cols-4">
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><ShoppingBag class="metric-icon h-4 w-4 " aria-hidden="true" />{{ t('orders.stats.totalMatched') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums ">{{ orderPagination.total }}</dd>
          </div>
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><Layers class="metric-icon h-4 w-4" aria-hidden="true" />{{ t('orders.stats.currentPage') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums">{{ orders.length }}</dd>
          </div>
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><Clock class="metric-icon h-4 w-4 text-warning" aria-hidden="true" />{{ t('orders.stats.pendingPayment') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums text-warning">{{ pendingPaymentCount }}</dd>
          </div>
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 class="metric-icon h-4 w-4 text-success" aria-hidden="true" />{{ t('orders.stats.finished') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums text-success">{{ finishedCount }}</dd>
          </div>
        </dl>
        <form class="orders-filter-grid grid gap-3 p-4 md:p-5" @submit.prevent="applyOrderFilters">
          <div class="min-w-0">
            <Label for="order-keyword" class="mb-2 block text-xs text-muted-foreground">{{ t('orders.filters.keyword') }}</Label>
            <Input id="order-keyword" v-model="orderFilters.orderNo" type="search" :placeholder="t('orders.filters.orderNoPlaceholder')" class="order-filter-control h-8 rounded-md text-xs shadow-none" @input="handleOrderNoInput" />
          </div>
          <div class="min-w-0">
            <Label for="order-status" class="mb-2 block text-xs text-muted-foreground">{{ t('orders.filters.status') }}</Label>
            <Select v-model="orderStatusProxy">
              <SelectTrigger id="order-status" class="order-filter-control h-8 w-full rounded-md text-xs shadow-none"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem v-for="item in orderStatusOptions" :key="item.value || 'all'" :value="item.value || 'all'">{{ item.label }}</SelectItem></SelectContent>
            </Select>
          </div>
          <div class="filter-actions flex items-center gap-2 self-end">
            <Button size="sm" type="submit" class="order-button gap-1.5 rounded-md"><Search class="h-4 w-4" aria-hidden="true" />{{ t('orders.filters.search') }}</Button>
            <Button size="sm" type="button" variant="outline" class="order-button gap-1.5 rounded-md" @click="resetOrderFilters"><RotateCcw class="h-4 w-4" aria-hidden="true" />{{ t('orders.filters.reset') }}</Button>
            <Button size="sm" type="button" variant="outline" class="order-button order-icon-button shrink-0 rounded-md" :aria-label="t('orders.filters.refresh')" :title="t('orders.filters.refresh')" :disabled="orderLoading" @click="refreshOrdersCurrentPage"><RefreshCw class="h-4 w-4" :class="{ 'animate-spin': orderLoading }" aria-hidden="true" /></Button>
          </div>
        </form>
        <p v-if="hasOrderActiveFilters" class="px-4 pb-4 text-xs text-muted-foreground md:px-5">
          {{ t('orders.filters.current', { orderNo: orderFilters.orderNo || t('orders.filters.any'), status: currentOrderStatusLabel }) }}
        </p>
      </template>
      <template v-if="activeTab === 'recharge'">
        <dl class="orders-metrics grid grid-cols-3 border-b">
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><Wallet class="metric-icon h-4 w-4 " aria-hidden="true" />{{ t('orders.stats.totalMatched') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums ">{{ rechargePagination.total }}</dd>
          </div>
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><Layers class="metric-icon h-4 w-4 " aria-hidden="true" />{{ t('orders.stats.currentPage') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums ">{{ rechargeOrders.length }}</dd>
          </div>
          <div class="min-w-0 px-4 py-4 md:px-5">
            <dt class="flex items-center gap-2 text-xs text-muted-foreground"><Clock class="metric-icon h-4 w-4 text-warning" aria-hidden="true" />{{ t('orders.stats.pendingPayment') }}</dt>
            <dd class="mt-2 text-xl font-semibold tabular-nums text-warning">{{ rechargePendingCount }}</dd>
          </div>
        </dl>
        <form class="orders-filter-grid grid gap-3 p-4 md:p-5" @submit.prevent="applyRechargeFilters">
          <div class="min-w-0">
            <Label for="recharge-keyword" class="mb-2 block text-xs text-muted-foreground">{{ t('orders.rechargeFilters.keyword') }}</Label>
            <Input id="recharge-keyword" v-model="rechargeFilters.rechargeNo" type="search" :placeholder="t('orders.rechargeFilters.rechargeNoPlaceholder')" class="order-filter-control h-8 rounded-md text-xs shadow-none" @input="handleRechargeNoInput" />
          </div>
          <div class="min-w-0">
            <Label for="recharge-status" class="mb-2 block text-xs text-muted-foreground">{{ t('orders.filters.status') }}</Label>
            <Select v-model="rechargeStatusProxy">
              <SelectTrigger id="recharge-status" class="order-filter-control h-8 w-full rounded-md text-xs shadow-none"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem v-for="item in rechargeStatusOptions" :key="item.value || 'all'" :value="item.value || 'all'">{{ item.label }}</SelectItem></SelectContent>
            </Select>
          </div>
          <div class="filter-actions flex items-center gap-2 self-end">
            <Button size="sm" type="submit" class="order-button gap-1.5 rounded-md"><Search class="h-4 w-4" aria-hidden="true" />{{ t('orders.filters.search') }}</Button>
            <Button size="sm" type="button" variant="outline" class="order-button gap-1.5 rounded-md" @click="resetRechargeFilters"><RotateCcw class="h-4 w-4" aria-hidden="true" />{{ t('orders.filters.reset') }}</Button>
            <Button size="sm" type="button" variant="outline" class="order-button order-icon-button shrink-0 rounded-md" :aria-label="t('orders.filters.refresh')" :title="t('orders.filters.refresh')" :disabled="rechargeLoading" @click="refreshRechargeCurrentPage"><RefreshCw class="h-4 w-4" :class="{ 'animate-spin': rechargeLoading }" aria-hidden="true" /></Button>
          </div>
        </form>
      </template>
    </section>
    <template v-if="activeTab === 'product'">
      <div v-if="orderLoading" class="space-y-3" aria-busy="true">
        <div v-for="i in 3" :key="i" class="h-40 animate-pulse rounded-xl border bg-muted"></div>
      </div>
      <EmptyState v-else-if="orders.length === 0" icon="order" size="sm" class="orders-empty" :description="hasOrderActiveFilters ? t('orders.emptyFiltered') : t('orders.empty')">
        <template #action><Button size="sm" as-child class="order-button rounded-md"><router-link to="/products">{{ t('orders.emptyAction') }}</router-link></Button></template>
      </EmptyState>
      <div v-else class="space-y-3">
        <article v-for="order in orders" :key="order.order_no" class="order-ticket overflow-hidden rounded-xl border bg-card">
          <header class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b bg-secondary/25 px-4 py-3 md:px-5">
            <div class="flex min-w-0 flex-1 items-start gap-2 text-xs text-muted-foreground">
              <Hash class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span class="min-w-0 break-all"><span class="mr-2">{{ t('orders.orderNo') }}</span><span class="font-medium tabular-nums text-foreground">{{ order.order_no }}</span></span>
            </div>
            <Badge :variant="statusVariant(order.status)" size="sm" class="shrink-0 rounded-md">{{ statusLabel(order.status) }}</Badge>
          </header>
          <div class="order-ticket-body grid items-center gap-4 p-4 md:p-5">
            <div class="min-w-0">
              <p class="text-2xl font-semibold tracking-tight tabular-nums">{{ order.total_amount }}<span class="ml-2 text-xs font-medium tracking-normal text-muted-foreground">{{ order.currency }}</span></p>
              <p class="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{{ formatDate(order.created_at) }}</p>
              <div v-if="hasDiscount(order)" class="mt-3 flex flex-wrap gap-2">
                <Badge v-if="hasDiscountAmount(order.discount_amount)" variant="success" size="sm" class="rounded-md">{{ t('orderDetail.couponDiscountLabel') }} {{ formatDiscountMoney(order.discount_amount, order.currency) }}</Badge>
                <Badge v-if="hasDiscountAmount(order.promotion_discount_amount)" variant="danger" size="sm" class="rounded-md">{{ t('orderDetail.promotionDiscountLabel') }} {{ formatDiscountMoney(order.promotion_discount_amount, order.currency) }}</Badge>
              </div>
            </div>
            <div class="order-ticket-actions flex flex-wrap items-center justify-end gap-2">
              <Button size="sm" as-child variant="outline" class="min-order-button gap-1.5 rounded-md"><router-link :to="`/orders/${order.order_no}`">{{ t('orders.viewDetails') }}<ArrowUpRight class="h-4 w-4" aria-hidden="true" /></router-link></Button>
              <Button size="sm" v-if="order.status === 'pending_payment'" as-child class="order-button rounded-md"><router-link :to="`/pay?order_no=${order.order_no}`">{{ t('orders.payNow') }}</router-link></Button>
            </div>
          </div>
        </article>
      </div>
      <PaginationNav :current-page="orderPagination.page" :total-pages="orderPagination.total_page" :loading="orderLoading" :scroll-top="false" @change-page="changeOrderPage" />
    </template>
    <template v-if="activeTab === 'recharge'">
      <div v-if="rechargeLoading" class="space-y-3" aria-busy="true">
        <div v-for="i in 3" :key="i" class="h-40 animate-pulse rounded-xl border bg-muted"></div>
      </div>
      <EmptyState v-else-if="rechargeOrders.length === 0" icon="order" size="sm" class="orders-empty" :description="t('orders.rechargeEmpty')">
        <template #action><Button size="sm" as-child class="order-button rounded-md"><router-link to="/me/wallet">{{ t('orders.rechargeEmptyAction') }}</router-link></Button></template>
      </EmptyState>
      <div v-else class="space-y-3">
        <article v-for="ro in rechargeOrders" :key="ro.recharge_no" class="order-ticket overflow-hidden rounded-xl border bg-card">
          <header class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b bg-secondary/25 px-4 py-3 md:px-5">
            <div class="flex min-w-0 flex-1 items-start gap-2 text-xs text-muted-foreground">
              <Hash class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span class="min-w-0 break-all"><span class="mr-2">{{ t('personalCenter.wallet.rechargeNoLabel') }}</span><span class="font-medium tabular-nums text-foreground">{{ ro.recharge_no }}</span></span>
            </div>
            <Badge :variant="rechargeStatusVariant(ro.status)" size="sm" class="shrink-0 rounded-md">{{ rechargeStatusText(ro.status) }}</Badge>
          </header>
          <div class="order-ticket-body grid items-center gap-4 p-4 md:p-5">
            <div class="min-w-0">
              <p class="text-2xl font-semibold tracking-tight tabular-nums">{{ ro.amount }}<span class="ml-2 text-xs font-medium tracking-normal text-muted-foreground">{{ ro.currency }}</span></p>
              <p class="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{{ formatDate(ro.created_at) }}</p>
            </div>
            <div class="order-ticket-actions flex flex-wrap items-center justify-end gap-2">
              <Button size="sm" as-child variant="outline" class="min-order-button gap-1.5 rounded-md"><router-link :to="`/recharge-orders/${ro.recharge_no}`">{{ t('orders.viewDetails') }}<ArrowUpRight class="h-4 w-4" aria-hidden="true" /></router-link></Button>
              <Button size="sm" v-if="ro.status === 'pending'" as-child class="order-button rounded-md"><router-link :to="`/recharge-orders/${ro.recharge_no}`">{{ t('orders.payNow') }}</router-link></Button>
            </div>
          </div>
        </article>
      </div>
      <PaginationNav :current-page="rechargePagination.page" :total-pages="rechargePagination.total_page" :loading="rechargeLoading" :scroll-top="false" @change-page="changeRechargePage" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ShoppingBag, Layers, Clock, CheckCircle2, Wallet, Search, RotateCcw, RefreshCw, ArrowUpRight, Hash, CalendarDays } from 'lucide-vue-next'
import { userOrderAPI } from '../../../api'
import { walletAPI } from '../../../api/wallet'
import { orderStatusVariant, orderStatusLabel, type BadgeTone } from '../../../utils/status'
import { debounceAsync } from '../../../utils/debounce'
import { amountToCents } from '../../../utils/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import EmptyState from '../../../components/EmptyState.vue'
import PaginationNav from '../../../components/PaginationNav.vue'
import MengFeifeiHighlight from '../components/MengFeifeiHighlight.vue'

const { t } = useI18n()


// ========== Tab 状态 ==========
const activeTab = ref<'product' | 'recharge'>('product')

const switchTab = (tab: 'product' | 'recharge') => {
  if (activeTab.value === tab) return
  activeTab.value = tab
  if (tab === 'product' && !orderLoaded.value) {
    loadOrders(1)
  }
  if (tab === 'recharge' && !rechargeLoaded.value) {
    loadRechargeOrders(1)
  }
}

const activePagination = computed(() =>
  activeTab.value === 'product' ? orderPagination.value : rechargePagination.value,
)

// ========== 普通订单 ==========
const orderLoading = ref(true)
const orderLoaded = ref(false)
const orders = ref<any[]>([])
const orderPagination = ref({ page: 1, page_size: 20, total: 0, total_page: 1 })
const orderFilters = reactive({ orderNo: '', status: '' })
const orderStats = ref<Record<string, number>>({})

const orderStatusOptions = computed(() => [
  { value: '', label: t('orders.filters.statusAll') },
  { value: 'pending_payment', label: t('order.status.pending_payment') },
  { value: 'paid', label: t('order.status.paid') },
  { value: 'fulfilling', label: t('order.status.fulfilling') },
  { value: 'partially_delivered', label: t('order.status.partially_delivered') },
  { value: 'partially_refunded', label: t('order.status.partially_refunded') },
  { value: 'delivered', label: t('order.status.delivered') },
  { value: 'completed', label: t('order.status.completed') },
  { value: 'expired', label: t('order.status.expired') },
  { value: 'canceled', label: t('order.status.canceled') },
  { value: 'refunded', label: t('order.status.refunded') },
])

const hasOrderActiveFilters = computed(() => Boolean(orderFilters.orderNo || orderFilters.status))
const currentOrderStatusLabel = computed(() => {
  const selected = orderStatusOptions.value.find((item) => item.value === orderFilters.status)
  return selected?.label || t('orders.filters.statusAll')
})
const pendingPaymentCount = computed(() => orderStats.value['pending_payment'] || 0)
const finishedCount = computed(
  () =>
    (orderStats.value['delivered'] || 0) +
    (orderStats.value['completed'] || 0) +
    (orderStats.value['partially_refunded'] || 0) +
    (orderStats.value['refunded'] || 0),
)

const loadOrders = async (page = 1) => {
  orderLoading.value = true
  try {
    const response = await userOrderAPI.list({
      page,
      page_size: orderPagination.value.page_size,
      status: orderFilters.status || undefined,
      order_no: orderFilters.orderNo || undefined,
    })
    orders.value = response.data.data || []
    orderPagination.value = response.data.pagination || orderPagination.value
    orderLoaded.value = true
  } catch {
    orders.value = []
  } finally {
    orderLoading.value = false
  }
  loadOrderStats()
}

// 按状态聚合的全量统计（不受分页与状态筛选影响，仅复用关键词筛选）
const loadOrderStats = async () => {
  try {
    const response = await userOrderAPI.stats({ order_no: orderFilters.orderNo || undefined })
    orderStats.value = response.data.data?.by_status || {}
  } catch {
    orderStats.value = {}
  }
}

const debouncedLoadOrders = debounceAsync(loadOrders, 300)

const changeOrderPage = (page: number) => {
  if (page < 1 || page > orderPagination.value.total_page) return
  debouncedLoadOrders(page)
}
const applyOrderFilters = () => loadOrders(1)
const handleOrderNoInput = () => debouncedLoadOrders(1)
const handleOrderStatusChange = () => loadOrders(1)
const orderStatusProxy = computed({
  get: () => orderFilters.status || 'all',
  set: (v: string) => {
    orderFilters.status = v === 'all' ? '' : v
    handleOrderStatusChange()
  },
})
const resetOrderFilters = () => {
  orderFilters.orderNo = ''
  orderFilters.status = ''
  loadOrders(1)
}
const refreshOrdersCurrentPage = () => loadOrders(orderPagination.value.page)

const statusLabel = (status: string) => orderStatusLabel(t, status)
const statusVariant = (status: string) => orderStatusVariant(status)

// ========== 充值订单 ==========
const rechargeLoading = ref(false)
const rechargeLoaded = ref(false)
const rechargeOrders = ref<any[]>([])
const rechargePagination = ref({ page: 1, page_size: 20, total: 0, total_page: 1 })
const rechargeFilters = reactive({ rechargeNo: '', status: '' })
const rechargeStats = ref<Record<string, number>>({})

const rechargeStatusOptions = computed(() => [
  { value: '', label: t('orders.filters.statusAll') },
  { value: 'pending', label: t('personalCenter.wallet.rechargeStatus.pending') },
  { value: 'success', label: t('personalCenter.wallet.rechargeStatus.success') },
  { value: 'partially_refunded', label: t('personalCenter.wallet.rechargeStatus.partially_refunded') },
  { value: 'refunded', label: t('personalCenter.wallet.rechargeStatus.refunded') },
  { value: 'failed', label: t('personalCenter.wallet.rechargeStatus.failed') },
  { value: 'expired', label: t('personalCenter.wallet.rechargeStatus.expired') },
])

const rechargePendingCount = computed(() => rechargeStats.value['pending'] || 0)

const loadRechargeOrders = async (page = 1) => {
  rechargeLoading.value = true
  try {
    const response = await walletAPI.rechargeOrders({
      page,
      page_size: rechargePagination.value.page_size,
      status: rechargeFilters.status || undefined,
      recharge_no: rechargeFilters.rechargeNo || undefined,
    })
    rechargeOrders.value = response.data.data || []
    rechargePagination.value = response.data.pagination || rechargePagination.value
    rechargeLoaded.value = true
  } catch {
    rechargeOrders.value = []
  } finally {
    rechargeLoading.value = false
  }
  loadRechargeStats()
}

// 按状态聚合的全量统计（不受分页与状态筛选影响，仅复用关键词筛选）
const loadRechargeStats = async () => {
  try {
    const response = await walletAPI.rechargeStats({ recharge_no: rechargeFilters.rechargeNo || undefined })
    rechargeStats.value = response.data.data?.by_status || {}
  } catch {
    rechargeStats.value = {}
  }
}

const debouncedLoadRechargeOrders = debounceAsync(loadRechargeOrders, 300)

const changeRechargePage = (page: number) => {
  if (page < 1 || page > rechargePagination.value.total_page) return
  debouncedLoadRechargeOrders(page)
}
const applyRechargeFilters = () => loadRechargeOrders(1)
const handleRechargeNoInput = () => debouncedLoadRechargeOrders(1)
const handleRechargeStatusChange = () => loadRechargeOrders(1)
const rechargeStatusProxy = computed({
  get: () => rechargeFilters.status || 'all',
  set: (v: string) => {
    rechargeFilters.status = v === 'all' ? '' : v
    handleRechargeStatusChange()
  },
})
const resetRechargeFilters = () => {
  rechargeFilters.rechargeNo = ''
  rechargeFilters.status = ''
  loadRechargeOrders(1)
}
const refreshRechargeCurrentPage = () => loadRechargeOrders(rechargePagination.value.page)

const rechargeStatusText = (status?: string) => {
  const normalized = String(status || '').toLowerCase()
  const key = `personalCenter.wallet.rechargeStatus.${normalized}`
  const translated = t(key)
  if (translated === key) return normalized || '-'
  return translated
}

const rechargeStatusVariant = (status?: string): BadgeTone => {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'success') return 'success'
  if (normalized === 'refunded') return 'info'
  if (normalized === 'failed' || normalized === 'expired') return 'danger'
  return 'warning'
}

// ========== 共用工具 ==========
const formatMoney = (amount?: string, currency?: string) => {
  if (amount === null || amount === undefined || amount === '') return '-'
  if (currency === null || currency === undefined || currency === '') return String(amount)
  return `${amount} ${currency}`
}

const formatDiscountMoney = (amount?: string, currency?: string) => {
  return hasDiscountAmount(amount) ? `-${formatMoney(amount, currency)}` : formatMoney(amount, currency)
}

const hasDiscountAmount = (amount?: string) => {
  if (amount === null || amount === undefined || amount === '') return false
  const valueCents = amountToCents(amount)
  return valueCents !== null && valueCents > 0
}

const hasDiscount = (order: any) => {
  if (!order) return false
  return hasDiscountAmount(order.discount_amount) || hasDiscountAmount(order.promotion_discount_amount)
}

const formatDate = (raw?: string) => {
  if (!raw) return ''
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  return date.toLocaleString()
}

onMounted(() => {
  debouncedLoadOrders(1)
})

onUnmounted(() => {
  debouncedLoadOrders.cancel()
  debouncedLoadRechargeOrders.cancel()
})
</script>

<style scoped>
.orders-empty { border-radius: 12px; padding: 32px 20px; }
.orders-empty :deep(svg) { width: 40px; height: 40px; }
.orders-empty :deep(.mt-6) { margin-top: 16px; }
.order-button { height: 32px; padding: 6px 10px; font-size: 12px; box-shadow: none; }
.order-icon-button { width: 32px; padding: 6px; }
.order-button :deep(svg), .order-tab svg { width: 14px; height: 14px; }

.order-tab { display: inline-flex; min-height: 32px; align-items: center; justify-content: center; gap: 6px; padding: 6px 10px; border-radius: 6px; font-size: 12px; color: var(--ui-text-secondary); transition: color 180ms ease; }
.order-tab[aria-pressed="true"], .order-tab:hover, .order-tab:focus-visible { color: var(--ui-text-primary); font-weight: 600; }
.order-tab:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: 2px; }
.orders-metrics > div + div { border-left: 1px solid var(--ui-border); }
.orders-filter-grid { grid-template-columns: minmax(0, 1fr) minmax(144px, .5fr); }
.filter-actions { grid-column: 1 / -1; justify-content: flex-end; }
.order-ticket { transition: border-color 180ms ease; }
.order-ticket:hover { border-color: var(--ui-border-strong); }
.order-ticket-body { grid-template-columns: minmax(0, 1fr) auto; }
@media (min-width: 1280px) {
  .orders-filter-grid { grid-template-columns: minmax(0, 1fr) 160px auto; }
  .filter-actions { grid-column: auto; }
}
@media (max-width: 639px) {
  .orders-filter-grid { grid-template-columns: minmax(0, 1fr); }
  .filter-actions { overflow-x: auto; }
  .filter-actions > * { flex-shrink: 0; }
  .order-tab { padding-inline: 12px; }
  .metric-icon { display: none; }
  .order-ticket-body { grid-template-columns: minmax(0, 1fr); }
  .order-ticket-actions { border-top: 1px solid var(--ui-border); padding-top: 16px; }
}
@media (max-width: 767px) {
  .product-metrics > :nth-child(3) { border-left: 0; }
  .product-metrics > :nth-child(n+3) { border-top: 1px solid var(--ui-border); }
}
@media (pointer: coarse) {
  .order-button, .order-tab, .order-filter-control { min-height: 44px; }
  .order-icon-button { min-width: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .order-ticket, .order-tab { transition: none; }
  .animate-spin, .animate-pulse { animation: none; }
}
</style>
