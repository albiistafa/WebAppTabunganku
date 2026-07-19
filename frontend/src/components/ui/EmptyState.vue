<script setup lang="ts">
import AppIcon from "@/components/AppIcon.vue";
defineProps<{ icon?: string; text: string }>();
</script>

<template>
  <div class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/50 py-12 text-center">
    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
      <AppIcon :name="icon ?? 'search'" class="h-6 w-6" />
    </div>
    <p class="text-sm text-slate-500">{{ text }}</p>
  </div>
</template>
