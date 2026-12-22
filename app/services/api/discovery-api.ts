import type {
  DiscoveryLanguage,
  DiscoveryLanguageQuery,
  DiscoveryLanguagePreview,
  DiscoveryDemoResponse,
  DiscoveryDemoAttemptResult,
  DiscoverSection,
  DiscoverContent,
  CreateDiscoverSectionRequest,
  UpdateDiscoverSectionRequest,
  CreateDiscoverContentRequest,
  UpdateDiscoverContentRequest,
} from '~/types/discovery'
import type { ApiResponse } from '~/types/api'
import { LearningApi } from './learning-api'

export class DiscoveryApi extends LearningApi {
  /* ===================== DISCOVER — NOUVEAUX API ===================== */

  async discoverLanguages(params: DiscoveryLanguageQuery = {}): Promise<ApiResponse<DiscoveryLanguage[]>> {
    return await this.discoverRequest("/v1/discover/languages", {
      query: params,
    });
  }

  async getDiscoverLanguagePreview(code: string): Promise<ApiResponse<DiscoveryLanguagePreview>> {
    return await this.discoverRequest(`/v1/discover/languages/${encodeURIComponent(code)}/preview`);
  }

  async getDiscoverLanguageDemo(code: string): Promise<ApiResponse<DiscoveryDemoResponse>> {
    return await this.discoverRequest(`/v1/discover/languages/${encodeURIComponent(code)}/demo`);
  }

  async tryDiscoverDemo(contentId: string, answer: string | unknown[]): Promise<ApiResponse<DiscoveryDemoAttemptResult>> {
    return await this.discoverRequest(`/v1/discover/demo/${encodeURIComponent(contentId)}/try`, {
      method: "POST",
      body: { answer },
    });
  }

  /* ===================== DISCOVER — SECTIONS ===================== */

  /** GET /v1/discover/sections */
  async getDiscoverSections(params: { page?: number; limit?: number } = {}): Promise<ApiResponse<DiscoverSection[]>> {
    return await this.discoverRequest("/v1/discover/sections", {
      query: params,
    });
  }

  /** POST /v1/discover/sections */
  async createDiscoverSection(payload: CreateDiscoverSectionRequest): Promise<ApiResponse<DiscoverSection>> {
    return await this.discoverRequest("/v1/discover/sections", {
      method: "POST",
      body: payload,
    });
  }

  /** PATCH /v1/discover/sections/:sectionId */
  async updateDiscoverSection(sectionId: string, payload: UpdateDiscoverSectionRequest): Promise<ApiResponse<DiscoverSection>> {
    return await this.discoverRequest(`/v1/discover/sections/${sectionId}`, {
      method: "PATCH",
      body: payload,
    });
  }

  /** DELETE /v1/discover/sections/:sectionId */
  async deleteDiscoverSection(sectionId: string): Promise<ApiResponse<void>> {
    return await this.discoverRequest(`/v1/discover/sections/${sectionId}`, {
      method: "DELETE",
    });
  }

  /* ===================== DISCOVER — CONTENTS ===================== */

  /** POST /v1/discover/sections/:sectionId/contents */
  async addDiscoverContent(sectionId: string, payload: CreateDiscoverContentRequest): Promise<ApiResponse<DiscoverContent>> {
    return await this.discoverRequest(`/v1/discover/sections/${sectionId}/contents`, {
      method: "POST",
      body: payload,
    });
  }

  /** PATCH /v1/discover/contents/:contentId */
  async updateDiscoverContent(contentId: string, payload: UpdateDiscoverContentRequest): Promise<ApiResponse<DiscoverContent>> {
    return await this.discoverRequest(`/v1/discover/contents/${contentId}`, {
      method: "PATCH",
      body: payload,
    });
  }

  /** DELETE /v1/discover/contents/:contentId */
  async deleteDiscoverContent(contentId: string): Promise<ApiResponse<void>> {
    return await this.discoverRequest(`/v1/discover/contents/${contentId}`, {
      method: "DELETE",
    });
  }

}
