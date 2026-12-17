<template>
  <div class="min-h-screen bg-background pb-16 pt-24 text-foreground">
    <div class="container mx-auto max-w-6xl px-4">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 class="flex items-center gap-3 text-[28px] font-bold tracking-tight">
            {{ t('cart.title') }}
            <span v-if="totalItems" class="rounded-md bg-secondary px-2.5 py-0.5 text-sm font-semibold tabular-nums text-muted-foreground">{{ totalItems }}</span>
          </h1>
          <p class="mt-1 text-sm text-muted-foreground">{{ t('cart.subtitle') }}</p>
        </div>
        <CheckoutSteps plain current-step="cart" class="w-full sm:w-[26rem]" />
      </div>

      <!-- Empty State -->
      <EmptyState
        v-if="cartItems.length === 0 && leavingKeys.size === 0"
        icon="cart"
        :title="t('cart.empty')"
        :action-label="t('cart.emptyAction')"
        action-to="/products"
      />

      <div v-show="cartItems.length > 0 || leavingKeys.size > 0" class="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
        <TransitionGroup name="cart-card" tag="div" class="cart-list relative flex min-w-0 flex-col gap-3 lg:col-span-8" @before-leave="prepareLeave" @after-leave="finishLeave" @leave-cancelled="finishLeave">
          <article
            v-for="item in cartItems"
            :key="cartItemKey(item)"
            :data-cart-key="cartItemKey(item)"
            class="cart-product rounded-xl border border-border/70 bg-card p-4"
            :style="{ '--cart-accent': imageAccents[cartItemImage(item)] }"
          >
            <router-link :to="`/products/${item.slug}`" class="cart-image flex items-center justify-center overflow-hidden rounded-lg bg-secondary" tabindex="-1" aria-hidden="true" @load.capture="readImageAccent">
              <SmartImage :src="cartItemImage(item)" alt="" class="h-full w-full" img-class="h-full w-full object-contain p-1.5" />
            </router-link>
            <div class="cart-info min-w-0">
                  <router-link :to="`/products/${item.slug}`" class="line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-foreground/70">
                    {{ getLocalizedText(item.title) }}
                  </router-link>
                  <p v-if="itemSkuDisplay(item)" class="mt-1 truncate text-[13px] text-muted-foreground">{{ itemSkuDisplay(item) }}</p>
                  <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <Badge :variant="item.fulfillmentType === 'auto' ? 'info' : 'neutral'" size="xs">
                      <Zap v-if="item.fulfillmentType === 'auto'" class="h-3 w-3 shrink-0" aria-hidden="true" />
                      <Clock v-else class="h-3 w-3 shrink-0" aria-hidden="true" />
                      {{ item.fulfillmentType === 'auto' ? t('products.fulfillmentType.auto') : t('products.fulfillmentType.manual') }}
                    </Badge>
                    <Badge :variant="item.purchaseType === 'guest' ? 'warning' : 'success'" size="xs">
                      <UserPlus v-if="item.purchaseType === 'guest'" class="h-3 w-3" aria-hidden="true" />
                      <Lock v-else class="h-3 w-3" aria-hidden="true" />
                      {{ item.purchaseType === 'guest' ? t('productPurchase.guest') : t('productPurchase.member') }}
                    </Badge>
                    <span v-if="itemStockHint(item)">{{ itemStockHint(item) }}</span>
                  </div>
            </div>
                <button
                  type="button"
                  class="cart-remove flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"
                  :aria-label="t('cart.remove')"
                  :title="t('cart.remove')"
                  @click="removeItem(item)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
            <div class="cart-item-footer">
                <div class="cart-quantity grid grid-cols-[32px_40px_32px] overflow-hidden rounded-lg border border-border/70 bg-secondary/40">
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:opacity-30"
                    :aria-label="t('checkout.quantityLabel') + ' −'"
                    :disabled="item.quantity <= itemPurchaseMin(item)"
                    @click="updateQty(item, item.quantity - 1)"
                  >
                    <Minus class="h-4 w-4" :stroke-width="2.5" />
                  </button>
                  <input
                    type="number"
                    :id="`cart-qty-${cartItemKey(item)}`"
                    :name="`cart-qty-${cartItemKey(item)}`"
                    :aria-label="t('checkout.quantityLabel')"
                    :value="item.quantity"
                    @change="handleQtyChange(item, $event)"
                    :min="itemPurchaseMin(item)"
                    :max="itemMaxQuantity(item)"
                    class="cart-qty-input h-8 w-full min-w-0 rounded-none border-x border-border/60 bg-card p-0 text-center text-sm font-semibold tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                  />
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:opacity-30"
                    :aria-label="t('checkout.quantityLabel') + ' +'"
                    :disabled="item.quantity >= itemMaxQuantity(item)"
                    @click="updateQty(item, item.quantity + 1)"
                  >
                    <Plus class="h-4 w-4" :stroke-width="2.5" />
                  </button>
                </div>
              <div class="cart-price min-w-0 text-right">
                <p class="text-[18px] font-bold leading-tight tracking-tight tabular-nums">{{ itemSubtotal(item) }}</p>
                <p class="mt-1 text-[11px] leading-4 tabular-nums text-muted-foreground">{{ formatPrice(item.priceAmount, totalCurrency) }} × {{ item.quantity }}</p>
              </div>
            </div>
            <p v-if="quantityWarning(item)" class="cart-warning rounded-lg bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
              {{ quantityWarning(item) }}
            </p>
          </article>
        </TransitionGroup>

        <aside v-show="cartItems.length" class="h-fit rounded-xl border border-border/70 bg-card p-5 lg:sticky lg:top-24 lg:col-span-4">
          <h2 class="text-[17px] font-bold">{{ t('cart.summaryTitle') }}</h2>
          <div class="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>{{ t('cart.itemsCount') }}</span>
            <span class="font-semibold tabular-nums text-foreground">{{ totalItems }}</span>
          </div>
          <div class="mt-4 flex items-baseline justify-between border-t pt-4">
            <span class="text-sm text-muted-foreground">{{ t('cart.totalLabel') }}</span>
            <span class="text-[32px] font-bold leading-none tracking-tight tabular-nums">
              {{ formatPrice(totalAmount, '') }}<span class="ml-1.5 text-sm font-medium text-muted-foreground">{{ totalCurrency }}</span>
            </span>
          </div>

          <div class="mt-6 space-y-2">
            <Button as-child class="h-11 w-full rounded-lg bg-foreground font-semibold text-background hover:bg-foreground/85">
              <router-link to="/checkout">{{ t('cart.checkout') }}</router-link>
            </Button>
            <Button as-child variant="secondary" class="h-11 w-full rounded-lg font-semibold">
              <router-link to="/products">{{ t('cart.emptyAction') }}</router-link>
            </Button>
          </div>
          <p class="mt-4 text-xs leading-relaxed text-muted-foreground">{{ t('cart.disclaimer') }}</p>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CartItem } from '../../stores/cart'
