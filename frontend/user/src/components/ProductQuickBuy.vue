<template>
  <Teleport to="body">
    <!-- Overlay -->
    <Transition
      appear
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="visible"
        class="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
        @click="close"
      />
    </Transition>

    <!--
      Responsive panel:
      - Mobile (<md): bottom sheet, slides up
      - Desktop (md+): centered modal, fades + scales in
    -->
    <Transition
      appear
      enter-active-class="quick-buy-enter-active"
      enter-from-class="quick-buy-enter-from"
      enter-to-class="quick-buy-enter-to"
      leave-active-class="quick-buy-leave-active"
      leave-from-class="quick-buy-leave-from"
      leave-to-class="quick-buy-leave-to"
    >
      <div
        v-if="visible"
        class="fixed z-50 inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center md:p-6"
        @click.self="close"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-buy-title"
          class="
            quick-buy-panel relative isolate w-full max-h-[85dvh] flex flex-col overflow-hidden
            rounded-t-2xl md:rounded-[24px]
            bg-card text-card-foreground border-t md:border border-border/70
            shadow-2xl
            md:max-w-[440px] md:max-h-[80dvh]
          "
          @click.stop
        >
          <svg class="quick-buy-lines" viewBox="0 0 320 180" fill="none" aria-hidden="true" focusable="false">
            <g><path d="M30 -20C60 100 180 -40 260 50S360 140 380 80M10 -8C42 120 166 -22 246 68S346 158 366 98M-10 4C24 140 152 -4 232 86S332 176 352 116" /></g>
            <g><path d="M110 -30C90 40 230 10 220 100S300 190 340 160M128 -36C108 34 248 4 238 94S318 184 358 154" /></g>
          </svg>
          <!-- Mobile drag handle -->
          <div class="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
            <div class="w-8 h-1 rounded-full bg-muted-foreground/25" />
          </div>

          <!-- Desktop header bar -->
          <div class="quick-buy-header flex items-center justify-between px-5 pt-1 md:pt-3 pb-2 shrink-0">
            <h2 id="quick-buy-title" class="flex items-center gap-2 text-xs font-medium text-muted-foreground"><ShoppingCart class="h-3.5 w-3.5" aria-hidden="true" />{{ t('quickBuy.title') }}</h2>
            <Button type="button" variant="ghost" size="icon" class="quick-buy-close -mr-2 h-11 w-11 rounded-full text-muted-foreground" :aria-label="t('announcement.close')" @click="close">
              <X />
            </Button>
          </div>

          <!-- Scrollable content area -->
          <div class="quick-buy-body min-h-0 overflow-y-auto overscroll-contain flex-1 px-5">
            <!-- Product header -->
            <div class="quick-buy-summary grid grid-cols-[64px_minmax(0,1fr)] gap-3.5 mb-4 items-start md:grid-cols-[72px_minmax(0,1fr)]">
              <!-- Image -->
              <button
                type="button"
                :aria-label="t('quickBuy.viewDetail')"
                class="quick-buy-image w-16 h-16 md:w-[72px] md:h-[72px] rounded-xl overflow-hidden shrink-0 border border-border/50 bg-secondary/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                @click="goToDetail"
              >
                <img
                  v-if="productImage"
                  :src="productImage"
                  :alt="productTitle"
                  decoding="async"
                  class="w-full h-full object-contain"
                />
                <div v-else class="w-full h-full flex items-center justify-center bg-muted">
                  <ImageIcon class="w-7 h-7 text-muted-foreground" :stroke-width="1.5" />
                </div>
              </button>

              <!-- Info -->
              <div class="flex-1 min-w-0 flex flex-col">
                <button
                  type="button"
                  class="text-left text-[15px] md:text-base font-semibold text-foreground line-clamp-2 leading-snug cursor-pointer hover:underline decoration-border underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
                  @click="goToDetail"
                >
                  {{ productTitle }}
                </button>

                <div class="mt-1.5 flex flex-wrap items-center gap-1">
                  <Badge :variant="product.fulfillment_type === 'auto' ? 'info' : 'neutral'" size="xs">
                    <component :is="product.fulfillment_type === 'auto' ? Zap : Clock" class="h-3 w-3" aria-hidden="true" />
                    {{ getFulfillmentTypeLabel(product.fulfillment_type) }}
                  </Badge>
                  <Badge :variant="getStockBadgeVariant(product.stock_status)" size="xs">
                    <PackageCheck class="h-3 w-3" aria-hidden="true" />
                    {{ getStockStatusLabel(product) }}
                  </Badge>
                  <Badge v-if="hasSelectedSkuWholesalePrice" variant="success" size="xs">
                    {{ t('products.wholesaleTag') }}
                  </Badge>
                  <Badge v-if="showSelectedSkuMemberBadge" variant="warning" size="xs">
                    {{ t('products.memberPriceTag') }}
                  </Badge>
                </div>

                <!-- Price -->
                <div class="quick-buy-price mt-2 flex flex-wrap items-baseline gap-y-1 tabular-nums tracking-tight">
                  <template v-if="selectedSku && hasSelectedSkuWholesalePrice">
                    <span
                      class="text-lg md:text-xl font-bold"
                      :class="selectedSkuWholesaleFinalIsMember ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-400'"
                    >
                      {{ formatPrice(selectedSkuWholesaleFinalPrice!, siteCurrency) }}
                    </span>
                    <span class="ml-1.5 text-xs text-muted-foreground line-through">
                      {{ formatPrice(selectedSku.price_amount, siteCurrency) }}
                    </span>
                  </template>
                  <template v-else-if="selectedSku && hasSkuPromotionPrice(selectedSku)">
                    <span
                      class="text-lg md:text-xl font-bold"
                      :class="selectedSkuPromotionFinalIsMember ? 'text-amber-600 dark:text-amber-300' : 'text-rose-600 dark:text-rose-400'"
                    >
                      {{ formatPrice(selectedSkuPromotionFinalPrice!, siteCurrency) }}
                    </span>
                    <span class="ml-1.5 text-xs text-muted-foreground line-through">
                      {{ formatPrice(selectedSku.price_amount, siteCurrency) }}
                    </span>
                  </template>
                  <template v-else-if="selectedSku && hasMemberPrice">
                    <span class="text-lg md:text-xl font-bold text-amber-600 dark:text-amber-300">
                      {{ formatPrice(selectedSkuMemberPrice!, siteCurrency) }}
                    </span>
                    <span class="ml-1.5 text-xs text-muted-foreground line-through">
                      {{ formatPrice(selectedSku.price_amount, siteCurrency) }}
                    </span>
                  </template>
                  <template v-else-if="selectedSku">
                    <span class="text-lg md:text-xl font-bold text-primary">
                      {{ formatPrice(selectedSku.price_amount, siteCurrency) }}
                    </span>
                  </template>
                  <template v-else-if="hasPromotionPrice(product)">
                    <span class="text-lg md:text-xl font-bold text-rose-600 dark:text-rose-400">
                      {{ formatPrice(getPromotionPriceAmount(product), siteCurrency) }}
                    </span>
                    <span class="ml-1.5 text-xs text-muted-foreground line-through">
                      {{ formatPrice(product.price_amount, siteCurrency) }}
                    </span>
                  </template>
                  <template v-else>
                    <span class="text-lg md:text-xl font-bold text-primary">
                      {{ formatPrice(product.price_amount, siteCurrency) }}
                    </span>
                  </template>
                </div>
              </div>

            </div>

            <!-- Divider -->
            <div class="h-px bg-border/60 mb-4" />

            <!-- Product description -->
            <p v-if="productDescription" class="quick-buy-description mb-4 text-xs leading-6 text-muted-foreground line-clamp-3">
              {{ productDescription }}
            </p>

            <!-- Promotion rules -->
            <div v-if="selectedSkuWholesaleRules.length" class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 dark:border-emerald-800/50 dark:bg-emerald-950/20">
              <div class="mb-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {{ t('products.wholesaleRulesTitle') }}
              </div>
              <div class="flex flex-wrap gap-1">
                <Badge v-for="tier in selectedSkuWholesaleRules" :key="`${tier.sku_id || tier.sku_code || 'all'}-${tier.min_quantity}`" variant="success" size="xs" class="rounded-full">
                  {{ formatWholesaleTier(tier) }}
                </Badge>
              </div>
            </div>

            <div v-if="hasPromotionRules(product)" class="mb-4 rounded-lg border border-orange-200 dark:border-orange-800/50 bg-orange-50/50 dark:bg-orange-950/20 px-3 py-2">
              <div class="flex items-center gap-1 mb-1">
                <Tag class="w-3.5 h-3.5 text-orange-500 dark:text-orange-400 shrink-0" />
                <span class="text-[11px] font-semibold text-orange-700 dark:text-orange-300">
                  {{ t('products.promotionRulesTitle') }}
                </span>
              </div>
              <ul class="space-y-0.5">
                <li v-for="rule in getPromotionRules(product)" :key="rule.id" class="text-[11px] text-orange-600 dark:text-orange-300/90 flex items-center gap-1">
                  <span class="w-1 h-1 rounded-full bg-orange-400 dark:bg-orange-500 shrink-0"></span>
                  <span>{{ formatPromotionRule(rule) }}</span>
                </li>
              </ul>
            </div>

            <!-- SKU Selection -->
            <div v-if="activeSkus.length > 1" class="mb-4 border-b border-border/60 pb-4">
              <div class="mb-2 text-xs font-medium text-muted-foreground">
                {{ t('quickBuy.selectSku') }}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="sku in activeSkus"
                  :key="sku.id"
                  type="button"
                  class="min-h-11 min-w-0 break-words rounded-xl border px-3 py-2 text-left text-xs leading-5 transition-colors"
                  :class="[
                    normalizeSkuId(sku.id) === selectedSkuId
                      ? 'border-primary/45 bg-primary/10 ring-1 ring-primary/30 font-semibold'
                      : 'bg-secondary text-secondary-foreground hover:bg-secondary/80 font-medium',
                    isSkuPurchasable(sku) ? 'cursor-pointer' : 'cursor-not-allowed opacity-45 border-dashed',
                  ]"
                  :disabled="!isSkuPurchasable(sku)"
                  @click="selectedSkuId = normalizeSkuId(sku.id)"
                >
                  <span>{{ skuDisplayText(sku) }}</span>
                  <span
                    v-if="!isSkuPurchasable(sku)"
                    class="ml-1 text-[10px] opacity-70"
                  >({{ t('productDetail.skuStockOut') }})</span>
                </button>
              </div>
            </div>

            <!-- Quantity -->
            <div class="quick-buy-quantity mb-4 flex items-center justify-between gap-3">
              <div class="min-w-0 space-y-1.5">
                <div class="text-xs font-medium text-foreground">{{ t('quickBuy.quantity') }}</div>
              </div>
              <div class="quantity-stepper flex shrink-0 items-center">
                <button
                  type="button"
                  :aria-label="`${t('quickBuy.quantity')} −`"
                  class="quantity-step flex items-center justify-center text-muted-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  :disabled="quantity <= effectiveMin"
                  @click="quantity = Math.max(effectiveMin, quantity - 1)"
                >
                  <Minus class="w-3.5 h-3.5" :stroke-width="2.5" />
                </button>
                <input
                  type="text"
                  inputmode="numeric"
                  :aria-label="t('quickBuy.quantity')"
                  class="quantity-input text-center text-base font-semibold text-foreground bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-primary/30 tabular-nums"
                  :value="quantity"
                  @change="handleQuantityInput($event)"
                  @keydown.enter.prevent="($event.target as HTMLInputElement)?.blur()"
                />
                <button
                  type="button"
                  :aria-label="`${t('quickBuy.quantity')} +`"
                  class="quantity-step flex items-center justify-center text-muted-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  :disabled="effectiveLimit !== null && quantity >= effectiveLimit"
                  @click="quantity = quantity + 1"
                >
                  <Plus class="w-3.5 h-3.5" :stroke-width="2.5" />
                </button>
              </div>
            </div>

            <!-- Warning -->
            <p v-if="stockBelowMinPurchase" class="mb-4 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
              {{ t('productDetail.stockBelowMinPurchase', { count: effectiveMin }) }}
            </p>
            <p v-else-if="purchaseWarning" class="mb-4 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
              {{ purchaseWarning }}
            </p>
          </div>

          <!-- Actions (sticky bottom) -->
          <div class="quick-buy-actions shrink-0 px-5 pt-3 pb-4 border-t border-border/60 bg-card/90">
            <Button
              v-if="requiresLogin"
              class="w-full h-10 px-3 py-2 rounded-lg text-xs font-semibold"
              @click="goLogin"
            >
              {{ t('quickBuy.loginToBuy') }}
            </Button>
            <div v-else-if="isSoldOut(product)" class="flex gap-2">
              <Button
                variant="secondary"
                class="flex-1 h-10 px-3 py-2 rounded-lg text-xs font-semibold"
                @click="goToDetail"
              >
                {{ t('quickBuy.viewDetail') }}
              </Button>
            </div>
            <div v-else class="quick-buy-action-group grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <Button
                variant="secondary"
                :disabled="!canPurchase"
                class="quick-buy-cart flex-1 h-10 px-3 py-2 text-xs font-semibold gap-1.5"
                @click="handleAddToCart"
              >
                <ShoppingCart class="w-4 h-4" />
                {{ t('quickBuy.addToCart') }}
              </Button>
              <Button
                :disabled="!canPurchase"
                class="quick-buy-now flex-1 h-10 px-3 py-2 text-xs font-semibold"
                @click="handleBuyNow"
              >
                {{ t('quickBuy.buyNow') }}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>


