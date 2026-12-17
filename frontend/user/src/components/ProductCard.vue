<template>
  <!-- row：列表模式的表格行。列宽与 ProductCatalog 里的表头保持一致（见 rowColsClass） -->
  <article
    v-if="row"
    class="prow group relative cursor-pointer items-center gap-x-4 rounded-2xl bg-secondary/60 p-2 md:pr-3 focus-visible:outline-2 focus-visible:outline-primary max-md:flex max-md:gap-3 md:px-3"
    :class="[rowColsClass, soldOut && 'opacity-55', statusBadges && 'catalog-badges']"
    :style="{ '--h': hue }"
    role="link"
    tabindex="0"
    @click="$emit('click', product.slug)"
    @keydown.enter="$emit('click', product.slug)"
  >
    <div class="flex min-w-0 items-center gap-3 max-md:flex-1">
      <div
        class="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl md:h-16 md:w-16"
        :class="[hasImage ? 'bg-muted' : 'bg-[hsl(var(--h)_62%_94%)] dark:bg-[hsl(var(--h)_32%_17%)]', soldOut && 'grayscale']"
      >
        <template v-if="hasImage">
          <img :src="displayImageSrc" alt="" aria-hidden="true" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full scale-150 object-cover opacity-60 blur-lg saturate-150" />
          <img :src="displayImageSrc" :alt="title" loading="lazy" decoding="async" width="40" height="40" class="pcard-tile relative h-9 w-9 rounded-lg object-cover md:h-10 md:w-10" @error="handleImageError" />
        </template>
        <span v-else aria-hidden="true" class="text-xl font-extrabold text-[hsl(var(--h)_55%_38%)] dark:text-[hsl(var(--h)_55%_76%)]">{{ monogram }}</span>
      </div>
      <div class="min-w-0">
        <h3 class="flex items-center gap-2 text-sm font-semibold leading-snug md:text-[15px]">
          <OverflowTooltip v-if="statusBadges" :text="title" class="min-w-0 line-clamp-2 md:line-clamp-1" />
          <span v-else class="line-clamp-2 md:line-clamp-1">{{ title }}</span>
          <span v-if="flag" class="pcard-flag shrink-0 max-md:hidden" :class="flag.class">{{ flag.label }}</span>
        </h3>
        <!-- 小屏没有独立的列，交付方式和库存并到标题下面 -->
        <p v-if="description" class="mt-0.5 text-[13px] text-muted-foreground max-md:hidden">
          <OverflowTooltip v-if="statusBadges" :text="description" class="block truncate" />
          <span v-else class="block truncate">{{ description }}</span>
        </p>
        <p v-if="!statusBadges" class="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground empty:hidden">
          <span class="fulfillment-badge inline-flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap md:hidden" :class="product.fulfillment_type === 'auto' ? 'is-auto' : 'is-manual'">
            <Zap v-if="product.fulfillment_type === 'auto'" class="h-3 w-3 shrink-0 fill-current text-info" aria-hidden="true" />
            <Clock v-else class="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            {{ getFulfillmentTypeLabel(product.fulfillment_type) }}
          </span>
          <span class="stock-badge shrink-0 md:hidden" :class="[stock.text, `stock-${product.stock_status}`]">{{ getStockStatusLabel(product) }}</span>
          <span v-for="(tag, tagIndex) in (product.tags ?? []).slice(0, maxTags)" :key="tagIndex" class="truncate rounded bg-card px-1.5 leading-5 max-md:hidden">
            {{ tag }}
          </span>
        </p>
      </div>
    </div>

    <div v-if="statusBadges" class="product-status-strip">
      <span class="product-status" :class="product.fulfillment_type === 'auto' ? 'status-info' : 'status-warning'"><component :is="product.fulfillment_type === 'auto' ? Zap : Clock" aria-hidden="true" />{{ getFulfillmentTypeLabel(product.fulfillment_type) }}</span>
      <span class="product-status" :class="soldOut ? 'status-muted' : product.stock_status === 'low_stock' ? 'status-warning' : 'status-success'"><component :is="soldOut ? PackageX : product.stock_status === 'low_stock' ? PackageMinus : PackageCheck" aria-hidden="true" />{{ getStockStatusLabel(product) }}</span>
      <span class="product-status status-access"><component :is="product.purchase_type === 'guest' ? UserRoundCheck : LockKeyhole" aria-hidden="true" />{{ getPurchaseTypeLabel(product.purchase_type) }}</span>
    </div>
    <span v-if="!statusBadges" class="max-md:hidden">
      <span
        class="fulfillment-badge inline-flex h-6 items-center gap-1 rounded-full bg-card px-2.5 text-xs font-medium text-foreground"
        :class="product.fulfillment_type === 'auto' ? 'is-auto' : 'is-manual'"
      >
        <Zap v-if="product.fulfillment_type === 'auto'" class="h-3 w-3 shrink-0 fill-current text-info" aria-hidden="true" />
        <Clock v-else class="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
        {{ getFulfillmentTypeLabel(product.fulfillment_type) }}
      </span>
    </span>

    <span v-if="!statusBadges" class="stock-badge flex min-w-0 items-center gap-1.5 text-[13px] max-md:hidden" :class="[stock.text, `stock-${product.stock_status}`]">
      <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="stock.dot" aria-hidden="true"></span>
      <span class="truncate">{{ getStockStatusLabel(product) }}</span>
    </span>

    <div class="product-row-price flex shrink-0 flex-col items-end tabular-nums">
      <span v-if="price.discounted" class="theme-price-original text-[11px] leading-tight"
        :aria-label="t('products.originalPriceAria', { price: formatPrice(product.price_amount, siteCurrency) })">
        {{ formatPrice(product.price_amount, siteCurrency) }}
      </span>
      <span class="product-price-display flex items-baseline gap-1 whitespace-nowrap" :class="price.class" :aria-label="price.aria">
        <b class="text-[19px] font-bold leading-tight tracking-tight">{{ formatPrice(price.amount, '') }}</b>
        <span v-if="siteCurrency" class="product-currency text-[11px] font-semibold text-muted-foreground">{{ siteCurrency }}</span>
      </span>
    </div>

    <button
      type="button"
      class="prow-buy inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground text-[13px] font-semibold text-background disabled:pointer-events-none disabled:bg-secondary disabled:text-muted-foreground max-md:w-9"
      :aria-label="t('products.quickBuyAria')"
      :disabled="soldOut"
      @click.stop="pulseCartIcon($event); $emit('quickBuy', product)"
      @keydown.enter.stop
    >
      <ShoppingCart v-if="!soldOut" class="h-4 w-4 md:h-3.5 md:w-3.5" />
      <span class="max-md:hidden">{{ soldOut ? t('quickBuy.soldOut') : t('products.quickBuy') }}</span>
    </button>
  </article>

  <!-- 无边框卡片：浅色托盘上浮着一块封面。lead 为分类首位的大卡 -->
  <article
    v-else
    class="pcard theme-float group relative flex h-full cursor-pointer flex-col rounded-[22px] bg-card p-1.5 text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    :class="[lead && 'col-span-2 max-md:flex-row md:row-span-2 md:p-2', soldOut && 'opacity-60']"
    :style="{ '--h': hue }"
    role="link"
    tabindex="0"
    @click="$emit('click', product.slug)"
    @keydown.enter="$emit('click', product.slug)"
  >
    <div
      class="relative grid shrink-0 place-items-center overflow-hidden rounded-2xl"
      :class="[
        lead ? 'max-md:aspect-square max-md:w-[42%] md:min-h-32 md:flex-1' : 'aspect-[16/10]',
        hasImage ? 'bg-muted' : 'bg-[hsl(var(--h)_62%_94%)] dark:bg-[hsl(var(--h)_32%_17%)]',
        soldOut && 'grayscale',
      ]"
    >
      <template v-if="hasImage">
        <!-- 同一张图放大模糊，给托盘染上商品自己的色调 -->
        <img :src="displayImageSrc" alt="" aria-hidden="true" loading="lazy" decoding="async"
          class="absolute inset-0 h-full w-full scale-150 object-cover opacity-50 blur-2xl saturate-150" />
        <!-- 绝对定位：不让图片的原始尺寸撑高卡片 -->
        <div class="absolute inset-0 flex items-center justify-center">
          <img :src="displayImageSrc" :alt="title" loading="lazy" decoding="async"
            class="pcard-tile h-[62%] w-auto max-w-[80%] rounded-xl object-cover"
            :class="lead && 'md:h-[56%] md:rounded-2xl'"
            @error="handleImageError" />
        </div>
      </template>
      <span v-else role="img" :aria-label="title"
        class="font-extrabold tracking-tighter text-[hsl(var(--h)_55%_38%)] dark:text-[hsl(var(--h)_55%_76%)]"
        :class="lead ? 'text-6xl md:text-8xl' : 'text-[44px]'">
        {{ monogram }}
      </span>

      <span v-if="flag" class="pcard-flag absolute left-2 top-2" :class="flag.class">{{ flag.label }}</span>
    </div>

    <div class="flex min-w-0 flex-1 flex-col px-2.5 pb-2 pt-3" :class="lead && 'md:flex-none md:px-3.5 md:pb-3 md:pt-4'">
      <h3 class="line-clamp-2 text-sm font-semibold leading-snug" :class="lead && 'max-md:text-base md:line-clamp-1 md:text-xl md:tracking-tight'">
        {{ title }}
      </h3>
      <p v-if="lead && description" class="mt-1 hidden truncate text-[13px] text-muted-foreground md:block">
        {{ description }}
      </p>
      <div class="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted-foreground">
        <span class="inline-flex min-w-0 items-center gap-1">
          <Zap v-if="product.fulfillment_type === 'auto'" class="h-3 w-3 shrink-0 fill-current text-info" aria-hidden="true" />
          <Clock v-else class="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
          <span class="shrink-0">{{ getFulfillmentTypeLabel(product.fulfillment_type) }}</span>
          <span v-for="(tag, tagIndex) in (product.tags ?? []).slice(0, maxTags)" :key="tagIndex"
            class="min-w-0 truncate rounded bg-secondary px-1.5 leading-5">
            {{ tag }}
          </span>
        </span>
        <span v-if="product.stock_status === 'low_stock'" class="shrink-0 font-medium text-warning">
          {{ getStockStatusLabel(product) }}
        </span>
      </div>

      <div class="mt-auto flex items-end justify-between gap-2 pt-3">
        <div class="flex min-w-0 flex-col tabular-nums">
          <span v-if="price.discounted" class="theme-price-original truncate text-[11px] leading-tight"
            :aria-label="t('products.originalPriceAria', { price: formatPrice(product.price_amount, siteCurrency) })">
            {{ formatPrice(product.price_amount, siteCurrency) }}
          </span>
          <span class="flex items-baseline gap-1 whitespace-nowrap" :class="price.class" :aria-label="price.aria">
            <b class="text-[19px] font-bold leading-tight tracking-tight" :class="lead && 'md:text-[28px]'">{{ formatPrice(price.amount, '') }}</b>
            <span v-if="siteCurrency" class="text-[11px] font-semibold text-muted-foreground" :class="lead && 'md:text-[13px]'">{{ siteCurrency }}</span>
          </span>
        </div>
        <button
          v-if="lead"
          type="button"
          class="h-8 shrink-0 whitespace-nowrap rounded-full bg-foreground px-3 text-[13px] font-semibold text-background transition-opacity hover:opacity-85 disabled:opacity-40 md:h-10 md:px-5 md:text-sm"
          :disabled="soldOut"
          @click.stop="pulseCartIcon($event); $emit('quickBuy', product)"
          @keydown.enter.stop
        >
          {{ t('quickBuy.buyNow') }}
        </button>
        <button
          v-else
          type="button"
          class="pcard-cart grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-foreground hover:text-background disabled:pointer-events-none"
          :aria-label="t('products.quickBuyAria')"
          :disabled="soldOut"
          @click.stop="pulseCartIcon($event); $emit('quickBuy', product)"
          @keydown.enter.stop
        >
          <ShoppingCart class="h-4 w-4" />
        </button>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
