<template>
  <!-- custom: 趣味轨道装饰替换页脚链接，保持原有页脚边界供移动导航停靠。 -->
  <footer class="mengfeifei-footer border-t border-border/50 bg-card/40 text-muted-foreground">
    <div class="container mx-auto flex min-h-20 items-center justify-between gap-4 px-4 py-3">
      <router-link to="/" class="flex min-w-0 items-center gap-2 text-foreground transition-opacity hover:opacity-75">
        <img v-if="brandLogo" :src="brandLogo" :alt="brandSiteName" class="h-6 max-w-24 object-contain" />
        <span v-else class="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-foreground text-xs font-bold text-background">{{ brandInitial }}</span>
        <span class="truncate text-xs font-semibold">{{ brandSiteName }}</span>
      </router-link>
      <div class="footer-orbit shrink-0" aria-hidden="true">
        <svg viewBox="0 0 176 56" fill="none" focusable="false">
          <path class="orbit-trail" d="M2 28H30M146 28H174" />
          <ellipse class="orbit-ring" cx="88" cy="28" rx="53" ry="16" transform="rotate(-12 88 28)" />
          <ellipse class="orbit-ring orbit-ring-faint" cx="88" cy="28" rx="43" ry="23" transform="rotate(16 88 28)" />
          <g class="orbit-satellite"><circle cx="139" cy="17" r="2.5" fill="currentColor" /></g>
          <g class="orbit-satellite orbit-satellite-reverse"><circle cx="48" cy="14" r="1.5" fill="currentColor" /></g>
          <g class="orbit-planet">
            <circle cx="88" cy="28" r="10" fill="var(--ui-bg-elevated)" stroke="currentColor" stroke-opacity=".45" />
            <path d="M79 31C85 34 93 31 98 25M83 21L84 21M92 34L93 34" stroke="currentColor" stroke-opacity=".5" stroke-linecap="round" />
          </g>
          <path class="orbit-spark" d="M117 7V13M114 10H120M61 43V47M59 45H63" />
        </svg>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { useFooterConfig } from '../../../composables/useFooterConfig'

const { brandSiteName, brandInitial, brandLogo } = useFooterConfig()
</script>

<style scoped>
.mengfeifei-footer { transition: background-color var(--ui-duration-normal), border-color var(--ui-duration-normal); }
.footer-orbit { width: 176px; color: hsl(var(--foreground) / .55); }
.footer-orbit svg { display: block; width: 100%; height: 56px; overflow: visible; }
.orbit-ring, .orbit-trail, .orbit-spark { stroke: currentColor; stroke-width: .75; }
.orbit-ring { opacity: .35; }
.orbit-ring-faint { opacity: .17; }
.orbit-trail { opacity: .15; }
.orbit-spark { opacity: .45; }
.orbit-satellite { transform-origin: 88px 28px; animation: orbit-turn 24s linear infinite; }
.orbit-satellite-reverse { animation-duration: 32s; animation-direction: reverse; opacity: .6; }
.orbit-planet { animation: planet-float 6s ease-in-out infinite; }
.footer-orbit:hover svg * { animation-play-state: paused; }
.mengfeifei-footer a:focus-visible { outline: 2px solid var(--ui-accent); outline-offset: 4px; border-radius: 4px; }
@keyframes orbit-turn { to { transform: rotate(360deg); } }
@keyframes planet-float { 50% { transform: translateY(-2px); } }
@media (max-width: 767px) { .footer-orbit { width: 136px; } }
@media (prefers-reduced-motion: reduce) { .footer-orbit svg * { animation: none; } }
</style>
