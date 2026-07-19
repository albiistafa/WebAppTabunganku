<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import AppIcon from "@/components/AppIcon.vue";

// Chrome/Edge/Android fire this; we stash it and trigger install on demand.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const deferred = ref<BeforeInstallPromptEvent | null>(null);
const showIosHint = ref(false);
const dismissed = ref(sessionStorage.getItem("installDismissed") === "1");

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;

function onBeforeInstall(e: Event) {
  e.preventDefault();
  deferred.value = e as BeforeInstallPromptEvent;
}
function onInstalled() {
  deferred.value = null;
  showIosHint.value = false;
}

onMounted(() => {
  if (isStandalone()) return; // already installed
  window.addEventListener("beforeinstallprompt", onBeforeInstall);
  window.addEventListener("appinstalled", onInstalled);
  // iOS Safari has no beforeinstallprompt — show manual instructions instead.
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios/i.test(ua)) {
    showIosHint.value = true;
  }
});
onUnmounted(() => {
  window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  window.removeEventListener("appinstalled", onInstalled);
});

async function install() {
  if (!deferred.value) return;
  await deferred.value.prompt();
  await deferred.value.userChoice;
  deferred.value = null;
}
function dismiss() {
  dismissed.value = true;
  sessionStorage.setItem("installDismissed", "1");
}
</script>

<template>
  <div
    v-if="!dismissed && (deferred || showIosHint)"
    class="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-100"
  >
    <div class="flex items-center gap-3">
      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
        <AppIcon name="wallet" class="h-5 w-5" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-slate-900">Pasang aplikasi Tabunganku</p>
        <p v-if="deferred" class="text-xs text-slate-500">Akses cepat dari layar utama, seperti aplikasi biasa.</p>
        <p v-else class="text-xs text-slate-500">Ketuk <span class="font-semibold">Bagikan</span> lalu “Tambah ke Layar Utama”.</p>
      </div>
      <button v-if="deferred" @click="install" class="shrink-0 rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
        Pasang
      </button>
      <button @click="dismiss" aria-label="Tutup" class="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500">
        <AppIcon name="close" class="h-5 w-5" />
      </button>
    </div>
  </div>
</template>
