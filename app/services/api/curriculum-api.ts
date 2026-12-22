import type { CreateLanguagePayload, UpdateLanguagePayload, Language, CreateLevelPayload, Level, PaginatedResponse } from '~/types/language-level'
import type { ApiResponse, LearningPath, Step } from '~/types/learning'
import type { module, moduleRequest } from '~/types/modules'
import type { Theme, ThemeCreateRequest, ThemeUpdateRequest, SubTheme, SubThemeCreateRequest, SubThemeUpdateRequest } from '~/types/theme'
import { UsersApi } from './users-api'

export class CurriculumApi extends UsersApi {
  /* ===================== LANGUAGES ===================== */

  async getLanguages(): Promise<ApiResponse<Language[]>> {
    return await this.api("/v1/languages");
  }

  async getLanguage(id: string): Promise<ApiResponse<Language>> {
    return await this.api(`/v1/languages/${id}`);
  }

  async createLanguage(
      data: CreateLanguagePayload,
  ): Promise<ApiResponse<Language>> {
    return await this.api("/v1/languages", {
      method: "POST",
      body: {
        code: data.code,
        name: data.name,
        description: data.description,
        iconUrl: data.iconUrl ?? null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateLanguage(
      id: string,
      data: UpdateLanguagePayload,
  ): Promise<ApiResponse<Language>> {
    return await this.api(`/v1/languages/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteLanguage(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/languages/${id}`, {
      method: "DELETE",
    });
  }

  /* ==== ACTIVATE / DEACTIVATE LANGUAGE ==== */

  async activateLanguage(id: string): Promise<ApiResponse<Language>> {
    return await this.api(`/v1/languages/${id}/activate`, {
      method: "PATCH",
    });
  }

  async deactivateLanguage(id: string): Promise<ApiResponse<Language>> {
    return await this.api(`/v1/languages/${id}/deactivate`, {
      method: "PATCH",
    });
  }

  /* ===================== LEVELS ===================== */

  async getLevels(languageId?: string): Promise<ApiResponse<Level[]>> {
    return await this.api("/v1/levels", {
      query: languageId ? { languageId } : {},
    });
  }

  async getLevel(id: string): Promise<ApiResponse<Level>> {
    return await this.api(`/v1/levels/${id}`);
  }

  async createLevelForLanguage(
      languageId: string,
      data: CreateLevelPayload,
  ): Promise<ApiResponse<Level>> {
    return await this.api("/v1/levels", {
      method: "POST",
      body: {
        ...data,
        languageId,
        isActive: data.isActive ?? true,
      },
    });
  }

  async getLevelsByLanguage(
      languageId: string,
  ): Promise<ApiResponse<Level[]>> {
    return await this.api("/v1/levels", {
      query: { languageId },
    });
  }

  async updateLevelForLanguage(
      levelId: string,
      data: Partial<CreateLevelPayload>,
  ): Promise<ApiResponse<Level>> {
    return await this.api(`/v1/levels/${levelId}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteLevelForLanguage(
      levelId: string,
  ): Promise<ApiResponse<void>> {
    return await this.api(`/v1/levels/${levelId}`, {
      method: "DELETE",
    });
  }

  /* ==== ACTIVATE / DEACTIVATE LEVEL ==== */

  async activateLevel(id: string): Promise<ApiResponse<Level>> {
    return await this.api(`/v1/levels/${id}/activate`, {
      method: "PATCH",
    });
  }

  async deactivateLevel(id: string): Promise<ApiResponse<Level>> {
    return await this.api(`/v1/levels/${id}/deactivate`, {
      method: "PATCH",
    });
  }

  /* ===================== MODULES ===================== */

  async getModulesByLevel(languageId: string, levelId: string): Promise<ApiResponse<module[]>> {
    return await this.api(`/v1/languages/${languageId}/levels/${levelId}/modules`);
  }

  async getLearningPathsByModule(
    languageId: string,
    levelId: string,
    moduleId: string,
  ): Promise<ApiResponse<LearningPath[]>> {
    return await this.api(
      `/v1/languages/${languageId}/levels/${levelId}/modules/${moduleId}/paths`,
    );
  }

  async getStepsByPath(
    languageId: string,
    levelId: string,
    moduleId: string,
    pathId: string,
  ): Promise<ApiResponse<Step[]>> {
    return await this.api(
      `/v1/languages/${languageId}/levels/${levelId}/modules/${moduleId}/paths/${pathId}/steps`,
    );
  }

  async getModule(levelId?: string): Promise<ApiResponse<module[]>> {
    return await this.api("/v1/modules", {
      query: levelId ? { levelId } : {},
    });
  }

  async createModule(data: moduleRequest): Promise<ApiResponse<module>> {
    return await this.api("/v1/modules", {
      method: "POST",
      body: data,
    });
  }

  async updateModule(
      id: string,
      data: Partial<moduleRequest>,
  ): Promise<ApiResponse<module>> {
    return await this.api(`/v1/modules/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteModule(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/modules/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== THEMES ===================== */

  async getThemes(
    levelId?: string,
    params: { page?: number; limit?: number } = { page: 1, limit: 20 },
  ): Promise<ApiResponse<Theme[] | PaginatedResponse<Theme>>> {
    return await this.api("/v1/themes", {
      query: {
        ...(levelId ? { levelId } : {}),
        page: params.page ?? 1,
        limit: Math.min(params.limit ?? 20, 20),
      },
    });
  }

  async getThemesByLevel(levelId: string, userId?: string): Promise<ApiResponse<Theme[]>> {
    return await this.api(`/v1/themes/level/${levelId}`, {
      query: userId ? { userId } : {},
    });
  }

  async getTheme(id: string): Promise<ApiResponse<Theme>> {
    return await this.api(`/v1/themes/${id}`);
  }

  async createTheme(data: ThemeCreateRequest): Promise<ApiResponse<Theme>> {
    return await this.api("/v1/themes", {
      method: "POST",
      body: data,
    });
  }

  async updateTheme(id: string, data: ThemeUpdateRequest): Promise<ApiResponse<Theme>> {
    return await this.api(`/v1/themes/${id}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteTheme(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/themes/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== SUB-THEMES ===================== */

  async getSubThemes(
    themeId?: string,
    params: { page?: number; limit?: number } = { page: 1, limit: 20 },
  ): Promise<ApiResponse<SubTheme[] | PaginatedResponse<SubTheme>>> {
    return await this.api("/v1/sub-themes", {
      query: {
        ...(themeId ? { themeId } : {}),
        page: params.page ?? 1,
        limit: Math.min(params.limit ?? 20, 20),
      },
    });
  }

  async getSubThemesByTheme(themeId: string, userId?: string): Promise<ApiResponse<SubTheme[]>> {
    return await this.api(`/v1/sub-themes/theme/${themeId}`, {
      query: userId ? { userId } : {},
    });
  }

  async getSubTheme(id: string): Promise<ApiResponse<SubTheme>> {
    return await this.api(`/v1/sub-themes/${id}`);
  }

  async createSubTheme(data: SubThemeCreateRequest): Promise<ApiResponse<SubTheme>> {
    return await this.api("/v1/sub-themes", {
      method: "POST",
      body: data,
    });
  }

  async updateSubTheme(id: string, data: SubThemeUpdateRequest): Promise<ApiResponse<SubTheme>> {
    return await this.api(`/v1/sub-themes/${id}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteSubTheme(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/sub-themes/${id}`, {
      method: "DELETE",
    });
  }

}
