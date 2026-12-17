<template>
  <!-- Theme Switcher -->
  <Button variant="ghost" size="icon" class="feifei-theme-toggle text-muted-foreground"
    :aria-label="t('navbar.toggleTheme')" :title="t('navbar.toggleTheme')" :aria-pressed="themeIntent === 'dark'" @click="changeTheme">
    <svg class="feifei-theme-glyph h-4 w-4" :class="{ 'is-moon': theme !== 'dark' }" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <mask :id="themeMaskId" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path fill="white" d="M0 0h24v24H0z" />
          <circle class="feifei-moon-cutout" cx="18" cy="6" r="8" fill="black" />
        </mask>
      </defs>
      <g :mask="`url(#${themeMaskId})`"><circle class="feifei-sun-core" cx="12" cy="12" r="8" fill="currentColor" /></g>
      <g class="feifei-sun-rays" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
      </g>
    </svg>
  </Button>

  <Button variant="ghost" size="icon" class="feifei-background-toggle text-muted-foreground"
    :aria-label="t('navbar.toggleBackground')" :title="t(background === 'none' ? 'navbar.backgroundSnow' : background === 'snow' ? 'navbar.backgroundGalaxy' : 'navbar.backgroundNone')"
    :aria-pressed="background !== 'none'" :data-background="background" @click="toggleBackground">
    <span class="feifei-background-glyph" :class="`is-${background}`" aria-hidden="true">
      <CircleOff class="background-none h-4 w-4" />
      <Snowflake class="background-snow h-4 w-4" />
      <Orbit class="background-galaxy h-4 w-4" />
    </span>
  </Button>

  <!-- Language Switcher -->
  <Popover v-model:open="langOpen">
    <PopoverTrigger as-child>
      <Button variant="ghost" size="icon" class="feifei-language-trigger text-muted-foreground"
        :aria-label="`${t('navbar.selectLanguage')} · ${currentLocale}`" :title="currentLocale" :class="[{ 'is-open': langOpen }, desktopLanguageOnly ? 'hidden lg:inline-flex' : '']">
        <MengFeifeiLanguageFlag :code="appStore.locale" class="feifei-language-flag" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" :side-offset="8" :aria-label="t('navbar.selectLanguage')" class="feifei-language-menu w-44 rounded-xl p-1">
      <MengFeifeiHighlight class="rounded-lg">
        <button v-for="lang in languages" :key="lang.code" @click="changeLanguage(lang.code)"
          class="feifei-language-option flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left"
          :aria-pressed="appStore.locale === lang.code">
          <MengFeifeiLanguageFlag :code="lang.code" class="feifei-language-flag h-4 w-6" />
          <span class="min-w-0 flex-1 text-xs font-medium">{{ lang.name }}</span>
          <Check v-if="appStore.locale === lang.code" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </MengFeifeiHighlight>
    </PopoverContent>
  </Popover>

</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, Snowflake, Orbit, CircleOff } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAppStore } from '../../../stores/app'
import { useTheme, themeTransitioning } from '../../../utils/theme'
import { useBackground } from '../../../utils/background'
import MengFeifeiLanguageFlag from './MengFeifeiLanguageFlag.vue'
import MengFeifeiHighlight from './MengFeifeiHighlight.vue'

// custom: 店面与分销中心复用同一套可逆主题动画和语言滑块。
defineProps<{ desktopLanguageOnly?: boolean }>()
const { t } = useI18n()
const appStore = useAppStore()
const { theme, toggleTheme } = useTheme()
const { background, toggleBackground } = useBackground()
const langOpen = ref(false)
const languages = [
  { code: 'zh-CN', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'en-US', name: 'English' },
]
const currentLocale = computed(() => languages.find(lang => lang.code === appStore.locale)?.name ?? appStore.locale)
const changeLanguage = (code: string) => {
  appStore.setLocale(code)
  langOpen.value = false
}

const themeMaskId = `feifei-theme-${useId()}`
const themeIntent = ref(theme.value)
let themeBase = theme.value
let activeThemeTransition: ViewTransition | undefined
let themeAnimation: Animation | undefined
let themeIconAnimations: Animation[] = []
let themeButtonRect: DOMRect | undefined
let backgroundButtonRect: DOMRect | undefined

// 快照期间浏览器可能将命中目标提升为 html，仅转交按钮范围内的主键点击。
const onThemeSnapshotClick = (event: MouseEvent) => {
  if (!themeTransitioning.value || event.target !== document.documentElement || event.button !== 0 || !themeButtonRect) return
  if (backgroundButtonRect && event.clientX >= backgroundButtonRect.left && event.clientX <= backgroundButtonRect.right &&
    event.clientY >= backgroundButtonRect.top && event.clientY <= backgroundButtonRect.bottom) {
    toggleBackground()
    return
  }
  const { left, right, top, bottom } = themeButtonRect
  if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) {
    void changeTheme(event)
  }
}
onMounted(() => document.addEventListener('click', onThemeSnapshotClick, true))