<script setup lang="ts">
import { animateCartAdd } from '../utils/cartAnimation'
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '../stores/app'
import { useCartStore } from '../stores/cart'
import { useBuyNowStore } from '../stores/buyNow'
import { useUserAuthStore } from '../stores/userAuth'
import { useUserProfileStore } from '../stores/userProfile'
import { getFirstImageUrl, getImageUrl } from '../utils/image'
import { normalizeSkuId, buildSkuDisplayText } from '../utils/sku'
import { normalizeAutoStock, resolveSkuAvailableStock } from '../utils/publicStock'
import { useLocalized, useProductLabels } from '../composables/useProduct'
import { toast } from '../composables/useToast'
import { X, Image as ImageIcon, Tag, Minus, Plus, ShoppingCart, Zap, Clock, PackageCheck } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const props = defineProps<{
  product: any
  visible: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const appStore = useAppStore()
const cartStore = useCartStore()
const buyNowStore = useBuyNowStore()
const userAuthStore = useUserAuthStore()
const userProfileStore = useUserProfileStore()

const { getLocalizedText, siteCurrency, formatPrice } = useLocalized()
const {
  getFulfillmentTypeLabel,
  getStockBadgeVariant,
  getStockStatusLabel,
  isSoldOut,
  hasPromotionPrice,
  getPromotionPriceAmount,
  hasSkuPromotionPrice,
  getSkuPromotionPriceAmount,
  hasPromotionRules,
  getPromotionRules,
  getWholesalePrices,
  resolveWholesalePriceAmount,
  resolveMemberPriceAmount,
} = useProductLabels()

const selectedSkuId = ref(0)
const quantity = ref(1)
const purchaseWarning = ref('')

const productTitle = computed(() => getLocalizedText(props.product?.title))
const productDescription = computed(() => getLocalizedText(props.product?.description))

const formatPromotionRule = (rule: any) => {
  const amount = formatPrice(rule.min_amount, siteCurrency.value)
  const value = rule.type === 'percent' ? String(rule.value) : formatPrice(rule.value, siteCurrency.value)
  const hasMin = Number(rule.min_amount) > 0
  switch (rule.type) {
    case 'percent':
      return hasMin ? t('products.promotionHintPercent', { amount, value }) : t('products.promotionHintPercentNoMin', { value })
    case 'fixed':
      return hasMin ? t('products.promotionHintFixed', { amount, value }) : t('products.promotionHintFixedNoMin', { value })
    case 'special_price':
      return hasMin ? t('products.promotionHintSpecial', { amount, value }) : t('products.promotionHintSpecialNoMin', { value })
    default:
      return rule.name || ''
  }
}

const productImage = computed(() => {
  const p = props.product
  if (!p) return ''
  if (p.images) {
    const url = getFirstImageUrl(p.images)
    if (url) return url
  }
  if (p.category?.icon) return getImageUrl(p.category.icon)
  return ''
})

const activeSkus = computed(() => {
  const rows = Array.isArray(props.product?.skus) ? props.product.skus : []
  return rows.filter((sku: any) => Boolean(sku?.is_active))
})

const selectedSku = computed(() => {
  if (selectedSkuId.value <= 0) return null
  return activeSkus.value.find((sku: any) => normalizeSkuId(sku?.id) === selectedSkuId.value) || null
})

const userMemberLevelId = computed(() => Number(userAuthStore.user?.member_level_id || 0))

const currentMemberDiscountRate = computed(() => {
  if (!userMemberLevelId.value) return 0
  const level = userProfileStore.memberLevels.find((item: any) => Number(item?.id || 0) === userMemberLevelId.value)
  return Number(level?.discount_rate || 0)
})

const ensureMemberLevels = () => {
  void userProfileStore.loadMyProductPrices()
  if (userMemberLevelId.value > 0 && userProfileStore.memberLevels.length === 0) {
    void userProfileStore.loadMemberLevels()
  }
}

const getMemberPriceForSku = (skuId: number, basePrice: any): number | null => {
  const price = resolveMemberPriceAmount(
    props.product, skuId, basePrice, userMemberLevelId.value, currentMemberDiscountRate.value,
    userAuthStore.isAuthenticated ? userProfileStore.myProductPrices : [],
  )
  return price === null ? null : Number(price)
}

const selectedSkuMemberPrice = computed(() => {
  if (!selectedSku.value) return null
  return getMemberPriceForSku(normalizeSkuId(selectedSku.value.id), selectedSku.value.price_amount)
})

const hasMemberPrice = computed(() => {
  if (!selectedSku.value || selectedSkuMemberPrice.value === null) return false
  return selectedSkuMemberPrice.value < Number(selectedSku.value.price_amount || 0)
})

const selectedSkuWholesaleRules = computed(() => {
  if (!props.product || !selectedSku.value) return []
  return getWholesalePrices(
    props.product,
    normalizeSkuId(selectedSku.value.id),
    selectedSku.value.sku_code,
  )
})

const selectedSkuWholesalePrice = computed(() => {
  if (!props.product || !selectedSku.value) return null
  return resolveWholesalePriceAmount(
    props.product,
    selectedSku.value.price_amount,
    quantity.value,
    normalizeSkuId(selectedSku.value.id),
    selectedSku.value.sku_code,
    quantity.value,
  )
})

const hasSelectedSkuWholesalePrice = computed(() => {
  if (!selectedSku.value || !selectedSkuWholesalePrice.value) return false
  const comparisonPrice = hasSkuPromotionPrice(selectedSku.value)
    ? Number(getSkuPromotionPriceAmount(selectedSku.value))
    : Number(selectedSku.value.price_amount || 0)
  return Number(selectedSkuWholesalePrice.value) < comparisonPrice
})

const selectedSkuWholesaleMemberPrice = computed(() => {
  if (!selectedSku.value || !selectedSkuWholesalePrice.value) return null
  return getMemberPriceForSku(normalizeSkuId(selectedSku.value.id), selectedSkuWholesalePrice.value)
})

const selectedSkuWholesaleFinalIsMember = computed(() => hasSelectedSkuWholesalePrice.value && selectedSkuWholesaleMemberPrice.value !== null)

const selectedSkuWholesaleFinalPrice = computed(() => {
  if (!hasSelectedSkuWholesalePrice.value || selectedSkuWholesalePrice.value === null) return null
  return selectedSkuWholesaleMemberPrice.value !== null ? selectedSkuWholesaleMemberPrice.value : selectedSkuWholesalePrice.value
})

const selectedSkuPromotionPrice = computed(() => {
  if (!selectedSku.value || !hasSkuPromotionPrice(selectedSku.value)) return null
  return getSkuPromotionPriceAmount(selectedSku.value)
})

const selectedSkuPromotionMemberPrice = computed(() => {
  if (!selectedSku.value || selectedSkuPromotionPrice.value === null) return null
  return getMemberPriceForSku(normalizeSkuId(selectedSku.value.id), selectedSkuPromotionPrice.value)
})

const selectedSkuPromotionFinalIsMember = computed(() => selectedSkuPromotionMemberPrice.value !== null)

const selectedSkuPromotionFinalPrice = computed(() => {
  if (selectedSkuPromotionPrice.value === null) return null
  return selectedSkuPromotionMemberPrice.value !== null ? selectedSkuPromotionMemberPrice.value : selectedSkuPromotionPrice.value
})

const showSelectedSkuMemberBadge = computed(() => {
  if (!selectedSku.value) return false
  if (hasSelectedSkuWholesalePrice.value) return selectedSkuWholesaleFinalIsMember.value
  if (hasSkuPromotionPrice(selectedSku.value)) return selectedSkuPromotionFinalIsMember.value
  return hasMemberPrice.value
})

const formatWholesaleTier = (tier: any) => t('products.wholesaleTier', {
  count: Number(tier?.min_quantity || 0),
  price: formatPrice(tier?.unit_price, siteCurrency.value),
})

// Stock helpers (same logic as ProductDetail)
const normalizeStockNumber = (value: unknown) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.max(Math.floor(n), 0)
}

