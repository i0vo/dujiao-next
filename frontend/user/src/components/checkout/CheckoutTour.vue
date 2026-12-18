<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useEventListener, usePreferredReducedMotion, useResizeObserver, useLocalStorage } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { Compass, ChevronLeft, ChevronRight, X } from 'lucide-vue-next'
import { DialogRoot, DialogTrigger, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogClose } from 'reka-ui'
import { Button } from '../ui/button'
import { canAutoStartCheckoutTour, placeCheckoutTour, type TourRect, type TourSide } from '../../utils/checkoutTour'

const props = defineProps<{ autoStart?: boolean; hasItems?: boolean }>()
const { t } = useI18n()
const lastStarted = useLocalStorage('checkout-tour-last-started-v3', 0)
const open = ref(false)
const start = () => { open.value = true }
defineExpose({ start })
const index = ref(0)
const panel = ref<HTMLElement>()
const panelHeight = ref(240)
const reducedMotion = usePreferredReducedMotion()
let frame: number | undefined
let activeTarget: HTMLElement | null = null
const steps = ref<string[]>([])
const maskId = `checkout-tour-${useId()}`
const target = ref<TourRect>({ top: 0, bottom: 0, left: 0, right: 0 })
const placement = ref({ top: 16, left: 16, width: 336, side: 'center' as TourSide })
const current = computed(() => steps.value[index.value] || 'welcome')
const welcome = computed(() => current.value === 'welcome')
const contentKey = computed(() => welcome.value && props.hasItems === false ? 'empty' : current.value)
const sides: Record<string, Exclude<TourSide, 'center'>> = { items: 'bottom', cards: 'right', contact: 'right', payment: 'top', submit: 'top' }
const last = computed(() => index.value === steps.value.length - 1)
const findTarget = () => document.querySelector<HTMLElement>(`[data-checkout-tour="${current.value}"]`)

