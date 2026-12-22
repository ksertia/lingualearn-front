import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import type {
  Content,
  ContentCreateRequest,
  ContentUpdateRequest,
  BlockCreateRequest,
  BlockUpdateRequest,
} from '~/types/content'

export const useContentStore = defineStore('content', () => {
  const apiService = useApiService()

  const contents = ref<Content[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CACHE_TTL_MS = 60_000
  const cache = new Map<string, { items: Content[]; fetchedAt: number }>()
  const requests = new Map<string, Promise<Content[]>>()
  let activeSubThemeId: string | null = null

  const cacheItems = (subThemeId: string, items: Content[]) => {
    setBoundedCacheEntry(cache, subThemeId, { items, fetchedAt: Date.now() }, 100)
  }

  const patchContent = (contentId: string, patch: (content: Content) => Content) => {
    contents.value = contents.value.map(content => content.id === contentId ? patch(content) : content)
    for (const entry of cache.values()) {
      const index = entry.items.findIndex(content => content.id === contentId)
      if (index !== -1) {
        const items = [...entry.items]
        items[index] = patch(items[index])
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

  async function fetchBySubTheme(subThemeId: string, force = false): Promise<Content[]> {
    activeSubThemeId = subThemeId
    const pendingRequest = requests.get(subThemeId)
    if (pendingRequest) return pendingRequest

    const cached = cache.get(subThemeId)
    if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      contents.value = cached.items
      error.value = null
      return cached.items
    }

    isLoading.value = true
    error.value = null
    const request = (async () => {
      try {
        const response: any = await apiService.getContentsBySubTheme(subThemeId)
        const data = response?.data ?? (Array.isArray(response) ? response : [])
        const items = Array.isArray(data) ? data : []
        if (activeSubThemeId === subThemeId) contents.value = items
        cacheItems(subThemeId, items)
        return items
      } catch {
        if (activeSubThemeId === subThemeId) {
          error.value = 'trainerModule.contents.loadError'
          contents.value = []
        }
        return []
      } finally {
        requests.delete(subThemeId)
        isLoading.value = requests.size > 0
      }
    })()
    requests.set(subThemeId, request)
    return request
  }

  async function fetchContentById(id: string): Promise<Content | null> {
    try {
      const response: any = await apiService.getContent(id)
      const data = response?.data ?? response
      if (!data) return null
      patchContent(id, content => ({ ...content, ...data }))
      return data as Content
    } catch {
      error.value = 'trainerModule.contents.loadBlockError'
      return null
    }
  }

  async function createContent(data: ContentCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.createContent(data)
      const created = response?.data ?? (response?.id ? response : null)
      if (!created) {
        throw new Error(response?.message || 'trainerModule.contents.createError')
      }
      const subThemeId = created.subThemeId ?? data.subThemeId
      const cachedItems = cache.get(subThemeId)?.items
      const currentItems = activeSubThemeId === subThemeId ? contents.value : []
      const items = [...(cachedItems ?? currentItems), created]
      if (activeSubThemeId === subThemeId) contents.value = items
      cacheItems(subThemeId, items)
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
      const response: any = await apiService.updateContent(id, data)
      const updated = response?.data ?? (response?.id ? response : null)
      if (!updated) {
        throw new Error(response?.message || 'trainerModule.contents.updateError')
      }
      patchContent(id, content => ({ ...content, ...updated }))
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
      const response: any = await apiService.deleteContent(id)
      const isSuccess = response === undefined || response === null || response === true || response?.success === true || (typeof response === 'object' && Object.keys(response).length === 0)
      if (!isSuccess) {
        throw new Error(response?.message || 'trainerModule.contents.deleteError')
      }
      removeContent(id)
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
      const response: any = await apiService.createContentBlock(contentId, data)
      const block = response?.data ?? response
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
      const response: any = await apiService.updateContentBlock(contentId, blockId, data)
      const block = response?.data ?? response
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
      const response: any = await apiService.deleteContentBlock(contentId, blockId)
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
      const response: any = await apiService.reorderContentBlocks(contentId, orderedIds)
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
    isLoading,
    error,
    fetchBySubTheme,
    fetchContentById,
    createContent,
    updateContent,
    deleteContent,
    createBlock,
    updateBlock,
    deleteBlock,
    reorderBlocks,
  }
})
