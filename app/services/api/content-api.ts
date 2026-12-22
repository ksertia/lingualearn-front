import type { ApiResponse, PaginatedResponse } from '~/types/learning'
import type {
  Content,
  ContentBlock,
  ContentListQuery,
  ContentCreateRequest,
  ContentUpdateRequest,
  BlockCreateRequest,
  BlockUpdateRequest,
} from '~/types/content'
import { CurriculumApi } from './curriculum-api'

export class ContentApi extends CurriculumApi {
  /* ===================== CONTENTS ===================== */

  async getContents(
    subThemeId?: string,
    params: ContentListQuery = { page: 1, limit: 20 },
  ): Promise<ApiResponse<Content[] | PaginatedResponse<Content>>> {
    return await this.api("/v1/contents", {
      query: {
        ...(subThemeId ? { subThemeId } : {}),
        page: params.page ?? 1,
        limit: Math.min(params.limit ?? 20, 20),
        ...(params.search ? { search: params.search } : {}),
        ...(params.languageId ? { languageId: params.languageId } : {}),
        ...(params.levelId ? { levelId: params.levelId } : {}),
        ...(params.formateurId ? { formateurId: params.formateurId } : {}),
        ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
        ...(params.dateFrom ? { dateFrom: params.dateFrom } : {}),
        ...(params.dateTo ? { dateTo: params.dateTo } : {}),
        ...(params.minEnrolled !== undefined ? { minEnrolled: params.minEnrolled } : {}),
        ...(params.maxEnrolled !== undefined ? { maxEnrolled: params.maxEnrolled } : {}),
        ...(params.sortBy ? { sortBy: params.sortBy } : {}),
        ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
      },
    });
  }

  async getContentsBySubTheme(subThemeId: string): Promise<ApiResponse<Content[]>> {
    return await this.api(`/v1/contents/sub-theme/${subThemeId}`);
  }

  async getContent(id: string): Promise<ApiResponse<Content>> {
    return await this.api(`/v1/contents/${id}`);
  }

  async createContent(data: ContentCreateRequest): Promise<ApiResponse<Content>> {
    return await this.api("/v1/contents", {
      method: "POST",
      body: data,
    });
  }

  async updateContent(id: string, data: ContentUpdateRequest): Promise<ApiResponse<Content>> {
    return await this.api(`/v1/contents/${id}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteContent(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/contents/${id}`, {
      method: "DELETE",
    });
  }

  async createContentBlock(contentId: string, data: BlockCreateRequest): Promise<ApiResponse<ContentBlock>> {
    return await this.api(`/v1/contents/${contentId}/blocks`, {
      method: "POST",
      body: data,
    });
  }

  async updateContentBlock(contentId: string, blockId: string, data: BlockUpdateRequest): Promise<ApiResponse<ContentBlock>> {
    return await this.api(`/v1/contents/${contentId}/blocks/${blockId}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteContentBlock(contentId: string, blockId: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/contents/${contentId}/blocks/${blockId}`, {
      method: "DELETE",
    });
  }

  async reorderContentBlocks(contentId: string, orderedIds: string[]): Promise<ApiResponse<void>> {
    return await this.api(`/v1/contents/${contentId}/blocks/reorder`, {
      method: "PATCH",
      body: { orderedIds },
    });
  }

}
