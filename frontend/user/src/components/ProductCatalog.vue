<template>
  <div ref="rootRef">
    <div class="container mx-auto px-4 lg:flex lg:items-start lg:gap-6" :class="virtual && 'light-catalog'">
      <!-- 大屏：左侧分类栏，跟随滚动。小屏：搜索框 + 分类开关，点开才展开列表 -->
      <aside class="catalog-aside lg:sticky lg:top-20 lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:rounded-[22px] lg:bg-card lg:p-3" :class="virtual && 'hidden lg:block'">
        <div class="flex gap-2">
          <div v-if="!virtual" class="relative min-w-0 flex-1">
            <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="search"
              class="catalog-search theme-float h-10 w-full rounded-full bg-card pl-10 pr-10 text-sm lg:bg-secondary lg:shadow-none text-foreground transition-shadow placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              :placeholder="t('products.searchPlaceholder')"
              :aria-label="t('products.searchPlaceholder')"
              @keydown.enter="onSearch"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition-colors hover:text-foreground"
              :aria-label="t('products.clearFilters')"
              @click="clearSearch"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
          <!-- 小屏：分类收在这个按钮后面，点开是完整列表，不用横向滑着找 -->
          <button
            type="button"
            class="theme-float inline-flex h-10 max-w-[45%] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
            :class="selectedCategory ? 'bg-foreground text-background' : 'bg-card text-foreground'"
            :aria-expanded="railOpen"
            @click="railOpen = !railOpen"
          >
            <span class="truncate">{{ selectedName || t('products.categoryLabel') }}</span>
            <ChevronDown class="h-4 w-4 shrink-0 transition-transform" :class="railOpen && 'rotate-180'" aria-hidden="true" />
          </button>
        </div>

        <nav
          class="catalog-rail mt-3 grid-cols-2 gap-0.5 lg:flex lg:flex-col"
          :class="railOpen ? 'grid' : 'hidden'"
          :aria-label="t('products.categoryLabel')"
        >
          <button type="button" :class="railClass(selectedCategory === null)" :aria-pressed="selectedCategory === null" @click="pickCategory(null)">
            <LayoutGrid v-if="hasCategoryIcons" class="h-5 w-5 shrink-0 p-0.5" aria-hidden="true" />
            <OverflowTooltip v-if="virtual" :text="t('products.allCategories')" class="min-w-0 truncate" />
            <span v-else class="truncate">{{ t('products.allCategories') }}</span>
          </button>
          <template v-for="group in categoryGroups" :key="group.id">
            <button type="button" :class="railClass(activeGroup?.id === group.id)" :aria-pressed="activeGroup?.id === group.id" @click="pickCategory(group.id)">
              <img v-if="group.icon" :src="getImageUrl(group.icon)" alt="" loading="lazy" decoding="async" width="20" height="20" class="h-5 w-5 shrink-0 rounded-full object-cover" />
              <span v-else-if="hasCategoryIcons" class="h-5 w-5 shrink-0"></span>
              <OverflowTooltip v-if="virtual" :text="getLocalizedText(group.name)" class="min-w-0 truncate" />
              <span v-else class="truncate">{{ getLocalizedText(group.name) }}</span>
            </button>
            <!-- 只展开当前一级分类的子分类 -->
            <div v-if="activeGroup?.id === group.id && group.children.length" class="col-span-2 my-1 ml-5 flex flex-col gap-0.5 border-l pl-2">
              <button
                v-for="child in group.children"
                :key="child.id"
                type="button"
                class="h-8 truncate rounded-lg px-2.5 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                :class="selectedCategory === child.id ? 'bg-secondary font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'"
                :aria-pressed="selectedCategory === child.id"
                @click="pickCategory(child.id)"
              >
                <OverflowTooltip v-if="virtual" :text="getLocalizedText(child.name)" class="block truncate" />
                <span v-else>{{ getLocalizedText(child.name) }}</span>
              </button>
            </div>
          </template>
        </nav>
      </aside>

      <div class="min-w-0 flex-1 pt-4 lg:pt-0">
        <div v-if="virtual" class="mb-5 flex w-full items-center gap-2">
          <div class="relative min-w-0 flex-1">
          <Search class="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input v-model="searchQuery" type="search" class="catalog-search h-10 w-full rounded-xl border bg-card/60 pl-10 pr-10 text-sm outline-none focus:ring-2 focus:ring-primary/30" :placeholder="t('products.searchPlaceholder')" :aria-label="t('products.searchPlaceholder')" @keydown.enter="onSearch" />
          <button v-if="searchQuery" class="absolute right-3 top-3 text-muted-foreground" :aria-label="t('products.clearFilters')" @click="clearSearch"><X class="h-4 w-4" /></button>
          </div>
          <MengFeifeiCategoryDrawer :groups="categoryGroups" :selected="selectedCategory" @select="selectCategory" />
        </div>
        <slot name="before-products" />
        <div v-if="loading && virtual" class="catalog-loading" role="status" :aria-label="t('common.loading')">
          <div aria-hidden="true">
            <div class="flex h-[52px] items-center gap-2.5 border-b border-border/70 px-2">
              <span class="catalog-placeholder h-5 w-5 rounded" />
              <span class="catalog-placeholder h-3 w-24 rounded" />
              <span class="catalog-placeholder h-3 w-5 rounded" />
            </div>
            <div v-for="i in 7" :key="i" class="catalog-loading-row flex h-[88px] items-center gap-2 border-b border-border/70 px-2 md:gap-x-4 md:px-3" :class="rowColsClass">
              <div class="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
                <span class="catalog-placeholder h-10 w-10 shrink-0 rounded-xl md:h-16 md:w-16" />
                <div class="min-w-0 flex-1 space-y-2">
                  <span class="catalog-placeholder block h-3.5 rounded" :style="{ width: `${[74, 58, 86, 65][(i - 1) % 4]}%` }" />
                  <span class="catalog-placeholder hidden h-2.5 w-4/5 rounded md:block" />
                  <div class="flex gap-1.5 md:hidden"><span class="catalog-placeholder h-4 w-12 rounded-full" /><span class="catalog-placeholder h-4 w-10 rounded-full" /></div>
                </div>
              </div>
              <div class="hidden flex-wrap gap-1.5 md:flex"><span v-for="tag in 3" :key="tag" class="catalog-placeholder h-5 w-16 rounded" /></div>
              <div class="flex shrink-0 flex-col items-end gap-1.5"><span class="catalog-placeholder h-4 w-14 rounded md:w-20" /><span class="catalog-placeholder h-2 w-6 rounded md:hidden" /></div>
              <span class="catalog-placeholder h-9 w-9 shrink-0 rounded-full md:w-full" />
            </div>
          </div>
        </div>
        <div v-else-if="loading" :class="isList ? 'theme-float rounded-[22px] bg-card p-2 md:p-3' : gridClass" aria-hidden="true">
          <template v-if="isList">
            <div v-for="i in 8" :key="i" class="flex items-center gap-3 px-2 py-2 md:px-3">
              <div class="h-12 w-12 shrink-0 rounded-xl theme-skeleton"></div>
              <div class="h-4 w-1/3 rounded theme-skeleton"></div>
              <div class="ml-auto h-5 w-20 rounded theme-skeleton"></div>
            </div>
          </template>
          <div v-for="i in 12" v-else :key="i" class="theme-float rounded-[22px] bg-card p-1.5">
            <div class="aspect-[16/10] rounded-2xl theme-skeleton"></div>
            <div class="space-y-2 px-2.5 pb-2 pt-3">
              <div class="h-4 w-full rounded theme-skeleton"></div>
              <div class="h-3 w-16 rounded theme-skeleton"></div>
              <div class="flex items-end justify-between pt-3">
                <div class="h-6 w-20 rounded theme-skeleton"></div>
                <div class="h-[34px] w-[34px] rounded-full theme-skeleton"></div>
              </div>
            </div>
          </div>
        </div>

        <template v-else-if="groups.length > 0">
          <MengFeifeiVirtualProducts v-if="virtual" :groups="groups" :has-more="currentPage < totalPages" :busy="loadingMore || loadError" @more="loadMore" @product="goToProduct" @quick-buy="openQuickBuy" />
          <!-- 列表模式：每个分类是一张价目表，表头一行、商品一行一条 -->
          <template v-if="!virtual && isList">
            <section v-for="group in groups" :key="group.categoryId ?? 'uncategorized'" class="theme-float mb-5 rounded-[22px] bg-card p-2 last:mb-0 md:p-3">
              <div class="flex items-center gap-3 px-2 pb-2 pt-1.5 md:px-3 md:pt-2">
                <img v-if="group.categoryIcon" :src="getImageUrl(group.categoryIcon)" alt="" loading="lazy" class="h-8 w-8 shrink-0 rounded-[10px] object-cover" />
                <h2 class="min-w-0 truncate text-[17px] font-bold tracking-tight md:text-[19px]">{{ group.categoryName }}</h2>
                <span class="shrink-0 rounded-full bg-secondary px-2 text-xs font-semibold leading-[22px] tabular-nums text-muted-foreground">{{ group.products.length }}</span>
                <button
                  v-if="group.categoryId && selectedCategory !== group.categoryId"
                  type="button"
                  class="theme-pill-link ml-auto"
                  @click="selectCategory(group.categoryId)"
                >
                  {{ t('home.featured.viewAll') }}
                  <ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div class="hidden items-center gap-x-4 px-3 pb-2 text-xs text-muted-foreground" :class="rowColsClass" aria-hidden="true">
                <span>{{ t('bottomNav.products') }}</span>
                <span>{{ t('productDetail.fulfillmentLabel') }}</span>
                <span>{{ t('quickBuy.stock') }}</span>
                <span class="text-right">{{ t('products.price') }}</span>
                <span></span>
              </div>
              <div class="flex flex-col gap-1.5">
                <ProductCard
                  v-for="product in group.products"
                  :key="product.id"
                  :product="product"
                  row
                  @click="goToProduct"
                  @quick-buy="openQuickBuy"
                />
              </div>
            </section>
          </template>

          <template v-else-if="!virtual">
          <section v-for="group in groups" :key="group.categoryId ?? 'uncategorized'" class="mb-9 last:mb-0">
            <div class="mb-4 flex items-center gap-3">
              <img v-if="group.categoryIcon" :src="getImageUrl(group.categoryIcon)" alt="" loading="lazy" class="h-9 w-9 shrink-0 rounded-[11px] object-cover" />
              <h2 class="min-w-0 truncate text-[19px] font-bold tracking-tight md:text-[22px]">{{ group.categoryName }}</h2>
              <!-- 分页下一页里未必装得下整个分类，可点进去看全部 -->
              <button
                v-if="group.categoryId && selectedCategory !== group.categoryId"
                type="button"
                class="theme-pill-link ml-auto"
                @click="selectCategory(group.categoryId)"
              >
                {{ t('home.featured.viewAll') }}
                <ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div :class="gridClass">
              <ProductCard
                v-for="(product, index) in group.products"
                :key="product.id"
                :product="product"
                :lead="index === 0 && group.products.length >= LEAD_MIN_GROUP_SIZE"
                @click="goToProduct"
                @quick-buy="openQuickBuy"
              />
            </div>
          </section>
          </template>

          <PaginationNav
            v-if="!virtual"
            :current-page="currentPage"
            :total-pages="totalPages"
            :loading="loading"
            compact
            :scroll-top="false"
            @change-page="changePage"
          />
        </template>

        <div v-if="virtual && loadError" class="py-4 text-center text-sm text-muted-foreground" role="alert">
          {{ t('emptyState.error') }}
          <Button variant="ghost" @click="retryLoad">{{ t('common.retry') }}</Button>
        </div>
        <div v-else-if="virtual && loadingMore" class="py-3 text-center text-sm text-muted-foreground" role="status">{{ t('common.loading') }}</div>

        <EmptyState
          v-if="!loading && !groups.length && !(virtual && loadError)"
          size="lg"
          :icon="(searchQuery || selectedCategory) ? 'search' : 'package'"
          :title="(searchQuery || selectedCategory) ? t('products.emptyFiltered') : t('products.empty')"
        >
          <template v-if="searchQuery || selectedCategory" #action>
            <Button variant="secondary" @click="clearSearch(); selectCategory(null)">
              {{ t('products.clearFilters') }}
            </Button>
          </template>
        </EmptyState>
      </div>
    </div>

    <ProductQuickBuy
      v-if="quickBuyProduct"
      :product="quickBuyProduct"
      :visible="quickBuyVisible"
      @update:visible="quickBuyVisible = $event"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import OverflowTooltip from './OverflowTooltip.vue'