const normalizeManualStockTotal = (value: unknown) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  const i = Math.floor(n)
  if (i === -1) return -1
  return Math.max(i, 0)
}

const normalizeOptionalLimitNumber = (value: unknown) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  const i = Math.floor(n)
  if (i <= 0) return null
  return i
}

const effectiveMin = computed(() => {
  const productMin = normalizeOptionalLimitNumber(props.product?.min_purchase_quantity)
  return productMin && productMin > 0 ? productMin : 1
})

const shouldEnforceSkuStock = (sku: any) => {
  if (!sku) return false
  if (sku?.stock_quantity_hidden === true || props.product?.stock_quantity_hidden === true) return false
  if (props.product?.fulfillment_type === 'auto') return true
  if (props.product?.fulfillment_type === 'upstream') return true
  if (props.product?.fulfillment_type !== 'manual') return false
  const total = normalizeManualStockTotal(sku?.manual_stock_total)
  return total !== -1
}

const skuAvailableStock = (sku: any) => {
  if (!sku) return 0
  if (!shouldEnforceSkuStock(sku) && !sku?.stock_quantity_hidden) return null
  return resolveSkuAvailableStock(props.product, sku)
}

const isSkuPurchasable = (sku: any) => {
  const available = skuAvailableStock(sku)
  if (available === null) return true
  return available > 0
}

