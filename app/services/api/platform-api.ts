import type { StatTotalResponse, UsersTotalParams } from '~/types/dashboard'
import type { ProgressionResponse, CompleteProgressionResponse, ProgressionStatsResponse } from '~/types/progression'
import type { Notification, NotificationsListResponse, CreateNotificationPayload } from '~/types/notification'
import type { Message, Conversation, MessagesListResponse, SendMessagePayload } from '~/types/message'
import type { ApiResponse } from '~/types/api'
import type { CreatePlanPayload, SubscriptionPlanApi, SubscriptionPlansResponse, UpdatePlanPayload } from '~/types/settings'
import { DiscoveryApi } from './discovery-api'

export class PlatformApi extends DiscoveryApi {
  /* ===================== DASHBOARD ===================== */

  async getDashboardData(
    params?: UsersTotalParams,
  ): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/users/total", {
      query: params,
    });
  }

  async getAllLearningPathsDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/learning-paths/total");
  }

  async getAllStepsDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/steps/total");
  }

  async getAllLessonDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/lessons/total");
  }

  async getAllQuizzesDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/quizzes/total");
  }

  async getAllLevelsDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/levels/total");
  }

  async getThemesTotalDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/themes/total");
  }

  async getSubThemesTotalDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/sub-themes/total");
  }

  async getContentsTotalDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/contents/total");
  }

  async getEvaluationsTotalDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/evaluations/total");
  }

  async getAllUsersDashboard(): Promise<StatTotalResponse> {
    return await this.api("/v1/admin/stats/users/total");
  }

  /* ===================== PROGRESSION ===================== */

  async getProgression(
      userId: string,
      languageId: string,
  ): Promise<ProgressionResponse> {
    return await this.api(
        `/v1/progression/user/${userId}/language/${languageId}`,
    );
  }

  async getCompleteProgression(
      userId: string,
      languageId: string,
  ): Promise<CompleteProgressionResponse> {
    return await this.api(
        `/v1/progression/complete/${userId}/${languageId}`,
    );
  }

  async getProgressionStats(
      userId: string,
      languageId: string,
  ): Promise<ProgressionStatsResponse> {
    return await this.api(
        `/v1/progression/stats/${userId}/${languageId}`,
    );
  }

  /* ===================== SUBSCRIPTION PLANS ===================== */

  async getSubscriptionPlans(): Promise<SubscriptionPlansResponse | SubscriptionPlanApi[]> {
    return await this.api("/v1/subscription-plans");
  }

  async getSubscriptionPlan(id: string): Promise<ApiResponse<SubscriptionPlanApi>> {
    return await this.api(`/v1/subscription-plans/${id}`);
  }

  async createSubscriptionPlan(data: CreatePlanPayload): Promise<ApiResponse<SubscriptionPlanApi>> {
    return await this.api("/v1/subscription-plans", {
      method: "POST",
      body: data,
    });
  }

  async updateSubscriptionPlan(id: string, data: UpdatePlanPayload): Promise<ApiResponse<SubscriptionPlanApi>> {
    return await this.api(`/v1/subscription-plans/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteSubscriptionPlan(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/subscription-plans/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== NOTIFICATIONS ===================== */

  async createNotification(payload: CreateNotificationPayload): Promise<{ success: boolean; data?: Notification }> {
    const body: Record<string, unknown> = {
      userId: payload.userId,
      title: payload.title,
      message: payload.message,
      notificationType: payload.notificationType ?? "info",
    };
    if (payload.actionUrl) body.actionUrl = payload.actionUrl;
    return await this.api("/v1/notifications", {
      method: "POST",
      body,
    });
  }

  async getUserNotifications(userId: string, params?: { page?: number; limit?: number }): Promise<{ success: boolean; data?: NotificationsListResponse }> {
    return await this.api(`/v1/notifications/user/${userId}`, {
      query: params,
    });
  }

  async markAllNotificationsRead(userId: string): Promise<{ success: boolean }> {
    return await this.api(`/v1/notifications/user/${userId}/read-all`, {
      method: "PUT",
    });
  }

  async markNotificationRead(id: string): Promise<{ success: boolean }> {
    return await this.api(`/v1/notifications/${id}/read`, {
      method: "PUT",
    });
  }

  async deleteNotification(id: string): Promise<{ success: boolean }> {
    return await this.api(`/v1/notifications/${id}`, {
      method: "DELETE",
    });
  }

  async deleteUserNotifications(userId: string): Promise<{ success: boolean; deleted?: number }> {
    return await this.api(`/v1/notifications/user/${userId}`, {
      method: "DELETE",
    });
  }

  /* ===================== MESSAGES ===================== */

  async sendMessage(payload: SendMessagePayload): Promise<{ success: boolean; data?: Message }> {
    const body: Record<string, unknown> = {
      senderId: payload.senderId,
      recipientId: payload.recipientId,
      content: payload.content,
      type: payload.type ?? "text",
    };
    if (payload.metadata) body.metadata = payload.metadata;
    return await this.api("/v1/messages-ws", { method: "POST", body });
  }

  async getConversations(): Promise<{ success: boolean; data?: Conversation[] }> {
    return await this.api("/v1/messages-ws/conversations");
  }

  async getMessagesUnreadCount(): Promise<{ unreadCount: number }> {
    return await this.api("/v1/messages-ws/unread-count");
  }

  async getConversationMessages(
    userA: string,
    userB: string,
    page = 1,
    limit = 30,
  ): Promise<{ success: boolean; data?: MessagesListResponse }> {
    return await this.api("/v1/messages-ws/conversation", {
      query: { userA, userB, page, limit },
    });
  }

  async markMessagesRead(senderId: string): Promise<{ success: boolean }> {
    return await this.api("/v1/messages-ws/read", {
      method: "PUT",
      body: { senderId },
    });
  }

  async deleteMessage(id: string): Promise<{ success: boolean }> {
    return await this.api(`/v1/messages-ws/${id}`, {
      method: "DELETE",
    });
  }

  /* ===== APP SETTINGS ===== */

  async getAdminSettings(): Promise<ApiResponse<Record<string, string | number | boolean | null>>> {
    return await this.api('/v1/admin/settings')
  }

  async getAdminSetting(key: string): Promise<ApiResponse<{ value: string | number | boolean | null }>> {
    return await this.api(`/v1/admin/settings/${key}`)
  }

  async updateAdminSetting(key: string, value: string): Promise<ApiResponse<{ value: string | number | boolean | null }>> {
    return await this.api(`/v1/admin/settings/${key}`, {
      method: 'PATCH',
      body: { value },
    })
  }

  async updateUserTrial(userId: string, expiresAt: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/admin/users/${userId}/trial`, {
      method: 'PATCH',
      body: { expiresAt },
    })
  }}