import { ChevronDown, ChevronRight, LayoutGrid, Search, X } from 'lucide-vue-next'
import { getImageUrl } from '../utils/image'
import { useLocalized } from '../composables/useProduct'
import { useProductList } from '../composables/useProductList'
import { useProductListGroups } from '../composables/useProductListGroups'
import ProductCard, { rowColsClass } from './ProductCard.vue'
import ProductQuickBuy from './ProductQuickBuy.vue'
import PaginationNav from './PaginationNav.vue'
import EmptyState from './EmptyState.vue'
import { Button } from '@/components/ui/button'
const MengFeifeiVirtualProducts = defineAsyncComponent(() => import('../templates/mengfeifei/components/MengFeifeiVirtualProducts.vue'))
const MengFeifeiCategoryDrawer = defineAsyncComponent(() => import('../templates/mengfeifei/components/MengFeifeiCategoryDrawer.vue'))

const props = withDefaults(defineProps<{
  /** 取消分类筛选后回到的路由 */
  homeRouteName?: string
  /** grid：卡片网格；list：紧凑的横条，一屏能看更多商品 */
  layout?: 'grid' | 'list'
  virtual?: boolean
}>(), {
  homeRouteName: 'home',
  layout: 'grid',
  virtual: false,
})

const emit = defineEmits<{
  /** 当前选中分类的本地化名称（未选为空串），供页面设置 SEO 标题 */
  categoryName: [name: string]
}>()

