<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ListFilter, RefreshCw } from 'lucide-vue-next'
import { productAPI } from '../../api/product'
import { Button } from '../ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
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
const currentPage = ref(1)
const pageSize = ref(10)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const pageChoices = computed(() => choices.value.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value))
const total = ref(0)
const choices = ref<Array<{ id: number; public_info: string }>>([])
const selected = ref<number[]>([])
// custom: Keep preview fields inline and allow long content to wrap naturally.
const presentedChoices = computed(() => pageChoices.value.map(choice => {
  const parts = choice.public_info.split(/\s*[|｜]\s*/).map(value => value.trim()).filter(Boolean)
  return { ...choice, previewTitle: parts[0] || choice.public_info, previewDetails: parts.slice(1) }
}))
const maximum = computed(() => props.selectionLimit ?? props.item.maxPurchaseQuantity ?? null)
const minimum = computed(() => Math.max(1, props.item.minPurchaseQuantity || 1))
const selectedIds = computed(() => new Set(selected.value))
// custom: Pagination bounds each render to at most 50 rows; show the whole page without an inner scroller.
const choicesRef = ref<HTMLElement | null>(null)
const lastPage = computed(() => Math.max(1, Math.ceil(total.value / 50)))
let requestId = 0
const report = () => emit('change', [...selected.value], !loading.value && !error.value && (!selectable.value || selected.value.length >= minimum.value && (maximum.value === null || selected.value.length <= maximum.value)))

// custom: Public labels only; the backend validates and reserves these IDs when ordering.
const load = async (checkMode = false, append = false) => {
  if (append && (loading.value || loadingMore.value || page.value >= lastPage.value)) return
  const current = ++requestId
  const nextPage = append ? page.value + 1 : 1
  if (append) { loadingMore.value = true; moreError.value = '' }
  else { currentPage.value = 1; loading.value = true; loadingMore.value = false; error.value = ''; moreError.value = ''; report() }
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
// custom: Preserve selections across UI pages; fetch another API batch only when needed.
const goPage = async (target: number) => {
  if (loading.value || loadingMore.value || target < 1 || target > totalPages.value) return
  if (target * pageSize.value > choices.value.length && page.value < lastPage.value) {
    await load(false, true)
    if (moreError.value) return
  }
  currentPage.value = Math.min(target, totalPages.value)
  await nextTick()
}
watch(pageSize, () => { currentPage.value = 1 })
const focusRow = async (index: number) => {
  const target = Math.max(0, Math.min(pageChoices.value.length - 1, index))
  await nextTick()
  choicesRef.value?.querySelector<HTMLButtonElement>('[data-card-index="' + target + '"]')?.focus({ preventScroll: true })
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
        <Select v-if="selectable && !loading && !error" :model-value="String(pageSize)" @update:model-value="value => pageSize = Number(value)">
          <SelectTrigger :aria-label="t('cardChoices.pageSize')" class="card-page-size !h-6 w-auto gap-1 px-1.5 py-0 text-xs text-muted-foreground shadow-none">
            <ListFilter class="size-3 shrink-0" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent :body-lock="false" :disable-outside-pointer-events="false" align="end" class="min-w-28">
            <SelectItem v-for="size in [10, 20, 50]" :key="size" :value="String(size)" class="py-1.5 text-xs">{{ t('cardChoices.perPage', { count: size }) }}</SelectItem>
          </SelectContent>
        </Select>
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
      <div ref="choicesRef" class="mt-2 w-full px-1" role="group" :aria-label="t('cardChoices.title')">
        <div>
          <div v-for="(choice, index) in presentedChoices" :key="choice.id" class="py-0.5">
            <button type="button" :data-card-index="index"
              class="flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-3 rounded-lg border px-3 py-1.5 text-left text-foreground transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none"
              :class="selectedIds.has(choice.id) ? 'border-primary/70 bg-primary/20 hover:bg-primary/25' : 'border-border bg-background hover:bg-muted/60'"
              :aria-label="choice.public_info"
              :aria-pressed="selectedIds.has(choice.id)"
              :aria-disabled="!selectedIds.has(choice.id) && maximum !== null && selected.length >= maximum"
              @click="toggle(choice.id)"
              @keydown.down.prevent="focusRow(index + 1)" @keydown.up.prevent="focusRow(index - 1)"
              @keydown.home.prevent="focusRow(0)" @keydown.end.prevent="focusRow(pageChoices.length - 1)">
              <span aria-hidden="true" class="flex size-4 shrink-0 items-center justify-center rounded-full border" :class="selectedIds.has(choice.id) ? 'border-primary bg-primary' : 'border-muted-foreground/40'">
                <span v-if="selectedIds.has(choice.id)" class="size-1.5 rounded-full bg-primary-foreground" />
              </span>
              <span class="min-w-0 flex-1 whitespace-pre-wrap text-sm leading-5 [overflow-wrap:anywhere]" :title="choice.public_info">
                <span class="font-medium">{{ choice.previewTitle }}</span>
                <span v-if="choice.previewDetails.length" class="text-muted-foreground">{{ ' · ' + choice.previewDetails.join(' · ') }}</span>
              </span>
            </button>
          </div>
        </div>
        <p v-if="moreError" role="alert" class="py-2 text-xs text-destructive">{{ moreError }}</p>

      </div>
      <p v-if="choices.length === 0" class="py-4 text-xs text-muted-foreground">{{ t('cardChoices.empty') }}</p>
      <div class="mx-1 grid min-h-10 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 border-y border-border/60 px-1 text-xs text-muted-foreground">
        <span class="whitespace-nowrap tabular-nums">{{ t('cardChoices.available', { count: total }) }}</span>
        <nav class="flex min-w-0 items-center justify-center divide-x divide-border/60 border-x border-border/60" :aria-label="t('cardChoices.pagination')">
          <Button variant="ghost" size="xs" class="h-7 rounded-none px-2 text-xs shadow-none" type="button" :disabled="currentPage <= 1 || loadingMore" @click="goPage(currentPage - 1)">{{ t('cardChoices.previous') }}</Button>
          <span class="shrink-0 whitespace-nowrap px-2 text-center tabular-nums text-foreground/80" aria-live="polite">{{ currentPage }} / {{ totalPages }}</span>
          <Button variant="ghost" size="xs" class="h-7 rounded-none px-2 text-xs shadow-none" type="button" :disabled="currentPage >= totalPages || loadingMore" @click="goPage(currentPage + 1)">{{ t(loadingMore ? 'common.loading' : 'cardChoices.next') }}</Button>
        </nav>
        <Button variant="ghost" size="xs" class="min-h-10 gap-1 px-1 text-xs text-muted-foreground sm:min-h-8" type="button" @click="load()"><RefreshCw class="size-3" aria-hidden="true" />{{ t('cardChoices.refresh') }}</Button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.card-page-size {
  border-radius: 6px !important;
}

.card-page-size:focus {
  outline: none !important;
  box-shadow: none !important;
}

.card-page-size:focus-visible {
  border-color: var(--ui-text-primary);
}
</style>
