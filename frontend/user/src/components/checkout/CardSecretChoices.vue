<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useVirtualList } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { RefreshCw } from 'lucide-vue-next'
import { productAPI } from '../../api/product'
import { Button } from '../ui/button'
import ScrollArea from '../ui/scroll-area/ScrollArea.vue'
import type { CartItem } from '../../stores/cart'
import { selectCardSecret } from '../../utils/cardSelection'

const props = defineProps<{ item: CartItem; title: string; compact?: boolean; showTour?: boolean; selectionLimit?: number | null }>()
const emit = defineEmits<{ change: [ids: number[], valid: boolean]; tour: [] }>()
const { t } = useI18n()
const selectable = ref(false)
const loading = ref(true)
const error = ref('')
const moreError = ref('')
const loadingMore = ref(false)
const page = ref(1)
const total = ref(0)
const choices = ref<Array<{ id: number; public_info: string }>>([])
const selected = ref<number[]>([])
// custom: Public labels remain intact for accessibility; pipe-separated details get a compact second line.
const presentedChoices = computed(() => choices.value.map(choice => {
  const parts = choice.public_info.split(/\s*[|｜]\s*/).map(value => value.trim()).filter(Boolean)
  return { ...choice, previewTitle: parts[0] || choice.public_info, previewDetails: parts.slice(1) }
}))
const maximum = computed(() => props.selectionLimit ?? props.item.maxPurchaseQuantity ?? null)
const minimum = computed(() => Math.max(1, props.item.minPurchaseQuantity || 1))
const selectedIds = computed(() => new Set(selected.value))
// custom: Fixed row heights bound DOM work while inventory pages load on demand.
const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(presentedChoices, { itemHeight: 64, overscan: 4 })
const choiceScroll = ref<InstanceType<typeof ScrollArea> | null>(null)
watch(() => choiceScroll.value?.viewport, viewport => { containerProps.ref.value = viewport ?? null }, { flush: 'post' })
const lastPage = computed(() => Math.max(1, Math.ceil(total.value / 50)))
let requestId = 0
const report = () => emit('change', [...selected.value], !loading.value && !error.value && (!selectable.value || selected.value.length >= minimum.value && (maximum.value === null || selected.value.length <= maximum.value)))

// custom: Public labels only; the backend validates and reserves these IDs when ordering.
const load = async (checkMode = false, append = false) => {
  if (append && (loading.value || loadingMore.value || page.value >= lastPage.value)) return
  const current = ++requestId
  const nextPage = append ? page.value + 1 : 1
  if (append) { loadingMore.value = true; moreError.value = '' }
  else { loading.value = true; loadingMore.value = false; error.value = ''; moreError.value = ''; report() }
  try {
    if (checkMode && props.item.cardSecretMode) {
      selectable.value = props.item.cardSecretMode === 'selectable'
    } else if (checkMode) {
      const response = await productAPI.detail(props.item.slug)
      if (current !== requestId) return
      selectable.value = response.data.data?.card_secret_mode === 'selectable'
    }
    if (selectable.value) {
      const response = await productAPI.cardChoices(props.item.productId, Number(props.item.skuId || 0), nextPage)
      if (current !== requestId) return
      const items = response.data.data.items as Array<{ id: number; public_info: string }>
      const existing = new Set(choices.value.map(choice => choice.id))
      choices.value = append ? [...choices.value, ...items.filter(choice => !existing.has(choice.id))] : items
      page.value = nextPage
      total.value = response.data.data.total
      if (lastPage.value === 1) {
        const available = new Set(choices.value.map(choice => choice.id))
        selected.value = selected.value.filter(id => available.has(id))
      }
    }
  } catch (err: any) {
    if (current !== requestId) return
    if (append) moreError.value = err?.message || t('cardChoices.loadFailed')
    else error.value = err?.message || t('cardChoices.loadFailed')
  } finally {
    if (current === requestId) { loading.value = false; loadingMore.value = false; report() }
  }
}
const toggle = (id: number) => {
  selected.value = selectCardSecret(selected.value, id, maximum.value)
  report()
}
const onScroll = (event: Event) => {
  containerProps.onScroll()
  const element = event.target as HTMLElement
  if (!moreError.value && element.scrollHeight - element.scrollTop - element.clientHeight < 128) void load(false, true)
}
const focusRow = async (index: number) => {
  const target = Math.max(0, Math.min(choices.value.length - 1, index))
  scrollTo(target)
  await nextTick()
  containerProps.ref.value?.querySelector<HTMLButtonElement>('[data-card-index="' + target + '"]')?.focus({ preventScroll: true })
}
// custom: Track scalar identities; emitting a selection replaces the parent item object.
watch([() => props.item.productId, () => props.item.skuId], () => {
  selected.value = [...new Set(props.item.cardSecretIds || [])].filter(id => Number.isSafeInteger(id) && id > 0); choices.value = []; total.value = 0; page.value = 1; void load(true)
}, { immediate: true })
watch([minimum, maximum], () => { if (maximum.value !== null) selected.value = selected.value.slice(0, maximum.value); report() })
onBeforeUnmount(() => { requestId++ })
</script>

