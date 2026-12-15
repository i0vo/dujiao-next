<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useMediaQuery, useResizeObserver } from '@vueuse/core'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ text: string }>()
const element = ref<HTMLElement | null>(null)
const desktop = useMediaQuery('(min-width: 1024px) and (hover: hover)')
const truncated = ref(false)
const open = ref(false)

const measure = () => {
  const el = element.value
  truncated.value = !!el && (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
  if (!truncated.value || !desktop.value) open.value = false
}
useResizeObserver(element, measure)
watch([() => props.text, desktop], async () => {
  open.value = false
  await nextTick()
  measure()
}, { immediate: true })
</script>

<template>
  <TooltipProvider :delay-duration="250">
    <Tooltip :open="open" @update:open="open = $event && desktop && truncated">
      <TooltipTrigger as-child>
        <span ref="element" v-bind="$attrs" :tabindex="desktop && truncated ? 0 : undefined">{{ text }}</span>
      </TooltipTrigger>
      <TooltipContent side="top" :side-offset="8" :collision-padding="12" class="overflow-tooltip max-w-[min(24rem,calc(100vw-24px))] whitespace-normal break-words text-left leading-relaxed [overflow-wrap:anywhere]">
        {{ text }}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) { .overflow-tooltip { animation: none !important; } }
</style>