const syncSelectedSku = () => {
  const rows = activeSkus.value
  if (rows.length === 0) { selectedSkuId.value = 0; return }
  if (rows.length === 1) { selectedSkuId.value = normalizeSkuId(rows[0]?.id); return }
  const firstAvailable = rows.find((sku: any) => isSkuPurchasable(sku))
  if (firstAvailable) { selectedSkuId.value = normalizeSkuId(firstAvailable?.id); return }
  selectedSkuId.value = normalizeSkuId(rows[0]?.id)
}

// Reset state when product changes or drawer opens
watch(() => [props.product, props.visible], () => {
  if (props.visible && props.product) {
    purchaseWarning.value = ''
    quantity.value = effectiveMin.value
    syncSelectedSku()
    ensureMemberLevels()
  }
}, { immediate: true })

const skuDisplayText = (sku: any) => buildSkuDisplayText({
  skuCode: sku?.sku_code,
  specValues: sku?.spec_values,
  fallback: t('productDetail.skuFallback'),
  locale: appStore.locale,
})

const effectiveLimit = computed(() => {
  const sku = selectedSku.value
  const available = skuAvailableStock(sku)
  const productLimit = normalizeOptionalLimitNumber(props.product?.max_purchase_quantity)
  let limit: number | null = productLimit
  if (available !== null) {
    limit = limit === null ? available : Math.min(limit, available)
  }
  return limit
})

