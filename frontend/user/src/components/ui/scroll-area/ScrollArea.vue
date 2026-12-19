<script setup lang="ts">
import { computed, ref } from 'vue'
import { ScrollAreaRoot, ScrollAreaViewport, ScrollAreaScrollbar, ScrollAreaThumb } from 'reka-ui'

defineProps<{ label?: string; viewportClass?: string }>()
const emit = defineEmits<{ scroll: [event: Event] }>()
const viewportRef = ref<InstanceType<typeof ScrollAreaViewport> | null>(null)
// custom: Expose the real scrolling element for virtual-list range calculations.
const viewport = computed(() => viewportRef.value?.viewportElement)
defineExpose({ viewport })
</script>

<template>
  <ScrollAreaRoot type="auto" class="relative flex min-h-0 flex-col overflow-hidden">
    <ScrollAreaViewport ref="viewportRef" class="min-h-0 w-full flex-auto overscroll-contain" :class="viewportClass" :role="label ? 'group' : undefined" :aria-label="label" @scroll="emit('scroll', $event)">
      <slot />
    </ScrollAreaViewport>
    <ScrollAreaScrollbar orientation="vertical" class="z-10 flex w-3 touch-none select-none px-1 py-2 transition-colors duration-150 hover:bg-muted/40">
      <ScrollAreaThumb class="relative flex-1 rounded-full bg-muted-foreground/30 transition-colors duration-150 hover:bg-muted-foreground/60 active:bg-muted-foreground/70" />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
</template>
