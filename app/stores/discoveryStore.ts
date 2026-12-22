import { defineStore } from "pinia";
import { ref } from "vue";
import { useApiService } from "~/services/api";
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
} from "~/types/discovery";

// ─── Store ────────────────────────────────────────────────────────────────────

export const useDiscoveryStore = defineStore("discovery", () => {
  const api = useApiService();

  // ── États apprenant ──────────────────────────────────────────────────────────
  const languages = ref<DiscoveryLanguage[]>([]);
  const selectedLanguageId = ref<string | null>(null);
  const selectedLanguageCode = ref<string | null>(null);

  const isLoadingLanguages = ref(false);
  const error = ref<string | null>(null);

  // ── États sections (nouveau modèle) ─────────────────────────────────────────
  const adminSections = ref<DiscoverSection[]>([]);
  const currentAdminSection = ref<DiscoverSection | null>(null);
  const isLoadingAdminSections = ref(false);
  const isCreatingAdminSection = ref(false);
  const isUpdatingAdminSection = ref(false);
  const isDeletingAdminSection = ref(false);

  const isAddingContent = ref(false);
  const isUpdatingContent = ref(false);
  const isDeletingContent = ref(false);

  const adminError = ref<string | null>(null);

  const isUploadingAdminMedia = ref(false);


  const fetchLanguages = async (payload: DiscoveryLanguageQuery = {}): Promise<DiscoveryLanguage[]> => {
    isLoadingLanguages.value = true;
    error.value = null;
    try {
      const response = await api.discoverLanguages(payload);
      languages.value = response.data ?? [];
      return languages.value;
    } catch {
      error.value = "Erreur lors du chargement des langues";
      languages.value = [];
      return [];
    } finally {
      isLoadingLanguages.value = false;
    }
  };

  const fetchLanguagePreview = async (code: string): Promise<DiscoveryLanguagePreview | null> => {
    try {
      const response = await api.getDiscoverLanguagePreview(code);
      return response.data ?? null
    } catch {
      error.value = "Erreur lors du chargement de l'aperçu";
      return null;
    }
  };

  const fetchLanguageDemo = async (code: string): Promise<DiscoveryDemoResponse | null> => {
    try {
      const response = await api.getDiscoverLanguageDemo(code);
      return response.data ?? null
    } catch {
      error.value = "Erreur lors du chargement de la démonstration";
      return null;
    }
  };

  const tryDemo = async (contentId: string, answer: string | unknown[]): Promise<DiscoveryDemoAttemptResult | null> => {
    try {
      const response = await api.tryDiscoverDemo(contentId, answer);
      return response.data ?? null
    } catch {
      error.value = "Erreur lors de la tentative de démonstration";
      return null;
    }
  };

  /**
   * Récupère toutes les sections avec leurs contenus
   * GET /api/v1/discover/sections
   */
  const fetchAdminSections = async (): Promise<DiscoverSection[]> => {
    isLoadingAdminSections.value = true;
    adminError.value = null;
    try {
      const response = await api.getDiscoverSections();
      adminSections.value = response.data ?? [];
      return adminSections.value;
    } catch {
      adminError.value = "Erreur lors du chargement des sections";
      adminSections.value = [];
      return [];
    } finally {
      isLoadingAdminSections.value = false;
    }
  };

  /**
   * Crée une nouvelle section
   * POST /api/v1/discover/sections
   */
  const createAdminSection = async (payload: CreateDiscoverSectionRequest): Promise<DiscoverSection | null> => {
    isCreatingAdminSection.value = true;
    adminError.value = null;
    try {
      const response = await api.createDiscoverSection(payload);
      const newSection = response.data;
      if (newSection) {
        if (!newSection.contents) newSection.contents = [];
        adminSections.value.push(newSection);
        currentAdminSection.value = newSection;
      }
      return newSection;
    } catch {
      adminError.value = "Erreur lors de la création de la section";
      return null;
    } finally {
      isCreatingAdminSection.value = false;
    }
  };

  /**
   * Met à jour une section existante
   */
  const updateAdminSection = async (sectionId: string, payload: UpdateDiscoverSectionRequest): Promise<DiscoverSection | null> => {
    isUpdatingAdminSection.value = true;
    adminError.value = null;
    try {
      const response = await api.updateDiscoverSection(sectionId, payload);
      const updated = response.data;
      if (updated) {
        const idx = adminSections.value.findIndex(s => s.id === sectionId);
        if (idx !== -1) {
          // Conserver les contents chargés localement
          updated.contents = updated.contents ?? adminSections.value[idx]?.contents ?? [];
          adminSections.value[idx] = updated;
        }
        if (currentAdminSection.value?.id === sectionId) {
          currentAdminSection.value = updated;
        }
      }
      return updated;
    } catch {
      adminError.value = "Erreur lors de la mise à jour de la section";
      return null;
    } finally {
      isUpdatingAdminSection.value = false;
    }
  };

  /**
   * Supprime une section
   */
  const deleteAdminSection = async (sectionId: string): Promise<boolean> => {
    isDeletingAdminSection.value = true;
    adminError.value = null;
    try {
      await api.deleteDiscoverSection(sectionId);
      adminSections.value = adminSections.value.filter(s => s.id !== sectionId);
      if (currentAdminSection.value?.id === sectionId) {
        currentAdminSection.value = null;
      }
      return true;
    } catch {
      adminError.value = "Erreur lors de la suppression de la section";
      return false;
    } finally {
      isDeletingAdminSection.value = false;
    }
  };

  // ── Actions contents ──────────────────────────────────────────────────────

  /**
   * Ajoute un contenu à une section
   * POST /api/v1/discover/sections/{sectionId}/contents
   */
  const addContentToSection = async (
      sectionId: string,
      payload: CreateDiscoverContentRequest
  ): Promise<DiscoverContent | null> => {
    isAddingContent.value = true;
    adminError.value = null;
    try {
      const response = await api.addDiscoverContent(sectionId, payload);
      const newContent = response.data;
      if (newContent) {
        const section = adminSections.value.find(s => s.id === sectionId);
        if (section) {
          if (!section.contents) section.contents = [];
          section.contents.push(newContent);
        }
      }
      return newContent;
    } catch {
      adminError.value = "Erreur lors de l'ajout du contenu";
      return null;
    } finally {
      isAddingContent.value = false;
    }
  };

  /**
   * Met à jour un contenu
   * PATCH /api/v1/discover/contents/{contentId}
   */
  const updateContent = async (
      contentId: string,
      payload: UpdateDiscoverContentRequest
  ): Promise<DiscoverContent | null> => {
    isUpdatingContent.value = true;
    adminError.value = null;
    try {
      const response = await api.updateDiscoverContent(contentId, payload);
      const updated = response.data;
      if (updated) {
        // Mettre à jour dans la section correspondante
        for (const section of adminSections.value) {
          if (!section.contents) continue;
          const idx = section.contents.findIndex(c => c.id === contentId);
          if (idx !== -1) {
            section.contents[idx] = updated;
            break;
          }
        }
      }
      return updated;
    } catch {
      adminError.value = "Erreur lors de la mise à jour du contenu";
      return null;
    } finally {
      isUpdatingContent.value = false;
    }
  };

  /**
   * Supprime un contenu d'une section
   */
  const deleteContent = async (sectionId: string, contentId: string): Promise<boolean> => {
    isDeletingContent.value = true;
    adminError.value = null;
    try {
      await api.deleteDiscoverContent(contentId);
      const section = adminSections.value.find(s => s.id === sectionId);
      if (section?.contents) {
        section.contents = section.contents.filter(c => c.id !== contentId);
      }
      return true;
    } catch {
      adminError.value = "Erreur lors de la suppression du contenu";
      return false;
    } finally {
      isDeletingContent.value = false;
    }
  };

  // ── Upload média ──────────────────────────────────────────────────────────

  const uploadAdminMedia = async (file: File): Promise<string | null> => {
    isUploadingAdminMedia.value = true;
    adminError.value = null;
    try {
      const response = await api.uploadDiscoverMedia(file);
      if (typeof response === 'string') return response
      const data = response.data
      if (typeof data === 'string') return data
      const url = data?.url ?? data?.mediaUrl ?? data?.path ?? response.url ?? response.mediaUrl ?? response.path
      return typeof url === 'string' ? url : null
    } catch {
      adminError.value = "Erreur lors de l'upload du média";
      return null;
    } finally {
      isUploadingAdminMedia.value = false;
    }
  };

  // ── Setters ───────────────────────────────────────────────────────────────

  const setCurrentAdminSection = (section: DiscoverSection | null) => {
    currentAdminSection.value = section;
  };

  return {
    // ── Apprenant ──
    languages,
    selectedLanguageId,
    selectedLanguageCode,
    isLoadingLanguages,
    error,
    fetchLanguages,
    fetchLanguagePreview,
    fetchLanguageDemo,
    tryDemo,

    // ── Sections (nouveau modèle) ──
    adminSections,
    currentAdminSection,
    isLoadingAdminSections,
    isCreatingAdminSection,
    isUpdatingAdminSection,
    isDeletingAdminSection,
    fetchAdminSections,
    createAdminSection,
    updateAdminSection,
    deleteAdminSection,
    setCurrentAdminSection,

    // ── Contents ──
    isAddingContent,
    isUpdatingContent,
    isDeletingContent,
    addContentToSection,
    updateContent,
    deleteContent,

    // ── Média ──
    isUploadingAdminMedia,
    uploadAdminMedia,

    // ── Erreur admin ──
    adminError,

  };
});
