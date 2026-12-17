<template>
  <div class="min-h-screen bg-background pb-16 pt-24 text-foreground">
    <div class="container mx-auto max-w-4xl px-4 md:pt-8">
      <header class="mb-8">
        <div class="flex items-center gap-3">
          <Bell class="h-6 w-6 text-muted-foreground" :stroke-width="1.5" aria-hidden="true" />
          <h1 class="text-2xl font-semibold tracking-tight">{{ t('nav.notice') }}</h1>
        </div>
        <p class="mt-3 text-sm text-muted-foreground">{{ t('notice.subtitle') }}</p>
      </header>

      <div v-if="loading" class="divide-y divide-border/60 border-y border-border/60" aria-busy="true">
        <div v-for="i in 4" :key="i" class="space-y-3 py-6">
          <div class="theme-skeleton h-5 w-2/3 rounded"></div>
          <div class="theme-skeleton h-4 w-full rounded"></div>
          <div class="theme-skeleton h-3 w-24 rounded"></div>
        </div>
      </div>

      <template v-else-if="notices.length > 0">
        <ul class="divide-y divide-border/60 border-y border-border/60">
          <li v-for="notice in notices" :key="notice.id">
            <router-link
              :to="`/blog/${notice.slug}`"
              class="group flex items-start gap-4 py-6 transition-colors duration-200 hover:bg-secondary/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transition-none md:gap-6"
            >
              <div class="min-w-0 flex-1">
                <div class="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-6">
                  <h2 class="min-w-0 break-words text-base font-medium leading-relaxed text-foreground/80 group-hover:font-semibold group-hover:text-foreground group-focus-visible:font-semibold group-focus-visible:text-foreground">{{ getLocalizedText(notice.title) }}</h2>
                  <time :datetime="notice.published_at" class="shrink-0 text-xs tabular-nums text-muted-foreground">{{ formatDate(notice.published_at) }}</time>
                </div>
                <p v-if="getLocalizedText(notice.summary)" class="mt-2 break-words text-sm leading-relaxed text-muted-foreground">{{ getLocalizedText(notice.summary) }}</p>
              </div>
              <ArrowRight class="mt-1 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground" :stroke-width="1.5" aria-hidden="true" />
            </router-link>
          </li>
        </ul>
        <PaginationNav :current-page="currentPage" :total-pages="totalPages" @change-page="changePage" />
      </template>

      <EmptyState v-else size="lg" :title="t('notice.empty')">
        <template #icon>
          <Bell class="h-12 w-12 text-muted-foreground" :stroke-width="1.5" />
        </template>
      </EmptyState>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ArrowRight, Bell } from 'lucide-vue-next'
import EmptyState from '../../components/EmptyState.vue'
import PaginationNav from '../../components/PaginationNav.vue'
import { usePostList } from '../../composables/usePostList'

const { t } = useI18n()

const {
  loading, posts: notices, currentPage, totalPages,
  getLocalizedText, formatDate, changePage,
} = usePostList('notice', { title: () => t('nav.notice'), canonicalPath: '/notice' })
</script>