const router = useRouter()
const { t } = useI18n()
const rootRef = ref<HTMLElement | null>(null)
const { getLocalizedText } = useLocalized()

const {
  loading,
  loadingMore,
  loadError,
  loadMore,
  retryLoad,
  products,
  selectedCategory,
  searchQuery,
  currentPage,
  totalPages,
  categoryGroups,
  categoryMap,
  selectCategory,
  changePage,
  clearSearch,
  onSearch,
  initialize,
  cleanup,
} = useProductList({
  pageSize: 24,
  continuous: props.virtual,
  homeRouteName: props.homeRouteName,
  // 首页商品区上面还有横幅，翻页后回到商品区顶部（留出固定导航栏的高度），而不是整页顶部
  getScrollTop: () => Math.max(0, (rootRef.value?.getBoundingClientRect().top ?? 0) + window.scrollY - 96),
})

const groups = useProductListGroups(products, categoryMap)

// 大屏左侧有分类栏，网格比通栏时少一列
const isList = computed(() => props.layout === 'list')
const gridClass = 'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6'
// 大卡占 2 列 2 行，分类里商品凑不满两行时旁边会留空，所以够多才放大首位
const LEAD_MIN_GROUP_SIZE = 7

// 只要有一个分类带图标，左侧栏就给所有项留出图标位，文字才能对齐
const hasCategoryIcons = computed(() => categoryGroups.value.some((group) => group.icon))

