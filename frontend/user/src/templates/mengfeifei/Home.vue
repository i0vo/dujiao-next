<template>
  <div class="home-page min-h-screen bg-background text-foreground">
    <!-- Hero：banner，卡片模式下右侧并排最新动态 -->
    <section v-if="showHeroSection" class="relative z-10 pt-24">
      <div class="container mx-auto grid gap-4 px-4 lg:grid-cols-12">
        <div v-if="bannerLoading" class="theme-skeleton" :class="[bannerSizeClass, 'lg:col-span-12']"></div>
        <div
          v-else
          class="relative isolate flex flex-col justify-end overflow-hidden bg-neutral-900 p-5 md:p-9"
          :class="[bannerSizeClass, 'lg:col-span-12']"
          @touchstart="onBannerTouchStart"
          @touchend="onBannerTouchEnd"
        >
          <Transition name="banner-fade" mode="out-in">
            <img v-if="heroImage" :src="heroImage" :key="heroImage" alt="" class="absolute inset-0 -z-10 h-full w-full object-cover" />
          </Transition>
          <!-- 只压暗文字所在的左下角，图片其余部分保持原色 -->
          <div class="absolute inset-0 -z-10 bg-gradient-to-tr from-black/65 via-black/20 to-transparent"></div>

          <h1 class="hero-title line-clamp-2 max-w-[16em] text-2xl font-bold text-white md:text-[40px]">{{ heroTitle }}</h1>
          <p class="mt-2.5 hidden max-w-xl truncate text-[15px] text-white/80 md:block">{{ heroSubtitle }}</p>
          <button
            type="button"
            class="mt-3.5 h-9 w-fit rounded-full bg-neutral-50 px-4 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:mt-5 md:h-10 md:px-5"
            @click="goToHeroLink"
          >
            {{ heroPrimaryButtonText }}
          </button>

          <!-- 当前项是一条随自动轮播走完的进度条 -->
          <div v-if="bannerCount > 1" class="absolute bottom-2 right-5 flex items-center gap-1.5 md:bottom-5 md:right-7">
            <button
              v-for="(_, index) in banners"
              :key="`hero-dot-${index}`"
              type="button"
              class="group/dot py-2"
              :aria-label="t('common.switchBanner', { n: index + 1 })"
              :aria-current="index === currentBannerIndex"
              @click="selectHeroBanner(index)"
            >
              <span
                class="block h-1.5 overflow-hidden rounded-full transition-all"
                :class="index === currentBannerIndex ? 'w-8 bg-neutral-50/35' : 'w-1.5 bg-neutral-50/50 group-hover/dot:bg-neutral-50/80'"
              >
                <span v-if="index === currentBannerIndex" :key="currentBannerIndex" class="hero-progress block h-full rounded-full bg-neutral-50"></span>
              </span>
            </button>
          </div>
        </div>

      </div>
    </section>

    <ProductCatalog
      class="pb-5 md:pb-6"
      :class="showHeroSection ? 'pt-5 lg:pt-6' : 'pt-24'"
      layout="list"
      virtual
      @category-name="seoCategoryName = $event"
    >
      <!-- custom: 最新公告紧邻搜索入口，独立于下方文章列表。 -->
      <template #before-search>
        <section v-if="noticeEnabled && (noticeLoading || noticeError || latestNotice)" class="recent-notice relative mb-4 flex h-[248px] flex-col rounded-xl border border-border/60 border-b-2 bg-card/40" :aria-label="t('nav.notice')" @pointerenter="onNoticePointerEnter" @pointerleave="onNoticePointerLeave" @focusin="onNoticeFocusIn" @focusout="onNoticeFocusOut">
          <svg class="notice-waves" viewBox="0 0 320 180" fill="none" aria-hidden="true" focusable="false">
            <g class="notice-grid"><path d="M210 0 320 55M175 0 320 72M150 8 320 98M138 43 320 125M132 80 320 153M150 122 320 177" /><path d="M215 0 160 180M258 0 203 180M301 0 246 180M320 42 278 180" /></g>
            <g class="notice-dots"><circle cx="222" cy="72" r="2.5" /><circle cx="282" cy="112" r="2" /><circle cx="304" cy="48" r="1.75" /></g>
          </svg>
          <div v-if="noticeLoading" class="flex h-[100px] items-center gap-3 px-4" role="status" :aria-label="t('common.loading')">
            <span class="theme-skeleton h-8 w-8 shrink-0 rounded-lg" />
            <div class="flex-1 space-y-2"><span class="theme-skeleton block h-3 w-32 rounded" /><span class="theme-skeleton block h-3 w-3/4 rounded" /></div>
          </div>
          <div v-else-if="noticeError" class="flex min-h-16 items-center gap-3 px-3.5 text-xs text-muted-foreground" role="status">
            <Bell class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="min-w-0 flex-1">{{ t('home.recentActivity') }} · {{ t('emptyState.error') }}</span>
            <button type="button" class="min-h-11 px-2 font-medium text-foreground underline-offset-4 hover:underline" @click="loadLatestNotice">{{ t('common.retry') }}</button>
          </div>
          <div v-else-if="latestNotice" class="flex min-h-0 flex-1 flex-col px-4 py-3">
            <div class="mb-2 flex h-4 items-center justify-between gap-3">
              <span class="notice-label inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-foreground"><span class="notice-beacon flex h-6 w-6 items-center justify-center rounded-md bg-secondary text-foreground"><Bell class="h-3.5 w-3.5" aria-hidden="true" /></span><span class="relative pb-1">{{ t('nav.notice') }}<span class="absolute inset-x-0 bottom-0 h-px bg-foreground/40" aria-hidden="true"></span></span></span>
              <div v-if="notices.length > 1" class="flex items-center gap-1" aria-hidden="true">
                <span v-for="notice in notices" :key="notice.slug" class="notice-dot h-[3px] w-3 overflow-hidden rounded-full bg-muted-foreground/15"><span class="block h-full w-full origin-left rounded-full bg-foreground/65" :class="notice.slug === latestNotice.slug ? 'scale-x-100' : 'scale-x-0'" /></span>
              </div>
            </div>
            <div class="relative grid min-h-0 flex-1 overflow-hidden">
              <Transition :name="noticeTransition">
                <div :key="latestNotice.slug" class="notice-link group col-start-1 row-start-1 flex h-full min-h-0 min-w-0 items-start gap-3 rounded-sm">
                  <div class="notice-content min-h-0 min-w-0 flex-1 overflow-auto pr-2 text-[12px] leading-5 text-muted-foreground md:text-[13px]" v-html="noticeContent"></div>
                </div>
              </Transition>
            </div>
          </div>
          <div v-if="latestNotice" class="notice-progress" :style="{ width: `${((noticeIndex + 1) / Math.max(notices.length, 1)) * 100}%` }" aria-hidden="true"></div>
        </section>
      </template>
    </ProductCatalog>



    <AnnouncementModal
      v-if="activeAnnouncement"
      :announcement="activeAnnouncement"
      :visible="announcementVisible"
      @update:visible="announcementVisible = $event"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Bell } from 'lucide-vue-next'
