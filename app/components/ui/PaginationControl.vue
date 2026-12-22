<script setup lang="ts">
withDefaults(defineProps<{
  page: number
  totalPages: number
  previousLabel: string
  nextLabel: string
  pageLabel: string
}>(), {})

const emit = defineEmits<{
  (event: 'page-change', page: number): void
}>()
</script>

<template>
  <nav v-if="totalPages > 1" class="ui-pagination" :aria-label="pageLabel">
    <button :disabled="page <= 1" @click="emit('page-change', page - 1)">
      {{ previousLabel }}
    </button>
    <span aria-live="polite">{{ page }} / {{ totalPages }}</span>
    <button :disabled="page >= totalPages" @click="emit('page-change', page + 1)">
      {{ nextLabel }}
    </button>
  </nav>
</template>

<style scoped>
.ui-pagination { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
.ui-pagination button { min-height: 36px; padding: 0 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; color: #374151; font-size: 13px; cursor: pointer; }
.ui-pagination button:disabled { cursor: not-allowed; opacity: .45; }
.ui-pagination span { min-width: 58px; color: #4b5563; font-size: 13px; text-align: center; }
</style>
