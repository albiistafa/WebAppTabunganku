<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { withdrawForStudent } from "@/api/transactions";
import { rupiah } from "@/lib/format";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";

const route = useRoute();
const router = useRouter();
const studentId = route.params.id as string;
const amount = ref<number | null>(null);
const error = ref("");
const result = ref<{ fee: number; payout: number } | null>(null);

const fee = computed(() => (amount.value ? Math.floor(amount.value * 0.05) : 0));

async function submit() {
  if (!amount.value) return;
  error.value = "";
  try {
    result.value = await withdrawForStudent(studentId, amount.value);
  } catch (e) {
    error.value = (e as Error).message;
  }
}
</script>

<template>
  <PageHeader title="Tarik Tabungan" subtitle="Biaya admin 5% dipotong otomatis." />

  <div class="mx-auto max-w-md">
    <!-- success -->
    <div v-if="result" class="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
      <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600">
        <AppIcon name="check" class="h-7 w-7" />
      </div>
      <p class="text-lg font-bold text-slate-900">Penarikan berhasil</p>
      <div class="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
        <div class="flex justify-between"><span class="text-slate-500">Biaya admin (5%)</span><span class="font-semibold text-slate-700">{{ rupiah(result.fee) }}</span></div>
        <div class="flex justify-between border-t border-slate-200 pt-2"><span class="text-slate-500">Diterima</span><span class="font-bold text-brand-700">{{ rupiah(result.payout) }}</span></div>
      </div>
      <UiButton variant="secondary" block class="mt-4" @click="router.push('/dashboard')">Kembali ke Beranda</UiButton>
    </div>

    <!-- form -->
    <div v-else class="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <label class="mb-2 block text-xs font-medium text-slate-500">Jumlah penarikan</label>
      <input
        v-model.number="amount"
        type="number"
        placeholder="0"
        class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-lg font-semibold outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />

      <div v-if="amount" class="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
        <div class="flex justify-between"><span class="text-slate-500">Biaya admin (5%)</span><span class="font-semibold text-rose-600">− {{ rupiah(fee) }}</span></div>
        <div class="flex justify-between border-t border-slate-200 pt-2"><span class="text-slate-500">Anda terima</span><span class="font-bold text-brand-700">{{ rupiah(amount - fee) }}</span></div>
      </div>

      <p v-if="error" class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{{ error }}</p>

      <UiButton block class="mt-4" :disabled="!amount" @click="submit">
        <AppIcon name="withdraw" class="h-5 w-5" /> Tarik Sekarang
      </UiButton>
    </div>
  </div>
</template>
