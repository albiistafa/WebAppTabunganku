<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import JsBarcode from "jsbarcode";
import { searchStudents } from "@/api/students";
import { crudApi } from "@/api/resources";
import { escapeHtml, printHtml } from "@/lib/print";
import type { EducationLevel, SchoolClass, Student } from "@/api/types";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import AppIcon from "@/components/AppIcon.vue";

const students = ref<Student[]>([]);
const levels = ref<EducationLevel[]>([]);
const classes = ref<SchoolClass[]>([]);
const fLevel = ref("");
const fClass = ref("");
const loading = ref(true);

async function fetchStudents() {
  loading.value = true;
  const params: Record<string, string> = { per_page: "500" }; // print a whole class at once
  if (fLevel.value) params.level_id = fLevel.value;
  if (fClass.value) params.class_id = fClass.value;
  students.value = (await searchStudents(params)).data;
  loading.value = false;
}

onMounted(async () => {
  [levels.value, classes.value] = await Promise.all([
    crudApi<EducationLevel>("education-levels").list(),
    crudApi<SchoolClass>("classes").list(),
  ]);
  await fetchStudents();
});
watch([fLevel, fClass], fetchStudents);

// Function ref: draw the CODE128 barcode into each <svg> as it mounts.
function renderBarcode(el: Element | null, value: string) {
  if (el) JsBarcode(el as unknown as SVGElement, value, { format: "CODE128", displayValue: true, height: 44, fontSize: 13, width: 1.6, margin: 6 });
}
// Build a printable card from the already-rendered barcode SVG in the DOM.
function cardHtml(s: Student): string {
  // direct-child svg is the barcode; the nested one is the print-button icon
  const svg = document.querySelector(`[data-sid="${s.id}"] > svg`)?.outerHTML ?? "";
  return `<div class="card"><div class="name">${escapeHtml(s.name)}</div><div class="nisn">NISN ${escapeHtml(s.nisn)}</div>${svg}</div>`;
}
const printAll = () => printHtml(`<div class="grid">${students.value.map(cardHtml).join("")}</div>`, "Kartu Barcode");
const printOne = (s: Student) => printHtml(`<div class="grid solo">${cardHtml(s)}</div>`, `Kartu ${s.name}`);
</script>

<template>
  <PageHeader title="Kartu Barcode Siswa" subtitle="Cetak kartu barcode untuk setoran tabungan.">
    <template #action>
      <UiButton v-if="students.length" @click="printAll"><AppIcon name="report" class="h-5 w-5" /> Cetak Semua</UiButton>
    </template>
  </PageHeader>

  <div class="mb-4 flex flex-wrap gap-2 print:hidden">
    <select v-model="fLevel" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Jenjang</option>
      <option v-for="l in levels" :key="l.id" :value="l.id">{{ l.name }}</option>
    </select>
    <select v-model="fClass" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Kelas</option>
      <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
  </div>

  <div v-if="loading" class="py-12 text-center text-sm text-slate-400">Memuat…</div>
  <div v-else-if="students.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div v-for="s in students" :key="s.id" :data-sid="s.id" class="relative flex flex-col items-center gap-1 rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-100">
      <button @click="printOne(s)" :aria-label="`Cetak kartu ${s.name}`" title="Cetak kartu ini" class="absolute top-2 right-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500">
        <AppIcon name="report" class="h-4 w-4" />
      </button>
      <p class="w-full truncate font-semibold text-slate-900">{{ s.name }}</p>
      <p class="text-xs text-slate-400">NISN {{ s.nisn }}</p>
      <svg :ref="(el) => renderBarcode(el as Element | null, s.barcode_value)" class="mt-1 max-w-full"></svg>
    </div>
  </div>
  <EmptyState v-else icon="student" text="Tidak ada siswa untuk filter ini." />
</template>
