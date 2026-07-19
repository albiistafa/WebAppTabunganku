<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AppIcon from "@/components/AppIcon.vue";
import UiButton from "@/components/ui/UiButton.vue";

const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);
const auth = useAuthStore();
const router = useRouter();

const demos = [
  { email: "parent@sekolah.id", label: "Orang Tua" },
  { email: "admin@sekolah.id", label: "Admin Tabungan" },
  { email: "yayasan@sekolah.id", label: "Yayasan" },
  { email: "superadmin@sekolah.id", label: "Super Admin" },
];

async function onSubmit() {
  error.value = "";
  loading.value = true;
  try {
    await auth.login(email.value, password.value);
    router.push("/dashboard");
  } catch {
    error.value = "Email atau password salah.";
  } finally {
    loading.value = false;
  }
}

function useDemo(demoEmail: string) {
  email.value = demoEmail;
  password.value = "password";
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-600 via-brand-700 to-emerald-800 p-4">
    <div class="w-full max-w-sm">
      <div class="mb-6 text-center">
        <div class="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 backdrop-blur ring-1 ring-white/20">
          <AppIcon name="wallet" class="h-8 w-8 text-white" />
        </div>
        <h1 class="text-2xl font-extrabold text-white">Tabunganku</h1>
        <p class="text-sm text-brand-100">Tabungan Sekolah Digital</p>
      </div>

      <div class="rounded-3xl bg-white p-6 shadow-xl">
        <h2 class="mb-1 text-lg font-bold text-slate-900">Selamat datang 👋</h2>
        <p class="mb-5 text-sm text-slate-500">Masuk untuk melihat tabungan.</p>

        <form class="space-y-3" @submit.prevent="onSubmit">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-500">Email</label>
            <input
              v-model="email"
              type="email"
              placeholder="nama@sekolah.id"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-500">Password</label>
            <input
              v-model="password"
              type="password"
              placeholder="••••••••"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <p v-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{{ error }}</p>

          <UiButton type="submit" block :disabled="loading">
            {{ loading ? "Memproses…" : "Masuk" }}
          </UiButton>
        </form>

        <div class="mt-5 border-t border-slate-100 pt-4">
          <p class="mb-2 text-xs font-medium text-slate-400">Coba akun demo (password: password)</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="d in demos"
              :key="d.email"
              @click="useDemo(d.email)"
              class="rounded-lg bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-600 ring-1 ring-slate-100 transition hover:bg-brand-50 hover:text-brand-700"
            >
              {{ d.label }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
