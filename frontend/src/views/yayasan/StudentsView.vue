<script setup lang="ts">
import { onMounted, reactive, ref, watch } from "vue";
import { crudApi } from "@/api/resources";
import { searchStudents } from "@/api/students";
import { promoteStudent, transferOut, transitionLevel } from "@/api/migrations";
import type { EducationLevel, SchoolClass, Student } from "@/api/types";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import Pagination from "@/components/ui/Pagination.vue";
import AppIcon from "@/components/AppIcon.vue";

const studentsApi = crudApi<Student>("students");
const students = ref<Student[]>([]);
const levels = ref<EducationLevel[]>([]);
const classes = ref<SchoolClass[]>([]);
const parents = ref<{ id: string; name: string }[]>([]);
const loading = ref(true);

// search + filter + pagination (server-style, matches the API contract)
const search = ref("");
const fLevel = ref("");
const fClass = ref("");
const fStatus = ref("");
const page = ref(1);
const total = ref(0);
const perPage = 8;

async function fetchStudents() {
  loading.value = true;
  const params: Record<string, string> = { page: String(page.value), per_page: String(perPage) };
  if (search.value) params.search = search.value;
  if (fLevel.value) params.level_id = fLevel.value;
  if (fClass.value) params.class_id = fClass.value;
  if (fStatus.value) params.status = fStatus.value;
  const res = await searchStudents(params);
  students.value = res.data;
  total.value = res.total;
  loading.value = false;
}

// filters reset to page 1; search is debounced so we don't refetch per keystroke
watch([fLevel, fClass, fStatus], () => {
  page.value = 1;
  fetchStudents();
});
watch(page, fetchStudents);
let searchTimer: ReturnType<typeof setTimeout>;
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page.value = 1;
    fetchStudents();
  }, 300);
});

const editing = ref<string | null>(null);
const form = reactive<Record<string, string>>({});
const menuFor = ref<string | null>(null);
const migrating = ref<{ studentId: string; type: "promote" | "level" | "transfer" } | null>(null);
const migrationForm = reactive({ class_id: "", level_id: "", reason: "" });

const migrateTitle = { promote: "Naik Kelas", level: "Pindah Jenjang", transfer: "Pindah Sekolah" };

onMounted(async () => {
  [levels.value, classes.value, parents.value] = await Promise.all([
    crudApi<EducationLevel>("education-levels").list(),
    crudApi<SchoolClass>("classes").list(),
    crudApi<{ id: string; name: string }>("parents").list(),
  ]);
  await fetchStudents();
});

const levelName = (id: string) => levels.value.find((l) => l.id === id)?.name ?? id;
const className = (id: string | null) => classes.value.find((c) => c.id === id)?.name ?? "-";
const parentName = (id: string | null | undefined) => parents.value.find((p) => p.id === id)?.name;

function startCreate() {
  editing.value = "new";
  form.nisn = "";
  form.name = "";
  form.education_level_id = levels.value[0]?.id ?? "";
  form.class_id = "";
  form.parent_user_id = "";
}
function startEdit(s: Student) {
  menuFor.value = null;
  editing.value = s.id;
  form.nisn = s.nisn;
  form.name = s.name;
  form.education_level_id = s.education_level_id;
  form.class_id = s.class_id ?? "";
  form.parent_user_id = s.parent_user_id ?? "";
}
async function save() {
  if (editing.value === "new") await studentsApi.create({ ...form });
  else await studentsApi.update(editing.value!, { ...form });
  editing.value = null;
  await fetchStudents();
}
async function del(id: string) {
  menuFor.value = null;
  if (!confirm("Hapus data siswa ini?")) return;
  await studentsApi.remove(id);
  await fetchStudents();
}

function openMigrate(studentId: string, type: "promote" | "level" | "transfer") {
  menuFor.value = null;
  migrating.value = { studentId, type };
  migrationForm.class_id = "";
  migrationForm.level_id = "";
  migrationForm.reason = "";
}
async function submitMigrate() {
  if (!migrating.value) return;
  const { studentId, type } = migrating.value;
  if (type === "promote") await promoteStudent(studentId, migrationForm.class_id);
  if (type === "level") await transitionLevel(studentId, migrationForm.level_id, migrationForm.class_id);
  if (type === "transfer") await transferOut(studentId, migrationForm.reason);
  migrating.value = null;
  await fetchStudents();
}
</script>