/** 列表模式的列：商品 | 交付方式 | 库存 | 价格 | 购买。表头和每一行共用，才能对齐 */
export const rowColsClass = 'md:grid md:grid-cols-[minmax(0,1fr)_6.5rem_8.5rem_8rem_5.25rem]'
</script>

<script setup lang="ts">
import { pulseCartIcon } from '../utils/cartAnimation'
import { useI18n } from 'vue-i18n'
import OverflowTooltip from './OverflowTooltip.vue'
import { computed, ref, watch } from 'vue'
import { Clock, ShoppingCart, Zap, PackageCheck, PackageMinus, PackageX, UserRoundCheck, LockKeyhole } from 'lucide-vue-next'
import { getFirstImageUrl, getImageUrl, placeholderHue } from '../utils/image'
import { useLocalized, useProductLabels } from '../composables/useProduct'

const props = withDefaults(defineProps<{
  product: any
  maxTags?: number
  /** 分类首位的大卡：占 2 列 2 行，带描述和购买按钮 */
  lead?: boolean
  /** 列表模式的表格行，需放在使用 rowColsClass 表头的容器里 */
  row?: boolean
  statusBadges?: boolean
}>(), {
  maxTags: 2,
  lead: false,
  row: false,
})

defineEmits<{
  click: [slug: string]
  quickBuy: [product: any]
}>()

