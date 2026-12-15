<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <button type="button" class="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border bg-card/60 text-foreground lg:hidden" :aria-label="t('products.categoryLabel')">
        <ListFilter class="h-5 w-5" />
        <span v-if="selected !== null" class="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
      </button>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="category-drawer-overlay fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm" />
      <DialogContent :aria-describedby="undefined" class="category-drawer-panel fixed inset-y-0 left-0 z-[61] flex w-[min(86vw,360px)] flex-col overflow-hidden border-r bg-background text-foreground shadow-xl outline-none" :style="{ borderRadius: '0 !important' }">
        <div class="flex items-center justify-between border-b px-5 py-4">
          <DialogTitle class="text-base font-semibold">{{ t('products.categoryLabel') }}</DialogTitle>
          <DialogClose class="grid h-11 w-11 place-items-center rounded-full hover:bg-secondary" :aria-label="t('announcement.close')"><X class="h-5 w-5" /></DialogClose>
        </div>
        <nav class="flex-1 overflow-y-auto p-4" :aria-label="t('products.categoryLabel')">
          <button type="button" :class="itemClass(selected === null)" :aria-pressed="selected === null" @click="pick(null)"><LayoutGrid class="h-5 w-5 shrink-0" />{{ t('products.allCategories') }}</button>
          <div v-for="group in groups" :key="group.id" class="mt-1">
            <div class="flex items-center gap-1">
              <button type="button" :class="[itemClass(selected === group.id), 'min-w-0 flex-1']" :aria-pressed="selected === group.id" @click="pick(group.id)">
                <img v-if="group.icon" :src="getImageUrl(group.icon)" alt="" class="h-5 w-5 shrink-0 rounded-full object-cover" />
                <LayoutGrid v-else class="h-5 w-5 shrink-0 opacity-50" />
                <span class="truncate">{{ getLocalizedText(group.name) }}</span>
              </button>
              <button v-if="group.children.length" type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-secondary" :aria-expanded="expanded.includes(group.id)" :aria-controls="`feifei-category-${group.id}`" :aria-label="getLocalizedText(group.name)" @click="toggle(group.id)"><ChevronDown class="h-4 w-4 transition-transform" :class="expanded.includes(group.id) && 'rotate-180'" /></button>
            </div>
            <div v-if="group.children.length && expanded.includes(group.id)" :id="`feifei-category-${group.id}`" class="my-1 ml-5 space-y-1 border-l pl-3">
              <button v-for="child in group.children" :key="child.id" type="button" :class="itemClass(selected === child.id)" :aria-pressed="selected === child.id" @click="pick(child.id)"><span class="truncate">{{ getLocalizedText(child.name) }}</span></button>
            </div>
          </div>
        </nav>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { DialogRoot, DialogTrigger, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogClose } from 'reka-ui'
import { ChevronDown, LayoutGrid, ListFilter, X } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { useLocalized } from '../../../composables/useProduct'
import { getImageUrl } from '../../../utils/image'
import type { CategoryGroup } from '../../../utils/category'

const props = defineProps<{ groups: CategoryGroup[]; selected: number | null }>()
const emit = defineEmits<{ select: [id: number | null] }>()
const { t } = useI18n()
const { getLocalizedText } = useLocalized()
const open = ref(false)
const expanded = ref<number[]>([])
const toggle = (id: number) => { expanded.value = expanded.value.includes(id) ? expanded.value.filter(value => value !== id) : [...expanded.value, id] }
const pick = (id: number | null) => { emit('select', id); open.value = false }
const itemClass = (active: boolean) => ['flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary', active ? 'bg-foreground text-background font-medium' : 'text-muted-foreground hover:bg-secondary hover:text-foreground']
watch(open, (value) => {
  if (!value) return
  const parent = props.groups.find(group => group.id === props.selected || group.children.some(child => child.id === props.selected))
  if (parent && !expanded.value.includes(parent.id)) expanded.value.push(parent.id)
})
</script>

<style scoped>
.category-drawer-panel { padding-bottom: env(safe-area-inset-bottom); isolation: isolate; }
.category-drawer-panel::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: repeating-linear-gradient(135deg, transparent 0 27px, color-mix(in srgb, var(--ui-accent) 10%, transparent) 28px, transparent 29px 56px), radial-gradient(ellipse at top left, var(--ui-accent-soft), transparent 65%);
  mask-image: linear-gradient(to bottom, black, transparent 75%);
}
.category-drawer-panel[data-state='open'] { animation: drawer-in 260ms var(--ui-ease-out); }
.category-drawer-panel[data-state='closed'] { animation: drawer-out 200ms ease-in; }
.category-drawer-overlay[data-state='open'] { animation: veil-in 200ms ease-out; }
.category-drawer-overlay[data-state='closed'] { animation: veil-in 150ms reverse; }
@keyframes drawer-in { from { transform: translateX(-100%); } to { transform: translateX(0); } }
@keyframes drawer-out { to { transform: translateX(-100%); } }
@keyframes veil-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .category-drawer-panel, .category-drawer-overlay { animation: none !important; } }
</style>
