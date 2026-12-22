import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import { normalizePaginatedListResponse, type PaginatedListResult } from '~/utils/pagination'
import type { SubTheme, SubThemeCreateRequest, SubThemeUpdateRequest } from '~/types/theme'

interface CachedSubThemePage extends PaginatedListResult<SubTheme> {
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

export const useSubThemeStore = defineStore('subTheme', () => {
  const apiService = useApiService()

  const subThemes = ref<SubTheme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const PAGE_SIZE = 5
  const cache = new Map<string, CachedSubThemePage>()
  const requests = new Map<string, Promise<CachedSubThemePage>>()
  const lastPageByTheme = new Map<string, number>()
  const pagination = ref<ListPagination>({ page: 1, limit: PAGE_SIZE, total: null, totalPages: null, hasMore: false })
  let activeThemeId: string | null = null
  let activePageKey: string | null = null

  const pageKey = (themeId: string, page: number) => JSON.stringify([themeId, page, PAGE_SIZE])

  const applyPage = (result: CachedSubThemePage) => {
    subThemes.value = result.items
    pagination.value = {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
      hasMore: result.hasMore,
    }
  }

  const invalidateThemePages = (themeId: string) => {
    for (const [key, entry] of cache) {
      if (entry.parentId === themeId) cache.delete(key)
    }
  }

  const getPageForTheme = (themeId: string) => lastPageByTheme.get(themeId) ?? 1

  async function fetchByTheme(themeId: string, requestedPage = 1, force = false): Promise<SubTheme[]> {
    const page = Math.max(1, Math.floor(requestedPage))
    const key = pageKey(themeId, page)
    activeThemeId = themeId
    activePageKey = key
    setBoundedCacheEntry(lastPageByTheme, themeId, page, 100)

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
        const response = await apiService.getSubThemes(themeId, { page, limit: PAGE_SIZE })
        const result = normalizePaginatedListResponse<SubTheme>(response, ['subThemes', 'sub_themes', 'items'], page, PAGE_SIZE)
        if (!result.items.length && page > 1 && result.total === null && result.totalPages === null) {
          const previous = cache.get(pageKey(themeId, page - 1))
          if (previous) {
            const lastPage = { ...previous, totalPages: page - 1, hasMore: false, fetchedAt: Date.now() }
            setBoundedCacheEntry(cache, pageKey(themeId, page - 1), lastPage, 100)
            setBoundedCacheEntry(lastPageByTheme, themeId, page - 1, 100)
            if (activePageKey === key) applyPage(lastPage)
            return lastPage
          }
        }
        const pageResult: CachedSubThemePage = { ...result, parentId: themeId, fetchedAt: Date.now() }
        setBoundedCacheEntry(cache, key, pageResult, 100)
        if (activePageKey === key) applyPage(pageResult)
        return pageResult
      } catch {
        if (activePageKey === key) {
          error.value = 'trainerModule.subThemes.loadError'
          subThemes.value = []
        }
        return { items: [], page, limit: PAGE_SIZE, total: null, totalPages: null, hasMore: false, parentId: themeId, fetchedAt: Date.now() }
      } finally {
        requests.delete(key)
        isLoading.value = requests.size > 0
      }
    })()
    requests.set(key, request)
    return (await request).items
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
      invalidateThemePages(data.themeId)
      if (activeThemeId === data.themeId) {
        if (subThemes.value.length >= pagination.value.limit) {
          await fetchByTheme(data.themeId, pagination.value.page, true)
        } else {
          subThemes.value = [...subThemes.value, created]
          if (pagination.value.total !== null) {
            pagination.value.total += 1
            pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
            pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
          } else {
            pagination.value.hasMore = subThemes.value.length === pagination.value.limit
          }
        }
      }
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
      const parentId = subThemes.value.find(subTheme => subTheme.id === id)?.themeId
        ?? [...cache.values()].find(entry => entry.items.some(subTheme => subTheme.id === id))?.parentId
      subThemes.value = subThemes.value.map(subTheme => subTheme.id === id ? { ...subTheme, ...updated } : subTheme)
      if (parentId) invalidateThemePages(parentId)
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
      const parentId = subThemes.value.find(subTheme => subTheme.id === id)?.themeId
        ?? [...cache.values()].find(entry => entry.items.some(subTheme => subTheme.id === id))?.parentId
      const response: any = await apiService.deleteSubTheme(id)
      const isSuccess = response === undefined || response === null || response === true || response?.success === true || (typeof response === 'object' && Object.keys(response).length === 0)
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.subThemes.deleteError')
      }
      subThemes.value = subThemes.value.filter(subTheme => subTheme.id !== id)
      if (parentId) invalidateThemePages(parentId)
      if (parentId && activeThemeId === parentId && pagination.value.total !== null) {
        pagination.value.total = Math.max(0, pagination.value.total - 1)
        pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
        pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
      }
      if (parentId && activeThemeId === parentId && subThemes.value.length === 0 && pagination.value.page > 1) {
        const lastPage = pagination.value.totalPages ?? pagination.value.page - 1
        await fetchByTheme(parentId, Math.min(pagination.value.page - 1, lastPage), true)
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
    pagination,
    isLoading,
    error,
    getPageForTheme,
    fetchByTheme,
    createSubTheme,
    updateSubTheme,
    deleteSubTheme,
  }
})
