<script setup lang="ts">
import CrudView from "@/components/CrudView.vue";
import { crudApi } from "@/api/resources";
import type { User } from "@/api/types";

// ponytail: parent CRUD only, no student-linking UI here yet — add when
// yayasan needs to (re)assign which children belong to which parent login.
const parentsApi = crudApi<User>("parents");
</script>

<template>
  <CrudView
    title="Orang Tua"
    subtitle="Akun wali murid."
    :search-keys="['name', 'email', 'phone']"
    :fields="[
      { key: 'name', label: 'Nama' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'No. HP' },
    ]"
    :list="parentsApi.list"
    :create="parentsApi.create"
    :update="parentsApi.update"
    :remove="parentsApi.remove"
  />
</template>
