<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { lookupStudent } from "@/api/students";
import { depositForStudent } from "@/api/transactions";
import { rupiah } from "@/lib/format";
import { escapeHtml, printHtml } from "@/lib/print";
import { useAuthStore } from "@/stores/auth";
import {
  registerScanHandler,
  unregisterScanHandler,
  startCameraScan,
  stopCameraScan,
} from "@/lib/barcode-scan";
import type { Student } from "@/api/types";
import AppIcon from "@/components/AppIcon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";

const auth = useAuthStore();
const code = ref("");
const student = ref<Student | null>(null);
const amount = ref<number | null>(null);
const scanning = ref(false);
const error = ref("");
const done = ref(false);

interface Receipt {
  studentName: string;
  nisn: string;
  amount: number;
  balanceAfter: number;
  createdAt: string;
  adminName: string;
  txId: string;
}
const receipt = ref<Receipt | null>(null);

const quick = [2000, 5000, 10000, 20000, 50000];

async function onLookup(foundCode: string) {
  error.value = "";
  done.value = false;
  try {
    student.value = await lookupStudent(foundCode);
  } catch {
    error.value = "Siswa tidak ditemukan. Periksa NISN / barcode.";
    student.value = null;
  }
}

async function toggleCamera() {
  scanning.value = !scanning.value;
  scanning.value ? await startCameraScan() : await stopCameraScan();
}

async function submitDeposit() {
  if (!student.value || !amount.value) return;
  const tx = await depositForStudent(student.value.id, amount.value, "manual");
  receipt.value = {
    studentName: student.value.name,
    nisn: student.value.nisn,
    amount: tx.amount,
    balanceAfter: tx.balance_after,
    createdAt: tx.created_at,
    adminName: auth.user?.name ?? "-",
    txId: String(tx.id),
  };
  done.value = true;
  student.value = null;
  amount.value = null;
  code.value = "";
  printReceipt();
}

const fmtDateTime = (s: string) =>
  new Date(s).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

function printReceipt() {
  const r = receipt.value;
  if (!r) return;
  printHtml(
    `<div class="receipt">
       <h2>Bukti Setoran Tabungan</h2>
       <p class="center muted">Tabunganku — Tabungan Sekolah</p><hr />
       <div class="rc-row"><span>Nama</span><b>${escapeHtml(r.studentName)}</b></div>
       <div class="rc-row"><span>NISN</span><b>${escapeHtml(r.nisn)}</b></div>
       <div class="rc-row"><span>Tanggal</span><b>${escapeHtml(fmtDateTime(r.createdAt))}</b></div><hr />
       <div class="rc-row"><span>Setoran</span><b>${rupiah(r.amount)}</b></div>
       <div class="rc-row"><span>Saldo Baru</span><b>${rupiah(r.balanceAfter)}</b></div><hr />
       <div class="rc-row"><span>Admin</span><b>${escapeHtml(r.adminName)}</b></div>
       <div class="rc-row"><span>No. Transaksi</span><b>#${escapeHtml(r.txId)}</b></div>
       <p class="center" style="margin-top:10px">Terima kasih telah menabung 🌱</p>
     </div>`,
    "Struk Setoran",
  );
}

onMounted(() => registerScanHandler(onLookup));
onUnmounted(() => {
  unregisterScanHandler();
  if (scanning.value) stopCameraScan();
});
</script>

<template>
  <PageHeader title="Setoran Tabungan" subtitle="Scan barcode siswa atau ketik NISN untuk mulai." />

  <div class="mx-auto max-w-md space-y-4">
    <div v-if="done" class="flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">
      <AppIcon name="check" class="h-5 w-5" /> Setoran berhasil disimpan.
      <button v-if="receipt" @click="printReceipt" class="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-brand-700 ring-1 ring-brand-100 hover:bg-brand-50">
        <AppIcon name="report" class="h-4 w-4" /> Cetak Ulang Struk
      </button>
    </div>

    <!-- lookup -->
    <div class="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div class="flex gap-2">
        <div class="relative flex-1">
          <AppIcon name="search" class="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            v-model="code"
            @keydown.enter="onLookup(code)"
            placeholder="Scan / ketik NISN"
            aria-label="Cari siswa dengan NISN atau barcode"
            class="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <button
          @click="toggleCamera"
          :aria-label="scanning ? 'Hentikan kamera' : 'Pindai dengan kamera'"
          :aria-pressed="scanning"
          :class="[
            'flex items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition',
            scanning ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
          ]"
        >
          <AppIcon name="camera" class="h-5 w-5" />
          <span class="hidden sm:inline">{{ scanning ? "Stop" : "Kamera" }}</span>
        </button>
      </div>
      <div id="camera-preview" v-show="scanning" class="mt-3 aspect-square w-full overflow-hidden rounded-xl bg-slate-900"></div>
      <p v-if="error" class="mt-2 text-sm text-rose-600">{{ error }}</p>
    </div>

    <!-- student + amount -->
    <template v-if="student">
      <div class="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">
          {{ student.name[0] }}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-slate-900">{{ student.name }}</p>
          <p class="text-xs text-slate-400">NISN {{ student.nisn }}</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-400">Saldo</p>
          <p class="font-bold text-brand-700">{{ rupiah(student.balance) }}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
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
      </div>

      <UiButton block :disabled="!amount" @click="submitDeposit">
        <AppIcon name="check" class="h-5 w-5" /> Simpan Setoran
      </UiButton>
    </template>
  </div>
</template>