import { Badge } from '@/components/ui/badge'
import { useI18n } from 'vue-i18n'
import { Clock, Lock, Minus, Plus, Trash2, UserPlus, Zap } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import EmptyState from '../../components/EmptyState.vue'
import SmartImage from '../../components/SmartImage.vue'
import CheckoutSteps from '../../components/checkout/CheckoutSteps.vue'
import { useCart } from '../../composables/useCart'

const { t } = useI18n()

const {
  getLocalizedText, formatPrice, totalCurrency,
  cartItems, totalItems, totalAmount,
  cartItemKey, cartItemImage, itemSkuDisplay, itemSubtotal, itemStockHint, quantityWarning,
  itemPurchaseMin, itemMaxQuantity,
  removeWithUndo, updateQty, handleQtyChange,
} = useCart()

// custom: 忽略黑白背景，采样商品图的彩色区域，同一图片仅计算一次。
const imageAccents = ref<Record<string, string>>({})
const sampledImages = new Set<string>()
const readImageAccent = (event: Event) => {
  const image = event.target
  if (!(image instanceof HTMLImageElement) || !image.naturalWidth) return
  const source = image.getAttribute('src') || ''
  if (sampledImages.has(source)) return
  sampledImages.add(source)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 24
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return
  context.drawImage(image, 0, 0, 24, 24)
  let pixels: Uint8ClampedArray
  try {
    pixels = context.getImageData(0, 0, 24, 24).data
  } catch (error) {
    // 外站图片未允许 CORS 时无法读取像素，沿用主题边框。
    if (error instanceof DOMException && error.name === 'SecurityError') return
    throw error
  }
  const buckets = new Map<string, { weight: number; red: number; green: number; blue: number }>()
  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i]!, green = pixels[i + 1]!, blue = pixels[i + 2]!
    const chroma = Math.max(red, green, blue) - Math.min(red, green, blue)
    if (pixels[i + 3]! < 128 || chroma < 40) continue
    const key = `${red >> 6},${green >> 6},${blue >> 6}`
    const bucket = buckets.get(key) || { weight: 0, red: 0, green: 0, blue: 0 }
    bucket.weight += chroma
    bucket.red += red * chroma
    bucket.green += green * chroma
    bucket.blue += blue * chroma
    buckets.set(key, bucket)
  }
  const dominant = [...buckets.values()].sort((a, b) => b.weight - a.weight)[0]
  if (!dominant) return
  const { weight, red, green, blue } = dominant
  imageAccents.value[source] = `rgb(${Math.round(red / weight)} ${Math.round(green / weight)} ${Math.round(blue / weight)})`
}

