<template>
  <div ref="containerRef" class="ambient-background" aria-hidden="true" :data-background="background">
    <canvas ref="snowRef" class="ambient-layer" :class="{ 'is-active': background === 'snow' }" @transitionend="settle('snow', $event)"></canvas>
    <canvas ref="galaxyRef" class="ambient-layer" :class="{ 'is-active': background === 'galaxy' }" @transitionend="settle('galaxy', $event)"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { createPixelSnow } from '../utils/pixelSnow'
import { createGalaxy } from '../utils/galaxy'
import { useTheme, themeTransitioning } from '../utils/theme'
import { useBackground } from '../utils/background'

const containerRef = shallowRef<HTMLDivElement | null>(null)
const snowRef = shallowRef<HTMLCanvasElement | null>(null)
const galaxyRef = shallowRef<HTMLCanvasElement | null>(null)
const { theme } = useTheme()
const { background } = useBackground()
let snow: ReturnType<typeof createPixelSnow>
let galaxy: ReturnType<typeof createGalaxy>
let cleanup = () => {}
const prepare = () => {
  if (!containerRef.value) return
  if (background.value === 'snow' && !snow) snow = createPixelSnow(containerRef.value, snowRef.value!, () => theme.value === 'light')
  if (background.value === 'galaxy' && !galaxy) galaxy = createGalaxy(containerRef.value, galaxyRef.value!, () => theme.value === 'light')
  snow?.setActive(!themeTransitioning.value && (background.value === 'snow' || Number(getComputedStyle(snowRef.value!).opacity) > 0))
  galaxy?.setActive(!themeTransitioning.value && (background.value === 'galaxy' || Number(getComputedStyle(galaxyRef.value!).opacity) > 0))
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    snow?.setActive(background.value === 'snow')
    galaxy?.setActive(background.value === 'galaxy')
  }
}
// custom: CSS reverses the current blend on rapid clicks; pause the outgoing renderer after its fade.
const settle = (kind: 'snow' | 'galaxy', event: TransitionEvent) => {
  if (event.propertyName !== 'opacity') return
  if (kind !== background.value) (kind === 'snow' ? snow : galaxy)?.setActive(false)
}
onMounted(() => {
  const onLost = (event: Event) => { event.preventDefault(); galaxy?.dispose(); galaxy = undefined }
  const onRestored = () => {
    if (background.value === 'galaxy') prepare()
  }
  galaxyRef.value!.addEventListener('webglcontextlost', onLost)
  galaxyRef.value!.addEventListener('webglcontextrestored', onRestored)
  prepare()
  const warm = () => {
    if (background.value !== 'none' && !galaxy && containerRef.value && galaxyRef.value) {
      galaxy = createGalaxy(containerRef.value, galaxyRef.value, () => theme.value === 'light')
      galaxy?.setActive(false)
    }
  }
  const idle = window.requestIdleCallback?.(warm)
  cleanup = () => {
    if (idle !== undefined) window.cancelIdleCallback(idle)
    galaxyRef.value?.removeEventListener('webglcontextlost', onLost)
    galaxyRef.value?.removeEventListener('webglcontextrestored', onRestored)
    snow?.dispose()
    galaxy?.dispose()
  }
})
watch(background, prepare, { flush: 'pre' })
watch(theme, () => { snow?.refresh(); galaxy?.refresh() }, { flush: 'post' })
watch(themeTransitioning, paused => {
  // Freeze the underlying canvases during whole-page snapshots; resume only the selected effect.
  snow?.setActive(!paused && background.value === 'snow')
  galaxy?.setActive(!paused && background.value === 'galaxy')
}, { flush: 'sync' })
onBeforeUnmount(() => cleanup())
</script>

<style scoped>
.ambient-background {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  contain: strict;
}
.ambient-layer { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; transition: opacity 280ms ease; }
.ambient-layer.is-active { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .ambient-layer { transition: none; } }
@media print { .ambient-background { display: none; } }
</style>
