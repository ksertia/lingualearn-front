import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { SubTheme, SubThemeCreateRequest, SubThemeUpdateRequest } from '~/types/theme'

export const useSubThemeStore = defineStore('subTheme', () => {
  const apiService = useApiService()

  const subThemes = ref<SubTheme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchByTheme(themeId: string) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.getSubThemesByTheme(themeId)
      const data = response?.data ?? (Array.isArray(response) ? response : [])
      subThemes.value = Array.isArray(data) ? data : []
    } catch (err: any) {
      error.value = err?.data?.message || 'Impossible de charger les sous-thèmes'
      subThemes.value = []
    } finally {
      isLoading.value = false
    }
  }

  async function createSubTheme(data: SubThemeCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.createSubTheme(data)
      const created = response?.data ?? (response?.id ? response : null)
      if (!created) {
        throw new Error(response?.message || 'Échec de la création du sous-thème')
      }
      subThemes.value.push(created)
      return created as SubTheme
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la création du sous-thème'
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
        throw new Error(response?.message || 'Échec de la mise à jour du sous-thème')
      }
      const index = subThemes.value.findIndex(s => s.id === id)
      if (index !== -1) {
        subThemes.value[index] = updated
      }
      return updated as SubTheme
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la mise à jour du sous-thème'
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
        throw new Error(response?.message || 'Suppression échouée')
      }
      subThemes.value = subThemes.value.filter(s => s.id !== id)
      return true
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Impossible de supprimer le sous-thème'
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
