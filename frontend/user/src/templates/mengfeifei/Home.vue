<template>
  <div class="home-page min-h-screen bg-background text-foreground">
    <!-- Hero：banner，卡片模式下右侧并排最新动态 -->
    <section v-if="showHeroSection" class="relative z-10 pt-24">
      <div class="container mx-auto grid gap-4 px-4 lg:grid-cols-12">
        <div v-if="bannerLoading" class="theme-skeleton" :class="[bannerSizeClass, showNewsPanel ? 'lg:col-span-8' : 'lg:col-span-12']"></div>
        <div
          v-else
          class="relative isolate flex flex-col justify-end overflow-hidden bg-neutral-900 p-5 md:p-9"
          :class="[bannerSizeClass, showNewsPanel ? 'lg:col-span-8' : 'lg:col-span-12']"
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
            class="hero-detail-button group mt-4 inline-flex min-h-11 w-fit items-center gap-2.5 py-2 text-sm font-semibold tracking-wide text-white/90 transition-colors duration-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            @click="goToHeroLink"
          >
            <span class="decoration-white/50 underline decoration-1 underline-offset-[7px] transition-[text-decoration-color] duration-200 group-hover:decoration-white">{{ heroPrimaryButtonText }}</span>
            <ArrowUpRight aria-hidden="true" class="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-active:translate-x-0 group-active:translate-y-0" />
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

        <aside v-if="showHeroNewsPanel && leadPost" class="hidden flex-col overflow-hidden rounded-[22px] border border-border/60 bg-card p-5 pb-3 lg:col-span-4 lg:flex lg:h-80">
          <h2 class="flex items-center justify-between gap-3 px-1 text-[17px] font-bold">
            {{ t('home.latest.title') }}
            <span class="flex gap-1.5">
              <router-link v-if="blogEnabled" to="/blog" class="theme-pill-link"><Newspaper class="mr-1 h-3.5 w-3.5" aria-hidden="true" />{{ t('nav.blog') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
              <router-link v-if="noticeEnabled" to="/notice" class="theme-pill-link"><Bell class="mr-1 h-3.5 w-3.5" aria-hidden="true" />{{ t('nav.notice') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
            </span>
          </h2>

          <!-- 头条：最新一条放大，带类型、摘要和配图 -->
          <router-link
            :to="`/blog/${leadPost.slug}`"
            class="group mt-4 flex min-h-0 flex-1 items-start gap-3 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary"><component :is="postTypeIcon(leadPost)" class="h-3 w-3" aria-hidden="true" />{{ postTypeLabel(leadPost) }}</Badge>
                <time class="tabular-nums">{{ formatDate(leadPost.published_at) }}</time>
              </div>
              <h3 class="mt-2 line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-primary">{{ getLocalizedText(leadPost.title) }}</h3>
              <p v-if="getLocalizedText(leadPost.summary)" class="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{{ getLocalizedText(leadPost.summary) }}</p>
            </div>
            <img v-if="leadPost.thumbnail" :src="getImageUrl(leadPost.thumbnail)" alt="" class="h-16 w-16 shrink-0 rounded-xl object-cover" />
          </router-link>

          <ol v-if="posts.length > 1" class="mx-1 divide-y border-t">
            <li v-for="post in posts.slice(1)" :key="post.id">
              <router-link
                :to="`/blog/${post.slug}`"
                class="flex h-10 items-center gap-2.5 text-sm transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground" :title="postTypeLabel(post)">
                  <component :is="postTypeIcon(post)" class="h-3.5 w-3.5" aria-hidden="true" />
                  <span class="sr-only">{{ postTypeLabel(post) }}</span>
                </span>
                <span class="min-w-0 flex-1 truncate font-medium">{{ getLocalizedText(post.title) }}</span>
                <time class="shrink-0 text-xs tabular-nums text-muted-foreground">{{ formatDate(post.published_at) }}</time>
              </router-link>
            </li>
          </ol>
        </aside>
      </div>
    </section>

    <ProductCatalog
      class="pb-5 md:pb-6"
      :class="showHeroSection ? 'pt-5 lg:pt-6' : 'pt-24'"
      layout="list"
      virtual
      @category-name="seoCategoryName = $event"
    >
      <!-- custom: 桌面 Banner 右侧已展示动态时，收起列表上方的重复公告。 -->
      <template #before-products>
        <section v-if="noticeEnabled && (noticeLoading || noticeError || latestNotice)" class="recent-notice relative mb-4 rounded-xl border border-border/60 bg-card/40" :class="{ 'lg:hidden': showHeroNewsPanel }" :aria-label="t('home.recentActivity')" @pointerenter="onNoticePointerEnter" @pointerleave="onNoticePointerLeave" @focusin="onNoticeFocusIn" @focusout="onNoticeFocusOut">
          <svg class="notice-waves" viewBox="0 0 260 100" fill="none" aria-hidden="true" focusable="false">
            <g class="notice-wave-flow"><path d="M18 -12C55 60 107 -35 158 15S238 72 278 0M4 1C48 82 105 -13 155 35S234 92 279 20M-10 14C42 104 100 9 152 55S232 112 280 40M-24 27C36 126 96 31 149 75S230 132 281 60" /></g>
            <g class="notice-wave-flow notice-wave-echo"><path d="M0 45C55 0 112 90 170 42S245 20 280 54M0 58C55 13 112 103 170 55S245 33 280 67" /></g>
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
          <div v-else-if="latestNotice" class="px-4 py-3">
            <div class="mb-2 flex h-4 items-center justify-between gap-3">
              <span class="inline-flex items-center gap-2 text-[10px] font-medium tracking-wide text-muted-foreground"><span class="notice-beacon flex h-5 w-5 items-center justify-center rounded-md bg-secondary text-foreground"><Bell class="h-3 w-3" aria-hidden="true" /></span>{{ t('home.recentActivity') }}</span>
              <div v-if="notices.length > 1" class="flex items-center gap-1" aria-hidden="true">
                <span v-for="notice in notices" :key="notice.slug" class="notice-dot h-[3px] w-3 overflow-hidden rounded-full bg-muted-foreground/15"><span class="block h-full w-full origin-left rounded-full bg-foreground/65" :class="notice.slug === latestNotice.slug ? 'scale-x-100' : 'scale-x-0'" /></span>
              </div>
            </div>
            <div class="relative grid overflow-hidden">
              <Transition :name="noticeTransition">
                <router-link :key="latestNotice.slug" :to="`/blog/${latestNotice.slug}`" class="notice-link group col-start-1 row-start-1 flex h-12 min-w-0 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary">
                  <span class="notice-number shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground/50" aria-hidden="true">{{ String(noticeIndex + 1).padStart(2, '0') }}</span>
                  <div class="min-w-0 flex-1">
                    <h2 class="notice-headline truncate text-[13px] font-semibold leading-5 tracking-tight md:text-sm">{{ getLocalizedText(latestNotice.title) }}</h2>
                    <p v-if="noticeSummary" class="notice-excerpt mt-1 truncate text-[11px] leading-5 text-muted-foreground md:text-xs">{{ noticeSummary }}</p>
                  </div>
                  <ChevronRight class="latest-post-arrow h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                </router-link>
              </Transition>
            </div>
          </div>
        </section>
      </template>
    </ProductCatalog>


    <!-- custom: 桌面已有侧栏动态时不重复渲染文章目录，手机与无 Banner 时保留。 -->
    <div v-if="latestSectionVisible" :class="{ 'lg:hidden': showHeroNewsPanel }">
    <section class="relative z-10 py-5 md:py-6">
      <div class="container mx-auto px-4">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="theme-section-heading text-xl md:text-2xl">{{ t('home.latest.title') }}</h2>
            <p class="mt-1 text-sm text-muted-foreground">{{ t('home.latest.description') }}</p>
          </div>
          <div class="flex items-center gap-1.5">
            <router-link v-if="blogEnabled" to="/blog" class="theme-pill-link"><Newspaper class="mr-1 h-3.5 w-3.5" aria-hidden="true" />{{ t('nav.blog') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
            <router-link v-if="noticeEnabled" to="/notice" class="theme-pill-link"><Bell class="mr-1 h-3.5 w-3.5" aria-hidden="true" />{{ t('nav.notice') }}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" /></router-link>
          </div>
        </div>

        <!-- custom: 双列文章目录，手机单列；使用原生链接支持键盘导航。 -->
        <div v-if="posts.length > 0" class="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          <router-link
            v-for="post in posts"
            :key="post.id"
            :to="`/blog/${post.slug}`"
            class="latest-post group relative isolate flex min-w-0 items-center gap-3 overflow-hidden border-t border-border/70 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:gap-4"
          >
            <svg class="article-corner" viewBox="0 0 140 70" fill="none" aria-hidden="true" focusable="false"><path d="M20 -8C30 30 70 -12 100 16S140 44 156 12M10 2C22 44 66 0 96 28S140 56 156 24M0 12C14 58 62 12 92 40S140 68 156 36" /></svg>
            <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary md:h-16 md:w-16">
              <img v-if="post.thumbnail" :src="getImageUrl(post.thumbnail)" alt="" loading="lazy" decoding="async" width="64" height="64" class="h-full w-full object-cover" />
              <Newspaper v-else class="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="mb-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>{{ postTypeLabel(post) }}</span>
                <span aria-hidden="true">·</span>
                <time class="tabular-nums">{{ formatDate(post.published_at) }}</time>
              </div>
              <h3 class="line-clamp-2 text-sm font-semibold leading-snug md:text-base">{{ getLocalizedText(post.title) }}</h3>
              <p class="mt-1 line-clamp-1 text-xs text-muted-foreground md:text-sm">{{ getLocalizedText(post.summary) }}</p>
            </div>
            <ChevronRight class="latest-post-arrow h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </router-link>
        </div>
        <div v-else class="rounded-xl border border-dashed py-6 text-center text-muted-foreground">
          {{ t('blog.empty') }}
        </div>
      </div>
    </section>
    </div>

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
import { ArrowUpRight, Bell, ChevronRight, Newspaper } from 'lucide-vue-next'
import { postAPI } from '../../api'
import { Badge } from '../../components/ui/badge'
import { getImageUrl } from '../../utils/image'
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
const blogEnabled = computed(() => navBuiltin.value?.blog !== false)
const noticeEnabled = computed(() => navBuiltin.value?.notice !== false)
const latestSectionVisible = computed(() => blogEnabled.value || noticeEnabled.value)

// ==================== Shared State ====================
const posts = ref<any[]>([])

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
const noticeSummary = computed(() => {
  const notice = latestNotice.value
  if (!notice) return ''
  const text = getLocalizedText(notice.summary) || getLocalizedText(notice.content)
  const document = new DOMParser().parseFromString(text, 'text/html')
  document.querySelectorAll('script, style').forEach(node => node.remove())
  return (document.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180)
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

const showNewsPanel = computed(() => latestSectionVisible.value && posts.value.length > 0)
const showHeroNewsPanel = computed(() => bannerCount.value > 0 && showNewsPanel.value)
const leadPost = computed(() => posts.value[0])
const postTypeIcon = (post: { type?: string }) => (post.type === 'notice' ? Bell : Newspaper)
const postTypeLabel = (post: { type?: string }) => (post.type === 'notice' ? t('nav.notice') : t('nav.blog'))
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

// ==================== Card Mode ====================
const formatDate = (dateString: string) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString()
}

const loadLatestPosts = async () => {
  if (!latestSectionVisible.value) return
  try {
    const params: Record<string, unknown> = { page: 1, page_size: 4 }
    if (blogEnabled.value && !noticeEnabled.value) params.type = 'blog'
    if (!blogEnabled.value && noticeEnabled.value) params.type = 'notice'
    const response = await postAPI.list(params)
    posts.value = response.data.data || []
  } catch (error) {
    console.error('Failed to load posts:', error)
  }
}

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
  await Promise.all([loadBanners(), loadLatestPosts(), loadLatestNotice()])
  showAnnouncementIfNeeded()
})

onUnmounted(() => {
  stopHeroAutoPlay()
  pauseNoticeRotation()
  document.removeEventListener('visibilitychange', onNoticeVisibility)
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .hero-detail-button, .hero-detail-button :deep(*) { transition: none; }
}

.latest-post-arrow { transition: transform 220ms ease, color 220ms ease; }
.article-corner { position: absolute; top: 0; right: -12px; z-index: -1; pointer-events: none; width: 130px; height: 65px; stroke: hsl(var(--foreground) / .07); stroke-width: .8; mask-image: linear-gradient(to right, transparent, black); transition: transform 600ms cubic-bezier(.22,1,.36,1); }
.latest-post:hover .article-corner { transform: translateX(-6px); }
.latest-post:hover .latest-post-arrow { transform: translateX(3px); color: hsl(var(--foreground)); }
.recent-notice { overflow: hidden; isolation: isolate; transition: background-color 220ms ease, border-color 220ms ease; }
.recent-notice { background-image: linear-gradient(110deg, hsl(var(--secondary) / .35), transparent 65%); }
.notice-waves { position: absolute; z-index: -1; pointer-events: none; top: -14px; right: -26px; width: 260px; height: 115px; color: hsl(var(--foreground) / .09); stroke: currentColor; stroke-width: .8; mask-image: linear-gradient(to right, transparent, black 75%); }
.notice-wave-flow { animation: notice-current 12s ease-in-out infinite alternate; }
.notice-wave-echo { animation-duration: 17s; animation-direction: alternate-reverse; opacity: .45; }
.recent-notice:has(.notice-link:hover) .notice-wave-flow { animation-play-state: paused; }
@keyframes notice-current { from { transform: translate3d(-8px, -3px, 0); } to { transform: translate3d(12px, 7px, 0); } }
@media (max-width: 767px) {
  .notice-waves { right: -40px; width: 170px; opacity: .7; }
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
  .notice-wave-flow { animation: none; }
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
