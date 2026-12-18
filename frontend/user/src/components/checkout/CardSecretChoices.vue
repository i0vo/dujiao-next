<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next'
import { productAPI } from '../../api/product'
import { Button } from '../ui/button'
import type { CartItem } from '../../stores/cart'
import { selectCardSecret } from '../../utils/cardSelection'

const props = defineProps<{ item: CartItem; title: string; compact?: boolean; showTour?: boolean }>()
const emit = defineEmits<{ change: [ids: number[], valid: boolean]; tour: [] }>()
const { t } = useI18n()
const selectable = ref(false)
const loading = ref(true)
const error = ref('')
const page = ref(1)
const total = ref(0)
const choices = ref<Array<{ id: number; public_info: string }>>([])
const selected = ref<number[]>([])
// custom: Public labels remain intact for accessibility; pipe-separated details get a compact second line.
const presentedChoices = computed(() => choices.value.map(choice => {
  const parts = choice.public_info.split(/\s*[|｜]\s*/).map(value => value.trim()).filter(Boolean)
  return { ...choice, previewTitle: parts[0] || choice.public_info, previewDetails: parts.slice(1) }
}))
const lastPage = computed(() => Math.max(1, Math.ceil(total.value / 50)))
let requestId = 0
const report = () => emit('change', [...selected.value], !loading.value && !error.value && (!selectable.value || selected.value.length === props.item.quantity))

// custom: Public labels only; the backend validates and reserves these IDs when ordering.
const load = async (checkMode = false) => {
  const current = ++requestId
  loading.value = true
  error.value = ''
  report()
  try {
    if (checkMode && props.item.cardSecretMode) {
      selectable.value = props.item.cardSecretMode === 'selectable'
    } else if (checkMode) {
      const response = await productAPI.detail(props.item.slug)
      if (current !== requestId) return
      selectable.value = response.data.data?.card_secret_mode === 'selectable'
    }
    if (selectable.value) {
      const response = await productAPI.cardChoices(props.item.productId, Number(props.item.skuId || 0), page.value)
      if (current !== requestId) return
      choices.value = response.data.data.items
      total.value = response.data.data.total
      if (lastPage.value === 1) {
        const available = new Set(choices.value.map(choice => choice.id))
        selected.value = selected.value.filter(id => available.has(id))
      }
    }
  } catch (err: any) {
    if (current !== requestId) return
    error.value = err?.message || t('cardChoices.loadFailed')
  } finally {
    if (current === requestId) { loading.value = false; report() }
  }
}
const toggle = (id: number) => {
  selected.value = selectCardSecret(selected.value, id, props.item.quantity)
  report()
}
const goPage = (value: number) => { page.value = value; void load() }
// custom: Track scalar identities; emitting a selection replaces the parent item object.
watch([() => props.item.productId, () => props.item.skuId], () => {
  selected.value = [...new Set(props.item.cardSecretIds || [])].filter(id => Number.isSafeInteger(id) && id > 0).slice(0, props.item.quantity); page.value = 1; void load(true)
}, { immediate: true })
watch(() => props.item.quantity, () => { selected.value = selected.value.slice(0, props.item.quantity); report() })
</script>

