<script setup lang="ts">
defineProps<{ code: string }>()
</script>

<template>
  <svg viewBox="0 0 30 20" class="shrink-0 rounded" aria-hidden="true">
    <template v-if="code === 'zh-CN'">
      <path fill="#de2910" d="M0 0h30v20H0z" />
      <path fill="#ffde00" d="m5 2 .9 2.8h3L6.5 6.5l.9 2.8L5 7.6 2.6 9.3l.9-2.8L1.1 4.8h3z" />
      <path v-for="(star, index) in ['translate(10 2) rotate(25)', 'translate(12 4) rotate(45)', 'translate(12 7) rotate(10)', 'translate(10 9) rotate(30)']" :key="index" :transform="star" fill="#ffde00" d="M0-1 .224-.309 .951-.309 .363.118 .588.809 0 .382-.588.809-.363.118-.951-.309-.224-.309Z" />
    </template>
    <template v-else-if="code === 'zh-TW'">
      <path fill="#fe0000" d="M0 0h30v20H0z" /><path fill="#000095" d="M0 0h15v10H0z" />
      <path fill="white" d="m7.5 1 .6 1.8 1.4-1.3-.3 1.9 1.9-.4-1.3 1.4 1.8.6-1.8.6 1.3 1.4-1.9-.4.3 1.9-1.4-1.3L7.5 9l-.6-1.8-1.4 1.3.3-1.9-1.9.4 1.3-1.4L3.4 5l1.8-.6-1.3-1.4 1.9.4-.3-1.9 1.4 1.3z" />
      <circle cx="7.5" cy="5" r="2" fill="#000095" /><circle cx="7.5" cy="5" r="1.6" fill="white" />
    </template>
    <template v-else>
      <path fill="white" d="M0 0h30v20H0z" />
      <path v-for="stripe in 7" :key="stripe" :d="`M0 ${(stripe - 1) * 40 / 13}h30v${20 / 13}H0z`" fill="#b22234" />
      <path fill="#3c3b6e" d="M0 0h12v10.77H0z" />
      <g v-for="row in 9" :key="row" fill="white"><path v-for="star in (row % 2 ? 6 : 5)" :key="star" :transform="`translate(${(row % 2 ? 1 : 2) + (star - 1) * 2} ${1 + (row - 1) * 1.1}) scale(.55)`" d="M0-1 .224-.309 .951-.309 .363.118 .588.809 0 .382-.588.809-.363.118-.951-.309-.224-.309Z" /></g>
    </template>
  </svg>
</template>
