import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { User } from '~/types/auth'
import type { CreateUserPayload, UpdateUserPayload, UserFilter } from '~/types/user'
import type { ApiResponse } from '~/types/learning'
import { useDashboardStore } from '~/stores/dashboardStore'
import { setBoundedCacheEntry } from '~/utils/cache'

interface UsersListResponse {
  users: User[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}

export const useUserStore = defineStore('user', () => {
  const apiService = useApiService()
  const FILTER_CACHE_TTL_MS = 30_000

  // -----------------------
  // STATE
  // -----------------------
  const users = ref<User[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({
    page: 1,
    limit: 10,
    total: 0
  })
  const filteredUsersCache = new Map<string, {
    users: User[]
    pagination: UsersListResponse['pagination']
    fetchedAt: number
  }>()
  const filteredUsersRequests = new Map<string, Promise<{
    users: User[]
    pagination: UsersListResponse['pagination']
  } | null>>()
  let activeFilterKey: string | null = null

  const applyFilteredUsers = (result: { users: User[]; pagination: UsersListResponse['pagination'] }) => {
    users.value = result.users
    pagination.value = result.pagination
  }

  const invalidateFilteredUsersCache = () => filteredUsersCache.clear()

  // -----------------------
  // FETCH USERS
  // -----------------------
  async function fetchUsers() {
    if (isLoading.value) return
    isLoading.value = true
    error.value = null

    try {
      const response: ApiResponse<UsersListResponse> =
        await apiService.getUsers({ page: 1, limit: pagination.value.limit || 20 })

      if (response.success && response.data) {
        users.value = response.data.users ?? []
        if (response.data.pagination) {
          pagination.value = response.data.pagination
        }
      } else {
        error.value = 'Format de réponse invalide'
      }
    } catch (err: any) {
      console.error('Fetch users error:', err)
      error.value =
        err?.data?.message ||
        err?.message ||
        'Erreur lors de la récupération des utilisateurs'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchFilterUsers(filters?: UserFilter, force = false) {
    const filterKey = JSON.stringify(
      Object.entries(filters ?? {})
        .filter(([, value]) => value !== undefined)
        .sort(([left], [right]) => left.localeCompare(right)),
    )
    activeFilterKey = filterKey

    const pendingRequest = filteredUsersRequests.get(filterKey)
    if (pendingRequest) {
      const result = await pendingRequest
      if (result && activeFilterKey === filterKey) applyFilteredUsers(result)
      return
    }

    const cached = filteredUsersCache.get(filterKey)
    if (!force && cached && Date.now() - cached.fetchedAt < FILTER_CACHE_TTL_MS) {
      applyFilteredUsers(cached)
      error.value = null
      return
    }

    isLoading.value = true
    error.value = null
    const request = (async () => {
      try {
        const response: ApiResponse<UsersListResponse> =
          await apiService.getFilterUsers(filters)
        if (!response.success || !response.data) {
          if (activeFilterKey === filterKey) error.value = 'Format de réponse non correcte'
          return null
        }

        const result = {
          users: response.data.users ?? [],
          pagination: response.data.pagination ?? pagination.value,
        }
        setBoundedCacheEntry(filteredUsersCache, filterKey, { ...result, fetchedAt: Date.now() }, 30)
        return result
      } catch (err: any) {
        if (activeFilterKey === filterKey) {
          error.value = err?.data?.message || err?.message || 'Erreur de recuperation des utilisateurs'
        }
        return null
      } finally {
        filteredUsersRequests.delete(filterKey)
        isLoading.value = filteredUsersRequests.size > 0
      }
    })()
    filteredUsersRequests.set(filterKey, request)

    const result = await request
    if (result && activeFilterKey === filterKey) applyFilteredUsers(result)
  }

  async function searchUserOptions(search: string, limit = 8): Promise<User[]> {
    const response = await apiService.getFilterUsers({ search, page: 1, limit })
    return response.success && response.data ? response.data.users ?? [] : []
  }

  // -----------------------
  // CREATE USER
  // -----------------------
  async function createUser(userData: CreateUserPayload) {
    isLoading.value = true
    error.value = null

    try {
      const payload: CreateUserPayload = {
        firstName: userData.firstName.trim(),
        lastName: userData.lastName.trim(),
        email: userData.email.trim(),
        password: userData.password,
        accountType: userData.accountType ?? 'teacher',
        phone: userData.phone?.trim(),
        username: userData.username,
        parentId: userData.parentId
      }
      const response: ApiResponse<User> =
        await apiService.createUser(payload)

      if (response.success) {
        const created = response.data
        if (created) users.value = [created, ...users.value]
        pagination.value.total += created ? 1 : 0
        invalidateFilteredUsersCache()
        invalidateDashboardCache()
      } else {
        error.value = 'Erreur lors de la création'
      }
    } catch (err: any) {
      console.error('Create user error:', err)
      error.value =
        err?.data?.message ||
        err?.message ||
        'Erreur lors de la création'
    } finally {
      isLoading.value = false
    }
  }

  // -----------------------
  // UPDATE USER
  // -----------------------
  // -----------------------
  // UPDATE USER
  // -----------------------
  async function putUser(id: string, userData: UpdateUserPayload) {
    isLoading.value = true
    error.value = null

    try {
      const response: ApiResponse<User> =
        await apiService.updateUser(id, userData)

      if (response.success) {
        const updated = response.data
        if (updated) {
          users.value = users.value.map(user => user.id === id ? { ...user, ...updated } : user)
        } else {
          const index = users.value.findIndex(user => user.id === id)
          if (index !== -1) users.value[index] = { ...users.value[index], ...userData } as User
        }
        invalidateFilteredUsersCache()
        invalidateDashboardCache()
      } else {
        error.value = 'Erreur lors de la mise à jour'
      }
    } catch (err: any) {
      console.error('Put user error:', err)
      error.value =
        err?.data?.message ||
        err?.message ||
        'Erreur lors de la mise à jour'
    } finally {
      isLoading.value = false
    }
  }


  // -----------------------
  // DELETE USER
  // -----------------------
  async function deleteUser(id: string) {
    isLoading.value = true
    error.value = null

    try {
      // ⚡ Cast temporaire si TypeScript continue à souligner
      const response: ApiResponse<void> =
        await (apiService as any).deleteUser(id)

      if (response.success) {
        users.value = users.value.filter(user => user.id !== id)
        pagination.value.total = Math.max(0, pagination.value.total - 1)
        invalidateFilteredUsersCache()
        invalidateDashboardCache()
      } else {
        error.value = 'Erreur lors de la suppression'
      }
    } catch (err: any) {
      console.error('Delete user error:', err)
      error.value =
        err?.data?.message ||
        err?.message ||
        'Erreur lors de la suppression'
    } finally {
      isLoading.value = false
    }
  }

  function invalidateDashboardCache() {
    const dashboardStore = useDashboardStore()
    dashboardStore.invalidate()
  }

  return {
    users,
    pagination,
    isLoading,
    error,
    fetchUsers,
    fetchFilterUsers,
    searchUserOptions,
    createUser,
    putUser,
    deleteUser
  }
})
