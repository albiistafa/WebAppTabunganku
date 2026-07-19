<script setup lang="ts">
import { onMounted, ref } from "vue";
import { api } from "@/api/client";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import AppIcon from "@/components/AppIcon.vue";

const logs = ref<{ id: string; message: string; created_at: string }[]>([]);
onMounted(async () => {
  logs.value = await api.get("/logs");
});
</script>

<template>
  <PageHeader title="Log Sistem" subtitle="Riwayat aktivitas sistem." />
  <div class="space-y-2">
    <div v-for="l in logs" :key="l.id" class="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <AppIcon name="logs" class="h-5 w-5" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-sm text-slate-800">{{ l.message }}</p>
        <p class="text-xs text-slate-400">{{ new Date(l.created_at).toLocaleString("id-ID") }}</p>
      </div>
    </div>
    <EmptyState v-if="!logs.length" icon="logs" text="Tidak ada log." />
  </div>
</template>
