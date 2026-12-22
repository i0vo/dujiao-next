<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import DOMPurify from 'dompurify'
import { AlertTriangle, CheckCircle2, Info, Megaphone, X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { useLocalized } from '../composables/useProduct'
import { processHtmlForDisplay } from '../utils/content'
import { useAnnouncement, type HomeAnnouncement } from '../composables/useAnnouncement'

const props = defineProps<{
  announcement: HomeAnnouncement
  visible: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()

const { t } = useI18n()
const { getLocalizedText } = useLocalized()
const { dismissForever, dismissToday, closeForSession } = useAnnouncement()

const title = computed(() => getLocalizedText(props.announcement.title))

const sanitizedContent = computed(() => {
  const raw = getLocalizedText(props.announcement.content)
  const withImages = processHtmlForDisplay(String(raw || ''))
  return DOMPurify.sanitize(withImages, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'div', 'img', 'hr', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'colgroup', 'col'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title', 'style', 'colspan', 'rowspan', 'width'],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/(?!\/))/i,
  })
})

const typeStyle = computed(() => {
  switch (props.announcement.type) {
    case 'warning':
      return {
        iconWrap: 'bg-warning-soft text-warning ring-warning/20',
        icon: AlertTriangle,
      }
    case 'info':
      return {
        iconWrap: 'bg-info-soft text-info ring-info/20',
        icon: Info,
      }
    case 'success':
      return {
        iconWrap: 'bg-success-soft text-success ring-success/20',
        icon: CheckCircle2,
      }
    default:
      return {
        iconWrap: 'bg-primary-soft text-primary ring-primary/20',
        icon: Megaphone,
      }
  }
})

const close = () => emit('update:visible', false)

const handleClose = () => {
  closeForSession(props.announcement.version)
  close()
}

const handleDismissToday = () => {
  dismissToday(props.announcement.version)
  close()
}

const handleDismissForever = () => {
  dismissForever(props.announcement.version)
  close()
}

const dialogRef = ref<HTMLElement | null>(null)

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    handleClose()
  }
}

watch(
  () => props.visible,
  async (isVisible) => {
    if (isVisible) {
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      const firstButton = dialogRef.value?.querySelector('button') as HTMLElement | null
      firstButton?.focus()
    } else {
      document.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="visible"
        class="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
        @click.self="handleClose"
      >
        <div class="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" @click="handleClose" />
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 scale-95 translate-y-3"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-200 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 translate-y-2"
        >
          <div
            v-if="visible"
            ref="dialogRef"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-modal-title"
            class="announcement-dialog bg-card text-card-foreground relative z-10 flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border"
            style="box-shadow: var(--ui-shadow-card)"
          >
            <!-- Header -->
            <div class="relative isolate flex shrink-0 items-center gap-3 overflow-hidden border-b bg-muted/20 px-4 py-4 sm:px-6">
              <svg class="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-48 text-border" viewBox="0 0 192 80" fill="none" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
                <path d="M48-16 144 96M80-16 176 96M112-16 208 96M144-16 240 96M176-16 272 96" stroke="currentColor" />
              </svg>
              <div
                class="flex size-8 shrink-0 items-center justify-center rounded-md ring-1 ring-inset"
                :class="typeStyle.iconWrap"
              >
                <component :is="typeStyle.icon" class="size-4" :stroke-width="1.75" />
              </div>
              <h3
                id="announcement-modal-title"
                class="line-clamp-2 min-w-0 flex-1 text-base font-semibold leading-snug text-foreground"
              >
                {{ title }}
              </h3>
              <button
                type="button"
                class="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:size-11"
                :aria-label="t('announcement.close')"
                @click="handleClose"
              >
                <X class="size-4" :stroke-width="2" />
              </button>
            </div>

            <!-- Body -->
            <div class="announcement-body min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
              <div class="announcement-content theme-prose prose prose-sm max-w-none dark:prose-invert" v-html="sanitizedContent"></div>
            </div>

            <!-- Footer -->
            <div class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t bg-muted/20 px-4 py-3 sm:px-6">
              <div class="flex items-center gap-3 text-xs">
                <Button
                  variant="link"
                  class="h-8 p-0 text-xs font-normal text-muted-foreground hover:text-foreground max-sm:min-h-11"
                  @click="handleDismissToday"
                >
                  {{ t('announcement.dismissToday') }}
                </Button>
                <span class="h-3 border-l" aria-hidden="true"></span>
                <Button
                  variant="link"
                  class="h-8 p-0 text-xs font-normal text-muted-foreground hover:text-foreground max-sm:min-h-11"
                  @click="handleDismissForever"
                >
                  {{ t('announcement.dismissForever') }}
                </Button>
              </div>
              <Button size="sm" variant="outline" class="h-8 rounded-md px-4 text-xs max-sm:min-h-11" @click="handleClose">
                {{ t('announcement.close') }}
              </Button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.announcement-body {
  scrollbar-width: thin;
  scrollbar-color: var(--ui-border) transparent;
  overflow-wrap: anywhere;
}

.announcement-content :deep(> :first-child) { margin-top: 0; }
.announcement-content :deep(> :last-child) { margin-bottom: 0; }
.announcement-content :deep(ul),
.announcement-content :deep(ol) { padding-left: 1.25rem; }
.announcement-content :deep(li) { padding-left: 0.25rem; margin-block: 0.75rem; }
.announcement-content :deep(li + li) { border-top: 1px solid var(--ui-border); padding-top: 0.75rem; }
.announcement-content :deep(li::marker) { color: var(--ui-text-muted); }

@media (prefers-reduced-motion: reduce) {
  .announcement-dialog { transition: none !important; }
}
</style>
