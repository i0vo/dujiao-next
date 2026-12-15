<template>
  <div class="mengfeifei-scope flex min-h-screen min-w-0 flex-col" :style="{ '--feifei-footer-offset': `${footerOffset}px` }">
    <MengFeifeiNavbar />
    <main class="min-w-0 flex-1"><slot /></main>
    <div class="h-[calc(5rem+env(safe-area-inset-bottom,0px))] shrink-0 lg:hidden" aria-hidden="true" />
    <div ref="footerBoundary"><MengFeifeiFooter /></div>
    <div class="feifei-back-top container pointer-events-none fixed inset-x-0 z-40 mx-auto h-0">
      <BackToTop mobile-rocket class="pointer-events-auto" />
    </div>
    <MobileBottomNav app-style />
  </div>
</template>

<script setup lang="ts">
// custom: Meng菲菲沿用默认模板外观，页面与导航独立维护。
import { ref, onMounted, onUnmounted } from 'vue'
import MengFeifeiNavbar from '../components/MengFeifeiNavbar.vue'
import MengFeifeiFooter from '../components/MengFeifeiFooter.vue'
import BackToTop from '../../../components/BackToTop.vue'
import MobileBottomNav from '../../../components/MobileBottomNav.vue'

// custom: 共用页脚边界测量，底栏与火箭停在页脚上方，滚动每帧最多测量一次。
const footerBoundary = ref<HTMLElement>()
const footerOffset = ref(0)
let frame = 0
let observer: ResizeObserver | undefined
const measureFooter = () => {
  frame = 0
  footerOffset.value = window.innerWidth < 1024 && footerBoundary.value
    ? Math.max(0, window.innerHeight - footerBoundary.value.getBoundingClientRect().top)
    : 0
}
const scheduleMeasure = () => {
  if (!frame) frame = requestAnimationFrame(measureFooter)
}
onMounted(() => {
  measureFooter()
  window.addEventListener('scroll', scheduleMeasure, { passive: true })
  window.addEventListener('resize', scheduleMeasure)
  observer = new ResizeObserver(scheduleMeasure)
  observer.observe(document.body)
})
onUnmounted(() => {
  window.removeEventListener('scroll', scheduleMeasure)
  window.removeEventListener('resize', scheduleMeasure)
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>

<style scoped>
/* custom: 与商品目录共用 container，按钮随内容右边缘对齐。 */
.feifei-back-top {
  bottom: calc(5.25rem + env(safe-area-inset-bottom, 0px) + var(--feifei-footer-offset, 0px));
}
.feifei-back-top :deep(.rocket-top) {
  position: absolute;
  right: 1rem;
  bottom: 0;
}
@media (min-width: 1024px) {
  .feifei-back-top { bottom: 2rem; }
}
</style>
