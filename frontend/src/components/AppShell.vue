<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AppIcon from "@/components/AppIcon.vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const drawerOpen = ref(false);

const roleLabel: Record<string, string> = {
  parent: "Orang Tua",
  admin_tabungan: "Admin Tabungan",
  yayasan: "Yayasan",
  super_admin: "Super Admin",
};

const links = computed(() => {
  const r = auth.user?.role;
  if (!r) return [];
  const dash = { to: "/dashboard", label: "Beranda", icon: "dashboard" };
  if (r === "parent") return [dash];
  if (r === "admin_tabungan")
    return [dash, { to: "/admin/deposit", label: "Setoran", icon: "deposit" }, { to: "/admin/reports", label: "Laporan", icon: "report" }];
  const staff = [
    dash,
    { to: "/admin/reports", label: "Laporan", icon: "report" },
    { to: "/yayasan/students", label: "Siswa", icon: "student" },
    { to: "/yayasan/barcodes", label: "Kartu Barcode", icon: "barcode" },
    { to: "/yayasan/classes", label: "Kelas", icon: "class" },
    { to: "/yayasan/education-levels", label: "Jenjang", icon: "level" },
    { to: "/yayasan/parents", label: "Orang Tua", icon: "parent" },
  ];
  if (r === "super_admin")
    staff.push({ to: "/superadmin/users", label: "Pengguna", icon: "users" }, { to: "/superadmin/logs", label: "Log Sistem", icon: "logs" });
  return staff;
});

const initials = computed(() =>
  (auth.user?.name ?? "?")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase(),
);

function isActive(to: string) {
  return route.path === to || (to !== "/dashboard" && route.path.startsWith(to));
}
function go(to: string) {
  drawerOpen.value = false;
  router.push(to);
}
function logout() {
  auth.logout();
  router.push("/login");
}
</script>

<template>
  <div class="flex min-h-screen bg-slate-50">
    <!-- sidebar (desktop) + drawer (mobile) -->
    <div v-if="drawerOpen" class="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" @click="drawerOpen = false"></div>
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-white ring-1 ring-slate-100 transition-transform lg:static lg:translate-x-0',
        drawerOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <div class="flex items-center gap-2.5 px-5 py-5">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
          <AppIcon name="wallet" class="h-5 w-5" />
        </div>
        <div>
          <p class="text-sm font-extrabold text-slate-900">Tabunganku</p>
          <p class="text-[11px] text-slate-400">Tabungan Sekolah</p>
        </div>
      </div>

      <nav class="flex-1 space-y-1 px-3">
        <button
          v-for="l in links"
          :key="l.to"
          @click="go(l.to)"
          :class="[
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
            isActive(l.to) ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800',
          ]"
        >
          <AppIcon :name="l.icon" class="h-5 w-5 shrink-0" />
          {{ l.label }}
        </button>
      </nav>

      <div class="border-t border-slate-100 p-3">
        <div class="flex items-center gap-3 rounded-xl px-2 py-2">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
            {{ initials }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-slate-800">{{ auth.user?.name }}</p>
            <p class="truncate text-xs text-slate-400">{{ roleLabel[auth.user?.role ?? ""] }}</p>
          </div>
        </div>
        <button
          @click="logout"
          class="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
        >
          <AppIcon name="logout" class="h-5 w-5" />
          Keluar
        </button>
      </div>
    </aside>

    <!-- main -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-100 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
        <button @click="drawerOpen = true" aria-label="Buka menu navigasi" class="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500">
          <AppIcon name="menu" class="h-6 w-6" />
        </button>
        <div class="flex items-center gap-2">
          <div class="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
            <AppIcon name="wallet" class="h-4 w-4" />
          </div>
          <span class="font-extrabold text-slate-900">Tabunganku</span>
        </div>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        <slot />
      </main>
    </div>
  </div>
</template>