<template>
  <PageHeader title="Data Siswa" subtitle="Kelola siswa, kenaikan kelas, dan perpindahan.">
    <template #action>
      <UiButton @click="startCreate"><AppIcon name="plus" class="h-5 w-5" /> Tambah Siswa</UiButton>
    </template>
  </PageHeader>

  <!-- add/edit form -->
  <div v-if="editing" class="mb-4 space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
    <input v-model="form.nisn" placeholder="NISN" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
    <input v-model="form.name" placeholder="Nama siswa" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
    <select v-model="form.education_level_id" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
      <option v-for="l in levels" :key="l.id" :value="l.id">{{ l.name }}</option>
    </select>
    <select v-model="form.class_id" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
      <option value="">- Belum ada kelas -</option>
      <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <div>
      <label class="mb-1 block text-xs font-medium text-slate-500">Orang Tua / Wali</label>
      <select v-model="form.parent_user_id" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100">
        <option value="">- Tanpa wali -</option>
        <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
    </div>
    <div class="flex gap-2 pt-1">
      <UiButton @click="save"><AppIcon name="check" class="h-5 w-5" /> Simpan</UiButton>
      <UiButton variant="secondary" @click="editing = null">Batal</UiButton>
    </div>
  </div>

  <!-- migration panel -->
  <div v-if="migrating" class="mb-4 space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
    <p class="flex items-center gap-2 text-sm font-bold text-amber-900">
      <AppIcon name="level" class="h-5 w-5" /> {{ migrateTitle[migrating.type] }}
    </p>
    <select v-if="migrating.type === 'promote'" v-model="migrationForm.class_id" class="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm outline-none">
      <option value="">Pilih kelas tujuan</option>
      <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <template v-if="migrating.type === 'level'">
      <select v-model="migrationForm.level_id" class="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm outline-none">
        <option value="">Pilih jenjang tujuan</option>
        <option v-for="l in levels" :key="l.id" :value="l.id">{{ l.name }}</option>
      </select>
      <select v-model="migrationForm.class_id" class="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm outline-none">
        <option value="">Pilih kelas tujuan</option>
        <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </template>
    <input v-if="migrating.type === 'transfer'" v-model="migrationForm.reason" placeholder="Alasan pindah sekolah" class="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm outline-none" />
    <div class="flex gap-2 pt-1">
      <button @click="submitMigrate" class="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600">
        <AppIcon name="check" class="h-5 w-5" /> Proses
      </button>
      <UiButton variant="secondary" @click="migrating = null">Batal</UiButton>
    </div>
  </div>

  <!-- search + filters -->
  <div class="mb-4 flex flex-wrap gap-2">
    <div class="relative min-w-48 flex-1">
      <AppIcon name="search" class="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400" />
      <input
        v-model="search"
        placeholder="Cari nama atau NISN…"
        class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </div>
    <select v-model="fLevel" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Jenjang</option>
      <option v-for="l in levels" :key="l.id" :value="l.id">{{ l.name }}</option>
    </select>
    <select v-model="fClass" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Kelas</option>
      <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <select v-model="fStatus" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
      <option value="">Semua Status</option>
      <option value="active">Aktif</option>
      <option value="transferred">Pindah</option>
      <option value="graduated">Lulus</option>
    </select>
  </div>

  <!-- student cards -->
  <div v-if="loading" class="py-12 text-center text-sm text-slate-400">Memuat…</div>
  <div v-else-if="students.length" class="space-y-2">
    <div v-for="s in students" :key="s.id" class="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">{{ s.name[0] }}</div>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-slate-900">{{ s.name }}</p>
          <p class="text-xs text-slate-400">
            NISN {{ s.nisn }} · {{ levelName(s.education_level_id) }} · {{ className(s.class_id) }}
            <span v-if="parentName(s.parent_user_id)"> · Wali: {{ parentName(s.parent_user_id) }}</span>
          </p>
        </div>
        <span
          :class="['rounded-full px-2 py-0.5 text-xs font-semibold', s.status === 'active' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500']"
        >{{ s.status }}</span>
        <div class="relative">
          <button @click="menuFor = menuFor === s.id ? null : s.id" :aria-label="`Aksi untuk ${s.name}`" :aria-expanded="menuFor === s.id" class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-500">
            <AppIcon name="menu" class="h-5 w-5" />
          </button>
          <div v-if="menuFor === s.id" class="absolute right-0 z-10 mt-1 w-44 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-100">
            <button @click="startEdit(s)" class="block w-full px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">Ubah Data</button>
            <button @click="openMigrate(s.id, 'promote')" class="block w-full px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">Naik Kelas</button>
            <button @click="openMigrate(s.id, 'level')" class="block w-full px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">Pindah Jenjang</button>
            <button @click="openMigrate(s.id, 'transfer')" class="block w-full px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">Pindah Sekolah</button>
            <button @click="del(s.id)" class="block w-full border-t border-slate-100 px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50">Hapus</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <EmptyState v-else icon="student" :text="search || fLevel || fClass || fStatus ? 'Tidak ada siswa yang cocok dengan pencarian.' : 'Belum ada siswa. Klik “Tambah Siswa”.'" />

  <Pagination v-if="total > perPage" :total="total" :page="page" :per-page="perPage" @update:page="page = $event" />
</template>