import { postAPI } from '../../api'
import { processHtmlForDisplay } from '../../utils/content'
import { useLocalized } from '../../composables/useProduct'
import { useBannerCarousel } from '../../composables/useBannerCarousel'
import { usePageSeo } from '../../composables/usePageSeo'
import { useAppStore } from '../../stores/app'
import ProductCatalog from '../../components/ProductCatalog.vue'
import AnnouncementModal from '../../components/AnnouncementModal.vue'
import { useAnnouncement, type HomeAnnouncement } from '../../composables/useAnnouncement'

const { t } = useI18n()
const { getLocalizedText } = useLocalized()
const appStore = useAppStore()

const navBuiltin = computed(() => (appStore.config?.nav_config as { builtin?: Record<string, boolean> } | undefined)?.builtin)
const noticeEnabled = computed(() => navBuiltin.value?.notice !== false)
// custom: 公告单独按发布时间读取，避免被最新博客挤出。
type RecentNotice = {
  slug: string
  title: Record<string, string>
  summary: Record<string, string>
  content: Record<string, string>
  published_at: string
}
const notices = ref<RecentNotice[]>([])
const noticeIndex = ref(0)
const latestNotice = computed(() => notices.value[noticeIndex.value] || null)
const noticeTimer = ref<ReturnType<typeof setInterval> | null>(null)
let noticeHovered = false
let noticeFocused = false
const noticeTransition = ref('notice-slide-x')
const noticeLoading = ref(true)
const noticeError = ref(false)
const noticeContent = computed(() => {
  const notice = latestNotice.value
  if (!notice) return ''
  return processHtmlForDisplay(getLocalizedText(notice.content) || getLocalizedText(notice.summary))
})
const loadLatestNotice = async () => {
  if (!noticeEnabled.value) return
  noticeLoading.value = true
  noticeError.value = false
  try {
    const response = await postAPI.list({ type: 'notice', page: 1, page_size: 5 })
    notices.value = response.data.data || []
    noticeIndex.value = 0
    startNoticeRotation()
  } catch (error) {
    noticeError.value = true
    console.error('Failed to load latest notice:', error)
  } finally {
    noticeLoading.value = false
  }
}
const startNoticeRotation = () => {
  pauseNoticeRotation()
  // custom: 减少动态效果仅关闭 CSS 位移动画，仍定时更新公告；触屏不触发悬停暂停。
  if (notices.value.length < 2 || document.hidden || noticeHovered || noticeFocused) return
  noticeTimer.value = setInterval(() => {
    noticeTransition.value = window.matchMedia('(max-width: 767px)').matches ? 'notice-slide-y' : 'notice-slide-x'
    noticeIndex.value = (noticeIndex.value + 1) % notices.value.length
  }, 5600)
}
const pauseNoticeRotation = () => { if (noticeTimer.value) { clearInterval(noticeTimer.value); noticeTimer.value = null } }
const onNoticePointerEnter = (event: PointerEvent) => {
  if (event.pointerType !== 'mouse') return
  noticeHovered = true
  pauseNoticeRotation()
}
const onNoticePointerLeave = (event: PointerEvent) => {
  if (event.pointerType !== 'mouse') return
  noticeHovered = false
  startNoticeRotation()
}
const onNoticeFocusIn = () => {
  noticeFocused = true
  pauseNoticeRotation()
}
const onNoticeFocusOut = (event: FocusEvent) => {
  if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return
  noticeFocused = false
  startNoticeRotation()
}
const onNoticeVisibility = () => { if (document.hidden) pauseNoticeRotation(); else startNoticeRotation() }

