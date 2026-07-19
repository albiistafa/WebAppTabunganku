# Tech Stack Proposal

## Frontend (what you're building now)

**Vue 3 + Vite + TypeScript + Pinia + Vue Router + Tailwind CSS**

- Vite — no build config to hand-roll, fast HMR for iterating on the prototype.
- Pinia — one small store per domain (`auth`, `students`, `transactions`), not a global blob.
- Vue Router — role-based route guards (`meta: { roles: ['admin_tabungan'] }`) since parent/admin/yayasan/super_admin see different screens.
- Tailwind CSS — utility-first, no separate `.css` files beyond `main.css`'s `@tailwind` directives.
- An `api/` folder of thin `fetch`/`axios` wrapper functions matching the endpoint contract in [propose_claude.md](propose_claude.md) — this is the seam the backend team plugs into later; nothing else in the app should know an HTTP call is happening.

No state-management framework beyond Pinia, no component library beyond
Tailwind + hand-rolled components — a savings app has maybe a dozen distinct
screens; a design system is overhead you'd be paying for and not using.

## Backend (reference recommendation, not a hard dependency)

**Laravel** (PHP) is the recommended reference implementation, because the
domain — RBAC, financial ledger transactions, scheduled reports, queued
notifications, Midtrans/Fonnte integration — is exactly what Laravel's
batteries-included ecosystem (Sanctum, Queues, Eloquent, Artisan) is built
for, and it keeps you in one language if the same team also touches backend
later.

This is **advisory only**: because the Vue prototype is being built against
the documented REST API contract rather than direct framework coupling, your
backend team is free to implement it in Node/NestJS, Django, or anything
else without the frontend changing — the contract is the actual interface,
not the framework choice.

If Laravel is used: Sanctum for token auth, `DB::transaction()` +
`lockForUpdate()` for the withdrawal logic in
[propose_claude.md](propose_claude.md), Laravel Queues for
WhatsApp(Fonnte)/email notification dispatch so a deposit request doesn't
block on a third-party API call, and the official `midtrans/midtrans-php` SDK.

## Ponytail-style Tailwind conventions

- Utility classes directly in the template — no `@apply` extraction until a
  class string is reused 3+ times across *different* components (reused
  within one component's own repeated elements doesn't count, that's what a
  `v-for` + one shared row template is for).
- No custom CSS files beyond Tailwind's own entrypoint. If something can't
  be expressed in utilities (rare — a keyframe animation, maybe), it goes in
  a `<style scoped>` block in that one component, not a global stylesheet.
- Small single-purpose components over configurable "smart" ones — a
  `<StudentSearchInput>` that only searches students, not a generic
  `<SearchInput entity="...">` built for a second use case that doesn't
  exist yet.
- Forms are plain HTML `<form>` + `v-model`, no form-building library — the
  forms in this app (deposit, student CRUD, migration) are short enough that
  a library would be more code to configure than to write directly.

## Example: Admin Deposit Form

Demonstrates the target concision — barcode/NISN lookup field, scanner
status, amount, submit — entirely in Tailwind utilities, no custom CSS.

```vue
<!-- src/views/admin/DepositForm.vue -->
<script setup lang="ts">
import { ref } from "vue";
import { lookupStudent, depositForStudent } from "@/api/transactions";
import { startCameraScan, stopCameraScan } from "@/lib/barcode-scan";

const code = ref("");
const student = ref<{ id: string; name: string; nisn: string; balance: number } | null>(null);
const amount = ref<number | null>(null);
const scanning = ref(false);
const error = ref("");

async function onLookup(foundCode: string) {
  error.value = "";
  try {
    student.value = await lookupStudent(foundCode);
  } catch {
    error.value = "Siswa tidak ditemukan.";
    student.value = null;
  }
}

async function toggleCamera() {
  scanning.value = !scanning.value;
  scanning.value ? await startCameraScan(onLookup) : await stopCameraScan();
}

async function submitDeposit() {
  if (!student.value || !amount.value) return;
  await depositForStudent(student.value.id, amount.value, "manual");
  student.value = null;
  amount.value = null;
  code.value = "";
}
</script>

<template>
  <div class="mx-auto max-w-md space-y-4 p-6">
    <h1 class="text-lg font-semibold text-gray-900">Setoran Tabungan</h1>

    <div class="flex gap-2">
      <input
        v-model="code"
        @keydown.enter="onLookup(code)"
        placeholder="Scan atau ketik NISN / barcode"
        class="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
      />
      <button
        @click="toggleCamera"
        class="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
      >
        {{ scanning ? "Stop Kamera" : "Scan Kamera" }}
      </button>
    </div>

    <div id="camera-preview" v-show="scanning" class="aspect-square w-full rounded-md bg-black"></div>

    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>

    <div v-if="student" class="rounded-md border border-gray-200 p-3 text-sm">
      <p class="font-medium text-gray-900">{{ student.name }}</p>
      <p class="text-gray-500">NISN: {{ student.nisn }} · Saldo: Rp{{ student.balance.toLocaleString("id-ID") }}</p>
    </div>

    <input
      v-model.number="amount"
      type="number"
      placeholder="Jumlah setoran (Rp)"
      class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
    />

    <button
      @click="submitDeposit"
      :disabled="!student || !amount"
      class="w-full rounded-md bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
    >
      Simpan Setoran
    </button>
  </div>
</template>
```

No form library, no custom `.css`, no state beyond three `ref`s — a
`Card`/`Input`/`Button` component wrapper is worth adding once 3+ forms exist
and the utility strings start visibly repeating, not before.
