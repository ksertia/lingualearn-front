import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { Theme, ThemeCreateRequest, ThemeUpdateRequest } from '~/types/theme'

export const useThemeStore = defineStore('theme', () => {
  const apiService = useApiService()

  const themes = ref<Theme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const cache = new Map<string, { items: Theme[]; fetchedAt: number }>()
  const requests = new Map<string, Promise<Theme[]>>()

  async function fetchByLevel(levelId: string, force = false): Promise<Theme[]> {
    const pendingRequest = requests.get(levelId)
    if (pendingRequest) return pendingRequest

    const cached = cache.get(levelId)
    if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      themes.value = cached.items
      error.value = null
      return cached.items
    }

    isLoading.value = true
    error.value = null
    const request = (async () => {
      try {
        const response: any = await apiService.getThemesByLevel(levelId)
        const data = response?.data ?? (Array.isArray(response) ? response : [])
        const items = Array.isArray(data) ? data : []
        themes.value = items
        cache.set(levelId, { items, fetchedAt: Date.now() })
        return items
      } catch {
        error.value = 'trainerModule.themes.loadError'
        themes.value = []
        return []
      } finally {
        isLoading.value = false
        requests.delete(levelId)
      }
    })()
    requests.set(levelId, request)
    return request
  }

  async function createTheme(data: ThemeCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.createTheme(data)
      const created = response?.data ?? (response?.id ? response : null)
      if (!created) {
        throw new Error(response?.message || 'trainerModule.themes.createError')
      }
      themes.value.push(created)
      cache.clear()
      return created as Theme
    } catch (err: any) {
      error.value = 'trainerModule.themes.createError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateTheme(id: string, data: ThemeUpdateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.updateTheme(id, data)
      const updated = response?.data ?? (response?.id ? response : null)
      if (!updated) {
        throw new Error(response?.message || 'trainerModule.themes.updateError')
      }
      const index = themes.value.findIndex(t => t.id === id)
      if (index !== -1) {
        themes.value[index] = updated
      }
      cache.clear()
      return updated as Theme
    } catch (err: any) {
      error.value = 'trainerModule.themes.updateError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function deleteTheme(id: string) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.deleteTheme(id)
      const isSuccess = response === undefined || response === null || response === true || response?.success === true || (typeof response === 'object' && Object.keys(response).length === 0)
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.themes.deleteError')
      }
      themes.value = themes.value.filter(t => t.id !== id)
      cache.clear()
      return true
    } catch {
      error.value = 'trainerModule.themes.deleteError'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    themes,
    isLoading,
    error,
    fetchByLevel,
    createTheme,
    updateTheme,
    deleteTheme,
  }
})
