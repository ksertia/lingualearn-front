import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import { normalizePaginatedListResponse, type PaginatedListResult } from '~/utils/pagination'
import type {
  Content,
  ContentCreateRequest,
  ContentUpdateRequest,
  BlockCreateRequest,
  BlockUpdateRequest,
} from '~/types/content'

interface CachedContentPage extends PaginatedListResult<Content> {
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

export const useContentStore = defineStore('content', () => {
  const apiService = useApiService()

  const contents = ref<Content[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const PAGE_SIZE = 5
  const cache = new Map<string, CachedContentPage>()
  const requests = new Map<string, Promise<CachedContentPage>>()
  const lastPageBySubTheme = new Map<string, number>()
  const pagination = ref<ListPagination>({ page: 1, limit: PAGE_SIZE, total: null, totalPages: null, hasMore: false })
  let activeSubThemeId: string | null = null
  let activePageKey: string | null = null

  const pageKey = (subThemeId: string, page: number) => JSON.stringify([subThemeId, page, PAGE_SIZE])

  const applyPage = (result: CachedContentPage) => {
    contents.value = result.items
    pagination.value = {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
      hasMore: result.hasMore,
    }
  }

  const invalidateSubThemePages = (subThemeId: string) => {
    for (const [key, entry] of cache) {
      if (entry.parentId === subThemeId) cache.delete(key)
    }
  }

  const getPageForSubTheme = (subThemeId: string) => lastPageBySubTheme.get(subThemeId) ?? 1

  const patchContent = (contentId: string, patch: (content: Content) => Content) => {
    contents.value = contents.value.map(content => content.id === contentId ? patch(content) : content)
    for (const entry of cache.values()) {
      const index = entry.items.findIndex(content => content.id === contentId)
      if (index !== -1) {
        const items = [...entry.items]
        const content = items[index]
        if (!content) continue
        items[index] = patch(content)
        entry.items = items
        entry.fetchedAt = Date.now()
      }
    }
  }

  const removeContent = (contentId: string) => {
    contents.value = contents.value.filter(content => content.id !== contentId)
    for (const entry of cache.values()) {
      if (entry.items.some(content => content.id === contentId)) {
        entry.items = entry.items.filter(content => content.id !== contentId)
        entry.fetchedAt = Date.now()
      }
    }
  }

  async function fetchBySubTheme(subThemeId: string, requestedPage = 1, force = false): Promise<Content[]> {
    const page = Math.max(1, Math.floor(requestedPage))
    const key = pageKey(subThemeId, page)
    activeSubThemeId = subThemeId
    activePageKey = key
    setBoundedCacheEntry(lastPageBySubTheme, subThemeId, page, 100)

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
        const response = await apiService.getContents(subThemeId, { page, limit: PAGE_SIZE })
        const result = normalizePaginatedListResponse<Content>(response, ['contents', 'items'], page, PAGE_SIZE)
        if (!result.items.length && page > 1 && result.total === null && result.totalPages === null) {
          const previous = cache.get(pageKey(subThemeId, page - 1))
          if (previous) {
            const lastPage = { ...previous, totalPages: page - 1, hasMore: false, fetchedAt: Date.now() }
            setBoundedCacheEntry(cache, pageKey(subThemeId, page - 1), lastPage, 100)
            setBoundedCacheEntry(lastPageBySubTheme, subThemeId, page - 1, 100)
            if (activePageKey === key) applyPage(lastPage)
            return lastPage
          }
        }
        const pageResult: CachedContentPage = { ...result, parentId: subThemeId, fetchedAt: Date.now() }
        setBoundedCacheEntry(cache, key, pageResult, 100)
        if (activePageKey === key) applyPage(pageResult)
        return pageResult
      } catch {
        if (activePageKey === key) {
          error.value = 'trainerModule.contents.loadError'
          contents.value = []
        }
        return { items: [], page, limit: PAGE_SIZE, total: null, totalPages: null, hasMore: false, parentId: subThemeId, fetchedAt: Date.now() }
      } finally {
        requests.delete(key)
        isLoading.value = requests.size > 0
      }
    })()
    requests.set(key, request)
    return (await request).items
  }

  async function fetchContentById(id: string): Promise<Content | null> {
    try {
      const response = await apiService.getContent(id)
      const data = response.data
      if (!data) return null
      patchContent(id, content => ({ ...content, ...data }))
      return data
    } catch {
      error.value = 'trainerModule.contents.loadBlockError'
      return null
    }
  }

  async function uploadMedia(mediaType: 'image' | 'video' | 'audio' | 'pdf', file: File): Promise<string> {
    const response = await apiService.uploadMedia(mediaType, file)
    if (typeof response === 'string') return response
    const data = response.data
    if (typeof data === 'string') return data
    return data?.url || data?.mediaUrl || data?.path || response.url || response.mediaUrl || response.path || ''
  }

