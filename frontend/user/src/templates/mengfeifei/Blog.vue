<template>
  <div class="min-h-screen bg-background pb-16 pt-24 text-foreground">
    <div class="container mx-auto px-4">
      <header class="mb-7 border-b border-border/70 pb-5 md:mb-9 md:flex md:items-end md:justify-between md:gap-8 md:pb-7">
        <div class="min-w-0">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{{ t('nav.blog') }} · {{ t('home.latest.title') }}</p>
          <h1 class="text-3xl font-bold tracking-tight md:text-4xl">{{ t('nav.blog') }}</h1>
          <p class="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{{ t('blog.subtitle') }}</p>
        </div>
        <label class="mt-5 flex h-11 w-full items-center gap-2 rounded-xl border border-border/70 bg-card/70 px-3.5 transition-colors focus-within:border-foreground/40 md:mt-0 md:w-80">
          <Search class="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            v-model="searchKeyword"
            type="search"
            :placeholder="t('blog.searchPlaceholder')"
            :aria-label="t('blog.searchPlaceholder')"
            class="min-w-0 flex-1 border-none bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
          />
          <button
            v-if="searchKeyword"
            type="button"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            :aria-label="t('blog.searchClear')"
            @click="searchKeyword = ''"
          >
            <X class="h-4 w-4" />
          </button>
        </label>
      </header>

      <div v-if="loading" class="space-y-5">
        <div class="theme-skeleton h-64 rounded-2xl md:h-80"></div>
        <div class="grid gap-x-8 md:grid-cols-2">
          <div v-for="i in 6" :key="i" class="flex gap-4 border-t border-border/60 py-4">
            <div class="theme-skeleton h-16 w-16 shrink-0 rounded-xl"></div>
            <div class="flex-1 space-y-2 py-1"><div class="theme-skeleton h-3 w-1/3 rounded"></div><div class="theme-skeleton h-4 w-4/5 rounded"></div><div class="theme-skeleton h-3 w-full rounded"></div></div>
          </div>
        </div>
      </div>

      <div v-else-if="posts.length > 0">
        <router-link
          :to="`/blog/${posts[0].slug}`"
          class="blog-feature group mb-7 grid overflow-hidden rounded-2xl border border-border/70 bg-card transition-colors hover:border-border md:mb-9 md:grid-cols-2"
        >
          <div class="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-gradient-to-br from-secondary via-card to-secondary/60 md:aspect-auto md:min-h-72">
            <img v-if="posts[0].thumbnail" :src="getImageUrl(posts[0].thumbnail)" alt="" loading="lazy" decoding="async" width="128" height="128" class="h-24 w-24 rounded-2xl object-contain md:h-32 md:w-32 transition-transform duration-500 group-hover:scale-[1.025]" />
            <div v-else class="flex h-full min-h-48 items-center justify-center bg-gradient-to-br from-secondary via-card to-secondary/60">
              <Newspaper class="h-10 w-10 text-muted-foreground/45" :stroke-width="1.3" aria-hidden="true" />
            </div>
            <span class="absolute left-3 top-3 rounded-md bg-background/85 px-2.5 py-1 text-[11px] font-medium backdrop-blur">{{ t('nav.blog') }}</span>
          </div>
          <div class="flex min-w-0 flex-col justify-center p-5 md:p-8 lg:p-10">
            <time class="text-xs tabular-nums text-muted-foreground">{{ formatDate(posts[0].published_at) }}</time>
            <h2 class="mt-3 line-clamp-3 text-xl font-bold leading-snug tracking-tight md:text-2xl lg:text-[30px]">{{ getLocalizedText(posts[0].title) }}</h2>
            <p class="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground md:text-base">{{ getLocalizedText(posts[0].summary) }}</p>
            <span class="mt-5 inline-flex min-h-10 w-fit items-center gap-2 border-b border-foreground/25 text-sm font-medium transition-colors group-hover:border-foreground">
              {{ t('blog.readMore') }}<ChevronRight class="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </router-link>

        <div v-if="posts.length > 1" class="mb-3 flex items-center justify-between">
          <h2 class="text-sm font-semibold">{{ t('home.latest.title') }}</h2>
          <span class="text-xs tabular-nums text-muted-foreground">{{ posts.length }} / {{ total }}</span>
        </div>
        <div v-if="posts.length > 1" class="grid gap-x-8 md:grid-cols-2">
          <router-link
            v-for="post in posts.slice(1)"
            :key="post.id"
            :to="`/blog/${post.slug}`"
            class="blog-row group flex min-w-0 items-center gap-3 border-t border-border/70 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:gap-4"
          >
            <div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary md:h-16 md:w-16">
              <img v-if="post.thumbnail" :src="getImageUrl(post.thumbnail)" alt="" loading="lazy" decoding="async" width="64" height="64" class="h-full w-full object-cover" />
              <Newspaper v-else class="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <time class="mb-1 block text-[11px] tabular-nums text-muted-foreground">{{ formatDate(post.published_at) }}</time>
              <h3 class="line-clamp-2 text-sm font-semibold leading-snug md:text-base">{{ getLocalizedText(post.title) }}</h3>
              <p class="mt-1 line-clamp-1 text-xs text-muted-foreground md:text-sm">{{ getLocalizedText(post.summary) }}</p>
            </div>
            <ChevronRight class="blog-row-arrow h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </router-link>
        </div>

        <PaginationNav
          :current-page="currentPage"
          :total-pages="totalPages"
          @change-page="changePage"
        />
      </div>

      <EmptyState v-else size="lg" :title="searchKeyword.trim() ? t('blog.noResults') : t('blog.empty')">
        <template #icon>
          <BookOpen class="h-16 w-16 text-muted-foreground opacity-70" :stroke-width="1.5" />
        </template>
      </EmptyState>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { BookOpen, ChevronRight, Newspaper, Search, X } from 'lucide-vue-next'
import { getImageUrl } from '../../utils/image'
import EmptyState from '../../components/EmptyState.vue'
import PaginationNav from '../../components/PaginationNav.vue'
import { usePostList } from '../../composables/usePostList'

const { t } = useI18n()

const {
  loading, posts, currentPage, totalPages, total, searchKeyword,
  getLocalizedText, formatDate, changePage,
} = usePostList('blog', { title: () => t('nav.blog'), canonicalPath: '/blog' })
</script>

<style scoped>
input[type="search"]::-webkit-search-cancel-button { -webkit-appearance: none; }
.blog-feature img, .blog-row img { display: block; }
.blog-row-arrow { transition: transform 200ms ease, color 200ms ease; }
.blog-row:hover .blog-row-arrow { transform: translateX(3px); color: hsl(var(--foreground)); }
@media (prefers-reduced-motion: reduce) {
  .blog-feature, .blog-feature img, .blog-row-arrow { transition: none; }
  .blog-feature:hover img, .blog-row:hover .blog-row-arrow { transform: none; }
}
</style>
