<template>
  <MengFeifeiHighlight class="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
    <button
      v-for="loc in locales"
      :key="loc"
      type="button"
      class="rounded-md px-3 py-1 text-xs font-semibold transition-colors"
      :class="
        loc === modelValue
          ? 'text-foreground'
          : 'text-muted-foreground hover:text-foreground'
      "
      :aria-pressed="loc === modelValue"
      @click="emit('update:modelValue', loc)"
    >
      {{ labels?.[loc] ?? loc }}
    </button>
  </MengFeifeiHighlight>
</template>

<script setup lang="ts">
import MengFeifeiHighlight from '../../templates/mengfeifei/components/MengFeifeiHighlight.vue'
import { resellerLocales, type ResellerLocale } from '../../utils/resellerSiteConfig'

defineProps<{ modelValue: ResellerLocale; labels?: Record<string, string> }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: ResellerLocale): void }>()

const locales = resellerLocales
</script>