// custom: 一轮快照反复正放/倒放，连点只改变方向，不丢点击、不重建整页快照。
const changeTheme = async (event: MouseEvent) => {
  themeIntent.value = (themeTransitioning.value ? themeIntent.value : theme.value) === 'dark' ? 'light' : 'dark'
  if (themeTransitioning.value) {
    if (themeAnimation) {
      themeAnimation.updatePlaybackRate(themeIntent.value === themeBase ? -1 : 1)
      themeAnimation.play()
      for (const iconAnimation of themeIconAnimations) {
        iconAnimation.updatePlaybackRate(themeIntent.value === themeBase ? -1 : 1)
        iconAnimation.play()
      }
    }
    return
  }
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    toggleTheme()
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  themeButtonRect = rect
  backgroundButtonRect = (event.currentTarget as HTMLElement).parentElement?.querySelector('.feifei-background-toggle')?.getBoundingClientRect()
  const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  const radius = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y))
  const circle = [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${radius}px at ${origin.x}px ${origin.y}px)`]
  const root = document.documentElement
  themeBase = theme.value
  const retracting = themeBase === 'dark'
  themeTransitioning.value = true
  const compact = matchMedia('(max-width: 1023px), (pointer: coarse)').matches
  root.classList.add('feifei-theme-transition')
  root.classList.toggle('feifei-theme-compact', compact)
  root.classList.toggle('feifei-theme-retract', retracting)
  const transition = document.startViewTransition(async () => {
    toggleTheme()
    await nextTick()
  })
  activeThemeTransition = transition
  try {
    await Promise.all([
      transition.updateCallbackDone,
      transition.finished,
      transition.ready.then(async () => {
        // 深色始终是上层圆形：进入时展开，退出时沿同一路径收回。
        const animation = root.animate(compact ? { opacity: retracting ? [1, 0] : [0, 1] } : { clipPath: retracting ? [...circle].reverse() : circle }, {
          duration: compact ? 220 : 420,
          easing: 'cubic-bezier(.4, 0, .6, 1)',
          pseudoElement: retracting ? '::view-transition-old(root)' : '::view-transition-new(root)',
          fill: 'both',
        })
        themeAnimation = animation
        themeIconAnimations = [
          root.animate([
            { opacity: 1, transform: 'rotate(0deg) scale(1)' },
            { opacity: 0, transform: 'rotate(90deg) scale(.65)' },
          ], { duration: compact ? 220 : 420, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'both', pseudoElement: '::view-transition-old(feifei-theme-icon)' }),
          root.animate([
            { opacity: 0, transform: 'rotate(-90deg) scale(.65)' },
            { opacity: 1, transform: 'rotate(0deg) scale(1)' },
          ], { duration: compact ? 220 : 420, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'both', pseudoElement: '::view-transition-new(feifei-theme-icon)' }),
        ]
        if (themeIntent.value === themeBase) {
          animation.updatePlaybackRate(-1)
          for (const iconAnimation of themeIconAnimations) iconAnimation.updatePlaybackRate(-1)
        }
        // pending 阶段 startTime 为 null，直接赋给图标会将它暂停并阻止快照结束。
        await Promise.all([animation.ready, ...themeIconAnimations.map(iconAnimation => iconAnimation.ready)])
        for (const iconAnimation of themeIconAnimations) iconAnimation.startTime = animation.startTime
        await animation.finished
        // 回到起点时，先同步真实页面，再释放快照，避免结束一帧闪回。
        if (theme.value !== themeIntent.value) {
          toggleTheme()
          await nextTick()
        }
      }, () => undefined),
    ])
    // 浏览器可能跳过快照，仍以最后一次点击为准。
    if (theme.value !== themeIntent.value) {
      toggleTheme()
      await nextTick()
    }
  } finally {
    transition.skipTransition()
    themeAnimation?.cancel()
    themeAnimation = undefined
    for (const iconAnimation of themeIconAnimations) iconAnimation.cancel()
    themeIconAnimations = []
    activeThemeTransition = undefined
    root.classList.remove('feifei-theme-transition', 'feifei-theme-retract', 'feifei-theme-compact')
    themeTransitioning.value = false
    themeButtonRect = undefined
    backgroundButtonRect = undefined
  }
}


onUnmounted(() => {
  activeThemeTransition?.skipTransition()
  document.removeEventListener('click', onThemeSnapshotClick, true)
})
</script>

<style scoped>
.feifei-theme-toggle, .feifei-background-toggle, .feifei-language-trigger { position: relative; padding: 0; flex-shrink: 0; }
.feifei-theme-toggle::before, .feifei-background-toggle::before, .feifei-language-trigger::before {
  content: ''; position: absolute; inset: 3px; border-radius: 6px; z-index: -1;
  background: var(--ui-bg-muted); opacity: 0; transition: opacity 180ms ease;
}
.feifei-theme-toggle[aria-pressed="true"]::before, .feifei-background-toggle[aria-pressed="true"]::before,
.feifei-language-trigger.is-open::before { opacity: 1; }
@media (hover: hover) { .feifei-theme-toggle:hover::before, .feifei-background-toggle:hover::before, .feifei-language-trigger:hover::before { opacity: 1; } }
.feifei-background-glyph { position: relative; display: block; width: 16px; height: 16px; }
.feifei-background-glyph svg { position: absolute; inset: 0; transition: transform 280ms ease, opacity 280ms ease; }
.feifei-background-glyph svg { opacity: 0; transform: rotate(-90deg) scale(.6); }
.is-none .background-none, .is-snow .background-snow, .is-galaxy .background-galaxy { opacity: 1; transform: rotate(0) scale(1); }
@media (prefers-reduced-motion: reduce) { .feifei-background-glyph svg { transition: none; } }
.feifei-language-trigger :deep(svg) { width: 24px; height: 16px; }
.feifei-language-menu {
  background: color-mix(in srgb, var(--ui-bg-elevated) 68%, transparent);
  border-color: color-mix(in srgb, var(--ui-border) 65%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  backdrop-filter: blur(24px) saturate(140%);
  box-shadow: 0 8px 28px -12px color-mix(in srgb, var(--ui-text-primary) 24%, transparent);
}
.feifei-language-option { color: var(--ui-text-secondary); transition: background-color 180ms ease, color 180ms ease; }
.feifei-language-option:hover, .feifei-language-option[aria-pressed="true"] { background: var(--ui-bg-muted); color: var(--ui-text-primary); }
.feifei-language-option:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: -2px; }
.feifei-language-flag { box-shadow: 0 0 0 1px var(--ui-border); }
@media (prefers-reduced-motion: reduce) { .feifei-language-option { transition: none; } .feifei-language-menu { animation: none !important; } }
.feifei-theme-glyph { view-transition-name: feifei-theme-icon; overflow: visible; }
.feifei-theme-glyph, .feifei-sun-core, .feifei-sun-rays, .feifei-moon-cutout {
  transform-origin: 12px 12px;
  transition: transform 420ms cubic-bezier(.22, 1, .36, 1), opacity 300ms ease;
}
.feifei-sun-core { transform: scale(.55); }
.feifei-moon-cutout { transform: translate(12px, -12px); }
.feifei-sun-rays { opacity: 1; }
.is-moon .feifei-sun-core { transform: scale(1); }
.is-moon .feifei-moon-cutout { transform: translate(0, 0); }
.is-moon .feifei-sun-rays { opacity: 0; transform: rotate(45deg) scale(.6); }
.feifei-theme-glyph.is-moon { transform: rotate(-15deg); }

.feifei-language-trigger.is-open { color: var(--ui-text-primary); }
.feifei-theme-toggle, .feifei-background-toggle, .feifei-language-trigger { width: 32px; height: 32px; border-radius: 6px; }
@media (pointer: coarse) { .feifei-theme-toggle, .feifei-background-toggle, .feifei-language-trigger { min-width: 44px; min-height: 44px; } .feifei-language-option { min-height: 44px; } }
@media (prefers-reduced-motion: reduce) { .feifei-theme-glyph, .feifei-theme-glyph * { transition: none; } }
</style>

<style>
/* custom: 图标独立快照，由同一动画时间轴控制旋转、交叠与连点反向。 */
html.feifei-theme-transition::view-transition-group(feifei-theme-icon) { animation: none; }
html.feifei-theme-transition::view-transition-old(feifei-theme-icon),
html.feifei-theme-transition::view-transition-new(feifei-theme-icon) {
  animation: none;
  mix-blend-mode: normal;
}
@media (prefers-reduced-motion: reduce) {
  html::view-transition-old(feifei-theme-icon), html::view-transition-new(feifei-theme-icon) { animation: none !important; }
}
html.feifei-theme-transition::view-transition-group(root) {
  animation: none;
}
html.feifei-theme-transition::view-transition-image-pair(root) {
  isolation: isolate;
}
html.feifei-theme-transition::view-transition-old(root),
html.feifei-theme-transition::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
  opacity: 1;
}
html.feifei-theme-transition::view-transition-old(root) { z-index: 1; }
html.feifei-theme-transition::view-transition-new(root) { z-index: 2; }
html.feifei-theme-retract::view-transition-old(root) { z-index: 2; }
html.feifei-theme-retract::view-transition-new(root) { z-index: 1; }
/* 快照层不接管输入，扩散期间按钮仍能响应触摸、鼠标与键盘。 */
html.feifei-theme-transition::view-transition,
html.feifei-theme-transition::view-transition-group(*),
html.feifei-theme-transition::view-transition-image-pair(*),
html.feifei-theme-transition::view-transition-old(*),
html.feifei-theme-transition::view-transition-new(*) { pointer-events: none; }
html.feifei-theme-compact::view-transition-group(root) { animation: none; }
html.feifei-theme-transition:not(.feifei-theme-compact) *, html.feifei-theme-transition:not(.feifei-theme-compact) *::before, html.feifei-theme-transition:not(.feifei-theme-compact) *::after {
  transition: none !important;
  animation-play-state: paused !important;
}
</style>
