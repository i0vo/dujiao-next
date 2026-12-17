<template>
  <div ref="root" class="feifei-highlight" :class="{ 'is-ready': position }" @pointerover="preview" @pointerleave="syncSelected" @focusin="preview" @focusout="restoreFocus">
    <span v-if="position" class="feifei-highlight-background" :style="{ ...position, opacity: visible ? 1 : 0 }" aria-hidden="true"></span>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const root = ref<HTMLElement>()
const visible = ref(false)
const position = ref<{ transform: string; width: string; height: string }>()
let mutations: MutationObserver | undefined
let resize: ResizeObserver | undefined

// custom: 首次直接定位选中项，后续从当前位置平滑过渡；不使用会越过终点的弹簧曲线。
const show = (item: HTMLElement | null) => {
  if (!item || !root.value || !item.offsetWidth) {
    visible.value = false
    return
  }
  visible.value = true
  position.value = {
    transform: `translate(${item.offsetLeft}px, ${item.offsetTop}px)`,
    width: `${item.offsetWidth}px`,
    height: `${item.offsetHeight}px`,
  }
}
const syncSelected = () => {
  const expanded = root.value?.querySelector<HTMLElement>(':scope > [aria-expanded="true"]')
  const selected = root.value?.querySelector<HTMLElement>(':scope > [aria-current="page"], :scope > [aria-pressed="true"]')
  show(expanded ?? selected ?? null)
}
const preview = (event: Event) => {
  const item = (event.target as Element).closest<HTMLElement>('a, button')
  if (item && item.parentElement === root.value && !item.matches(':disabled')) show(item)
}
const restoreFocus = (event: FocusEvent) => {
  if (!root.value?.contains(event.relatedTarget as Node | null)) syncSelected()
}

onMounted(() => {
  syncSelected()
  mutations = new MutationObserver(syncSelected)
  mutations.observe(root.value!, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-expanded'] })
  resize = new ResizeObserver(() => {
    const hovered = root.value?.querySelector<HTMLElement>(':scope > a:hover, :scope > button:hover:not(:disabled)')
    if (hovered) show(hovered)
    else syncSelected()
  })
  resize.observe(root.value!)
})
onUnmounted(() => {
  mutations?.disconnect()
  resize?.disconnect()
})
</script>

<style scoped>
.feifei-highlight { position: relative; isolation: isolate; }
.feifei-highlight-background {
  position: absolute;
  top: 0;
  left: 0;
  z-index: -1;
  pointer-events: none;
  border-radius: inherit;
  background: var(--ui-bg-muted);
  transition: transform 240ms cubic-bezier(.4, 0, .2, 1), width 240ms ease, height 240ms ease, opacity 160ms ease;
}
.feifei-highlight:not(.is-ready) :deep([aria-current="page"]),
.feifei-highlight:not(.is-ready) :deep([aria-pressed="true"]),
.feifei-highlight:not(.is-ready) :deep(> [aria-expanded="true"]) { background: var(--ui-bg-muted); }
.feifei-highlight.is-ready :deep(> a),
.feifei-highlight.is-ready :deep(> button) { background: transparent !important; }
@media (prefers-reduced-motion: reduce) {
  .feifei-highlight-background { transition: none; }
}
</style>
