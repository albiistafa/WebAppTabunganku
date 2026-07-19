<script setup lang="ts">
import CrudView from "@/components/CrudView.vue";
import { crudApi } from "@/api/resources";
import type { EducationLevel } from "@/api/types";

const levelsApi = crudApi<EducationLevel>("education-levels");
</script>

<template>
  <CrudView
    title="Jenjang Pendidikan"
    subtitle="KBM, TK, MI, MTS, MA."
    :fields="[
      { key: 'code', label: 'Kode' },
      { key: 'name', label: 'Nama' },
    ]"
    :list="levelsApi.list"
    :create="levelsApi.create"
    :update="levelsApi.update"
    :remove="levelsApi.remove"
  />
</template>
