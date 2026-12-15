<template>
  <div ref="host" class="virtual-products" :style="{ height: `${totalHeight}px` }" :aria-label="t('bottomNav.products')">
    <div :style="{ transform: `translateY(${offsets[start]}px)` }">
      <div v-for="item in visibleRows" :key="item.key" v-reveal="item.product ? item.key : null" :style="{ height: `${item.height}px` }">
        <div v-if="item.group" class="category-heading flex h-full items-center gap-2.5 px-2">
          <img v-if="item.group.categoryIcon" :src="getImageUrl(item.group.categoryIcon)" alt="" loading="lazy" decoding="async" width="20" height="20" class="h-5 w-5 shrink-0 rounded object-cover" />
          <h2 class="min-w-0 text-sm font-semibold md:text-[15px]"><OverflowTooltip :text="item.group.categoryName" class="block truncate" /></h2>
          <span class="category-count shrink-0 tabular-nums">{{ item.group.products.length }}</span>
          <span class="category-rule" aria-hidden="true" />
        </div>
        <ProductCard v-else :product="item.product" row status-badges class="virtual-product-row h-full" :style="{ borderRadius: '0 !important' }" @click="emit('product', $event)" @quick-buy="emit('quickBuy', $event)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch, type ObjectDirective } from 'vue'
import { useElementBounding, useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import type { ProductGroup } from '../../../composables/useProductListGroups'
import ProductCard from '../../../components/ProductCard.vue'
import OverflowTooltip from '../../../components/OverflowTooltip.vue'
import { getImageUrl } from '../../../utils/image'

const props = defineProps<{ groups: ProductGroup[]; hasMore: boolean; busy: boolean }>()
const emit = defineEmits<{ product: [slug: string]; quickBuy: [product: any]; more: [] }>()
const { t } = useI18n()
const host = ref<HTMLElement | null>(null)
// custom: 虚拟列表的预渲染行不消耗入场动画，真正进入视口后才分批播放。
const revealed = new Set<string>()
const pending = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
const animations = new Map<HTMLElement, Animation>()
let revealObserver: IntersectionObserver | undefined
const isVisible = (el: HTMLElement) => {
  const rect = el.getBoundingClientRect()
  return rect.bottom > 96 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth
}
const vReveal: ObjectDirective<HTMLElement, string | null> = {
  mounted(el, { value }) {
    if (!value || revealed.has(value) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.dataset.revealKey = value
    el.style.opacity = '0'
    revealObserver ??= new IntersectionObserver(entries => {
      const entering = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      for (const entry of entries) {
        const target = entry.target as HTMLElement
        if (!entry.isIntersecting && pending.has(target)) {
          clearTimeout(pending.get(target))
          pending.delete(target)
        }
      }
      entering.forEach((entry, index) => {
        const target = entry.target as HTMLElement
        if (pending.has(target)) return
        pending.set(target, setTimeout(() => {
          pending.delete(target)
          if (!target.isConnected || !isVisible(target)) return
          revealed.add(target.dataset.revealKey!)
          revealObserver?.unobserve(target)
          target.style.removeProperty('opacity')
          const animation = target.animate([
            { opacity: 0, transform: 'translate3d(0, 14px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
          animations.set(target, animation)
          animation.onfinish = () => animations.delete(target)
        }, Math.min(index * 70, 350)))
      })
    }, { rootMargin: '-96px 0px 0px 0px', threshold: 0 })
    revealObserver.observe(el)
  },
  beforeUnmount(el) {
    revealObserver?.unobserve(el)
    clearTimeout(pending.get(el))
    pending.delete(el)
    animations.get(el)?.cancel()
    animations.delete(el)
  },
}
onUnmounted(() => {
  revealObserver?.disconnect()
  pending.forEach(timer => clearTimeout(timer))
  animations.forEach(animation => animation.cancel())
  pending.clear()
  animations.clear()
})
const { top, update } = useElementBounding(host)
const { height: viewportHeight } = useWindowSize()
// custom: 跟随整页滚动，前缀高度配合二分定位可见行，分类与商品使用各自固定高度。
const rows = computed(() => props.groups.flatMap(group => [
  { key: `category-${group.categoryId}`, height: 52, group, product: null },
  ...group.products.map(product => ({ key: `product-${product.id}`, height: 88, group: null, product })),
]))
const offsets = computed(() => {
  const values = [0]
  for (const row of rows.value) values.push(values[values.length - 1]! + row.height)
  return values
})
const totalHeight = computed(() => offsets.value[offsets.value.length - 1] ?? 0)
const findRow = (values: number[], position: number) => {
  let low = 0
  let high = values.length - 1
  while (low < high) {
    const middle = Math.floor((low + high + 1) / 2)
    if (values[middle]! <= position) low = middle
    else high = middle - 1
  }
  return low
}
const start = computed(() => Math.max(0, findRow(offsets.value, -top.value) - 6))
const end = computed(() => Math.min(rows.value.length, findRow(offsets.value, viewportHeight.value - top.value) + 7))
const visibleRows = computed(() => rows.value.slice(start.value, end.value))
watch(rows, async (next, previous) => {
  const el = host.value
  if (!el || !previous.length) return
  const beforeTop = el.getBoundingClientRect().top
  if (beforeTop >= 0) return
  let index = 0
  let previousOffset = 0
  while (index < previous.length - 1 && previousOffset + previous[index]!.height <= -beforeTop) previousOffset += previous[index++]!.height
  const key = previous[index]?.key
  const nextIndex = next.findIndex(row => row.key === key)
  if (nextIndex < 0) return
  const shift = offsets.value[nextIndex]! - previousOffset
  await nextTick()
  if (shift) window.scrollBy({ top: shift, behavior: 'instant' })
  update()
})
watch(() => [top.value, totalHeight.value, props.busy, props.hasMore, viewportHeight.value], async () => {
  await nextTick()
  if (host.value && props.hasMore && !props.busy && top.value + totalHeight.value < viewportHeight.value + 600) emit('more')
}, { immediate: true })
</script>

<style scoped>
.virtual-products { position: relative; overflow-anchor: none; }
.category-heading { position: relative; }
.category-heading::before {
  content: '';
  width: 3px;
  height: 16px;
  flex-shrink: 0;
  border-radius: 3px;
  background: linear-gradient(to bottom, var(--ui-accent), color-mix(in srgb, var(--ui-accent) 25%, transparent));
}
.category-heading h2 { color: var(--ui-text-primary); letter-spacing: .02em; }
.category-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
  font-size: 10px;
  font-weight: 600;
  line-height: 18px;
}
.category-rule { flex: 1; min-width: 16px; height: 1px; margin-left: 4px; background: linear-gradient(to right, var(--ui-border), transparent); }
.virtual-products .virtual-product-row { border-bottom: 1px solid var(--ui-border); background: transparent; box-shadow: none; transform: none; transition: background-color 180ms; }
.virtual-products .virtual-product-row:hover { background: var(--ui-bg-soft); box-shadow: none; transform: none; }
.virtual-product-row :deep(h3) { max-height: 42px; overflow: hidden; }
.virtual-product-row :deep(.pcard-tile) { transform: none; }
@media (prefers-reduced-motion: reduce) { .virtual-product-row { transition: none; } }
</style>
