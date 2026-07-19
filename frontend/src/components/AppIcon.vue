<script setup lang="ts">
// ponytail: one tiny named-path icon set instead of pulling a whole icon
// dependency for ~14 glyphs. Add a name here when a view needs a new one.
const paths: Record<string, string> = {
  dashboard: "M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10",
  deposit: "M12 4v16m8-8H4",
  report: "M9 17V9m4 8V5m4 12v-6M4 21h16",
  level: "M4 6h16M4 12h16M4 18h10",
  class: "M12 14l9-5-9-5-9 5 9 5zm0 0v6m-5-3.5V17a5 5 0 0010 0v-2.5",
  student: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  parent: "M17 20h5v-1a4 4 0 00-4-4M9 20H4v-1a4 4 0 014-4h.5M12 11a4 4 0 100-8 4 4 0 000 8zm5-3a3 3 0 100-6",
  users: "M17 20h5v-1a4 4 0 00-4-4M9 20H4v-1a4 4 0 014-4h.5M12 11a4 4 0 100-8 4 4 0 000 8z",
  logs: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  wallet: "M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2v-2M21 12h-6a2 2 0 100 4h6v-4z",
  withdraw: "M12 4v12m0 0l5-5m-5 5l-5-5M5 20h14",
  history: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  logout: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
  check: "M5 13l4 4L19 7",
  camera: "M15 13a3 3 0 11-6 0 3 3 0 016 0z M3 9a2 2 0 012-2h.93a2 2 0 001.66-.9l.82-1.2A2 2 0 0110.07 4h3.86a2 2 0 011.66.9l.82 1.2a2 2 0 001.66.9H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z",
  barcode: "M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 18L18 6M6 6l12 12",
  search: "M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z",
  plus: "M12 5v14m7-7H5",
  arrow: "M9 5l7 7-7 7",
};

defineProps<{ name: string; class?: string }>();
</script>

<template>
  <svg
    :class="$props.class ?? 'h-5 w-5'"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>
