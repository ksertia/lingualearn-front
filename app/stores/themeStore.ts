import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { Theme, ThemeCreateRequest, ThemeUpdateRequest } from '~/types/theme'

export const useThemeStore = defineStore('theme', () => {
  const apiService = useApiService()

  const themes = ref<Theme[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function fetchByModule(moduleId: string) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.getThemesByModule(moduleId)
      const data = response?.data ?? (Array.isArray(response) ? response : [])
      themes.value = Array.isArray(data) ? data : []
    } catch (err: any) {
      error.value = err?.data?.message || 'Impossible de charger les thèmes'
      themes.value = []
    } finally {
      isLoading.value = false
    }
  }

  async function createTheme(data: ThemeCreateRequest) {
    isLoading.value = true
    error.value = null
    try {
      const response: any = await apiService.createTheme(data)
      const created = response?.data ?? (response?.id ? response : null)
      if (!created) {
        throw new Error(response?.message || 'Échec de la création du thème')
      }
      themes.value.push(created)
      return created as Theme
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la création du thème'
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
        throw new Error(response?.message || 'Échec de la mise à jour du thème')
      }
      const index = themes.value.findIndex(t => t.id === id)
      if (index !== -1) {
        themes.value[index] = updated
      }
      return updated as Theme
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors de la mise à jour du thème'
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
        throw new Error(response?.message || 'Suppression échouée')
      }
      themes.value = themes.value.filter(t => t.id !== id)
      return true
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Impossible de supprimer le thème'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    themes,
    isLoading,
    error,
    fetchByModule,
    createTheme,
    updateTheme,
    deleteTheme,
  }
})
