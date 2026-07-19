<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { chargeMidtrans } from "@/api/payments";
import { depositForStudent } from "@/api/transactions";
import { midtransEnabled, paySnap } from "@/lib/midtrans";
import { rupiah } from "@/lib/format";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";

const route = useRoute();
const router = useRouter();
const studentId = route.params.id as string;
const amount = ref<number | null>(null);
const snapToken = ref(""); // only used by the simulated fallback
const status = ref<"" | "success" | "pending">("");
const error = ref("");
const loading = ref(false);

const quick = [20000, 50000, 100000, 200000];

// ponytail: in production the deposit is credited by the Midtrans WEBHOOK
// (server-side), not the frontend. With no backend yet, we credit here on
// Snap success so the demo balance updates. Delete this once the webhook exists.
async function creditDeposit() {
  if (!amount.value) return;
  await depositForStudent(studentId, amount.value, "gateway");
  status.value = "success";
}

async function startPayment() {
  if (!amount.value || loading.value) return;
  error.value = "";
  loading.value = true;
  try {
    const { snap_token } = await chargeMidtrans(studentId, amount.value);
    // A real Snap popup needs a real backend-minted token. A mock token (mock
    // backend, or real backend without a server key) can't drive Snap, so fall
    // back to the simulated page instead of opening a doomed popup.
    if (midtransEnabled() && !snap_token.startsWith("mock-snap-")) {
      // keep `loading` true until the popup closes (a callback fires)
      await paySnap(snap_token, {
        onSuccess: () => { void creditDeposit(); loading.value = false; },
        onPending: () => { status.value = "pending"; loading.value = false; },
        onError: () => { error.value = "Pembayaran gagal. Coba lagi."; loading.value = false; },
        onClose: () => { loading.value = false; }, // user dismissed the popup
      });
    } else {
      snapToken.value = snap_token; // simulated payment page
      loading.value = false;
    }
  } catch (e) {
    error.value = (e as Error).message;
    loading.value = false;
  }
}
</script>

<template>
  <PageHeader title="Setor Online" subtitle="Top up saldo lewat Midtrans." />

  <div class="mx-auto max-w-md">
    <!-- success -->
    <div v-if="status === 'success'" class="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
      <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600">
        <AppIcon name="check" class="h-7 w-7" />
      </div>
      <p class="text-lg font-bold text-slate-900">Pembayaran berhasil</p>
      <p class="mt-1 text-sm text-slate-500">Saldo tabungan telah bertambah.</p>
      <UiButton variant="secondary" block class="mt-4" @click="router.push('/dashboard')">Kembali ke Beranda</UiButton>
    </div>

    <!-- pending (e.g. bank transfer / VA awaiting payment) -->
    <div v-else-if="status === 'pending'" class="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
      <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <AppIcon name="history" class="h-7 w-7" />
      </div>
      <p class="text-lg font-bold text-slate-900">Menunggu pembayaran</p>
      <p class="mt-1 text-sm text-slate-500">Selesaikan pembayaran sesuai instruksi Midtrans. Saldo bertambah otomatis setelah dikonfirmasi.</p>
      <UiButton variant="secondary" block class="mt-4" @click="router.push('/dashboard')">Kembali ke Beranda</UiButton>
    </div>

    <!-- simulated Midtrans page (only when no client key configured) -->
    <div v-else-if="snapToken" class="space-y-4">
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <p class="text-sm font-medium text-slate-500">Simulasi pembayaran Midtrans</p>
        <p class="mt-2 text-2xl font-extrabold text-slate-900">{{ rupiah(amount ?? 0) }}</p>
        <p class="mt-1 font-mono text-[11px] text-slate-400">{{ snapToken }}</p>
        <p class="mt-2 text-xs text-slate-400">Set VITE_MIDTRANS_CLIENT_KEY untuk popup sandbox asli.</p>
      </div>
      <UiButton block @click="creditDeposit"><AppIcon name="check" class="h-5 w-5" /> Bayar Sekarang</UiButton>
    </div>

    <!-- amount form -->
    <div v-else class="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <label class="mb-2 block text-xs font-medium text-slate-500">Jumlah setoran</label>
      <input
        v-model.number="amount"
        type="number"
        placeholder="0"
        class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-lg font-semibold outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <div class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="q in quick"
          :key="q"
          @click="amount = q"
          class="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-100 transition hover:bg-brand-50 hover:text-brand-700"
        >
          {{ rupiah(q) }}
        </button>
      </div>
      <p v-if="error" class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{{ error }}</p>
      <UiButton block class="mt-4" :disabled="!amount || loading" @click="startPayment">
        {{ loading ? "Memproses…" : "Lanjut ke Pembayaran" }} <AppIcon name="arrow" class="h-5 w-5" />
      </UiButton>
    </div>
  </div>
</template>
