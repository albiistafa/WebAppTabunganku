<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import CrudView from "@/components/CrudView.vue";
import { crudApi } from "@/api/resources";
import type { EducationLevel, SchoolClass } from "@/api/types";

const classesApi = crudApi<SchoolClass>("classes");
const levels = ref<EducationLevel[]>([]);
onMounted(async () => {
  levels.value = await crudApi<EducationLevel>("education-levels").list();
});

const fields = computed(() => [
  { key: "name", label: "Nama Kelas" },
  { key: "academic_year", label: "Tahun Ajaran" },
  {
    key: "education_level_id",
    label: "Jenjang",
    type: "select" as const,
    options: levels.value.map((l) => ({ value: l.id, label: l.name })),
  },
]);
</script>

<template>
  <CrudView
    title="Kelas"
    subtitle="Daftar kelas per jenjang & tahun ajaran."
    :fields="fields"
    :list="classesApi.list"
    :create="classesApi.create"
    :update="classesApi.update"
    :remove="classesApi.remove"
  />
</template>