const { shouldShow } = useAnnouncement()
const activeAnnouncement = ref<HomeAnnouncement | null>(null)
const announcementVisible = ref(false)

// ==================== Banner Carousel ====================
const {
  banners,
  bannerLoading,
  currentBannerIndex,
  bannerCount,
  showHeroSection,
  heroImage,
  heroTitle,
  heroSubtitle,
  heroPrimaryButtonText,
  loadBanners,
  selectHeroBanner,
  goToHeroLink,
  onBannerTouchStart,
  onBannerTouchEnd,
  stopHeroAutoPlay,
} = useBannerCarousel()

const bannerSizeClass = 'h-48 rounded-[22px] md:h-64 md:rounded-[28px] lg:h-80'

// ==================== SEO ====================
const route = useRoute()
const seoCategoryName = ref('')
usePageSeo({
  canonicalPath: () => route.path,
  title: () => {
    if (route.name === 'category-products') {
      return seoCategoryName.value || t('nav.products')
    }
    if (route.name === 'products') return t('nav.products')
    return undefined
  },
})

// ==================== Lifecycle ====================
const showAnnouncementIfNeeded = () => {
  const announcement = appStore.config?.announcement as HomeAnnouncement | undefined
  if (announcement && shouldShow(announcement)) {
    activeAnnouncement.value = announcement
    announcementVisible.value = true
  }
}

onMounted(async () => {
  document.addEventListener('visibilitychange', onNoticeVisibility)
  await appStore.loadConfig()
  await Promise.all([loadBanners(), loadLatestNotice()])
  showAnnouncementIfNeeded()
})

onUnmounted(() => {
  stopHeroAutoPlay()
  pauseNoticeRotation()
  document.removeEventListener('visibilitychange', onNoticeVisibility)
})
</script>

