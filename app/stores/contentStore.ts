import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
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

  async function fetchBySubTheme(subThemeId: string) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.getContentsBySubTheme(subThemeId)
      const data = response?.data ?? (Array.isArray(response) ? response : [])
      contents.value = Array.isArray(data) ? data : []
    } catch (err: any) {
      error.value = err?.data?.message || 'Impossible de charger les contenus'
      contents.value = []
    } finally {
      isLoading.value = false
    }
  }

  async function fetchContentById(id: string): Promise<Content | null> {
    try {
      const response: any = await apiService.getContent(id)
      const data = response?.data ?? response
      if (!data) return null
      const index = contents.value.findIndex(c => c.id === id)
      if (index !== -1) {
        contents.value[index] = data
      }
      return data as Content
    } catch (err: any) {
      error.value = err?.data?.message || 'Erreur lors de la récupération du contenu'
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
        throw new Error(response?.message || 'Échec de la création du contenu')
      }
      contents.value.push(created)
      return created as Content
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la création du contenu'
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
        throw new Error(response?.message || 'Échec de la mise à jour du contenu')
      }
      const index = contents.value.findIndex(c => c.id === id)
      if (index !== -1) {
        contents.value[index] = { ...contents.value[index], ...updated }
      }
      return updated as Content
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la mise à jour du contenu'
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
        throw new Error(response?.message || 'Suppression échouée')
      }
      contents.value = contents.value.filter(c => c.id !== id)
      return true
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Impossible de supprimer le contenu'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function createBlock(contentId: string, data: BlockCreateRequest) {
    try {
      const response: any = await apiService.createContentBlock(contentId, data)
      const block = response?.data ?? response
      const content = contents.value.find(c => c.id === contentId)
      if (content) {
        content.blocks = [...(content.blocks ?? []), block]
      }
      return block
    } catch (err: any) {
      error.value = err?.data?.message || "Erreur lors de l'ajout du bloc"
      throw err
    }
  }

  async function updateBlock(contentId: string, blockId: string, data: BlockUpdateRequest) {
    try {
      const response: any = await apiService.updateContentBlock(contentId, blockId, data)
      const block = response?.data ?? response
      const content = contents.value.find(c => c.id === contentId)
      if (content?.blocks) {
        content.blocks = content.blocks.map(b => b.id === blockId ? { ...b, ...block } : b)
      }
      return block
    } catch (err: any) {
      error.value = err?.data?.message || 'Erreur lors de la mise à jour du bloc'
      throw err
    }
  }

  async function deleteBlock(contentId: string, blockId: string) {
    try {
      const response: any = await apiService.deleteContentBlock(contentId, blockId)
      const content = contents.value.find(c => c.id === contentId)
      if (content?.blocks) {
        content.blocks = content.blocks.filter(b => b.id !== blockId)
      }
      return response
    } catch (err: any) {
      error.value = err?.data?.message || 'Erreur lors de la suppression du bloc'
      throw err
    }
  }

  async function reorderBlocks(contentId: string, orderedIds: string[]) {
    try {
      const response: any = await apiService.reorderContentBlocks(contentId, orderedIds)
      const content = contents.value.find(c => c.id === contentId)
      if (content?.blocks) {
        const byId = new Map(content.blocks.map(b => [b.id, b]))
        content.blocks = orderedIds.map((id, idx) => {
          const b = byId.get(id)
          return b ? { ...b, index: idx } : b
        }).filter(Boolean) as typeof content.blocks
      }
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