const purchaseType = computed(() => props.product?.purchase_type || 'member')
const requiresLogin = computed(() => purchaseType.value === 'member' && !userAuthStore.isAuthenticated)
const requiresSKUSelection = computed(() => activeSkus.value.length > 1 && !selectedSku.value)
const stockBelowMinPurchase = computed(() => {
  const limit = effectiveLimit.value
  if (limit === null) return false
  return limit < effectiveMin.value
})
const canPurchase = computed(() => {
  if (!props.product) return false
  if (activeSkus.value.length === 0) return false
  if (props.product.is_sold_out) return false
  if (requiresSKUSelection.value) return false
  if (props.product.stock_status === 'out_of_stock') return false
  if (selectedSku.value && !isSkuPurchasable(selectedSku.value)) return false
  if (stockBelowMinPurchase.value) return false
  return true
})

const selectedCartQuantity = () => {
  if (!props.product || !selectedSku.value) return 0
  const productId = Number(props.product.id || 0)
  const skuId = normalizeSkuId(selectedSku.value?.id)
  if (productId <= 0 || skuId <= 0) return 0
  const matched = cartStore.items.find((item) => item.productId === productId && normalizeSkuId(item.skuId) === skuId)
  return Number(matched?.quantity || 0)
}

const handleQuantityInput = (event: Event) => {
  const input = event.target as HTMLInputElement
  const parsed = Math.floor(Number(input.value))
  const minimum = effectiveMin.value
  if (!Number.isFinite(parsed) || parsed < minimum) {
    quantity.value = minimum
    input.value = String(minimum)
    return
  }
  const limit = effectiveLimit.value
  if (limit !== null && parsed > limit) {
    quantity.value = limit
    input.value = String(limit)
    return
  }
  quantity.value = parsed
}

