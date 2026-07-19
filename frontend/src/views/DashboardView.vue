<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { api } from "@/api/client";
import { childrenOf } from "@/api/students";
import { rupiah } from "@/lib/format";
import type { Student } from "@/api/types";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import StatCard from "@/components/ui/StatCard.vue";
import EmptyState from "@/components/ui/EmptyState.vue";

const auth = useAuthStore();
const summary = ref<Record<string, number> | null>(null);
const children = ref<Student[]>([]);
const loading = ref(true);

const firstName = computed(() => auth.user?.name?.split(" ")[0] ?? "");
const isParent = computed(() => auth.user?.role === "parent");

const stats = computed(() =>
  !summary.value
    ? []
    : [
        { key: "total_siswa", label: "Total Siswa", value: String(summary.value.total_siswa), icon: "student", tone: "sky" as const },
        { key: "total_saldo", label: "Total Saldo", value: rupiah(summary.value.total_saldo), icon: "wallet", tone: "brand" as const },
        { key: "setoran", label: "Setoran Hari Ini", value: rupiah(summary.value.setoran_hari_ini), icon: "deposit", tone: "amber" as const },
        { key: "penarikan", label: "Penarikan Hari Ini", value: rupiah(summary.value.penarikan_hari_ini), icon: "withdraw", tone: "rose" as const },
      ],
);

onMounted(async () => {
  summary.value = await api.get("/dashboard/summary");
  if (isParent.value) children.value = await childrenOf(auth.user!.id);
  loading.value = false;
});
</script>

<template>
  <PageHeader :title="`Halo, ${firstName} 👋`" :subtitle="isParent ? 'Pantau tabungan anak Anda di sini.' : 'Ringkasan tabungan sekolah hari ini.'" />

  <!-- parent: child savings cards -->
  <div v-if="isParent" class="space-y-4">
    <div
      v-for="c in children"
      :key="c.id"
      class="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100"
    >
      <div class="bg-gradient-to-br from-brand-600 to-emerald-700 p-5 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-brand-100">{{ c.name }}</p>
            <p class="mt-1 text-3xl font-extrabold tracking-tight">{{ rupiah(c.balance) }}</p>
          </div>
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <AppIcon name="wallet" class="h-6 w-6" />
          </div>
        </div>
        <p class="mt-3 text-xs text-brand-100">NISN {{ c.nisn }}</p>
      </div>
      <div class="grid grid-cols-3 divide-x divide-slate-100">
        <router-link :to="`/parent/students/${c.id}/topup`" class="flex flex-col items-center gap-1 py-3 text-brand-700 transition hover:bg-brand-50">
          <AppIcon name="plus" class="h-5 w-5" />
          <span class="text-xs font-semibold">Setor</span>
        </router-link>
        <router-link :to="`/parent/students/${c.id}/withdraw`" class="flex flex-col items-center gap-1 py-3 text-slate-600 transition hover:bg-slate-50">
          <AppIcon name="withdraw" class="h-5 w-5" />
          <span class="text-xs font-semibold">Tarik</span>
        </router-link>
        <router-link :to="`/parent/students/${c.id}/transactions`" class="flex flex-col items-center gap-1 py-3 text-slate-600 transition hover:bg-slate-50">
          <AppIcon name="history" class="h-5 w-5" />
          <span class="text-xs font-semibold">Riwayat</span>
        </router-link>
      </div>
    </div>
    <EmptyState v-if="!loading && !children.length" icon="student" text="Belum ada anak terdaftar." />
  </div>

  <!-- staff: metric grid -->
  <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <StatCard v-for="s in stats" :key="s.key" :label="s.label" :value="s.value" :icon="s.icon" :tone="s.tone" />
  </div>
</template>
