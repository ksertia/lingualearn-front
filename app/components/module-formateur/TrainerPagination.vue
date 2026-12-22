<script setup lang="ts">
const props = defineProps<{
  page: number
  totalPages: number | null
  hasMore: boolean
  loading?: boolean
}>()

const emit = defineEmits<{
  (event: 'page-change', page: number): void
}>()

const { t } = useI18n()

const goToPage = (page: number) => {
  if (props.loading || page < 1) return
  if (page > props.page && !props.hasMore) return
  if (props.totalPages !== null && page > props.totalPages) return
  emit('page-change', page)
}
</script>

<template>
  <nav v-if="page > 1 || hasMore" class="trainer-pagination" :aria-label="t('trainerModule.pagination.label')">
    <button
      type="button"
      class="trainer-pagination__button"
      :disabled="loading || page <= 1"
      @click="goToPage(page - 1)"
    >
      {{ t('trainerModule.pagination.previous') }}
    </button>
    <span class="trainer-pagination__page">
      {{ t('trainerModule.pagination.page', { page }) }}<template v-if="totalPages !== null"> / {{ totalPages }}</template>
    </span>
    <button
      type="button"
      class="trainer-pagination__button"
      :disabled="loading || !hasMore"
      @click="goToPage(page + 1)"
    >
      {{ t('trainerModule.pagination.next') }}
    </button>
  </nav>
</template>

<style scoped>
.trainer-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 0 4px;
}

.trainer-pagination__button {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #fff;
  color: #374151;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.trainer-pagination__button:hover:not(:disabled) {
  background: #f9fafb;
}

.trainer-pagination__button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.trainer-pagination__page {
  min-width: 72px;
  color: #6b7280;
  font-size: 13px;
  text-align: center;
}
</style>