<template>
  <section v-if="selectable || loading || error" data-checkout-tour="cards" class="min-w-0" :class="compact ? 'card-choices-compact border-t border-border pt-4' : 'rounded-2xl bg-card p-4 md:p-5'">
    <div class="flex flex-wrap items-center justify-between gap-x-3">
      <h3 class="text-sm font-semibold">{{ t('cardChoices.title') }}</h3>
      <div class="flex items-center gap-2">
        <span v-if="selectable && !loading && !error" class="text-xs font-medium tabular-nums text-muted-foreground" role="status" aria-live="polite">
          {{ t('cardChoices.selectedCount', { count: selected.length }) }}
        </span>
        <Button v-if="showTour !== false" size="xs" type="button" class="relative my-2 h-7 gap-1.5 rounded-md px-2 text-xs shadow-none after:absolute after:inset-x-0 after:-inset-y-2" @click="emit('tour')">{{ t('checkoutTour.start') }}</Button>
      </div>
    </div>
    <p v-if="!compact" class="mt-1 break-words text-xs leading-relaxed text-muted-foreground">{{ title }}</p>
    <p v-if="loading" class="flex h-80 items-center justify-center text-xs text-muted-foreground" role="status">{{ t('common.loading') }}</p>
    <div v-else-if="error" class="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p role="alert" class="text-xs text-destructive">{{ error }}</p>
      <Button variant="outline" size="sm" class="min-h-11 shadow-none sm:min-h-8" type="button" @click="load(true)"><RefreshCw aria-hidden="true" />{{ t('cardChoices.refresh') }}</Button>
    </div>
    <template v-else-if="selectable">
      <ScrollArea ref="choiceScroll" class="card-choices-scroll mt-2 h-80 w-full" viewport-class="px-1 pr-4" :label="t('cardChoices.title')" @scroll="onScroll">
        <div v-bind="wrapperProps">
          <div v-for="row in list" :key="row.data.id" class="h-16 py-1">
            <button type="button" :data-card-index="row.index"
              class="flex h-full w-full min-w-0 cursor-pointer items-center gap-3 rounded-lg border px-3 text-left text-foreground transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none"
              :class="selectedIds.has(row.data.id) ? 'border-primary/70 bg-primary/20 hover:bg-primary/25' : 'border-border bg-background hover:bg-muted/60'"
              :aria-label="row.data.public_info"
              :aria-pressed="selectedIds.has(row.data.id)"
              :aria-disabled="!selectedIds.has(row.data.id) && maximum !== null && selected.length >= maximum"
              @click="toggle(row.data.id)"
              @keydown.down.prevent="focusRow(row.index + 1)" @keydown.up.prevent="focusRow(row.index - 1)"
              @keydown.home.prevent="focusRow(0)" @keydown.end.prevent="focusRow(choices.length - 1)">
              <span aria-hidden="true" class="flex size-4 shrink-0 items-center justify-center rounded-full border" :class="selectedIds.has(row.data.id) ? 'border-primary bg-primary' : 'border-muted-foreground/40'">
                <span v-if="selectedIds.has(row.data.id)" class="size-1.5 rounded-full bg-primary-foreground" />
              </span>
              <span class="min-w-0 flex-1" :title="row.data.public_info">
                <span class="block truncate text-sm font-medium leading-5">{{ row.data.previewTitle }}</span>
                <span v-if="row.data.previewDetails.length" class="block truncate text-xs leading-5 text-muted-foreground">{{ row.data.previewDetails.join(' · ') }}</span>
              </span>
            </button>
          </div>
        </div>
        <p v-if="moreError" role="alert" class="py-2 text-xs text-destructive">{{ moreError }}</p>
        <Button v-if="page < lastPage" variant="ghost" size="sm" class="w-full text-xs" :disabled="loadingMore" @click="load(false, true)">{{ t(loadingMore ? 'common.loading' : 'cardChoices.loadMore') }}</Button>
      </ScrollArea>
      <p v-if="choices.length === 0" class="py-4 text-xs text-muted-foreground">{{ t('cardChoices.empty') }}</p>
      <div class="mx-1 flex min-h-11 items-center justify-between gap-2 border-t border-border/60 px-1 text-xs text-muted-foreground">
        <span class="tabular-nums">{{ t('cardChoices.available', { count: total }) }}</span>
        <Button variant="ghost" size="xs" class="min-h-11 gap-1.5 px-2 text-xs text-muted-foreground sm:min-h-8" type="button" @click="load()"><RefreshCw class="size-3" aria-hidden="true" />{{ t('cardChoices.refresh') }}</Button>
      </div>
      <div class="mt-2 flex items-center justify-between gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs leading-5 text-primary">
        <span class="min-w-0">{{ t('cardChoices.switchHint') }}</span>
        <span v-if="minimum > 1 || maximum !== null" class="shrink-0 whitespace-nowrap font-medium tabular-nums">{{ t('cardChoices.limits', { min: minimum, max: maximum ?? total }) }}</span>
      </div>
    </template>
  </section>
</template>

<style scoped>
/* custom: Keep a fixed list viewport sized to the desktop purchase panel. */
@media (min-width: 1024px) {
  .card-choices-compact .card-choices-scroll {
    height: clamp(10rem, 30dvh, 20rem);
  }
}
</style>
