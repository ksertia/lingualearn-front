import type { LoginCredentials, AuthResponse, User } from '~/types/auth'
import type { CreateUserPayload, UpdateUserPayload, UserFilter } from '~/types/user'
import type { ApiResponse } from '~/types/learning'
import { ApiCore } from './core'

export class UsersApi extends ApiCore {
  /* ===================== AUTH ===================== */

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return await this.api("/v1/auth/login", {
      method: "POST",
      body: credentials,
    });
  }

  async getMe(): Promise<{ data: { user: User } }> {
    return await this.api("/v1/users/me");
  }

  async getFilterUsers(filters?: UserFilter): Promise<
      ApiResponse<{
        users: User[]
        pagination: {
          page: number
          limit: number
          total: number
        }
      }>
  > {
    const query = {
      ...(filters ?? {}),
      page: filters?.page && filters.page > 0 ? filters.page : 1,
      limit: Math.min(filters?.limit && filters.limit > 0 ? filters.limit : 20, 20),
    };
    return await this.api("/v1/users/profile-filters", {
      query,
    });
  }

  async createUser(
      payload: CreateUserPayload,
  ): Promise<ApiResponse<User>> {
    return await this.api("/v1/auth/register", {
      method: "POST",
      body: payload,
    });
  }

  /* ===================== USERS ===================== */

  async getUsers(params: { page?: number; limit?: number } = {}): Promise<
      ApiResponse<{
        users: User[]
        pagination: {
          page: number
          limit: number
          total: number
        }
      }>
  > {
    return await this.api("/v1/users", {
      query: { page: 1, limit: 20, ...params },
    });
  }

  async updateUser(
      id: string,
      data: UpdateUserPayload,
  ): Promise<ApiResponse<User>> {
    return await this.api(`/v1/users/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteUser(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/users/${id}`, {
      method: "DELETE",
    });
  }

  async getUserById(id: string): Promise<ApiResponse<User | { user: User }>> {
    return await this.api(`/v1/users/${id}`);
  }

}
