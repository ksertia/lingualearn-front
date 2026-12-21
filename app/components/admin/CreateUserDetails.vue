<template>
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
      <h2 class="text-xl font-bold mb-4 text-[#1A7A1A]">{{ t('admin.userDetails.title') }}</h2>

      <div class="space-y-2 text-sm">
        <p><strong>{{ t('admin.users.firstName') }}:</strong> {{ user.profile.firstName }}</p>
        <p><strong>{{ t('admin.users.lastName') }}:</strong> {{ user.profile.lastName }}</p>
        <p><strong>{{ t('admin.users.email') }}:</strong> {{ user.email }}</p>
        <p><strong>{{ t('admin.users.username') }}:</strong> {{ user.username }}</p>
        <p><strong>{{ t('admin.createUser.password') }}:</strong> {{ user.password || '********' }}</p>
        <p><strong>{{ t('admin.userDetails.registrationDate') }}:</strong> {{ formattedDate }}</p>
        <p><strong>{{ t('admin.users.role') }}:</strong> {{ accountTypeLabel[user.accountType] || user.accountType }}</p>
      </div>

      <div class="flex justify-end mt-4">
        <button @click="$emit('close')" class="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">
          {{ t('admin.userDetails.close') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { User } from '~/types/auth'
import { accountTypeLabel } from '~/utils/labels'
const { t } = useI18n()

const props = defineProps<{
  user: User & { createdAt?: string | Date; password?: string }
}>()

defineEmits(['close'])

// Formater la date
const formattedDate = computed(() => {
  if (!props.user.createdAt) return '-'
  return new Date(props.user.createdAt).toLocaleString()
})
</script>
