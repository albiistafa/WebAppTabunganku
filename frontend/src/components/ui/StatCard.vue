<script setup lang="ts">
import AppIcon from "@/components/AppIcon.vue";
defineProps<{ label: string; value: string; icon: string; tone?: "brand" | "amber" | "sky" | "rose" }>();
const tones = {
  brand: "bg-brand-50 text-brand-600",
  amber: "bg-amber-50 text-amber-600",
  sky: "bg-sky-50 text-sky-600",
  rose: "bg-rose-50 text-rose-600",
};
</script>

<template>
  <div class="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
    <div :class="['flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', tones[tone ?? 'brand']]">
      <AppIcon :name="icon" class="h-6 w-6" />
    </div>
    <div class="min-w-0">
      <p class="truncate text-xs font-medium tracking-wide text-slate-400 uppercase">{{ label }}</p>
      <p class="mt-0.5 truncate text-xl font-bold text-slate-900">{{ value }}</p>
    </div>
  </div>
</template>
