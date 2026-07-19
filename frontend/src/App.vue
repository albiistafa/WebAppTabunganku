<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import AppShell from "@/components/AppShell.vue";
import InstallPrompt from "@/components/InstallPrompt.vue";

const auth = useAuthStore();
</script>

<template>
  <AppShell v-if="auth.user">
    <router-view />
  </AppShell>
  <router-view v-else />
  <InstallPrompt />
</template>