<template>
  <section v-if="selectable || loading || error" data-checkout-tour="cards" class="min-w-0" :class="compact ? 'border-t border-border pt-4' : 'rounded-2xl bg-card p-4 md:p-5'">
    <div class="flex flex-wrap items-center justify-between gap-x-3">
      <h3 class="text-sm font-semibold">{{ t('cardChoices.title') }}</h3>
      <div class="flex items-center gap-2">
        <span v-if="selectable && !loading && !error" class="sr-only" role="status" aria-live="polite">
          {{ t('cardChoices.hint', { count: item.quantity, selected: selected.length }) }}
        </span>
        <Button v-if="showTour !== false" size="xs" type="button" class="relative my-2 h-7 gap-1.5 rounded-md px-2 text-xs shadow-none after:absolute after:inset-x-0 after:-inset-y-2" @click="emit('tour')">{{ t('checkoutTour.start') }}</Button>
      </div>
    </div>
    <p v-if="!compact" class="mt-1 break-words text-xs leading-relaxed text-muted-foreground">{{ title }}</p>
    <p v-if="loading" class="mt-3 text-xs text-muted-foreground" role="status">{{ t('common.loading') }}</p>
    <div v-else-if="error" class="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p role="alert" class="text-xs text-destructive">{{ error }}</p>
      <Button variant="outline" size="sm" class="min-h-11 shadow-none sm:min-h-8" type="button" @click="load(true)"><RefreshCw aria-hidden="true" />{{ t('cardChoices.refresh') }}</Button>
    </div>
    <template v-else-if="selectable">
      <div class="card-choices-scroll mt-2 grid max-h-80 w-full gap-1.5 overflow-y-auto p-1" :aria-label="t('cardChoices.title')" role="group">
        <button v-for="choice in presentedChoices" :key="choice.id" type="button"
          class="flex min-h-11 w-full min-w-0 cursor-pointer items-center rounded-lg border px-3 py-2 text-left text-foreground transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none"
          :class="selected.includes(choice.id) ? 'border-foreground/60 bg-secondary' : 'border-transparent bg-muted/40 hover:border-border hover:bg-muted/70'"
          :aria-label="`${choice.public_info} ${t(selected.includes(choice.id) ? 'cardChoices.selected' : 'cardChoices.select')}`"
          :aria-pressed="selected.includes(choice.id)"
          :disabled="item.quantity > 1 && !selected.includes(choice.id) && selected.length >= item.quantity"
          @click="toggle(choice.id)">
          <span class="min-w-0 flex-1">
            <span class="block whitespace-pre-wrap break-words text-[13px] font-medium leading-5 [overflow-wrap:anywhere]">{{ choice.previewTitle }}</span>
            <span v-if="choice.previewDetails.length" class="flex flex-wrap items-center gap-x-2 text-xs leading-5 text-muted-foreground">
              <span v-for="(detail, detailIndex) in choice.previewDetails" :key="detailIndex" class="min-w-0 break-words [overflow-wrap:anywhere]">{{ detail }}</span>
            </span>
          </span>
        </button>
      </div>
      <p v-if="choices.length === 0" class="py-4 text-xs text-muted-foreground">{{ t('cardChoices.empty') }}</p>
      <div class="mx-1 flex min-h-11 items-center justify-between gap-2 border-t border-border/60 px-1 text-xs text-muted-foreground">
        <span class="tabular-nums">{{ t('cardChoices.available', { count: total }) }}</span>
        <Button variant="ghost" size="xs" class="min-h-11 gap-1.5 px-2 text-xs text-muted-foreground sm:min-h-8" type="button" @click="load()"><RefreshCw class="size-3" aria-hidden="true" />{{ t('cardChoices.refresh') }}</Button>
      </div>
      <p class="text-xs leading-5 text-muted-foreground">{{ t(item.quantity === 1 ? 'cardChoices.switchHint' : 'cardChoices.deliveryHint') }}</p>
      <div v-if="lastPage > 1" class="mt-2 flex items-center justify-end text-xs text-muted-foreground">
        <div v-if="lastPage > 1" class="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" class="size-11 sm:size-8" type="button" :aria-label="t('cardChoices.previous')" :disabled="page <= 1" @click="goPage(page - 1)"><ChevronLeft aria-hidden="true" /></Button>
          <span class="min-w-10 text-center text-xs tabular-nums text-muted-foreground">{{ page }} / {{ lastPage }}</span>
          <Button variant="ghost" size="icon-sm" class="size-11 sm:size-8" type="button" :aria-label="t('cardChoices.next')" :disabled="page >= lastPage" @click="goPage(page + 1)"><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.card-choices-scroll {
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}

.card-choices-scroll::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

.card-choices-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.card-choices-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--border);
}

.card-choices-scroll::-webkit-scrollbar-thumb:hover {
  background: var(--muted-foreground);
}
</style>
