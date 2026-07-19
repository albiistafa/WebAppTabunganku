<script setup lang="ts">
import CrudView from "@/components/CrudView.vue";
import { crudApi } from "@/api/resources";
import type { User } from "@/api/types";

const usersApi = crudApi<User>("users");
const roleOptions = [
  { value: "parent", label: "Orang Tua" },
  { value: "admin_tabungan", label: "Admin Tabungan" },
  { value: "yayasan", label: "Yayasan" },
  { value: "super_admin", label: "Super Admin" },
];
</script>

<template>
  <CrudView
    title="Pengguna"
    subtitle="Semua akun & peran sistem."
    :search-keys="['name', 'email']"
    :fields="[
      { key: 'name', label: 'Nama' },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Peran', type: 'select', options: roleOptions },
    ]"
    :list="usersApi.list"
    :create="usersApi.create"
    :update="usersApi.update"
    :remove="usersApi.remove"
  />
</template>