const close = () => {
  emit('update:visible', false)
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') close()
}

watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) document.addEventListener('keydown', onKeydown)
    else document.removeEventListener('keydown', onKeydown)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
})

const handleAddToCart = (event: MouseEvent) => {
  if (!props.product || !canPurchase.value) return
  purchaseWarning.value = ''

  const sku = selectedSku.value
  const available = skuAvailableStock(sku)
  const cartQty = selectedCartQuantity()
  const nextQuantity = cartQty + quantity.value
  const productLimit = normalizeOptionalLimitNumber(props.product?.max_purchase_quantity)
  let limit: number | null = productLimit
  if (available !== null) {
    limit = limit === null ? available : Math.min(limit, available)
  }
  if (limit !== null && nextQuantity > limit) {
    if (available !== null && limit === available && (productLimit === null || available <= productLimit)) {
      purchaseWarning.value = available > 0
        ? (cartQty > 0
            ? t('productDetail.addCartStockExceededWithCart', { count: available, cartCount: cartQty })
            : t('productDetail.addCartStockExceeded', { count: available }))
        : t('productDetail.stockUnavailable')
      return
    }
    purchaseWarning.value = cartQty > 0
      ? t('productDetail.addCartLimitExceededWithCart', { count: limit, cartCount: cartQty })
      : t('productDetail.addCartLimitExceeded', { count: limit })
    return
  }

  const images = getProductImages()
  cartStore.addItem({
    productId: props.product.id,
    skuId: normalizeSkuId(sku?.id),
    skuCode: String(sku?.sku_code || ''),
    skuSpecValues: (sku?.spec_values && typeof sku.spec_values === 'object') ? sku.spec_values : undefined,
    skuManualStockTotal: normalizeManualStockTotal(sku?.manual_stock_total),
    skuManualStockLocked: normalizeStockNumber(sku?.manual_stock_locked),
    skuManualStockSold: normalizeStockNumber(sku?.manual_stock_sold),
    skuAutoStockAvailable: normalizeAutoStock(sku?.auto_stock_available),
    skuUpstreamStock: normalizeManualStockTotal(sku?.upstream_stock),
    skuStockStatus: String(sku?.stock_status || ''),
    skuStockDisplayMode: String(sku?.stock_display_mode || props.product?.stock_display_mode || ''),
    skuStockDisplay: String(sku?.stock_display || ''),
    skuStockRangeMin: normalizeStockNumber(sku?.stock_range_min) || undefined,
    skuStockRangeMax: normalizeStockNumber(sku?.stock_range_max) || undefined,
    skuStockQuantityHidden: Boolean(sku?.stock_quantity_hidden || props.product?.stock_quantity_hidden),
    skuStockEnforced: shouldEnforceSkuStock(sku),
    slug: props.product.slug,
    title: props.product.title,
    priceAmount: String(sku?.price_amount || props.product.price_amount || '0.00'),
    wholesalePrices: Array.isArray(props.product.wholesale_prices) ? props.product.wholesale_prices : undefined,
    image: images[0] || '',
    minPurchaseQuantity: normalizeOptionalLimitNumber(props.product.min_purchase_quantity) ?? undefined,
    maxPurchaseQuantity: normalizeOptionalLimitNumber(props.product.max_purchase_quantity) ?? undefined,
    purchaseType: props.product.purchase_type,
    fulfillmentType: props.product.fulfillment_type,
    manualFormSchema: props.product.manual_form_schema || {},
    paymentChannelIds: Array.isArray(props.product.payment_channel_ids) && props.product.payment_channel_ids.length > 0 ? props.product.payment_channel_ids : undefined,
    quantity: 1,
  }, quantity.value)
  const animated = animateCartAdd(event)
  toast.success(t('toast.addedToCart'))
  if (!animated) close()
}