const { t } = useI18n()
const { getLocalizedText, siteCurrency, formatPrice } = useLocalized()
const { getFulfillmentTypeLabel, getStockStatusLabel, getPurchaseTypeLabel, isSoldOut, hasPromotionPrice, getPromotionPriceAmount, hasPromotionRules, hasWholesalePrices, getCardExclusivePrice } = useProductLabels()
const exclusivePrice = computed(() => getCardExclusivePrice(props.product))

const title = computed(() => getLocalizedText(props.product.title))
const soldOut = computed(() => isSoldOut(props.product))
const description = computed(() => getLocalizedText(props.product.description))

const price = computed(() => {
  const p = props.product
  if (exclusivePrice.value !== null) {
    return { amount: exclusivePrice.value, discounted: true, class: 'text-amber-600 dark:text-amber-300', aria: undefined }
  }
  if (hasPromotionPrice(p)) {
    const amount = getPromotionPriceAmount(p)
    return { amount, discounted: true, class: 'theme-price-promotion', aria: t('products.promotionPriceAria', { price: formatPrice(amount, siteCurrency.value) }) }
  }
  return { amount: p.price_amount, discounted: false, class: soldOut.value ? 'text-muted-foreground' : '', aria: t('products.priceAria', { price: formatPrice(p.price_amount, siteCurrency.value) }) }
})

