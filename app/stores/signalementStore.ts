import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useSignalementDemoService } from '~/services/demo/signalement-service'
import type { 
  Signalement, 
  SignalementFilters, 
  SignalementSort, 
  SignalementStats,
  ModerationDecision,
  ModerationResult 
} from '~/types/signalement'

// Données de démonstration


export const useSignalementStore = defineStore('signalement', () => {
  const service = useSignalementDemoService()

  // State
  const signalements = ref<Signalement[]>([])
  const currentSignalement = ref<Signalement | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  
  // Filtres
  const filters = ref<SignalementFilters>({
    status: 'all',
    type: 'all',
    languageId: undefined,
    formateurId: undefined,
    gravity: 'all',
    dateFrom: undefined,
    dateTo: undefined,
    search: ''
  })
  
  // Tri
  const sort = ref<SignalementSort>({
    field: 'createdAt',
    order: 'desc'
  })
  
  // Pagination
  const pagination = ref({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })

  // Computed
  const filteredSignalements = computed(() => {
    let result = [...signalements.value]
    
    // Filtre par statut
    if (filters.value.status && filters.value.status !== 'all') {
      result = result.filter(s => s.status === filters.value.status)
    }
    
    // Filtre par type
    if (filters.value.type && filters.value.type !== 'all') {
      result = result.filter(s => s.contenu.type === filters.value.type)
    }
    
    // Filtre par langue
    if (filters.value.languageId) {
      result = result.filter(s => s.contenu.language.id === filters.value.languageId)
    }
    
    // Filtre par formateur
    if (filters.value.formateurId) {
      result = result.filter(s => s.contenu.auteur.id === filters.value.formateurId)
    }
    
    // Filtre par gravité
    if (filters.value.gravity && filters.value.gravity !== 'all') {
      result = result.filter(s => s.gravity === filters.value.gravity)
    }
    
    // Filtre par date (from)
    if (filters.value.dateFrom) {
      const fromDate = new Date(filters.value.dateFrom)
      result = result.filter(s => new Date(s.createdAt) >= fromDate)
    }
    
    // Filtre par date (to)
    if (filters.value.dateTo) {
      const toDate = new Date(filters.value.dateTo)
      result = result.filter(s => new Date(s.createdAt) <= toDate)
    }
    
    // Filtre par recherche
    if (filters.value.search) {
      const searchLower = filters.value.search.toLowerCase()
      result = result.filter(s => 
        s.contenu.title.toLowerCase().includes(searchLower) ||
        s.reason.toLowerCase().includes(searchLower) ||
        s.reportedBy.firstName.toLowerCase().includes(searchLower) ||
        s.reportedBy.lastName.toLowerCase().includes(searchLower)
      )
    }
    
    // Tri
    result.sort((a, b) => {
      let comparison = 0
      
      switch (sort.value.field) {
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          break
        case 'gravity':
          const gravityOrder = { urgent: 0, normal: 1, low: 2 }
          comparison = gravityOrder[a.gravity] - gravityOrder[b.gravity]
          break
        case 'status':
          const statusOrder = { pending: 0, processed: 1, rejected: 2 }
          comparison = statusOrder[a.status] - statusOrder[b.status]
          break
      }
      
      return sort.value.order === 'asc' ? comparison : -comparison
    })
    
    return result
  })
  
  const paginatedSignalements = computed(() => {
    const start = (pagination.value.page - 1) * pagination.value.limit
    const end = start + pagination.value.limit
    return filteredSignalements.value.slice(start, end)
  })
  
  const stats = computed((): SignalementStats => {
    return {
      total: signalements.value.length,
      pending: signalements.value.filter(s => s.status === 'pending').length,
      processed: signalements.value.filter(s => s.status === 'processed').length,
      rejected: signalements.value.filter(s => s.status === 'rejected').length,
      urgent: signalements.value.filter(s => s.gravity === 'urgent' && s.status === 'pending').length
    }
  })
  
  // Actions
  async function fetchSignalements() {
    isLoading.value = true
    error.value = null
    
    try {
      signalements.value = await service.list()
      pagination.value = {
        page: 1,
        limit: 10,
        total: signalements.value.length,
        totalPages: 1
      }
    } catch (err: any) {
      error.value = err.message || 'Erreur lors du chargement des signalements'
      console.error('Erreur fetchSignalements:', err)
    } finally {
      isLoading.value = false
    }
  }
  
  async function fetchSignalementDetail(id: string): Promise<Signalement | null> {
    isLoading.value = true
    error.value = null
    
    try {
      const signalement = await service.getById(id)
      if (signalement) {
        currentSignalement.value = signalement
        return signalement
      }
      
      error.value = 'Signalement introuvable'
      return null
    } catch (err: any) {
      error.value = err.message || 'Erreur lors du chargement des détails'
      console.error('Erreur fetchSignalementDetail:', err)
      return null
    } finally {
      isLoading.value = false
    }
  }
  
  async function processSignalement(decision: ModerationDecision): Promise<ModerationResult> {
    isLoading.value = true
    error.value = null
    
    try {
      const result = await service.process(decision)
      if (!result.success) throw new Error(result.message)
      const updated = await service.getById(decision.signalementId)
      const index = signalements.value.findIndex(item => item.id === decision.signalementId)
      if (updated && index !== -1) signalements.value[index] = updated
      return result
    } catch (err: any) {
      error.value = err.message || 'Erreur lors du traitement'
      console.error('Erreur processSignalement:', err)
      return { success: false, message: error.value ?? 'Erreur lors du traitement' }
    } finally {
      isLoading.value = false
    }
  }
  
  // Filtres
  function setFilter(key: keyof SignalementFilters, value: any) {
    if (key === 'search') {
      filters.value.search = value
    } else if (value === '' || value === 'all') {
      (filters.value as any)[key] = undefined
    } else {
      (filters.value as any)[key] = value
    }
    pagination.value.page = 1
  }
  
  function setSort(field: SignalementSort['field'], order: SignalementSort['order']) {
    sort.value = { field, order }
  }
  
  function resetFilters() {
    filters.value = {
      status: 'all',
      type: 'all',
      languageId: undefined,
      formateurId: undefined,
      gravity: 'all',
      dateFrom: undefined,
      dateTo: undefined,
      search: ''
    }
    pagination.value.page = 1
  }
  
  function setPage(page: number) {
    pagination.value.page = page
  }
  
  function clearError() {
    error.value = null
  }

  // Helpers UI
function getActionBadge(action?: string) {
  const badges = {
    none: {
      class: 'bg-slate-100 text-slate-700 border-slate-200',
      label: 'Aucune'
    },
    processed: {
      class: 'bg-green-100 text-green-700 border-green-200',
      label: 'Traité'
    },
    rejected: {
      class: 'bg-red-100 text-red-700 border-red-200',
      label: 'Rejeté'
    },
    content_disabled: {
      class: 'bg-orange-100 text-orange-700 border-orange-200',
      label: 'Contenu désactivé'
    },
    content_deleted: {
      class: 'bg-red-100 text-red-700 border-red-200',
      label: 'Contenu supprimé'
    },
    formator_suspended: {
      class: 'bg-purple-100 text-purple-700 border-purple-200',
      label: 'Formateur suspendu'
    }
  }

  return badges[action as keyof typeof badges] ?? badges.none
}
  
  return {
    // State
    signalements,
    currentSignalement,
    isLoading,
    error,
    filters,
    sort,
    pagination,
    
    // Computed
    filteredSignalements,
    paginatedSignalements,
    stats,
    
    // Actions
    fetchSignalements,
    fetchSignalementDetail,
    processSignalement,
    setFilter,
    setSort,
    resetFilters,
    setPage,
    clearError,
    getActionBadge
  }
})

