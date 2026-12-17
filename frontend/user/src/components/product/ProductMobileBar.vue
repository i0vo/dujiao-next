<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="translate-y-full opacity-0"
    enter-to-class="translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="translate-y-0 opacity-100"
    leave-to-class="translate-y-full opacity-0">
    <div v-if="visible"
      class="lg:hidden fixed bottom-0 left-0 right-0 z-[45] border-t border-border/70 bg-card/92 shadow-2xl backdrop-blur-xl theme-safe-bottom">
      <div class="mx-auto flex max-w-xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
        <!-- Price -->
        <div class="min-w-0 flex-1">
          <span v-if="showMemberPrice" class="theme-price-sm block truncate font-semibold text-amber-600 dark:text-amber-300">
            {{ memberPriceDisplay }}
          </span>
          <span v-else-if="showSkuPromotionPrice" class="theme-price-sm block truncate font-semibold text-rose-600 dark:text-rose-300">
            {{ skuPromotionPriceDisplay }}
          </span>
          <span v-else-if="showSkuPrice" class="theme-price-sm block truncate font-semibold">
            {{ skuPriceDisplay }}
          </span>
          <span v-else-if="showProductPromotionPrice" class="theme-price-sm block truncate font-semibold text-rose-600 dark:text-rose-300">
            {{ productPromotionPriceDisplay }}
          </span>
          <span v-else class="theme-price-sm block truncate font-semibold">
            {{ productPriceDisplay }}
          </span>
        </div>
        <!-- Actions -->
        <Button v-if="requiresLogin" size="lg" class="h-11 rounded-xl px-4 text-sm font-bold" @click="$emit('goLogin')">
          {{ t('productDetail.loginToBuy') }}
        </Button>
        <template v-else>
          <Button variant="secondary" size="lg" class="h-11 rounded-xl px-4 text-sm font-bold" :disabled="!canPurchase" @click="$emit('addToCart', $event)">
            {{ t('productDetail.addToCart') }}
          </Button>
          <Button size="lg" class="h-11 rounded-xl px-4 text-sm font-bold" :disabled="!canPurchase" @click="$emit('buyNow')">
            {{ t('productDetail.buyNow') }}
          </Button>
        </template>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'

const { t } = useI18n()

defineProps<{
  visible: boolean
  requiresLogin: boolean
  canPurchase: boolean
  showMemberPrice: boolean
  memberPriceDisplay: string
  showSkuPromotionPrice: boolean
  skuPromotionPriceDisplay: string
  showSkuPrice: boolean
  skuPriceDisplay: string
  showProductPromotionPrice: boolean
  productPromotionPriceDisplay: string
  productPriceDisplay: string
}>()

defineEmits<{
  addToCart: [event: MouseEvent]
  buyNow: []
  goLogin: []
}>()
</script>
