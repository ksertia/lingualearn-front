import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'

function extractSettings(response: any): Record<string, string> {
  const candidates = [
    response?.data?.settings,
    response?.settings,
    response?.data?.data?.settings,
    response?.data,
    response,
  ]

  for (const candidate of candidates) {
    if (
      candidate
      && typeof candidate === 'object'
      && !Array.isArray(candidate)
      && !('success' in candidate)
      && Object.values(candidate).every(value =>
        typeof value === 'string'
        || typeof value === 'number'
        || typeof value === 'boolean'
        || value === null,
      )
    ) {
      return Object.fromEntries(
        Object.entries(candidate).map(([key, value]) => [key, String(value ?? '')]),
      )
    }
  }

  return {}
}

function extractSettingValue(response: any): string | undefined {
  const candidates = [
    response?.data?.value,
    response?.value,
    response?.data?.data?.value,
    response?.data?.setting?.value,
    response?.setting?.value,
  ]
  const value = candidates.find(candidate => candidate !== undefined)
  return value === undefined ? undefined : String(value)
}

export const useAppSettingsStore = defineStore('appSettings', () => {
  const apiService = useApiService()

  const settings = ref<Record<string, string>>({})
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchSettings() {
    isLoading.value = true
    error.value = null
    try {
      const response = await apiService.getAdminSettings() as any
      settings.value = extractSettings(response)
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la récupération des paramètres'
    } finally {
      isLoading.value = false
    }
  }

  async function updateSetting(key: string, value: string) {
    const response = await apiService.updateAdminSetting(key, value) as any
    settings.value[key] = extractSettingValue(response) ?? value
  }

  async function fetchSetting(key: string) {
    const response = await apiService.getAdminSetting(key) as any
    const value = extractSettingValue(response)
    if (value !== undefined) settings.value[key] = value
    return value
  }

  async function updateUserTrial(userId: string, expiresAt: string) {
    await apiService.updateUserTrial(userId, expiresAt)
  }

  return {
    settings,
    isLoading,
    error,
    fetchSettings,
    fetchSetting,
    updateSetting,
    updateUserTrial,
  }
})
