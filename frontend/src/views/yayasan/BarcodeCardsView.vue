<script setup lang="ts">
import { onMounted, ref, watch, nextTick } from "vue";
import QRCode from "qrcode";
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

// Map: student.id → canvas data URL
const qrDataUrls = ref<Record<string, string>>({});

async function fetchStudents() {
  loading.value = true;
  const params: Record<string, string> = { per_page: "500" };
  if (fLevel.value) params.level_id = fLevel.value;
  if (fClass.value) params.class_id = fClass.value;
  students.value = (await searchStudents(params)).data;
  loading.value = false;
  await nextTick();
  await renderAllQr();
}

onMounted(async () => {
  [levels.value, classes.value] = await Promise.all([
    crudApi<EducationLevel>("education-levels").list(),
    crudApi<SchoolClass>("classes").list(),
  ]);
  await fetchStudents();
});
watch([fLevel, fClass], fetchStudents);

async function renderAllQr() {
  const urls: Record<string, string> = {};
  await Promise.all(
    students.value.map(async (s) => {
      urls[s.id] = await QRCode.toDataURL(s.barcode_value, {
        width: 160,
        margin: 1,
        color: { dark: "#1e293b", light: "#ffffff" },
        errorCorrectionLevel: "M",
      });
    })
  );
  qrDataUrls.value = urls;
}

// Build a printable card from the QR image.
function cardHtml(s: Student): string {
  const img = `<img src="${qrDataUrls.value[s.id] ?? ""}" width="140" height="140" style="display:block;margin:auto;" />`;
  return `<div class="card"><div class="name">${escapeHtml(s.name)}</div><div class="nisn">NISN ${escapeHtml(s.nisn)}</div>${img}<div class="barcode-val">${escapeHtml(s.barcode_value)}</div></div>`;
}

const printAll = () =>
  printHtml(`<div class="grid">${students.value.map(cardHtml).join("")}</div>`, "Kartu QR Siswa");
const printOne = (s: Student) =>
  printHtml(`<div class="grid solo">${cardHtml(s)}</div>`, `Kartu ${s.name}`);
</script>

<template>
  <PageHeader title="Kartu QR Code Siswa" subtitle="Cetak kartu QR Code untuk setoran tabungan.">
    <template #action>
      <UiButton v-if="students.length" @click="printAll">
        <AppIcon name="report" class="h-5 w-5" /> Cetak Semua
      </UiButton>
    </template>
  </PageHeader>

  <!-- Filters -->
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
    <div
      v-for="s in students"
      :key="s.id"
      :data-sid="s.id"
      class="relative flex flex-col items-center gap-1 rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-100 transition hover:shadow-md"
    >
      <!-- Print single card button -->
      <button
        @click="printOne(s)"
        :aria-label="`Cetak kartu ${s.name}`"
        title="Cetak kartu ini"
        class="absolute top-2 right-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <AppIcon name="report" class="h-4 w-4" />
      </button>

      <!-- Student info -->
      <p class="w-full truncate font-semibold text-slate-900">{{ s.name }}</p>
      <p class="text-xs text-slate-400">NISN {{ s.nisn }}</p>

      <!-- QR Code image -->
      <div class="mt-2 overflow-hidden rounded-xl ring-1 ring-slate-100 shadow-sm">
        <img
          v-if="qrDataUrls[s.id]"
          :src="qrDataUrls[s.id]"
          :alt="`QR Code ${s.name}`"
          class="h-36 w-36 object-contain"
        />
        <div v-else class="flex h-36 w-36 items-center justify-center text-slate-300 text-xs">
          Loading…
        </div>
      </div>

      <!-- Barcode value text -->
      <p class="mt-1 font-mono text-xs text-slate-500 tracking-widest">{{ s.barcode_value }}</p>
    </div>
  </div>
  <EmptyState v-else icon="student" text="Tidak ada siswa untuk filter ini." />
</template>