// custom: 数据立即删除，离场节点单独保留，支持撤销及最后一项的完整动画。
const leavingKeys = ref(new Set<string>())
const removeItem = (item: CartItem) => {
  leavingKeys.value.add(cartItemKey(item))
  removeWithUndo(item)
}
const prepareLeave = (element: Element) => {
  const el = element as HTMLElement
  const { offsetWidth: width, offsetHeight: height, offsetLeft: left, offsetTop: top } = el
  Object.assign(el.style, { width: `${width}px`, height: `${height}px`, left: `${left}px`, top: `${top}px` })
  el.inert = true
}
const finishLeave = (element: Element) => {
  const el = element as HTMLElement
  leavingKeys.value.delete(el.dataset.cartKey!)
  for (const property of ['width', 'height', 'left', 'top']) el.style.removeProperty(property)
  el.inert = false
}
</script>
<style scoped>
/* custom: 商品、数量、金额与删除共用列轨道，缩略图固定展示框并等比缩放。 */
.cart-product {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 16px;
}
.cart-image {
  width: 64px;
  height: 64px;
  align-self: start;
  background-color: color-mix(in srgb, var(--cart-accent, var(--ui-bg-soft)) 14%, var(--ui-bg-soft));
}
.cart-remove { justify-self: end; align-self: start; }
.cart-item-footer {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-top: 1px solid var(--ui-border);
  padding-top: 12px;
}
.cart-price { overflow-wrap: anywhere; }
.cart-warning { grid-column: 1 / -1; }
@media (min-width: 768px) {
  .cart-product { grid-template-columns: 64px minmax(0, 1fr) 106px 112px 32px; gap: 12px; }
  .cart-image, .cart-remove { align-self: center; }
  .cart-remove { grid-column: 5; grid-row: 1; width: 32px; height: 32px; }
  .cart-item-footer { display: contents; }
  .cart-quantity { grid-column: 3; grid-row: 1; }
  .cart-price { grid-column: 4; grid-row: 1; }
}
.cart-qty-input {
  appearance: textfield;
}
.cart-qty-input::-webkit-outer-spin-button,
.cart-qty-input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}
/* custom: 先抬离、再松手下落；其余卡片通过 TransitionGroup 平滑补位。 */
.cart-card-move { transition: transform 300ms cubic-bezier(.2,.7,.3,1); }
.cart-card-leave-active {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  transform-origin: 22% 25%;
  animation: cart-drop 600ms both;
  will-change: transform, opacity;
}
.cart-card-enter-active { transition: transform 240ms ease-out, opacity 180ms ease-out; }
.cart-card-enter-from { opacity: 0; transform: translateY(-8px); }
@keyframes cart-drop {
  0% { transform: translate3d(0,0,0) rotate(0); opacity: 1; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
  28% { transform: translate3d(0,-16px,0) rotate(-1.5deg) scale(1.015); opacity: 1; animation-timing-function: ease-in; }
  48% { transform: translate3d(3px,-10px,0) rotate(1deg); opacity: 1; animation-timing-function: cubic-bezier(.4,0,1,1); }
  100% { transform: translate3d(14px,180px,0) rotate(7deg) scale(.96); opacity: 0; }
}
@media (max-width: 767px) {
  .cart-quantity { grid-template-columns: 44px 44px 44px; }
  .cart-quantity > * { height: 44px; width: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .cart-card-leave-active { animation: none; }
  .cart-card-enter-active, .cart-card-move { transition: none; }
}
</style>
