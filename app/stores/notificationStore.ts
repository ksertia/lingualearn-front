import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useApiService } from '~/services/api'
import type { Notification, CreateNotificationPayload } from '~/types/notification'

export const useNotificationStore = defineStore('notification', () => {
  const apiService = useApiService()

  const notifications = ref<Notification[]>([])
  const unreadCount = ref(0)
  const isLoading = ref(false)
  const isSending = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({ page: 1, limit: 20, total: 0 })
  const selectedUserId = ref<string | null>(null)
  let notificationsLoadedAt = 0
  let notificationsCacheUserId: string | null = null
  const NOTIFICATIONS_TTL_MS = 60 * 1000
  let notificationsInFlight: Promise<void> | null = null

  // Full fetch — called when opening the panel or after sending a notification
  async function fetchUserNotifications(userId: string, page = 1, limit = 20, options?: { force?: boolean }) {
    if (
      !options?.force
      && notificationsCacheUserId === userId
      && Date.now() - notificationsLoadedAt < NOTIFICATIONS_TTL_MS
    ) return
    if (notificationsInFlight) return notificationsInFlight

    isLoading.value = true
    error.value = null
    selectedUserId.value = userId
    notificationsInFlight = (async () => {
      try {
      const response = await apiService.getUserNotifications(userId, { page, limit })
      const result = response.data
      notifications.value = result?.notifications ?? []
      unreadCount.value = result?.unreadCount ?? 0
      if (result?.pagination) pagination.value = result.pagination
      notificationsCacheUserId = userId
      notificationsLoadedAt = Date.now()
      } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Erreur de récupération'
      } finally {
      isLoading.value = false
      notificationsInFlight = null
      }
    })()
    return notificationsInFlight
  }

  function invalidateNotifications(userId?: string) {
    if (!userId || notificationsCacheUserId === userId) {
      notificationsLoadedAt = 0
      notificationsCacheUserId = null
    }
  }

  // Background poll — only raises unreadCount, never lowers it
  // so the badge does not disappear while the panel is closed
  async function pollForNew(userId: string) {
    try {
      const response = await apiService.getUserNotifications(userId, { page: 1, limit: 20 })
      const count = response.data?.unreadCount ?? 0
      const notifs = response.data?.notifications ?? []
      if (count > unreadCount.value) {
        unreadCount.value = count
        notifications.value = notifs
      }
    } catch {}
  }

  async function createNotification(payload: CreateNotificationPayload) {
    isSending.value = true
    error.value = null
    try {
      const response = await apiService.createNotification(payload)
      if (response.success) {
        if (selectedUserId.value === payload.userId) {
          invalidateNotifications(payload.userId)
          await fetchUserNotifications(payload.userId, pagination.value.page, 20, { force: true })
        }
        return { success: true }
      }
      return { success: false, message: "Erreur lors de l'envoi" }
    } catch (err: any) {
      const message = err?.data?.message || err?.message || "Erreur lors de l'envoi"
      error.value = message
      return { success: false, message }
    } finally {
      isSending.value = false
    }
  }

  async function markAsRead(id: string) {
    try {
      await apiService.markNotificationRead(id)
      const n = notifications.value.find(n => n.id === id)
      if (n && !n.isRead) {
        n.isRead = true
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    } catch (err) {
      console.error(err)
    }
  }

  async function markAllAsRead(userId: string) {
    try {
      await apiService.markAllNotificationsRead(userId)
      notifications.value.forEach(n => { n.isRead = true })
      unreadCount.value = 0
    } catch (err) {
      console.error(err)
    }
  }

  async function deleteNotification(id: string) {
    try {
      await apiService.deleteNotification(id)
      const n = notifications.value.find(n => n.id === id)
      if (n && !n.isRead) unreadCount.value = Math.max(0, unreadCount.value - 1)
      notifications.value = notifications.value.filter(n => n.id !== id)
      pagination.value.total = Math.max(0, pagination.value.total - 1)
    } catch (err: any) {
      throw new Error(err?.data?.message || err?.message || 'Erreur de suppression')
    }
  }

  async function deleteAllNotifications(userId: string) {
    try {
      const response = await apiService.deleteUserNotifications(userId)
      notifications.value = []
      unreadCount.value = 0
      pagination.value = { page: 1, limit: pagination.value.limit, total: 0 }
      return {
        success: response.success,
        deleted: response.deleted,
      }
    } catch (err: any) {
      throw new Error(err?.data?.message || err?.message || 'Erreur de suppression')
    }
  }

  return {
    notifications,
    unreadCount,
    isLoading,
    isSending,
    error,
    pagination,
    selectedUserId,
    invalidateNotifications,
    fetchUserNotifications,
    pollForNew,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  }
})