<style scoped>
.latest-post-arrow { transition: transform 220ms ease, color 220ms ease; }
.article-corner { position: absolute; top: 0; right: -12px; z-index: -1; pointer-events: none; width: 130px; height: 65px; stroke: hsl(var(--foreground) / .07); stroke-width: .8; mask-image: linear-gradient(to right, transparent, black); transition: transform 600ms cubic-bezier(.22,1,.36,1); }
.latest-post:hover .article-corner { transform: translateX(-6px); }
.latest-post:hover .latest-post-arrow { transform: translateX(3px); color: hsl(var(--foreground)); }
.recent-notice { overflow: hidden; isolation: isolate; transition: background-color 220ms ease, border-color 220ms ease; }
.recent-notice { background-image: linear-gradient(110deg, hsl(var(--secondary) / .35), transparent 65%); }
.notice-waves { position: absolute; z-index: -1; pointer-events: none; top: -8px; right: -18px; width: 320px; height: 180px; color: hsl(var(--foreground) / .1); stroke: currentColor; stroke-width: .8; mask-image: linear-gradient(to right, transparent, black 58%); }
.notice-grid { stroke-dasharray: 2 7; animation: notice-grid 14s linear infinite; }
.notice-dots { fill: currentColor; stroke: none; animation: notice-dots 5s ease-in-out infinite alternate; }
.notice-progress { position: absolute; z-index: 2; left: 0; bottom: 0; height: 2px; background: hsl(var(--foreground) / .8); border-bottom: 1px solid var(--ui-border); transition: width 560ms ease; }
.recent-notice:has(.notice-link:hover) .notice-grid,
.recent-notice:has(.notice-link:hover) .notice-dots { animation-play-state: paused; }
@keyframes notice-grid { to { stroke-dashoffset: -30; } }
@keyframes notice-dots { from { opacity: .35; transform: translateY(5px); } to { opacity: .9; transform: translateY(-5px); } }
@media (max-width: 767px) {
  .notice-waves { right: -52px; width: 220px; height: 150px; opacity: .7; }
}
.notice-dot > span { transition: transform 360ms cubic-bezier(.22,1,.36,1); }
.notice-slide-x-enter-active, .notice-slide-y-enter-active { transition: transform 560ms cubic-bezier(.22,1,.36,1), opacity 340ms ease 90ms; }
.notice-slide-x-leave-active, .notice-slide-y-leave-active { transition: transform 340ms cubic-bezier(.4,0,.2,1), opacity 150ms ease; pointer-events: none; }
.notice-slide-x-enter-active .notice-excerpt, .notice-slide-y-enter-active .notice-excerpt { transition: transform 560ms cubic-bezier(.22,1,.36,1) 50ms; }
.notice-slide-x-enter-from .notice-excerpt { transform: translateX(6px); }
.notice-slide-y-enter-from .notice-excerpt { transform: translateY(5px); }
.notice-slide-x-enter-from { opacity: 0; transform: translate3d(12px,0,0); }
.notice-slide-x-leave-to { opacity: 0; transform: translate3d(-8px,0,0); }
.notice-slide-y-enter-from { opacity: 0; transform: translate3d(0,10px,0); }
.notice-slide-y-leave-to { opacity: 0; transform: translate3d(0,-8px,0); }
.recent-notice:has(a:hover) { background: hsl(var(--secondary) / 0.65); }
.recent-notice a:hover .latest-post-arrow { transform: translateX(3px); }
@media (prefers-reduced-motion: reduce) {
  .recent-notice { transition: none; }
  .notice-dot > span { transition: none; }
  .notice-grid, .notice-dots { animation: none; }
  .notice-slide-x-enter-active .notice-excerpt, .notice-slide-y-enter-active .notice-excerpt { transition: none; }
  .notice-slide-x-enter-from .notice-excerpt, .notice-slide-y-enter-from .notice-excerpt { transform: none; }
  .notice-slide-x-enter-active, .notice-slide-x-leave-active, .notice-slide-y-enter-active, .notice-slide-y-leave-active { transition: none; }
  .recent-notice a:hover .latest-post-arrow { transform: none; }
  .latest-post-arrow { transition: none; }
  .article-corner { transition: none; }
  .latest-post:hover .latest-post-arrow { transform: none; }
}

.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 300ms ease;
}
.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
}

.hero-title {
  line-height: 1.1;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

/* 时长需与 useBannerCarousel 的自动轮播间隔(5s)一致 */
.hero-progress {
  transform-origin: left;
  animation: hero-progress 5s linear both;
}
@keyframes hero-progress {
  from { transform: scaleX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .hero-progress { animation: none; }
}
</style>

<style scoped>
.notice-content :deep(p) { margin: 0; }
.notice-content :deep(ul), .notice-content :deep(ol) { margin: 0; padding-left: 1rem; }
.notice-content :deep(li) { margin: 0; }
.notice-content :deep(h1), .notice-content :deep(h2), .notice-content :deep(h3) { margin: 0; font-size: inherit; font-weight: 600; color: var(--foreground); }
.notice-content :deep(blockquote) { margin: .25rem 0; }
.notice-content :deep(table) { min-width: 520px; width: 100%; border-collapse: collapse; font-size: .9em; }
.notice-content :deep(th), .notice-content :deep(td) { border: 1px solid var(--ui-border); padding: .25rem .4rem; text-align: left; }
.notice-content :deep(img) { display: block; max-width: 100%; height: auto; border-radius: 6px; }
.notice-content :deep(hr) { margin: .5rem 0; border-color: var(--ui-border); }
.notice-content :deep(code) { border: 1px solid var(--ui-border); border-radius: 4px; padding: .1rem .25rem; font-size: .9em; }
.notice-content {
  height: 100%;
  padding-bottom: 6px;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-border) transparent;
}
.notice-content::-webkit-scrollbar { width: 5px; height: 5px; }
.notice-content::-webkit-scrollbar-thumb { background: var(--ui-border); border-radius: 999px; }
.notice-content::-webkit-scrollbar-track { background: transparent; }
@media (max-width: 767px) {
  .recent-notice { height: 216px; }
  .notice-content :deep(table) { min-width: 460px; }
}
</style>
