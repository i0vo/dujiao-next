<template>
  <Teleport to="body">
    <div class="fixed z-[100] pointer-events-none" :class="positionClass">
      <TransitionGroup name="toast">
        <div
          v-for="item in toasts"
          :key="item.id"
          :role="item.type === 'error' ? 'alert' : 'status'"
          aria-atomic="true"
          class="toast-item pointer-events-auto flex max-w-full items-center gap-2.5 rounded-lg border border-border/70 bg-card px-3.5 py-2.5 text-[13px] font-medium leading-5 text-card-foreground shadow-sm"
        >
          <Check v-if="item.type === 'success'" class="h-4 w-4 shrink-0 text-success" />
          <X v-else-if="item.type === 'error'" class="h-4 w-4 shrink-0 text-destructive" />
          <Info v-else class="h-4 w-4 shrink-0 text-muted-foreground" />
          <span class="min-w-0 flex-1 break-words">{{ item.message }}</span>
          <button
            v-if="item.action"
            class="-my-2 shrink-0 rounded-md px-2 py-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
            @click="handleAction(item)"
          >
            {{ item.action.label }}
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { Check, X, Info } from 'lucide-vue-next'
import { useToast, type ToastItem } from '../composables/useToast'

const { toasts, removeToast } = useToast()

const positionClass = 'toast-stack left-1/2 -translate-x-1/2 flex w-max max-w-[calc(100vw-2rem)] flex-col items-center gap-2'

const handleAction = (item: ToastItem) => {
  item.action?.onClick()
  removeToast(item.id)
}
</script>

<style scoped>
.toast-stack { top: calc(env(safe-area-inset-top, 0px) + 88px); }
.toast-item { overflow-wrap: anywhere; }
.toast-enter-active, .toast-leave-active { transition: transform 220ms cubic-bezier(.2,.7,.3,1), opacity 180ms ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translate3d(0, -8px, 0); }
.toast-move { transition: transform 220ms cubic-bezier(.2,.7,.3,1); }
.toast-leave-active { position: absolute; }
@media (prefers-reduced-motion: reduce) {
  .toast-enter-active, .toast-leave-active, .toast-move { transition: none; }
}
</style>