// 封面左上角只放一个最重要的优惠标记
const deal = computed(() => {
  const p = props.product
  if (exclusivePrice.value !== null) return { label: t('products.memberPriceTag'), class: 'bg-amber-400 text-black' }
  if (hasPromotionPrice(p)) return { label: t('products.promotionTag'), class: 'bg-danger text-white' }
  if (hasWholesalePrices(p)) return { label: t('products.wholesaleTag'), class: 'bg-success text-white dark:bg-emerald-950 dark:text-emerald-200' }
  if (hasPromotionRules(p)) return { label: t('products.promotionBadge'), class: 'bg-warm text-white dark:bg-amber-900 dark:text-amber-200' }
  return null
})

const flag = computed(() => soldOut.value
  ? { label: t('products.stockStatus.outOfStock'), class: 'bg-foreground text-background' }
  : deal.value)

const stock = computed(() => ({
  low_stock: { text: 'font-medium text-warning', dot: 'bg-warning' },
  out_of_stock: { text: 'text-muted-foreground', dot: 'bg-muted-foreground/50' },
} as Record<string, { text: string; dot: string }>)[props.product?.stock_status] ?? { text: 'text-muted-foreground', dot: 'bg-success' })

// 无图时用标题首字，托盘和字的色相由商品 id 派生
const monogram = computed(() => Array.from(title.value.trim())[0] ?? '')
const hue = computed(() => placeholderHue(props.product?.id))

