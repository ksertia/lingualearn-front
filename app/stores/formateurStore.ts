import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useApiService } from '~/services/api'
import { setBoundedCacheEntry } from '~/utils/cache'
import type { User } from '~/types/user'
import type { ApiResponse } from '~/types/learning'


interface UsersListResponse {
  users: User[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}

export const useFormateurStore = defineStore('formateur', () => {
  const apiService = useApiService()

  const allUsers = ref<User[]>([])
  const currentFormateur = ref<User | null>(null)
  const isLoading = ref(false)
  const isLoadingDetail = ref(false)
  const error = ref<string | null>(null)
  const errorDetail = ref<string | null>(null)
  const totalFromApi = ref(0)
  const page = ref(1)
  const pageSize = 20
  const USERS_CACHE_TTL_MS = 30_000
  const usersCache = new Map<string, { users: User[]; total: number; fetchedAt: number }>()
  const usersRequests = new Map<string, Promise<void>>()
  let activeUsersKey: string | null = null

  const search = ref('')
  const statusFilter = ref<'all' | 'active' | 'suspended'>('all')

  const users = computed(() => {
    let result = allUsers.value
    if (statusFilter.value === 'active') {
      result = result.filter(u => u.isActive)
    } else if (statusFilter.value === 'suspended') {
      result = result.filter(u => !u.isActive)
    }

    return result
  })

  const statsSummary = computed(() => ({
    total: totalFromApi.value,
    active: pagination.value.totalPages <= 1 ? allUsers.value.filter(u => u.isActive).length : null,
    suspended: pagination.value.totalPages <= 1 ? allUsers.value.filter(u => !u.isActive).length : null,
    withReports: pagination.value.totalPages <= 1 ? allUsers.value.filter(u => (u as any).reports?.length > 0).length : null,
  }))

  const pagination = computed(() => ({
    page: page.value,
    limit: pageSize,
    total: totalFromApi.value,
    totalPages: Math.ceil(totalFromApi.value / pageSize),
  }))

  function setSearch(value: string) {
    const normalizedValue = value.trim()
    if (search.value === normalizedValue) return
    search.value = normalizedValue
    page.value = 1
    return fetchFormateurUsers({ force: true })
  }

  function setStatusFilter(value: 'all' | 'active' | 'suspended') {
    statusFilter.value = value
    return fetchFormateurUsers({ page: 1 })
  }

  async function fetchFormateurUsers(options: { force?: boolean; page?: number } = {}): Promise<void> {
    const requestedPage = Math.max(1, Math.floor(options.page ?? page.value))
    page.value = requestedPage
    const normalizedSearch = search.value.trim()
    const key = JSON.stringify([requestedPage, normalizedSearch])
    activeUsersKey = key

    const pendingRequest = usersRequests.get(key)
    if (pendingRequest) return pendingRequest

    const cached = usersCache.get(key)
    if (!options.force && cached && Date.now() - cached.fetchedAt < USERS_CACHE_TTL_MS) {
      allUsers.value = cached.users
      totalFromApi.value = cached.total
      return Promise.resolve()
    }

    const request = (async () => {
      if (activeUsersKey === key) {
        isLoading.value = true
        error.value = null
      }

      try {
        const response: ApiResponse<UsersListResponse> =
          await apiService.getFilterUsers({
            accountType: 'teacher',
            page: requestedPage,
            limit: pageSize,
            ...(normalizedSearch ? { search: normalizedSearch } : {}),
          })

        if (response.success && response.data) {
          const result = {
            users: response.data.users ?? [],
            total: response.data.pagination?.total ?? response.data.users?.length ?? 0,
            fetchedAt: Date.now(),
          }
          setBoundedCacheEntry(usersCache, key, result, 30)
          if (activeUsersKey === key) {
            allUsers.value = result.users
            totalFromApi.value = result.total
          }
        } else {
          if (activeUsersKey === key) error.value = 'Impossible de charger les formateurs'
        }
      } catch (err: any) {
        if (activeUsersKey === key) {
          error.value = err?.data?.message || err?.message || 'Erreur réseau'
        }
      } finally {
        usersRequests.delete(key)
        if (activeUsersKey === key) isLoading.value = false
      }
    })()

    usersRequests.set(key, request)
    return request
  }

  function setPage(nextPage: number) {
    const targetPage = Math.min(Math.max(1, Math.floor(nextPage)), pagination.value.totalPages || 1)
    if (targetPage === page.value) return Promise.resolve()
    return fetchFormateurUsers({ page: targetPage })
  }

  async function fetchFormateurDetail(id: string) {
    isLoadingDetail.value = true
    errorDetail.value = null
    currentFormateur.value = null

    try {
      const response: any = await apiService.getUserById(id)

      if (response.success && response.data) {
        currentFormateur.value = response.data?.user ?? response.data
      } else if (!response.success && response.id) {
        
        currentFormateur.value = response
      } else {
        errorDetail.value = 'Impossible de charger les détails du formateur'
      }
    } catch (err: any) {
      errorDetail.value = err?.data?.message || err?.message || 'Erreur lors du chargement'
    } finally {
      isLoadingDetail.value = false
    }
  }

  async function suspendFormateur(id: string) {
    try {
      await apiService.updateUser(id, { isActive: false })
      if (currentFormateur.value?.id === id) {
        currentFormateur.value.isActive = false
      }
      const user = allUsers.value.find(u => u.id === id)
      if (user) user.isActive = false
      usersCache.clear()
      return true
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur'
      return false
    }
  }

  async function reactivateFormateur(id: string) {
    try {
      await apiService.updateUser(id, { isActive: true })
      if (currentFormateur.value?.id === id) {
        currentFormateur.value.isActive = true
      }
      const user = allUsers.value.find(u => u.id === id)
      if (user) user.isActive = true
      usersCache.clear()
      return true
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur'
      return false
    }
  }

  return {
    users,          
    currentFormateur,
    pagination,
    statsSummary,
    isLoading,
    isLoadingDetail,
    error,
    errorDetail,
    search,
    statusFilter,
    page,
    setSearch,
    setStatusFilter,
    setPage,
    fetchFormateurUsers,
    fetchFormateurDetail,
    suspendFormateur,
    reactivateFormateur
  }
})
