<script setup lang="ts">
withDefaults(defineProps<{ variant?: "primary" | "secondary" | "danger" | "ghost"; block?: boolean }>(), {
  variant: "primary",
});
const styles = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20",
  secondary: "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50",
  danger: "bg-rose-50 text-rose-600 ring-1 ring-rose-100 hover:bg-rose-100",
  ghost: "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
};
</script>

<template>
  <button
    :class="[
      'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition',
      'disabled:cursor-not-allowed disabled:opacity-50',
      styles[variant],
      block ? 'w-full' : '',
    ]"
  >
    <slot />
  </button>
</template>
