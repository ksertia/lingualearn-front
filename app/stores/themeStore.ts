import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import { normalizePaginatedListResponse, type PaginatedListResult } from '~/utils/pagination'
import type { Theme, ThemeCreateRequest, ThemeUpdateRequest } from '~/types/theme'

interface CachedThemePage extends PaginatedListResult<Theme> {
  parentId: string
  fetchedAt: number
}

interface ListPagination {
  page: number
  limit: number
  total: number | null
  totalPages: number | null
  hasMore: boolean
}

export const useThemeStore = defineStore('theme', () => {
  const apiService = useApiService()

  const themes = ref<Theme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const PAGE_SIZE = 5
  const cache = new Map<string, CachedThemePage>()
  const requests = new Map<string, Promise<CachedThemePage>>()
  const lastPageByLevel = new Map<string, number>()
  const pagination = ref<ListPagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: null,
    totalPages: null,
    hasMore: false,
  })
  let activeLevelId: string | null = null
  let activePageKey: string | null = null

  const pageKey = (levelId: string, page: number) => JSON.stringify([levelId, page, PAGE_SIZE])

  const applyPage = (result: CachedThemePage) => {
    themes.value = result.items
    pagination.value = {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
      hasMore: result.hasMore,
    }
  }

  const invalidateLevelPages = (levelId: string) => {
    for (const [key, entry] of cache) {
      if (entry.parentId === levelId) cache.delete(key)
    }
  }

  const getPageForLevel = (levelId: string) => lastPageByLevel.get(levelId) ?? 1

  async function fetchByLevel(levelId: string, requestedPage = 1, force = false): Promise<Theme[]> {
    const page = Math.max(1, Math.floor(requestedPage))
    const key = pageKey(levelId, page)
    activeLevelId = levelId
    activePageKey = key
    setBoundedCacheEntry(lastPageByLevel, levelId, page, 100)

    const pendingRequest = requests.get(key)
    if (pendingRequest) {
      const result = await pendingRequest
      if (activePageKey === key) applyPage(result)
      return result.items
    }

    const cached = cache.get(key)
    if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      applyPage(cached)
      error.value = null
      return cached.items
    }

    isLoading.value = true
    error.value = null
    const request = (async () => {
      try {
        const response = await apiService.getThemes(levelId, { page, limit: PAGE_SIZE })
        const result = normalizePaginatedListResponse<Theme>(response, ['themes', 'items'], page, PAGE_SIZE)
        if (!result.items.length && page > 1 && result.total === null && result.totalPages === null) {
          const previous = cache.get(pageKey(levelId, page - 1))
          if (previous) {
            const lastPage = { ...previous, totalPages: page - 1, hasMore: false, fetchedAt: Date.now() }
            setBoundedCacheEntry(cache, pageKey(levelId, page - 1), lastPage, 100)
            setBoundedCacheEntry(lastPageByLevel, levelId, page - 1, 100)
            if (activePageKey === key) applyPage(lastPage)
            return lastPage
          }
        }
        const pageResult: CachedThemePage = { ...result, parentId: levelId, fetchedAt: Date.now() }
        setBoundedCacheEntry(cache, key, pageResult, 100)
        if (activePageKey === key) applyPage(pageResult)
        return pageResult
      } catch {
        if (activePageKey === key) {
          error.value = 'trainerModule.themes.loadError'
          themes.value = []
        }
        return {
          items: [],
          page,
          limit: PAGE_SIZE,
          total: null,
          totalPages: null,
          hasMore: false,
          parentId: levelId,
          fetchedAt: Date.now(),
        }
      } finally {
        requests.delete(key)
        isLoading.value = requests.size > 0
      }
    })()
    requests.set(key, request)
    return (await request).items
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
      invalidateLevelPages(data.levelId)
      if (activeLevelId === data.levelId) {
        if (themes.value.length >= pagination.value.limit) {
          await fetchByLevel(data.levelId, pagination.value.page, true)
        } else {
          themes.value = [...themes.value, created]
          if (pagination.value.total !== null) {
            pagination.value.total += 1
            pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
            pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
          } else {
            pagination.value.hasMore = themes.value.length === pagination.value.limit
          }
        }
      }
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
      const parentId = themes.value.find(theme => theme.id === id)?.levelId
        ?? [...cache.values()].find(entry => entry.items.some(theme => theme.id === id))?.parentId
      themes.value = themes.value.map(theme => theme.id === id ? { ...theme, ...updated } : theme)
      if (parentId) invalidateLevelPages(parentId)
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
      const parentId = themes.value.find(theme => theme.id === id)?.levelId
        ?? [...cache.values()].find(entry => entry.items.some(theme => theme.id === id))?.parentId
      const response: any = await apiService.deleteTheme(id)
      const isSuccess = response === undefined || response === null || response === true || response?.success === true || (typeof response === 'object' && Object.keys(response).length === 0)
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.themes.deleteError')
      }
      themes.value = themes.value.filter(theme => theme.id !== id)
      if (parentId) invalidateLevelPages(parentId)
      if (activeLevelId === parentId && pagination.value.total !== null) {
        pagination.value.total = Math.max(0, pagination.value.total - 1)
        pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
        pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
      }
      if (parentId && activeLevelId === parentId && themes.value.length === 0 && pagination.value.page > 1) {
        const lastPage = pagination.value.totalPages ?? pagination.value.page - 1
        await fetchByLevel(parentId, Math.min(pagination.value.page - 1, lastPage), true)
      }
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
    pagination,
    isLoading,
    error,
    getPageForLevel,
    fetchByLevel,
    createTheme,
    updateTheme,
    deleteTheme,
  }
})