  async function createContent(data: ContentCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response = await apiService.createContent(data)
      const created = response.data
      if (!created) {
        throw new Error(response?.message || 'trainerModule.contents.createError')
      }
      const subThemeId = created.subThemeId ?? data.subThemeId
      invalidateSubThemePages(subThemeId)
      if (activeSubThemeId === subThemeId) {
        const reloadPage = contents.value.length >= pagination.value.limit
        if (reloadPage) {
          await fetchBySubTheme(subThemeId, pagination.value.page, true)
        } else {
          contents.value = [...contents.value, created]
          if (pagination.value.total !== null) {
            pagination.value.total += 1
            pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
            pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
          } else {
            pagination.value.hasMore = contents.value.length === pagination.value.limit
          }
        }
      }
      return created as Content
    } catch (err: any) {
      error.value = 'trainerModule.contents.createError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateContent(id: string, data: ContentUpdateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response = await apiService.updateContent(id, data)
      const updated = response.data
      if (!updated) {
        throw new Error(response?.message || 'trainerModule.contents.updateError')
      }
      const parentId = contents.value.find(content => content.id === id)?.subThemeId
        ?? [...cache.values()].find(entry => entry.items.some(content => content.id === id))?.parentId
      patchContent(id, content => ({ ...content, ...updated }))
      if (parentId) invalidateSubThemePages(parentId)
      return updated as Content
    } catch (err: any) {
      error.value = 'trainerModule.contents.updateError'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function deleteContent(id: string) {
    isLoading.value = true
    error.value = null
    try {
      const parentId = contents.value.find(content => content.id === id)?.subThemeId
        ?? [...cache.values()].find(entry => entry.items.some(content => content.id === id))?.parentId
      const response = await apiService.deleteContent(id)
      const isSuccess = response.success !== false
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.contents.deleteError')
      }
      removeContent(id)
      if (parentId) invalidateSubThemePages(parentId)
      if (parentId && activeSubThemeId === parentId && pagination.value.total !== null) {
        pagination.value.total = Math.max(0, pagination.value.total - 1)
        pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
        pagination.value.hasMore = pagination.value.page < pagination.value.totalPages
      }
      if (parentId && activeSubThemeId === parentId && contents.value.length === 0 && pagination.value.page > 1) {
        const lastPage = pagination.value.totalPages ?? pagination.value.page - 1
        await fetchBySubTheme(parentId, Math.min(pagination.value.page - 1, lastPage), true)
      }
      return true
    } catch {
      error.value = 'trainerModule.contents.deleteError'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function createBlock(contentId: string, data: BlockCreateRequest) {
    try {
      const response = await apiService.createContentBlock(contentId, data)
      const block = response.data
      if (!block) throw new Error(response.message || 'trainerModule.contents.blockSaveError')
      patchContent(contentId, content => ({
        ...content,
        blocks: [...(content.blocks ?? []), block],
      }))
      return block
    } catch (err: any) {
      error.value = 'trainerModule.contents.blockSaveError'
      throw err
    }
  }

  async function updateBlock(contentId: string, blockId: string, data: BlockUpdateRequest) {
    try {
      const response = await apiService.updateContentBlock(contentId, blockId, data)
      const block = response.data
      if (!block) throw new Error(response.message || 'trainerModule.contents.blockSaveError')
      patchContent(contentId, content => ({
        ...content,
        blocks: content.blocks?.map(item => item.id === blockId ? { ...item, ...block } : item),
      }))
      return block
    } catch (err: any) {
      error.value = 'trainerModule.contents.blockSaveError'
      throw err
    }
  }

  async function deleteBlock(contentId: string, blockId: string) {
    try {
      const response = await apiService.deleteContentBlock(contentId, blockId)
      patchContent(contentId, content => ({
        ...content,
        blocks: content.blocks?.filter(block => block.id !== blockId),
      }))
      return response
    } catch (err: any) {
      error.value = 'trainerModule.contents.blockSaveError'
      throw err
    }
  }

  async function reorderBlocks(contentId: string, orderedIds: string[]) {
    try {
      const response = await apiService.reorderContentBlocks(contentId, orderedIds)
      patchContent(contentId, content => {
        if (!content.blocks) return content
        const byId = new Map(content.blocks.map(block => [block.id, block]))
        return {
          ...content,
          blocks: orderedIds.flatMap((id, index) => {
            const block = byId.get(id)
            return block ? [{ ...block, index }] : []
          }),
        }
      })
      return response
    } catch (err: any) {
      console.warn('Endpoint reorder non disponible, les blocs ont été ordonnés localement:', err?.message)
      return null
    }
  }

  return {
    contents,
    pagination,
    isLoading,
    error,
    getPageForSubTheme,
    fetchBySubTheme,
    fetchContentById,
    uploadMedia,
    createContent,
    updateContent,
    deleteContent,
    createBlock,
    updateBlock,
    deleteBlock,
    reorderBlocks,
  }
})
