<script setup lang="ts">
defineProps<{ message: string }>()
const { t } = useI18n()
</script>

<template>
  <aside class="demo-notice" role="status">
    <span class="demo-notice__icon" aria-hidden="true">i</span>
    <p><strong>{{ t('demoData.label') }}</strong> {{ message }}</p>
  </aside>
</template>

<style scoped>
.demo-notice {
  display: flex;
  align-items: flex-start;
  gap: .65rem;
  margin: 1rem 0;
  padding: .8rem 1rem;
  border: 1px solid #fcd34d;
  border-radius: .75rem;
  background: #fffbeb;
  color: #78350f;
  font-size: .875rem;
  line-height: 1.45;
}

.demo-notice p { margin: 0; }
.demo-notice__icon {
  display: grid;
  width: 1.25rem;
  height: 1.25rem;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-size: .75rem;
  font-weight: 800;
}
</style>