const handleBuyNow = () => {
  purchaseWarning.value = ''
  if (!canPurchase.value) return
  if (!props.product) return

  const sku = selectedSku.value
  const available = skuAvailableStock(sku)
  const productLimit = normalizeOptionalLimitNumber(props.product?.max_purchase_quantity)
  let limit: number | null = productLimit
  if (available !== null) {
    limit = limit === null ? available : Math.min(limit, available)
  }
  if (limit !== null && quantity.value > limit) {
    purchaseWarning.value = available !== null && limit === available && (productLimit === null || available <= productLimit)
      ? (available > 0 ? t('productDetail.addCartStockExceeded', { count: available }) : t('productDetail.stockUnavailable'))
      : t('productDetail.addCartLimitExceeded', { count: limit })
    return
  }

  const images = getProductImages()
  buyNowStore.setItem({
    productId: props.product.id,
    skuId: normalizeSkuId(sku?.id),
    skuCode: String(sku?.sku_code || ''),
    skuSpecValues: (sku?.spec_values && typeof sku.spec_values === 'object') ? sku.spec_values : undefined,
    skuManualStockTotal: normalizeManualStockTotal(sku?.manual_stock_total),
    skuManualStockLocked: normalizeStockNumber(sku?.manual_stock_locked),
    skuManualStockSold: normalizeStockNumber(sku?.manual_stock_sold),
    skuAutoStockAvailable: normalizeAutoStock(sku?.auto_stock_available),
    skuUpstreamStock: normalizeManualStockTotal(sku?.upstream_stock),
    skuStockStatus: String(sku?.stock_status || ''),
    skuStockDisplayMode: String(sku?.stock_display_mode || props.product?.stock_display_mode || ''),
    skuStockDisplay: String(sku?.stock_display || ''),
    skuStockRangeMin: normalizeStockNumber(sku?.stock_range_min) || undefined,
    skuStockRangeMax: normalizeStockNumber(sku?.stock_range_max) || undefined,
    skuStockQuantityHidden: Boolean(sku?.stock_quantity_hidden || props.product?.stock_quantity_hidden),
    skuStockEnforced: shouldEnforceSkuStock(sku),
    slug: props.product.slug,
    title: props.product.title,
    priceAmount: String(sku?.price_amount || props.product.price_amount || '0.00'),
    wholesalePrices: Array.isArray(props.product.wholesale_prices) ? props.product.wholesale_prices : undefined,
    image: images[0] || '',
    minPurchaseQuantity: normalizeOptionalLimitNumber(props.product.min_purchase_quantity) ?? undefined,
    maxPurchaseQuantity: normalizeOptionalLimitNumber(props.product.max_purchase_quantity) ?? undefined,
    purchaseType: props.product.purchase_type,
    fulfillmentType: props.product.fulfillment_type,
    manualFormSchema: props.product.manual_form_schema || {},
    paymentChannelIds: Array.isArray(props.product.payment_channel_ids) && props.product.payment_channel_ids.length > 0 ? props.product.payment_channel_ids : undefined,
    quantity: quantity.value,
  })
  close()
  router.push('/checkout?mode=buynow')
}

const goLogin = () => {
  close()
  router.push(`/auth/login?redirect=${encodeURIComponent(route.fullPath)}`)
}

const goToDetail = () => {
  close()
  router.push(`/products/${props.product?.slug}`)
}

const getProductImages = () => {
  if (!props.product?.images) return []
  let imageArray: string[] = []
  if (Array.isArray(props.product.images)) {
    imageArray = props.product.images
  } else if (props.product.images.images && Array.isArray(props.product.images.images)) {
    imageArray = props.product.images.images
  }
  return imageArray.map((img: string) => getImageUrl(img))
}
</script>

