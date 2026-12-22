import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { SubTheme, SubThemeCreateRequest, SubThemeUpdateRequest } from '~/types/theme'

export const useSubThemeStore = defineStore('subTheme', () => {
  const apiService = useApiService()

  const subThemes = ref<SubTheme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const cache = new Map<string, { items: SubTheme[]; fetchedAt: number }>()
  const requests = new Map<string, Promise<SubTheme[]>>()

  async function fetchByTheme(themeId: string, force = false): Promise<SubTheme[]> {
    const pendingRequest = requests.get(themeId)
    if (pendingRequest) return pendingRequest

    const cached = cache.get(themeId)
    if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      subThemes.value = cached.items
      error.value = null
      return cached.items
    }

    isLoading.value = true
    error.value = null
    const request = (async () => {
      try {
        const response: any = await apiService.getSubThemesByTheme(themeId)
        const data = response?.data ?? (Array.isArray(response) ? response : [])
        const items = Array.isArray(data) ? data : []
        subThemes.value = items
        cache.set(themeId, { items, fetchedAt: Date.now() })
        return items
      } catch {
        error.value = 'trainerModule.subThemes.loadError'
        subThemes.value = []
        return []
      } finally {
        isLoading.value = false
        requests.delete(themeId)
      }
    })()
    requests.set(themeId, request)
    return request
  }

  async function createSubTheme(data: SubThemeCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.createSubTheme(data)
      const created = response?.data ?? (response?.id ? response : null)
      if (!created) {
        throw new Error(response?.message || 'trainerModule.subThemes.createError')
      }
      subThemes.value.push(created)
      cache.clear()
      return created as SubTheme
    } catch (err: any) {
      error.value = 'trainerModule.subThemes.createError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateSubTheme(id: string, data: SubThemeUpdateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.updateSubTheme(id, data)
      const updated = response?.data ?? (response?.id ? response : null)
      if (!updated) {
        throw new Error(response?.message || 'trainerModule.subThemes.updateError')
      }
      const index = subThemes.value.findIndex(s => s.id === id)
      if (index !== -1) {
        subThemes.value[index] = updated
      }
      cache.clear()
      return updated as SubTheme
    } catch (err: any) {
      error.value = 'trainerModule.subThemes.updateError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function deleteSubTheme(id: string) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.deleteSubTheme(id)
      const isSuccess = response === undefined || response === null || response === true || response?.success === true || (typeof response === 'object' && Object.keys(response).length === 0)
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.subThemes.deleteError')
      }
      subThemes.value = subThemes.value.filter(s => s.id !== id)
      cache.clear()
      return true
    } catch {
      error.value = 'trainerModule.subThemes.deleteError'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    subThemes,
    isLoading,
    error,
    fetchByTheme,
    createSubTheme,
    updateSubTheme,
    deleteSubTheme,
  }
})
