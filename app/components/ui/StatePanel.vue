<script setup lang="ts">
defineProps<{
  kind: 'loading' | 'error' | 'empty'
  title: string
  message?: string
}>()
</script>

<template>
  <section
    class="ui-state"
    :class="`ui-state--${kind}`"
    :role="kind === 'error' ? 'alert' : 'status'"
    aria-live="polite"
  >
    <span v-if="kind === 'loading'" class="ui-state__spinner" aria-hidden="true"></span>
    <svg v-else-if="kind === 'error'" class="ui-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke-width="1.8" />
      <path d="M12 7v6m0 4h.01" stroke-width="1.8" stroke-linecap="round" />
    </svg>
    <svg v-else class="ui-state__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-10Z" stroke-width="1.5" />
      <path d="M4 9h16M8 14h8" stroke-width="1.5" stroke-linecap="round" />
    </svg>
    <div>
      <p class="ui-state__title">{{ title }}</p>
      <p v-if="message" class="ui-state__message">{{ message }}</p>
    </div>
  </section>
</template>

<style scoped>
.ui-state { display: flex; align-items: center; justify-content: center; gap: 14px; min-height: 148px; padding: 28px; color: #6b7280; text-align: center; }
.ui-state--error { margin: 24px; min-height: 96px; justify-content: flex-start; border: 1px solid #fecaca; border-radius: 16px; background: #fef2f2; color: #b91c1c; text-align: left; }
.ui-state--empty { margin: 24px; flex-direction: column; border: 2px dashed #e5e7eb; border-radius: 24px; background: #f9fafb; color: #9ca3af; }
.ui-state__spinner { width: 38px; height: 38px; flex: 0 0 auto; border: 4px solid #e5e7eb; border-top-color: #000099; border-radius: 50%; animation: ui-spin .75s linear infinite; }
.ui-state__icon { width: 40px; height: 40px; flex: 0 0 auto; }
.ui-state--empty .ui-state__icon { width: 52px; height: 52px; opacity: .35; }
.ui-state__title { margin: 0; font-size: 15px; font-weight: 700; }
.ui-state__message { margin: 5px 0 0; font-size: 13px; line-height: 1.5; }
@keyframes ui-spin { to { transform: rotate(360deg); } }
</style>
