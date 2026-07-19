<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { transactionHistory } from "@/api/transactions";
import { rupiah } from "@/lib/format";
import type { Transaction } from "@/api/types";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";

const route = useRoute();
const studentId = route.params.id as string;
const transactions = ref<Transaction[]>([]);
const loading = ref(true);

onMounted(async () => {
  transactions.value = await transactionHistory(studentId);
  loading.value = false;
});

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
</script>

<template>
  <PageHeader title="Riwayat Transaksi" subtitle="Semua setoran dan penarikan." />

  <div class="space-y-2">
    <div
      v-for="t in transactions"
      :key="t.id"
      class="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100"
    >
      <div
        :class="[
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
          t.type === 'deposit' ? 'bg-brand-50 text-brand-600' : 'bg-rose-50 text-rose-600',
        ]"
      >
        <AppIcon :name="t.type === 'deposit' ? 'plus' : 'withdraw'" class="h-5 w-5" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-slate-800">{{ t.type === "deposit" ? "Setoran" : "Penarikan" }}</p>
        <p class="text-xs text-slate-400">{{ fmtDate(t.created_at) }}</p>
      </div>
      <div class="text-right">
        <p :class="t.type === 'deposit' ? 'text-brand-700' : 'text-rose-600'" class="font-bold">
          {{ t.type === "deposit" ? "+" : "−" }}{{ rupiah(t.amount) }}
        </p>
        <p class="text-xs text-slate-400">Saldo {{ rupiah(t.balance_after) }}</p>
      </div>
    </div>
    <EmptyState v-if="!loading && !transactions.length" icon="history" text="Belum ada transaksi." />
  </div>
</template>
