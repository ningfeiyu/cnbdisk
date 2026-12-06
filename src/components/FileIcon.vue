<script setup lang="ts">
import { computed } from 'vue'
import { getExt, getKind, KIND_LABEL } from '@/lib/fileKind'

const props = defineProps<{ name: string; type?: string; large?: boolean }>()

const ext = computed(() => getExt(props.name).slice(0, 5).toUpperCase() || 'FILE')
const label = computed(() => KIND_LABEL[getKind(props.name, props.type || '')])
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 select-none">
    <div :class="['relative', large ? 'w-24 h-28' : 'w-14 h-16']">
      <svg class="w-full h-full gradient-text" viewBox="0 0 48 56" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
        <path d="M8 4h22l12 12v36a2 2 0 01-2 2H8a2 2 0 01-2-2V6a2 2 0 012-2z" />
        <path d="M30 4v12h12" />
      </svg>
      <span
        :class="[
          'absolute left-1/2 -translate-x-1/2 font-bold text-text-primary tracking-tight',
          large ? 'bottom-5 text-base' : 'bottom-3 text-[10px]'
        ]"
      >{{ ext }}</span>
    </div>
    <span :class="['text-text-secondary', large ? 'text-sm' : 'text-xs']">{{ label }}</span>
  </div>
</template>