// 选中的是子分类时，高亮它所属的一级分类
const activeGroup = computed(() => {
  const id = selectedCategory.value
  if (!id) return undefined
  return categoryGroups.value.find((group) => group.id === id || group.children.some((child) => child.id === id))
})

const railClass = (active: boolean) => [
  'flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary',
  active ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
]

const selectedName = computed(() => {
  const category = selectedCategory.value ? categoryMap.value.get(selectedCategory.value) : undefined
  return category ? getLocalizedText(category.name) : ''
})
watch(selectedName, (name) => emit('categoryName', name))

// 小屏的分类列表默认收起；选完就收起，选中带子分类的一级分类时留着让人继续选
const railOpen = ref(false)
const pickCategory = (id: number | null) => {
  selectCategory(id)
  railOpen.value = !!categoryGroups.value.find((group) => group.id === id)?.children.length
}
// 首页点分类会跳到商品页、组件重新挂载，上面的状态带不过去；停在带子分类的一级分类上时补开
watch(activeGroup, (group) => {
  if (group?.children.length && selectedCategory.value === group.id) railOpen.value = true
})

const quickBuyProduct = ref<any>(null)
const quickBuyVisible = ref(false)
const openQuickBuy = (product: any) => {
  quickBuyProduct.value = product
  quickBuyVisible.value = true
}

