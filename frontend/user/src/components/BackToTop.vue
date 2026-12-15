<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="opacity-0 scale-90"
    enter-to-class="opacity-100 scale-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="opacity-100 scale-100"
    leave-to-class="opacity-0 scale-90"
  >
    <Button
      v-if="visible || launching"
      variant="secondary"
      size="icon"
      @click="scrollToTop"
      class="back-to-top fixed right-4 md:right-6 z-30 lg:z-40 h-11 w-11 rounded-full border shadow-lg transition-all hover:shadow-xl hover:-translate-y-0.5 [&_svg]:size-5"
      :aria-label="t('common.backToTop')"
      :class="{ 'rocket-top': mobileRocket, 'is-launching': launching }"
      :disabled="launching"
    >
      <ChevronUp v-if="!mobileRocket" />
      <template v-if="mobileRocket">
        <svg class="scroll-ring" viewBox="0 0 44 44" aria-hidden="true">
          <circle class="ring-track" cx="22" cy="22" r="20" />
          <circle class="ring-progress" cx="22" cy="22" r="20" pathLength="100" :stroke-dasharray="`${progress * 100} 100`" />
        </svg>
        <span class="rocket-stage" aria-hidden="true">
          <span class="rocket-ship"><Rocket /><span class="rocket-flame" /></span>
        </span>
      </template>
    </Button>
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronUp, Rocket } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'

const { t } = useI18n()
const props = defineProps<{ mobileRocket?: boolean }>()
const visible = ref(false)
const progress = ref(0)
const launching = ref(false)
let frame = 0
let launchTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined

// custom: Meng菲菲共用火箭进度环，滚动测量合并到每帧一次。
const updateScroll = () => {
  frame = 0
  visible.value = window.scrollY > 400
  const range = document.documentElement.scrollHeight - window.innerHeight
  progress.value = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
}
const onScroll = () => { if (!frame) frame = requestAnimationFrame(updateScroll) }

const scrollToTop = () => {
  if (launching.value) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (props.mobileRocket && !reducedMotion) {
    launching.value = true
    launchTimer = setTimeout(() => { launching.value = false }, 650)
  }
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
}

onMounted(() => {
  updateScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  if (props.mobileRocket) {
    resizeObserver = new ResizeObserver(onScroll)
    resizeObserver.observe(document.body)
  }
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  cancelAnimationFrame(frame)
  clearTimeout(launchTimer)
  resizeObserver?.disconnect()
})
</script>

<style scoped>
/* Mobile: sit above bottom nav (h-14 = 3.5rem) + safe area, with breathing room */
.back-to-top {
  bottom: calc(3.5rem + env(safe-area-inset-bottom, 0px) + 1rem);
}
.scroll-ring, .rocket-stage { display: none; }
.rocket-top {
  bottom: calc(5.25rem + env(safe-area-inset-bottom, 0px));
  isolation: isolate;
  overflow: visible;
  border: 0;
  background: var(--ui-bg-elevated);
  color: var(--ui-accent);
  transition: opacity 200ms, transform 200ms;
}
.rocket-top:disabled { opacity: 1; }
.rocket-top .scroll-ring {
  display: block;
  position: absolute;
  inset: 0;
  width: 44px;
  height: 44px;
  transform: rotate(-90deg);
  fill: none;
  stroke-width: 1.8;
  pointer-events: none;
}
.ring-track { stroke: var(--ui-border); }
.ring-progress { stroke: currentColor; stroke-linecap: round; }
.rocket-stage { display: grid; place-items: center; width: 100%; height: 100%; pointer-events: none; }
.rocket-ship { position: relative; display: grid; place-items: center; transform: rotate(-45deg); }
.rocket-flame {
  position: absolute;
  top: 100%;
  left: 50%;
  width: 6px;
  height: 18px;
  border-radius: 50%;
  background: linear-gradient(to bottom, var(--ui-warning), transparent);
  opacity: 0;
  transform: translateX(-50%);
}
.is-launching .rocket-ship { animation: rocket-launch 650ms cubic-bezier(.4, 0, .2, 1) both; }
.is-launching .rocket-flame { animation: rocket-burn 650ms ease-out both; }
@keyframes rocket-launch {
  0% { transform: translateY(0) rotate(-45deg); opacity: 1; }
  18% { transform: translateY(3px) rotate(-45deg); opacity: 1; }
  70%, 100% { transform: translateY(-160px) rotate(-45deg); opacity: 0; }
}
@keyframes rocket-burn {
  0%, 100% { opacity: 0; }
  18%, 60% { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .back-to-top, .rocket-ship, .rocket-flame { animation: none !important; transition: none !important; }
}
@media (min-width: 1024px) {
  .back-to-top {
    bottom: 1.5rem;
  }
}
</style>