// custom: The tour reads existing page landmarks; it never changes a selection or submits an order.
const measure = () => {
  if (!open.value) return
  const element = activeTarget
  if (!welcome.value && !element) { open.value = false; return }
  const viewport = window.visualViewport
  const width = viewport?.width ?? window.innerWidth
  const height = viewport?.height ?? window.innerHeight
  const offsetTop = viewport?.offsetTop ?? 0
  panelHeight.value = panel.value?.offsetHeight ?? 240
  const rect = element?.getBoundingClientRect()
  if (!rect) {
    const position = placeCheckoutTour(null, { width, height }, panelHeight.value)
    placement.value = { ...position, top: position.top + offsetTop }
    return
  }
  const visible = {
    top: Math.max(offsetTop + 8, rect.top - 6),
    bottom: Math.min(offsetTop + height - 8, rect.bottom + 6),
    left: Math.max(8, rect.left - 6),
    right: Math.min(width - 8, rect.right + 6),
  }
  if (visible.top !== target.value.top || visible.bottom !== target.value.bottom || visible.left !== target.value.left || visible.right !== target.value.right) target.value = visible
  const position = placeCheckoutTour({ ...visible, top: visible.top - offsetTop, bottom: visible.bottom - offsetTop }, { width, height }, panelHeight.value, sides[current.value])
  placement.value = { ...position, top: position.top + offsetTop }
}
// custom: Merge scroll/resize notifications into one read per frame; cancel work when closed.
const scheduleMeasure = () => {
  if (!open.value || frame !== undefined) return
  frame = requestAnimationFrame(() => { frame = undefined; measure() })
}
const cancelMeasure = () => {
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
}
onBeforeUnmount(cancelMeasure)
watch([open, index], async () => {
  if (!open.value) { cancelMeasure(); activeTarget = null; return }
  if (!steps.value.length) return
  await nextTick()
  if (!open.value) return
  activeTarget = welcome.value ? null : findTarget()
  activeTarget?.scrollIntoView({ block: 'nearest', behavior: reducedMotion.value === 'reduce' ? 'instant' : 'smooth' })
  scheduleMeasure()
}, { flush: 'post' })
watch(open, (value) => {
  if (!value) return
  lastStarted.value = Date.now()
  steps.value = ['welcome', ...['items', 'cards', 'contact', 'payment', 'submit'].filter(key => {
    const element = document.querySelector<HTMLElement>(`[data-checkout-tour="${key}"]`)
    return element && element.getClientRects().length > 0
  })]
  index.value = 0
})
let mounted = false
const autoBegin = () => {
  if (mounted && props.autoStart && canAutoStartCheckoutTour(lastStarted.value)) open.value = true
}
onMounted(() => { mounted = true; autoBegin() })
watch(() => props.autoStart, autoBegin, { flush: 'post' })
const highlightStyle = computed(() => ({
  transform: `translate(${target.value.left}px, ${target.value.top}px)`,
  width: `${Math.max(0, target.value.right - target.value.left)}px`,
  height: `${Math.max(0, target.value.bottom - target.value.top)}px`,
}))
const arrowStyle = computed(() => {
  const { top, left, width, side } = placement.value
  const height = panelHeight.value
  const x = Math.min(Math.max(target.value.left + (target.value.right - target.value.left) / 2, left + 24), left + width - 24)
  const y = Math.min(Math.max((target.value.top + target.value.bottom) / 2, top + 24), top + height - 24)
  if (side === 'right') return { transform: `translate3d(${left - 5}px, ${y - 5}px, 0) rotate(45deg)` }
  if (side === 'left') return { transform: `translate3d(${left + width - 5}px, ${y - 5}px, 0) rotate(45deg)` }
  return { transform: `translate3d(${x - 5}px, ${(side === 'top' ? top + height : top) - 5}px, 0) rotate(45deg)` }
})
useResizeObserver(panel, scheduleMeasure)
useEventListener(window, 'resize', scheduleMeasure)
useEventListener(window, 'scroll', scheduleMeasure, { capture: true, passive: true })
useEventListener(window.visualViewport, 'resize', scheduleMeasure)
useEventListener(window.visualViewport, 'scroll', scheduleMeasure)
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <Button size="sm" type="button" class="relative my-2 h-7 gap-1.5 rounded-md px-2 text-xs shadow-none after:absolute after:inset-x-0 after:-inset-y-2">
        <Compass class="size-4" aria-hidden="true" />{{ t('checkoutTour.start') }}
      </Button>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-[100]">
        <svg class="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
          <defs><mask :id="maskId"><rect width="100%" height="100%" fill="white" /><rect v-if="!welcome" class="tour-highlight" :style="highlightStyle" rx="12" fill="black" /></mask></defs>
          <rect width="100%" height="100%" fill="var(--foreground)" opacity="0.45" :mask="`url(#${maskId})`" />
          <rect v-if="!welcome" class="tour-highlight" :style="highlightStyle" rx="12" fill="none" stroke="var(--primary)" stroke-width="2" />
        </svg>
      </DialogOverlay>
      <div v-if="open && !welcome && placement.side !== 'center'" aria-hidden="true" class="tour-position pointer-events-none fixed left-0 top-0 z-[101] size-2.5 border border-border bg-popover" :style="arrowStyle" />
      <DialogContent class="tour-position fixed left-0 top-0 z-[101] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg outline-none" :style="{ transform: `translate3d(${placement.left}px, ${placement.top}px, 0)`, width: `${placement.width}px` }" @interact-outside.prevent>
        <div ref="panel" class="p-4">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-medium tabular-nums text-muted-foreground">{{ t('checkoutTour.progress', { current: index + 1, total: steps.length }) }}</span>
            <DialogClose as-child><Button variant="ghost" size="icon-sm" type="button" class="tour-control size-7" :aria-label="t('checkoutTour.close')"><X aria-hidden="true" /></Button></DialogClose>
          </div>
          <div :key="current" class="tour-copy" aria-live="polite" aria-atomic="true">
            <div v-if="welcome" class="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-foreground"><Compass class="size-5" aria-hidden="true" /></div>
            <DialogTitle class="text-base font-semibold">{{ t(`checkoutTour.${contentKey}.title`) }}</DialogTitle>
            <DialogDescription class="mt-2 text-sm leading-relaxed text-muted-foreground">{{ t(`checkoutTour.${contentKey}.description`) }}</DialogDescription>
          </div>
          <div class="mt-4 flex items-center justify-between gap-2">
            <DialogClose as-child><Button variant="ghost" size="sm" type="button" class="tour-control h-7 px-2 text-xs text-muted-foreground">{{ t('checkoutTour.skip') }}</Button></DialogClose>
            <div class="flex items-center gap-2">
              <Button v-if="index > 0" variant="outline" size="icon-sm" type="button" class="tour-control size-7 shadow-none" :aria-label="t('checkoutTour.previous')" @click="index--"><ChevronLeft aria-hidden="true" /></Button>
              <Button size="sm" type="button" class="tour-control h-7 gap-1 px-2 text-xs shadow-none" @click="last ? open = false : index++">{{ t(last ? 'checkoutTour.finish' : welcome ? 'checkoutTour.begin' : 'checkoutTour.next') }}<ChevronRight v-if="!last" aria-hidden="true" /></Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.tour-position {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-highlight {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), width 220ms ease-out, height 220ms ease-out;
}

.tour-copy {
  animation: tour-copy-in 160ms ease-out;
}

@keyframes tour-copy-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .tour-position, .tour-highlight { transition: none; }
  .tour-copy { animation: none; }
}

.tour-control {
  position: relative;
}

.tour-control::after {
  content: "";
  position: absolute;
  inset: -8px 0;
}
</style>
