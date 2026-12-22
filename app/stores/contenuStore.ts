import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useLevelStore } from './levelStore'
import { useLanguageStore } from './languageStore'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import { normalizePaginatedListResponse } from '~/utils/pagination'
import type { Content, ContentHierarchyRef } from '~/types/content'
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
  const PAGE_SIZE = 10
  const contentPages = new Map<string, { items: Contenu[]; total: number | null; totalPages: number | null; hasMore: boolean; fetchedAt: number }>()
  const contentRequests = new Map<string, Promise<void>>()
  let activeContentKey: string | null = null
  let filterTimer: ReturnType<typeof setTimeout> | undefined
  let relatedDataFetchedAt = 0
  let relatedDataRequest: Promise<void> | null = null
  let subThemesById = new Map<string, ContentHierarchyRef>()
  let themesById = new Map<string, ContentHierarchyRef>()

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
    limit: PAGE_SIZE,
    total: null as number | null,
    totalPages: null as number | null,
    hasMore: false,
  })

  // The API owns filtering, sorting and pagination so the client only retains one page.
  const filteredContenus = computed(() => contenus.value)

  const statsSummary = computed<ContenuStatsSummary>(() => {
    const allResultsLoaded = pagination.value.totalPages === 1
    return {
      total: pagination.value.total ?? contenus.value.length,
      active: allResultsLoaded ? contenus.value.filter(c => c.status === 'active').length : null,
      disabled: allResultsLoaded ? contenus.value.filter(c => c.status === 'disabled').length : null,
      publishedToday: null,
      publishedThisWeek: null,
      publishedThisMonth: null,
      totalEnrolled: allResultsLoaded ? contenus.value.reduce((acc, c) => acc + (c.stats?.enrolledCount || 0), 0) : null,
    }
  })

  async function loadRelatedData() {
    if (Date.now() - relatedDataFetchedAt < CONTENTS_CACHE_TTL_MS) return
    if (relatedDataRequest) return relatedDataRequest

    relatedDataRequest = (async () => {
      const [subThemesResponse, themesResponse] = await Promise.all([
        apiService.getSubThemes(undefined, { page: 1, limit: 20 }),
        apiService.getThemes(undefined, { page: 1, limit: 20 }),
        languageStore.fetchLanguages(),
        levelStore.fetchLevels(),
      ])
      const subThemes = normalizePaginatedListResponse<ContentHierarchyRef>(subThemesResponse, ['subThemes', 'sub_themes', 'items'], 1, 20).items
      const themes = normalizePaginatedListResponse<ContentHierarchyRef>(themesResponse, ['themes', 'items'], 1, 20).items
      subThemesById = new Map(subThemes.map(item => [String(item.id), item]))
      themesById = new Map(themes.map(item => [String(item.id), item]))
      relatedDataFetchedAt = Date.now()
    })()

    try {
      await relatedDataRequest
    } finally {
      relatedDataRequest = null
    }
  }

  function mapContent(content: Content): Contenu {
    const nestedSubTheme = content.subTheme ?? subThemesById.get(String(content.subThemeId)) ?? {}
    const nestedTheme = content.theme ?? nestedSubTheme.theme ?? themesById.get(String(content.themeId ?? nestedSubTheme.themeId)) ?? {}
    const nestedLevel = content.level ?? nestedTheme.level ?? {}
    const nestedLanguage = content.language ?? nestedLevel.language ?? {}
    const levelId = String(content.levelId ?? nestedLevel.id ?? '')
    const languageId = String(content.languageId ?? nestedLevel.languageId ?? nestedLanguage.id ?? '')
    const level = levelStore.levels.find(item => item.id === levelId) ?? nestedLevel
    const language = languageStore.languages.find(item => item.id === languageId) ?? nestedLanguage
    const themeId = String(content.themeId ?? nestedTheme.id ?? '')

    return {
      id: String(content.id),
      title: content.title || nestedSubTheme.title || 'Contenu sans titre',
      description: content.summary || content.description || nestedSubTheme.description || '',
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
        title: nestedTheme.title || nestedSubTheme.title || 'Thème',
      },
      auteur: {
        id: content.author?.id || 'system',
        firstName: content.author?.firstName || 'Admin',
        lastName: content.author?.lastName || 'System',
        email: content.author?.email || '',
      },
      createdAt: content.createdAt || new Date().toISOString(),
      publishedAt: content.updatedAt || content.createdAt || new Date().toISOString(),
      stats: {
        enrolledCount: content.stats?.enrolledCount ?? 0,
        completionRate: content.stats?.completionRate ?? 0,
        averageScore: content.stats?.averageScore ?? 0,
        reportsCount: content.stats?.reportsCount ?? 0,
      },
    }
  }

  function fetchContenus(options: { force?: boolean; page?: number } = {}): Promise<void> {
    const requestedPage = Math.max(1, Math.floor(options.page ?? pagination.value.page))
    const key = JSON.stringify([requestedPage, filters.value, sort.value])
    activeContentKey = key
    pagination.value.page = requestedPage

    const pendingRequest = contentRequests.get(key)
    if (pendingRequest) return pendingRequest

    const cached = contentPages.get(key)
    if (!options.force && cached && Date.now() - cached.fetchedAt < CONTENTS_CACHE_TTL_MS) {
      contenus.value = cached.items
      pagination.value.total = cached.total
      pagination.value.totalPages = cached.totalPages
      pagination.value.hasMore = cached.hasMore
      error.value = null
      return Promise.resolve()
    }

    const request = (async () => {
      if (activeContentKey === key) {
        isLoading.value = true
        error.value = null
      }

      try {
        await loadRelatedData()
        const response = await apiService.getContents(undefined, {
          page: requestedPage,
          limit: PAGE_SIZE,
          search: filters.value.search?.trim() || undefined,
          languageId: filters.value.languageId,
          levelId: filters.value.levelId,
          formateurId: filters.value.formateurId,
          isActive: filters.value.status === 'all' || !filters.value.status
            ? undefined
            : filters.value.status === 'active',
          dateFrom: filters.value.dateFrom,
          dateTo: filters.value.dateTo,
          minEnrolled: filters.value.minEnrolled,
          maxEnrolled: filters.value.maxEnrolled,
          sortBy: sort.value.field,
          sortOrder: sort.value.order,
        })
        const pageResult = normalizePaginatedListResponse<Content>(response, ['contents', 'items'], requestedPage, PAGE_SIZE)
        const items = pageResult.items.map(mapContent)
        const result = {
          items,
          total: pageResult.total,
          totalPages: pageResult.totalPages,
          hasMore: pageResult.hasMore,
          fetchedAt: Date.now(),
        }
        setBoundedCacheEntry(contentPages, key, result, 50)

        if (activeContentKey === key) {
          contenus.value = result.items
          pagination.value = {
            page: pageResult.page,
            limit: pageResult.limit,
            total: pageResult.total,
            totalPages: pageResult.totalPages,
            hasMore: pageResult.hasMore,
          }
        }
      } catch (err: any) {
        if (activeContentKey === key) {
          error.value = err?.data?.message || err?.message || 'Erreur lors de la récupération des contenus'
          contenus.value = []
        }
      } finally {
        contentRequests.delete(key)
        if (activeContentKey === key) isLoading.value = false
      }
    })()

    contentRequests.set(key, request)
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

  function setFilter<K extends keyof ContenuFilters>(key: K, value: ContenuFilters[K]) {
    filters.value = { ...filters.value, [key]: value }
    pagination.value.page = 1
    if (filterTimer) clearTimeout(filterTimer)
    filterTimer = setTimeout(() => {
      void fetchContenus({ force: true, page: 1 })
    }, 250)
  }

  function resetFilters() {
    filters.value = { status: 'all' }
    pagination.value.page = 1
    if (filterTimer) clearTimeout(filterTimer)
    void fetchContenus({ force: true, page: 1 })
  }

  function setSort(field: ContenuSortField, order: ContenuSortOrder) {
    sort.value = { field, order }
    pagination.value.page = 1
    void fetchContenus({ force: true, page: 1 })
  }

  function setPage(page: number) {
    return fetchContenus({ page })
  }

  async function disableContenu(id: string, reason?: string) {
    try {
      const res = await apiService.updateContent(id, { isActive: false })
      if (res.success) {
        const content = contenus.value.find(item => item.id === id)
        if (content) {
          content.status = 'disabled'
          content.disabledByGestionnaire = true
          content.disabledReason = reason
        }
        contentPages.clear()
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
        const content = contenus.value.find(item => item.id === id)
        if (content) {
          content.status = 'active'
          content.disabledByGestionnaire = false
          content.disabledReason = undefined
        }
        contentPages.clear()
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
        contenus.value = contenus.value.filter(content => content.id !== id)
        if (pagination.value.total !== null) {
          pagination.value.total = Math.max(0, pagination.value.total - 1)
          pagination.value.totalPages = Math.ceil(pagination.value.total / pagination.value.limit)
        }
        contentPages.clear()
        if (contenus.value.length === 0 && pagination.value.page > 1) {
          await fetchContenus({ page: pagination.value.page - 1, force: true })
        }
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
    setFilter,
    resetFilters,
    disableContenu,
    enableContenu,
    deleteContenu
  }
})