const imageErrored = ref(false)
const attemptIdx = ref(0)

const imageCandidates = computed<string[]>(() => {
  const arr: string[] = []
  const primary = getFirstImageUrl(props.product?.images)
  if (primary) arr.push(primary)
  const categoryIcon = props.product?.category?.icon
  if (categoryIcon) {
    const resolved = getImageUrl(categoryIcon)
    if (resolved && resolved !== primary) arr.push(resolved)
  }
  return arr
})

const displayImageSrc = computed(() => imageCandidates.value[attemptIdx.value] ?? '')
const hasImage = computed(() => Boolean(displayImageSrc.value) && !imageErrored.value)

watch(imageCandidates, () => {
  attemptIdx.value = 0
  imageErrored.value = false
}, { deep: true })

const handleImageError = () => {
  if (attemptIdx.value < imageCandidates.value.length - 1) {
    attemptIdx.value++
  } else {
    imageErrored.value = true
  }
}
</script>

<style scoped>
.catalog-badges .product-row-price { gap: 2px; }
.catalog-badges .product-price-display { gap: 5px; }
.catalog-badges .product-price-display b {
  font-variant-numeric: tabular-nums lining-nums;
  font-size: 21px;
  font-weight: 750;
  letter-spacing: -.035em;
  line-height: 1.15;
}
.catalog-badges .product-currency {
  display: inline-flex;
  align-items: center;
  padding: 2px 4px;
  border-radius: 4px;
  background: var(--ui-bg-muted);
  color: var(--ui-text-secondary);
  font-size: 9px;
  line-height: 12px;
  letter-spacing: .04em;
}
.catalog-badges .theme-price-promotion .product-currency {
  color: inherit;
  background: color-mix(in srgb, currentColor 9%, transparent);
}
.catalog-badges .theme-price-original { font-size: 10px; }
@media (max-width: 767px) {
  .catalog-badges .product-price-display b { font-size: 19px; }
  .catalog-badges .product-currency { padding: 0 4px; font-size: 8px; line-height: 12px; }
}
.product-status-strip { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.product-status { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; padding: 3px 6px; border-radius: 6px; font-size: 11px; line-height: 16px; font-weight: 500; }
.product-status svg { width: 12px; height: 12px; flex-shrink: 0; stroke-width: 1.8; }
.status-info { color: var(--ui-info); background: var(--ui-info-soft); }
.status-warning { color: var(--ui-warning); background: var(--ui-warning-soft); }
.status-success { color: var(--ui-success); background: var(--ui-success-soft); }
.status-muted, .status-access { color: var(--ui-text-secondary); background: var(--ui-bg-muted); }
@media (min-width: 768px) {
  .catalog-badges { grid-template-columns: minmax(0, 1fr) minmax(0, 18rem) 8rem 5.25rem; }
}
@media (max-width: 767px) {
  .catalog-badges { display: grid; grid-template-columns: minmax(0, 1fr) auto 32px; grid-template-rows: 40px 22px; column-gap: 8px; row-gap: 2px; }
  .catalog-badges > div:first-child { grid-column: 1; grid-row: 1; }
  .catalog-badges .product-row-price { grid-column: 2; grid-row: 1; }
  .catalog-badges > .prow-buy { grid-column: 3; grid-row: 1; }
  .catalog-badges .product-status-strip { grid-column: 1 / -1; grid-row: 2; flex-wrap: nowrap; gap: 5px; min-width: 0; }
  .product-status { font-size: 10px; padding: 2px 5px; gap: 3px; }
}
.catalog-badges .fulfillment-badge, .catalog-badges .stock-badge {
  width: fit-content;
  max-width: 100%;
  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
}
.catalog-badges .is-auto { color: var(--ui-info); background: var(--ui-info-soft); }
.catalog-badges .is-manual { color: var(--ui-warning); background: var(--ui-warning-soft); }
.catalog-badges .fulfillment-badge :deep(svg) { color: inherit; }
.catalog-badges .stock-badge { color: var(--ui-success); background: var(--ui-success-soft); }
.catalog-badges .stock-low_stock { color: var(--ui-warning); background: var(--ui-warning-soft); }
.catalog-badges .stock-out_of_stock { color: var(--ui-text-muted); background: var(--ui-bg-muted); }
.catalog-badges .prow-buy {
  height: 30px;
  padding-inline: 10px;
  gap: 4px;
  font-size: 12px;
  justify-self: end;
}
.catalog-badges .prow-buy:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: 3px; }
@media (max-width: 767px) {
  .catalog-badges .prow-buy { position: relative; width: 32px; height: 32px; padding: 0; }
  .catalog-badges .prow-buy::after { content: ''; position: absolute; inset: -6px; }
  .catalog-badges { gap: 8px; }
  .catalog-badges > div:first-child { gap: 8px; }
  .catalog-badges > div:first-child > div:first-child { width: 40px; height: 40px; }
  .catalog-badges .fulfillment-badge, .catalog-badges .stock-badge { flex-shrink: 0; padding: 1px 4px; font-size: 10px; }
  .catalog-badges .fulfillment-badge :deep(svg) { display: none; }
  .catalog-badges .product-row-price > span { flex-direction: column; align-items: flex-end; gap: 0; }
}
.pcard {
  transition: transform 250ms var(--ui-ease-out), box-shadow 250ms;
}

