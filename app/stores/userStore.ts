import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { User } from '~/types/auth'
import type { CreateUserPayload, UpdateUserPayload, UserFilter } from '~/types/user'
import type { ApiResponse } from '~/types/learning'
import { useDashboardStore } from '~/stores/dashboardStore'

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

  async function fetchFilterUsers(filters?: UserFilter) {
    if (isLoading.value) return
    isLoading.value = true
    error.value = null

    try {
      const response: ApiResponse<UsersListResponse> =
        await apiService.getFilterUsers(filters)
      if (response.success && response.data) {
        users.value = response.data.users ?? []
        if (response.data.pagination) {
          pagination.value = response.data.pagination
        }
      } else {
        error.value = 'Format de réponse non correcte'
      }
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur de recuperation des utilisateurs'
    } finally {
      isLoading.value = false
    }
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
    createUser,
    putUser,
    deleteUser
  }
})
