import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import type { SubTheme, SubThemeCreateRequest, SubThemeUpdateRequest } from '~/types/theme'

export const useSubThemeStore = defineStore('subTheme', () => {
  const apiService = useApiService()

  const subThemes = ref<SubTheme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const cache = new Map<string, { items: SubTheme[]; fetchedAt: number }>()
  const requests = new Map<string, Promise<SubTheme[]>>()
  let activeThemeId: string | null = null

  const cacheItems = (themeId: string, items: SubTheme[]) => {
    setBoundedCacheEntry(cache, themeId, { items, fetchedAt: Date.now() }, 100)
  }

  async function fetchByTheme(themeId: string, force = false): Promise<SubTheme[]> {
    activeThemeId = themeId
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
        if (activeThemeId === themeId) subThemes.value = items
        cacheItems(themeId, items)
        return items
      } catch {
        if (activeThemeId === themeId) {
          error.value = 'trainerModule.subThemes.loadError'
          subThemes.value = []
        }
        return []
      } finally {
        requests.delete(themeId)
        isLoading.value = requests.size > 0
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
      const cachedItems = cache.get(data.themeId)?.items
      const currentItems = activeThemeId === data.themeId ? subThemes.value : []
      const items = [...(cachedItems ?? currentItems), created]
      if (activeThemeId === data.themeId) subThemes.value = items
      cacheItems(data.themeId, items)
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
      subThemes.value = subThemes.value.map(subTheme => subTheme.id === id ? { ...subTheme, ...updated } : subTheme)
      for (const entry of cache.values()) {
        const index = entry.items.findIndex(subTheme => subTheme.id === id)
        if (index !== -1) {
          const items = [...entry.items]
          items[index] = { ...items[index], ...updated }
          entry.items = items
          entry.fetchedAt = Date.now()
        }
      }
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
      subThemes.value = subThemes.value.filter(subTheme => subTheme.id !== id)
      for (const entry of cache.values()) {
        if (entry.items.some(subTheme => subTheme.id === id)) {
          entry.items = entry.items.filter(subTheme => subTheme.id !== id)
          entry.fetchedAt = Date.now()
        }
      }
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