.pcard-tile {
  box-shadow: 0 10px 20px -10px rgba(0, 0, 0, 0.4);
  transition: transform 350ms var(--ui-ease-out);
}

@media (hover: hover) {
  .pcard:hover {
    transform: translateY(-3px);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05), 0 24px 44px -18px rgba(0, 0, 0, 0.26);
  }
  .dark .pcard:hover {
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 24px 44px -18px rgba(0, 0, 0, 0.8);
  }
  .pcard:hover .pcard-tile {
    transform: scale(1.06) rotate(-2deg);
  }
  .pcard:hover .pcard-cart:not(:disabled) {
    background: var(--ui-text-primary);
    color: var(--ui-bg-page);
  }
}

.prow {
  transition: background-color 200ms, box-shadow 200ms, transform 200ms var(--ui-ease-out);
}
@media (hover: hover) {
  .prow:hover {
    background: var(--color-card);
    transform: translateY(-1px);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 14px 28px -16px rgba(0, 0, 0, 0.22);
  }
  .dark .prow:hover {
    background: var(--color-secondary);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12);
  }
}
.prow-buy {
  transition: transform 200ms var(--ui-ease-out);
}
@media (hover: hover) {
  .prow:hover .prow-buy:not(:disabled) {
    transform: scale(1.06);
  }
  .prow:hover .pcard-tile {
    transform: scale(1.1) rotate(-3deg);
  }
}

.pcard-flag {
  border-radius: 999px;
  padding: 0 0.5rem;
  font-size: 11px;
  font-weight: 700;
  line-height: 22px;
}

@media (prefers-reduced-motion: reduce) {
  .pcard,
  .pcard-tile {
    transition: none;
  }
}
</style>