const goToProduct = (slug: string) => {
  router.push(`/products/${slug}`)
}

onMounted(initialize)
onUnmounted(cleanup)
</script>

<style scoped>
.catalog-placeholder { background: var(--ui-bg-muted); }
@media (min-width: 768px) { .catalog-loading-row { grid-template-columns: minmax(0, 1fr) minmax(0, 18rem) 8rem 5.25rem; } }
.catalog-loading { animation: catalog-breathe 1.8s ease-in-out infinite; }
@keyframes catalog-breathe { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }
@media (prefers-reduced-motion: reduce) { .catalog-loading { animation: none; } }
.light-catalog .catalog-aside { background: transparent; box-shadow: none; padding: 0; }
.light-catalog .catalog-rail { background: transparent; box-shadow: none; }
@media (min-width: 1024px) {
  .light-catalog .catalog-aside { width: 190px; }
  .light-catalog .catalog-rail { margin-top: 0; gap: 4px; }
  .light-catalog .catalog-rail > button {
    position: relative;
    isolation: isolate;
    height: 44px;
    padding-inline: 12px 18px;
    border-radius: 10px;
    background: transparent;
    color: var(--ui-text-secondary);
    transition: color 240ms ease, background-color 240ms ease;
  }
  .light-catalog .catalog-rail > button::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: linear-gradient(110deg, color-mix(in srgb, var(--ui-text-primary) 12%, transparent), color-mix(in srgb, var(--ui-text-primary) 2%, transparent));
    opacity: 0;
    transform: scale(.96);
    transition: opacity 260ms ease, transform 260ms cubic-bezier(.22, 1, .36, 1);
  }
  .light-catalog .catalog-rail > button::after {
    content: '';
    position: absolute;
    right: 8px;
    width: 3px;
    height: 14px;
    border-radius: 3px;
    background: var(--ui-text-primary);
    opacity: 0;
    transform: scaleY(.3);
    transition: opacity 240ms ease, transform 260ms cubic-bezier(.22, 1, .36, 1);
  }
  .light-catalog .catalog-rail > button[aria-pressed="true"] { color: var(--ui-text-primary); font-weight: 600; }
  .light-catalog .catalog-rail > button[aria-pressed="true"]::before,
  .light-catalog .catalog-rail > button[aria-pressed="true"]::after { opacity: 1; transform: scale(1); }
  .light-catalog .catalog-rail > button > img,
  .light-catalog .catalog-rail > button > svg { transition: transform 260ms cubic-bezier(.22, 1, .36, 1); }
  .light-catalog .catalog-rail > button[aria-pressed="true"] > img,
  .light-catalog .catalog-rail > button[aria-pressed="true"] > svg { transform: translateX(2px); }
  @media (hover: hover) {
    .light-catalog .catalog-rail > button:hover { background: var(--ui-bg-muted); color: var(--ui-text-primary); }
  }
}
@media (prefers-reduced-motion: reduce) {
  .light-catalog .catalog-rail > button,
  .light-catalog .catalog-rail > button::before,
  .light-catalog .catalog-rail > button::after,
  .light-catalog .catalog-rail > button > img,
  .light-catalog .catalog-rail > button > svg { transition: none; }
}
/* 分类栏只在大屏是一块浮起的面板；高度不超过视口，分类多时内部滚动 */
@media (min-width: 1024px) {
  .catalog-aside {
    max-height: calc(100vh - 6.5rem);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 10px 28px -14px rgba(0, 0, 0, 0.14);
  }
  .dark .catalog-aside {
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06);
  }
}

/* 小屏展开后的分类列表是一块独立的浮起面板 */
@media (max-width: 1023.98px) {
  .catalog-rail {
    padding: 0.5rem;
    border-radius: 22px;
    background: var(--color-card);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 10px 28px -14px rgba(0, 0, 0, 0.14);
  }
  .dark .catalog-rail {
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06);
  }
}

/* 已有自绘的清除按钮 */
.catalog-search::-webkit-search-cancel-button {
  display: none;
}
</style>