<style scoped>
.quick-buy-panel { box-shadow: 0 24px 80px hsl(var(--foreground) / .12); }
.quick-buy-lines { position: absolute; z-index: -1; pointer-events: none; top: 0; right: -40px; width: 300px; height: 180px; stroke: hsl(var(--foreground) / .075); stroke-width: .8; mask-image: linear-gradient(135deg, transparent 5%, black 65%); }
.quick-buy-lines g { transform-origin: center; animation: quick-buy-current 14s ease-in-out infinite alternate; }
.quick-buy-lines g + g { opacity: .5; animation-duration: 19s; animation-direction: alternate-reverse; }
@keyframes quick-buy-current { from { transform: translate3d(-8px, -5px, 0) rotate(-3deg); } to { transform: translate3d(12px, 7px, 0) rotate(3deg); } }
.quick-buy-header { padding-bottom: .5rem; }
.quick-buy-close :deep(svg) { width: 16px; height: 16px; }
.quick-buy-image { box-shadow: 0 3px 12px hsl(var(--foreground) / .04); }
.quick-buy-price > span:first-child { font-size: 1.375rem; line-height: 1.25; letter-spacing: -.035em; }
.quick-buy-description { line-height: 1.75; }
.quick-buy-quantity { padding-top: .25rem; }
.quantity-stepper { gap: 2px; border-radius: 10px; background: hsl(var(--secondary) / .5); padding: 2px; }
.quantity-step { position: relative; isolation: isolate; width: 32px; height: 32px; border-radius: 8px; transition: color 180ms ease; }
.quantity-step::before { content: ''; position: absolute; inset: 2px; z-index: -1; border-radius: 6px; background: hsl(var(--card)); box-shadow: 0 1px 3px hsl(var(--foreground) / .06); transition: background-color 180ms ease, transform 180ms ease; }
.quantity-step:not(:disabled):hover { color: hsl(var(--foreground)); }
.quantity-step:not(:disabled):active::before { transform: scale(.92); }
.quantity-step:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 1px; }
.quantity-input { width: 36px; height: 32px; border-radius: 6px; }
.quick-buy-actions { padding-top: .75rem; padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
.quick-buy-actions :deep(button) { border-radius: 10px; min-width: 0; height: 36px; padding: .5rem .75rem; box-shadow: none; }
.quick-buy-action-group { position: relative; isolation: isolate; border: 1px solid hsl(var(--foreground) / .15); border-radius: 10px; background: hsl(var(--secondary) / .6); }
.quick-buy-action-group::before { content: ''; position: absolute; inset: 0 0 0 44%; z-index: -1; background: hsl(var(--primary)); clip-path: polygon(10px 0, 100% 0, 100% 100%, 0 100%); border-radius: 0 9px 9px 0; }
.quick-buy-action-group :deep(button) { background: transparent; border: 0; border-radius: 9px; }
.quick-buy-action-group :deep(.quick-buy-cart) { color: hsl(var(--foreground)); }
.quick-buy-action-group :deep(.quick-buy-now) { color: hsl(var(--primary-foreground)); padding-left: 1rem; }
.quick-buy-action-group :deep(button:not(:disabled):hover) { background: hsl(var(--foreground) / .05); }
.quick-buy-action-group :deep(button:focus-visible) { outline: 2px solid hsl(var(--ring)); outline-offset: 3px; }
.quick-buy-actions :deep(button svg) { width: 14px; height: 14px; }
@media (max-width: 767px) {
  .quick-buy-lines { width: 250px; right: -55px; }
  .quantity-step { width: 44px; height: 44px; }
  .quantity-step::before { inset: 8px; }
  .quantity-input { width: 32px; height: 44px; }
  .quantity-stepper { background: transparent; gap: 0; padding: 0; }
  .quick-buy-actions :deep(button) { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .quick-buy-enter-active, .quick-buy-leave-active { transition: none !important; }
  .quick-buy-lines g { animation: none; }
  .quantity-step, .quantity-step::before { transition: none; }
}
/* Mobile: slide up from bottom */
.quick-buy-enter-active {
  transition: transform 280ms cubic-bezier(0.32, 0.72, 0, 1), opacity 280ms ease-out;
}
.quick-buy-leave-active {
  transition: transform 200ms ease-in, opacity 200ms ease-in;
}
.quick-buy-enter-from {
  transform: translateY(100%);
  opacity: 1;
}
.quick-buy-enter-to {
  transform: translateY(0);
  opacity: 1;
}
.quick-buy-leave-from {
  transform: translateY(0);
  opacity: 1;
}
.quick-buy-leave-to {
  transform: translateY(100%);
  opacity: 1;
}

/* Desktop: centered scale + fade */
@media (min-width: 768px) {
  .quick-buy-enter-active {
    transition: transform 200ms ease-out, opacity 200ms ease-out;
  }
  .quick-buy-leave-active {
    transition: transform 150ms ease-in, opacity 150ms ease-in;
  }
  .quick-buy-enter-from {
    transform: scale(0.96);
    opacity: 0;
  }
  .quick-buy-enter-to {
    transform: scale(1);
    opacity: 1;
  }
  .quick-buy-leave-from {
    transform: scale(1);
    opacity: 1;
  }
  .quick-buy-leave-to {
    transform: scale(0.96);
    opacity: 0;
  }
}
</style>
