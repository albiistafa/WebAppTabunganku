<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { savingsReport } from "@/api/reports";
import { crudApi } from "@/api/resources";
import { rupiah } from "@/lib/format";
import { downloadCsv, escapeHtml, printHtml } from "@/lib/print";
import type { EducationLevel, SavingsReport, SchoolClass } from "@/api/types";
import PageHeader from "@/components/ui/PageHeader.vue";
import StatCard from "@/components/ui/StatCard.vue";
import UiButton from "@/components/ui/UiButton.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import Pagination from "@/components/ui/Pagination.vue";
import AppIcon from "@/components/AppIcon.vue";

const period = ref<"daily" | "monthly" | "yearly" | "custom">("daily");
const range = reactive({ from: "", to: "" });
const fLevel = ref("");
const fClass = ref("");
const page = ref(1);
const perPage = 10;
const report = ref<SavingsReport | null>(null);

const levels = ref<EducationLevel[]>([]);
const classes = ref<SchoolClass[]>([]);
onMounted(async () => {
  [levels.value, classes.value] = await Promise.all([
    crudApi<EducationLevel>("education-levels").list(),
    crudApi<SchoolClass>("classes").list(),
  ]);
});

function computedRange() {
  const now = new Date();
  if (period.value === "daily") {
    const d = now.toISOString().slice(0, 10);
    return { from: `${d}T00:00:00`, to: `${d}T23:59:59` };
  }
  if (period.value === "monthly") {
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
      to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString(),
    };
  }
  if (period.value === "yearly") {
    return { from: `${now.getFullYear()}-01-01T00:00:00`, to: `${now.getFullYear()}-12-31T23:59:59` };
  }
  return { from: range.from, to: range.to };
}

function baseParams(): Record<string, string> {
  const r = computedRange();
  const p: Record<string, string> = { period: period.value, from: r.from, to: r.to };
  if (fLevel.value) p.level_id = fLevel.value;
  if (fClass.value) p.class_id = fClass.value;
  return p;
}

async function fetchReport() {
  report.value = await savingsReport({ ...baseParams(), page: String(page.value), per_page: String(perPage) });
}

function generate() {
  page.value = 1;
  fetchReport();
}
// paging only refetches once a report already exists
watch(page, () => report.value && fetchReport());

// print/export use the FULL filtered set, not the on-screen page
const fetchAll = () => savingsReport({ ...baseParams(), page: "1", per_page: "100000" });
const periodLabel = { daily: "Harian", monthly: "Bulanan", yearly: "Tahunan", custom: "Custom" };
const typeLabel = (t: string) => (t === "deposit" ? "Setoran" : "Penarikan");
const fmtDate = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const fmtDateFull = (s: string) => new Date(s).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

async function printReport() {
  const full = await fetchAll();
  const r = computedRange();
  const rows = full.items
    .map((t) => `<tr><td>${fmtDateFull(t.created_at)}</td><td>${typeLabel(t.type)}</td><td class="right">${rupiah(t.amount)}</td><td class="right">${rupiah(t.fee)}</td></tr>`)
    .join("");
  printHtml(
    `<h1>Laporan Tabungan</h1>
     <p class="muted">Periode ${periodLabel[period.value]} · ${escapeHtml(r.from?.slice(0, 10))} s/d ${escapeHtml(r.to?.slice(0, 10))} · ${full.count} transaksi</p>
     <div class="totals">
       <div>Total Setoran: <b>${rupiah(full.total_deposit)}</b></div>
       <div>Total Penarikan: <b>${rupiah(full.total_withdrawal)}</b></div>
       <div>Total Biaya Admin: <b>${rupiah(full.total_fee)}</b></div>
     </div>
     <table><thead><tr><th>Tanggal</th><th>Tipe</th><th class="right">Jumlah</th><th class="right">Biaya</th></tr></thead><tbody>${rows}</tbody></table>`,
    "Laporan Tabungan",
  );
}

async function exportCsv() {
  const full = await fetchAll();
  const rows: (string | number)[][] = [
    ["Tanggal", "Tipe", "Jumlah", "Biaya"],
    ...full.items.map((t) => [fmtDateFull(t.created_at), typeLabel(t.type), t.amount, t.fee]),
    [],
    ["Total Setoran", full.total_deposit],
    ["Total Penarikan", full.total_withdrawal],
    ["Total Biaya Admin", full.total_fee],
  ];
  downloadCsv(`laporan-tabungan-${period.value}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
}
</script>

<template>
  <PageHeader title="Laporan Tabungan" subtitle="Rekap setoran & penarikan per periode." />

  <div class="mb-5 flex flex-wrap items-center gap-2 print:hidden">
    <select v-model="period" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
      <option value="daily">Harian</option>
      <option value="monthly">Bulanan</option>
      <option value="yearly">Tahunan</option>
      <option value="custom">Custom</option>
    </select>
    <template v-if="period === 'custom'">
      <input v-model="range.from" type="date" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
      <input v-model="range.to" type="date" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
    </template>
    <select v-model="fLevel" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Jenjang</option>
      <option v-for="l in levels" :key="l.id" :value="l.id">{{ l.name }}</option>
    </select>
    <select v-model="fClass" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Kelas</option>
      <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <UiButton @click="generate"><AppIcon name="search" class="h-5 w-5" /> Tampilkan</UiButton>
    <UiButton v-if="report" variant="secondary" @click="printReport"><AppIcon name="report" class="h-5 w-5" /> Cetak</UiButton>
    <UiButton v-if="report" variant="secondary" @click="exportCsv"><AppIcon name="report" class="h-5 w-5" /> Unduh Excel</UiButton>
  </div>

  <div v-if="report" class="space-y-5">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label="Total Setoran" :value="rupiah(report.total_deposit)" icon="deposit" tone="brand" />
      <StatCard label="Total Penarikan" :value="rupiah(report.total_withdrawal)" icon="withdraw" tone="rose" />
      <StatCard label="Total Biaya Admin" :value="rupiah(report.total_fee)" icon="wallet" tone="amber" />
    </div>

    <template v-if="report.items.length">
      <div class="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <table class="w-full min-w-[34rem] text-left text-sm">
          <thead class="bg-slate-50 text-xs text-slate-400 uppercase">
            <tr>
              <th scope="col" class="px-4 py-3 font-medium">Tanggal</th>
              <th scope="col" class="px-4 py-3 font-medium">Tipe</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">Jumlah</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">Biaya</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="t in report.items" :key="t.id">
              <td class="px-4 py-3 text-slate-600">{{ fmtDate(t.created_at) }}</td>
              <td class="px-4 py-3">
                <span :class="['rounded-full px-2 py-0.5 text-xs font-semibold', t.type === 'deposit' ? 'bg-brand-50 text-brand-700' : 'bg-rose-50 text-rose-600']">
                  {{ t.type === "deposit" ? "Setoran" : "Penarikan" }}
                </span>
              </td>
              <td class="px-4 py-3 text-right font-semibold text-slate-800">{{ rupiah(t.amount) }}</td>
              <td class="px-4 py-3 text-right text-slate-500">{{ rupiah(t.fee) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination v-if="report.count > perPage" :total="report.count" :page="page" :per-page="perPage" @update:page="page = $event" class="print:hidden" />
    </template>
    <EmptyState v-else icon="report" text="Tidak ada transaksi pada periode ini." />
  </div>
</template>
