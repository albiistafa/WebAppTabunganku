<script setup lang="ts">
import { computed } from "vue";
import AppIcon from "@/components/AppIcon.vue";

const props = defineProps<{ total: number; page: number; perPage: number }>();
const emit = defineEmits<{ "update:page": [n: number] }>();

const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.perPage + 1));
const to = computed(() => Math.min(props.page * props.perPage, props.total));
const lastPage = computed(() => Math.max(1, Math.ceil(props.total / props.perPage)));
</script>

<template>
  <div class="flex items-center justify-between gap-2 px-1 py-3 text-sm">
    <p class="text-slate-500">
      <span class="font-medium text-slate-700">{{ from }}–{{ to }}</span> dari {{ total }}
    </p>
    <div class="flex gap-1">
      <button
        :disabled="page <= 1"
        @click="emit('update:page', page - 1)"
        aria-label="Halaman sebelumnya"
        class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40 disabled:hover:bg-transparent"
      >
        <AppIcon name="arrow" class="h-4 w-4 rotate-180" />
      </button>
      <span class="flex h-9 min-w-9 items-center justify-center px-2 text-slate-500">{{ page }} / {{ lastPage }}</span>
      <button
        :disabled="page >= lastPage"
        @click="emit('update:page', page + 1)"
        aria-label="Halaman berikutnya"
        class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40 disabled:hover:bg-transparent"
      >
        <AppIcon name="arrow" class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
