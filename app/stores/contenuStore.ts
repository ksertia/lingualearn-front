import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useLevelStore } from './levelStore'
import { useLanguageStore } from './languageStore'
import { useApiService } from '~/services/api'
import type { Contenu, ContenuFilters, ContenuSortField, ContenuSortOrder, ContenuStatsSummary } from '~/types/contenu'
import type { LearningPath, Step } from '~/types/learning'

export const useContenuStore = defineStore('contenu', () => {
  const levelStore = useLevelStore()
  const languageStore = useLanguageStore()
  const apiService = useApiService()

  const contenus = ref<Contenu[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const CONTENTS_CACHE_TTL_MS = 30_000
  let contenusFetchedAt = 0
  let contenusLoaded = false
  let fetchContenusRequest: Promise<void> | null = null

  // Détails du module sélectionné (parcours et étapes)
  const selectedModuleDetails = ref<{
    parcours: LearningPath[],
    steps: Record<string, Step[]> // pathId -> Step[]
  }>({
    parcours: [],
    steps: {}
  })

  // Filtres et Tri
  const filters = ref<ContenuFilters>({
    status: 'all',
    languageId: undefined,
    levelId: undefined,
    formateurId: undefined,
    dateFrom: undefined,
    dateTo: undefined,
    minEnrolled: undefined,
    maxEnrolled: undefined,
    search: undefined
  })

  const sort = ref<{ field: ContenuSortField; order: ContenuSortOrder }>({
    field: 'publishedAt',
    order: 'desc'
  })

  // Pagination
  const pagination = ref({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })

  // Computed: Contenus filtrés et triés
  const filteredContenus = computed(() => {
    let result = [...contenus.value]

    // Filtre par recherche
    if (filters.value.search) {
      const q = filters.value.search.toLowerCase()
      result = result.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      )
    }

    // Filtre par langue
    if (filters.value.languageId) {
      result = result.filter(c => c.language.id === filters.value.languageId)
    }

    // Filtre par niveau (par nom regroupé)
    if (filters.value.levelId) {
      // Trouver le niveau sélectionné pour obtenir son nom
      const selectedLevel = levelStore.levels.find(l => l.id === filters.value.levelId);
      if (selectedLevel) {
        // Filtrer par nom de niveau (peu importe la langue)
        result = result.filter(c => c.level.name === selectedLevel.name);
      }
    }

    // Filtre par formateur (désactivé)
    // if (filters.value.formateurId) {
    //   result = result.filter(c => c.auteur.id === filters.value.formateurId)
    // }

    // Filtre par statut
    if (filters.value.status && filters.value.status !== 'all') {
      result = result.filter(c => c.status === filters.value.status)
    }

    // Filtre par date de début
    if (filters.value.dateFrom) {
      const fromDate = new Date(filters.value.dateFrom)
      result = result.filter(c => {
        const publishDate = new Date(c.publishedAt || c.createdAt)
        return publishDate >= fromDate
      })
    }

    // Filtre par date de fin
    if (filters.value.dateTo) {
      const toDate = new Date(filters.value.dateTo)
      result = result.filter(c => {
        const publishDate = new Date(c.publishedAt || c.createdAt)
        return publishDate <= toDate
      })
    }

    // Filtre par nombre d'inscrits (min)
    if (filters.value.minEnrolled !== undefined && filters.value.minEnrolled !== null) {
      result = result.filter(c => (c.stats?.enrolledCount || 0) >= filters.value.minEnrolled!)
    }

    // Filtre par nombre d'inscrits (max)
    if (filters.value.maxEnrolled !== undefined && filters.value.maxEnrolled !== null) {
      result = result.filter(c => (c.stats?.enrolledCount || 0) <= filters.value.maxEnrolled!)
    }

    // Tri
    result.sort((a, b) => {
      let valA: any = a[sort.value.field as keyof Contenu]
      let valB: any = b[sort.value.field as keyof Contenu]

      if (sort.value.field === 'title') {
        valA = a.title
        valB = b.title
      } else if (sort.value.field === 'publishedAt') {
        valA = new Date(a.publishedAt || a.createdAt).getTime()
        valB = new Date(b.publishedAt || b.createdAt).getTime()
      } else if (sort.value.field === 'enrolledCount') {
        valA = a.stats?.enrolledCount || 0
        valB = b.stats?.enrolledCount || 0
      }

      if (valA < valB) return sort.value.order === 'asc' ? -1 : 1
      if (valA > valB) return sort.value.order === 'asc' ? 1 : -1
      return 0
    })

    return result
  })

  const statsSummary = computed<ContenuStatsSummary>(() => {
    return {
      total: contenus.value.length,
      active: contenus.value.filter(c => c.status === 'active').length,
      disabled: contenus.value.filter(c => c.status === 'disabled').length,
      publishedToday: 0,
      publishedThisWeek: 0,
      publishedThisMonth: 0,
      totalEnrolled: contenus.value.reduce((acc, c) => acc + (c.stats?.enrolledCount || 0), 0),
    }
  })

  function fetchContenus(options: { force?: boolean } = {}): Promise<void> {
    if (fetchContenusRequest) return fetchContenusRequest
    if (!options.force && contenusLoaded && Date.now() - contenusFetchedAt < CONTENTS_CACHE_TTL_MS) {
      return Promise.resolve()
    }

    const extractArray = (response: any, keys: string[]): any[] => {
      const data = response?.data ?? response
      for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key]
        if (Array.isArray(response?.[key])) return response[key]
      }
      if (Array.isArray(data)) return data
      if (Array.isArray(response)) return response
      return []
    }

    const request = (async () => {
      isLoading.value = true
      error.value = null

      try {
        const [contentsResponse, subThemesResponse, themesResponse] = await Promise.all([
          apiService.getContents(undefined, { page: 1, limit: 20 }),
          apiService.getSubThemes(undefined, { page: 1, limit: 20 }),
          apiService.getThemes(undefined, { page: 1, limit: 20 }),
          languageStore.fetchLanguages(),
          levelStore.fetchLevels(),
        ])

        const contents = extractArray(contentsResponse, ['contents', 'items'])
        const subThemes = extractArray(subThemesResponse, ['subThemes', 'sub_themes', 'items'])
        const themes = extractArray(themesResponse, ['themes', 'items'])
        const languages = languageStore.languages
        const levels = levelStore.levels

        const subThemeById = new Map(subThemes.map((item: any) => [String(item.id), item]))
        const themeById = new Map(themes.map((item: any) => [String(item.id), item]))
        const levelById = new Map(levels.map((item: any) => [String(item.id), item]))
        const languageById = new Map(languages.map((item: any) => [String(item.id), item]))

        contenus.value = contents.map((content: any) => {
          const subThemeId = String(content.subThemeId || content.subTheme?.id || '')
          const subTheme = subThemeById.get(subThemeId)
          const themeId = String(content.themeId || subTheme?.themeId || '')
          const theme = themeById.get(themeId)
          const levelId = String(content.levelId || theme?.levelId || '')
          const level = levelById.get(levelId)
          const languageId = String(content.languageId || level?.languageId || '')
          const language = languageById.get(languageId)

          return {
            id: String(content.id),
            title: content.title || subTheme?.title || 'Contenu sans titre',
            description: content.summary || content.description || subTheme?.description || '',
            type: content.contentType === 'exercise' ? 'exercise' : 'course',
            status: content.isActive === false ? 'disabled' : 'active',
            language: {
              id: languageId,
              name: language?.name || 'Inconnue',
              code: language?.code || '',
            },
            level: {
              id: levelId,
              name: level?.name || 'Inconnu',
              code: level?.code || '',
            },
            module: {
              id: themeId,
              title: theme?.title || subTheme?.title || 'Thème',
            },
            auteur: { id: 'system', firstName: 'Admin', lastName: 'System', email: '' },
            createdAt: content.createdAt || new Date().toISOString(),
            publishedAt: content.updatedAt || content.createdAt || new Date().toISOString(),
            stats: { enrolledCount: 0, completionRate: 0, averageScore: 0, reportsCount: 0 },
          } as Contenu
        })

        pagination.value.total = contenus.value.length
        pagination.value.totalPages = Math.ceil(contenus.value.length / pagination.value.limit)
        contenusLoaded = true
        contenusFetchedAt = Date.now()
      } catch (err: any) {
        error.value = err?.data?.message || err?.message || 'Erreur lors de la récupération des contenus'
      } finally {
        isLoading.value = false
        fetchContenusRequest = null
      }
    })()

    fetchContenusRequest = request
    return request
  }

  async function fetchModuleDetails(contentId: string) {
    isLoading.value = true
    error.value = null
    selectedModuleDetails.value = { parcours: [], steps: {} }

    try {
      const response: any = await apiService.getContent(contentId)
      const data = response?.data ?? response
      const content = data?.content ?? data?.data ?? data
      if (!content?.id) return

      const pseudoPath = {
        id: content.id,
        title: content.title || 'Contenu',
        description: content.summary || content.description || '',
      } as LearningPath

      selectedModuleDetails.value.parcours = [pseudoPath]
      selectedModuleDetails.value.steps[content.id] = []
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur lors du chargement du contenu'
    } finally {
      isLoading.value = false
    }
  }

  function setSort(field: ContenuSortField, order: ContenuSortOrder) {
    sort.value = { field, order }
  }

  function setPage(page: number) {
    pagination.value.page = page
  }

  async function disableContenu(id: string, reason?: string) {
    try {
      const res = await apiService.updateContent(id, { isActive: false })
      if (res.success) {
        const c = contenus.value.find(item => item.id === id)
        if (c) {
          c.status = 'disabled'
          c.disabledByGestionnaire = true
          c.disabledReason = reason
        }
        return { success: true, message: 'Contenu désactivé' }
      }
      return { success: false, message: res.message || 'Erreur' }
    } catch (err) {
      return { success: false, message: 'Erreur lors de la désactivation' }
    }
  }

  async function enableContenu(id: string) {
    try {
      const res = await apiService.updateContent(id, { isActive: true })
      if (res.success) {
        const c = contenus.value.find(item => item.id === id)
        if (c) {
          c.status = 'active'
          c.disabledByGestionnaire = false
          c.disabledReason = undefined
        }
        return { success: true, message: 'Contenu activé' }
      }
      return { success: false, message: res.message || 'Erreur' }
    } catch (err) {
      return { success: false, message: 'Erreur lors de l\'activation' }
    }
  }

  async function deleteContenu(id: string) {
    try {
      const res = await apiService.deleteContent(id)
      if (res.success) {
        contenus.value = contenus.value.filter(c => c.id !== id)
        return { success: true, message: 'Contenu supprimé' }
      }
      return { success: false, message: res.message || 'Erreur' }
    } catch (err) {
      return { success: false, message: 'Erreur lors de la suppression' }
    }
  }

  return {
    contenus,
    isLoading,
    error,
    filters,
    sort,
    pagination,
    filteredContenus,
    statsSummary,
    selectedModuleDetails,
    fetchContenus,
    fetchModuleDetails,
    setSort,
    setPage,
    disableContenu,
    enableContenu,
    deleteContenu
  }
})
