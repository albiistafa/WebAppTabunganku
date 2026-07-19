<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import UiButton from "@/components/ui/UiButton.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import Pagination from "@/components/ui/Pagination.vue";
import AppIcon from "@/components/AppIcon.vue";

interface Field {
  key: string;
  label: string;
  type?: "text" | "number" | "select";
  options?: { value: string; label: string }[];
}

const props = defineProps<{
  title: string;
  subtitle?: string;
  fields: Field[];
  // when set, shows a search box that filters loaded rows by these keys
  searchKeys?: string[];
  list: () => Promise<Record<string, any>[]>;
  create: (data: Record<string, unknown>) => Promise<unknown>;
  update: (id: string, data: Record<string, unknown>) => Promise<unknown>;
  remove: (id: string) => Promise<void>;
}>();

const items = ref<Record<string, any>[]>([]);
const editing = ref<string | null>(null);
const form = reactive<Record<string, any>>({});
const loading = ref(true);
const query = ref("");
const page = ref(1);
const perPage = 10;

// ponytail: client-side filter/paginate over the loaded list — fine at this
// scale. If one of these resources grows to thousands of rows, give it a
// dedicated server-paginated view like StudentsView.
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q || !props.searchKeys) return items.value;
  return items.value.filter((it) => props.searchKeys!.some((k) => String(it[k] ?? "").toLowerCase().includes(q)));
});
const paged = computed(() => filtered.value.slice((page.value - 1) * perPage, page.value * perPage));
watch(query, () => (page.value = 1));

async function load() {
  loading.value = true;
  items.value = await props.list();
  loading.value = false;
}
onMounted(load);

const optionLabel = (field: Field, value: string) => field.options?.find((o) => o.value === value)?.label ?? value;

function startCreate() {
  editing.value = "new";
  for (const f of props.fields) form[f.key] = "";
}
function startEdit(item: Record<string, any>) {
  editing.value = item.id;
  for (const f of props.fields) form[f.key] = item[f.key];
}
async function save() {
  if (editing.value === "new") await props.create({ ...form });
  else await props.update(editing.value!, { ...form });
  editing.value = null;
  await load();
}
async function del(id: string) {
  if (!confirm("Hapus data ini?")) return;
  await props.remove(id);
  await load();
}
</script>

<template>
  <PageHeader :title="title" :subtitle="subtitle">
    <template #action>
      <UiButton @click="startCreate"><AppIcon name="plus" class="h-5 w-5" /> Tambah</UiButton>
    </template>
  </PageHeader>

  <!-- form -->
  <div v-if="editing" class="mb-4 space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
    <div v-for="f in fields" :key="f.key">
      <label class="mb-1 block text-xs font-medium text-slate-500">{{ f.label }}</label>
      <select
        v-if="f.type === 'select'"
        v-model="form[f.key]"
        class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      >
        <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <input
        v-else
        v-model="form[f.key]"
        :type="f.type ?? 'text'"
        class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </div>
    <div class="flex gap-2 pt-1">
      <UiButton @click="save"><AppIcon name="check" class="h-5 w-5" /> Simpan</UiButton>
      <UiButton variant="secondary" @click="editing = null">Batal</UiButton>
    </div>
  </div>

  <!-- search -->
  <div v-if="searchKeys" class="relative mb-4 max-w-xs">
    <AppIcon name="search" class="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-slate-400" />
    <input
      v-model="query"
      placeholder="Cari…"
      class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
    />
  </div>

  <div v-if="loading" class="py-12 text-center text-sm text-slate-400">Memuat…</div>
  <template v-else-if="paged.length">
    <div class="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
      <table class="w-full min-w-[40rem] text-left text-sm">
        <thead class="bg-slate-50 text-xs text-slate-400 uppercase">
          <tr>
            <th v-for="f in fields" :key="f.key" scope="col" class="px-4 py-3 font-medium">{{ f.label }}</th>
            <th scope="col" class="px-4 py-3"><span class="sr-only">Aksi</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="item in paged" :key="item.id" class="hover:bg-slate-50/50">
            <td v-for="f in fields" :key="f.key" class="px-4 py-3 text-slate-700">
              {{ f.type === "select" ? optionLabel(f, item[f.key]) : item[f.key] }}
            </td>
            <td class="space-x-3 px-4 py-3 text-right whitespace-nowrap">
              <button @click="startEdit(item)" class="font-medium text-brand-700 hover:underline">Ubah</button>
              <button @click="del(item.id)" class="font-medium text-rose-600 hover:underline">Hapus</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <Pagination v-if="filtered.length > perPage" :total="filtered.length" :page="page" :per-page="perPage" @update:page="page = $event" />
  </template>
  <EmptyState v-else icon="logs" :text="query ? 'Tidak ada data yang cocok.' : 'Belum ada data. Klik “Tambah” untuk membuat.'" />
</template>
