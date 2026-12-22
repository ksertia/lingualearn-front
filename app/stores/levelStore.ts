// import type { Language } from "~/types/language-level";
import { defineStore } from "pinia";
import { ref } from "vue";
import { useApiService } from "~/services/api";
import type { Level, CreateLevelPayload, UpdateLevelPayload, Language } from "~/types/language-level";

export const useLevelStore = defineStore("level", () => {
  const api = useApiService();

  // STATE
  const levels = ref<Level[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const LEVELS_CACHE_TTL_MS = 60_000;
  let allLevelsData: Level[] = [];
  let allLevelsFetchedAt = 0;
  let allLevelsLoaded = false;
  let allLevelsRequest: Promise<void> | null = null;
  const languageLevelsCache = new Map<string, { levels: Level[]; fetchedAt: number }>();
  const languageLevelsRequests = new Map<string, Promise<void>>();

  const invalidateLevelCaches = () => {
    allLevelsLoaded = false;
    allLevelsFetchedAt = 0;
    allLevelsData = [];
    languageLevelsCache.clear();
  };

  // ----------------------
  // ACTIONS
  // ----------------------

  /**
   * Charger tous les niveaux
   */
  const fetchLevels = (force = false): Promise<void> => {
    if (allLevelsRequest) return allLevelsRequest;
    if (!force && allLevelsLoaded && Date.now() - allLevelsFetchedAt < LEVELS_CACHE_TTL_MS) {
      levels.value = allLevelsData;
      error.value = null;
      return Promise.resolve();
    }

    const request = (async () => {
      loading.value = true;
      error.value = null;

      try {
        const res = await api.getLevels();
        const data: any = (res as any)?.data ?? res
        const normalizedLevels = Array.isArray(data)
          ? data
          : Array.isArray(data?.levels)
            ? data.levels
            : Array.isArray(data?.items)
              ? data.items
              : Array.isArray((res as any)?.levels)
                ? (res as any).levels
                : null

        if (normalizedLevels) {
          levels.value = normalizedLevels
          allLevelsData = normalizedLevels
          allLevelsLoaded = true;
          allLevelsFetchedAt = Date.now();
        } else {
          throw new Error((res as any)?.message || "Réponse API invalide");
        }
      } catch (e) {
        error.value = e instanceof Error ? e.message : "Erreur chargement niveaux";
      } finally {
        loading.value = false;
        allLevelsRequest = null;
      }
    })();

    allLevelsRequest = request;
    return request;
  };

  /**
   * Charger les niveaux pour une langue spécifique
   */
  const fetchLevelsByLanguage = (languageId: string, force = false): Promise<void> => {
    const pendingRequest = languageLevelsRequests.get(languageId);
    if (pendingRequest) return pendingRequest;

    const cached = languageLevelsCache.get(languageId);
    if (!force && cached && Date.now() - cached.fetchedAt < LEVELS_CACHE_TTL_MS) {
      levels.value = cached.levels;
      error.value = null;
      return Promise.resolve();
    }

    const request = (async () => {
      loading.value = true;
      error.value = null;

      try {
        const res = await api.getLevels(languageId);
        const data: any = (res as any)?.data ?? res
        const normalizedLevels = Array.isArray(data)
          ? data
          : Array.isArray(data?.levels)
            ? data.levels
            : Array.isArray(data?.items)
              ? data.items
              : Array.isArray((res as any)?.levels)
                ? (res as any).levels
                : null

        if (normalizedLevels) {
          levels.value = normalizedLevels;
          languageLevelsCache.set(languageId, {
            levels: normalizedLevels,
            fetchedAt: Date.now(),
          });
        } else {
          throw new Error((res as any)?.message || "Réponse API invalide");
        }
      } catch (e) {
        console.error('Store: fetchLevelsByLanguage error:', e);
        error.value = e instanceof Error ? e.message : "Erreur chargement niveaux";
      } finally {
        loading.value = false;
        languageLevelsRequests.delete(languageId);
      }
    })();

    languageLevelsRequests.set(languageId, request);
    return request;
  };

  /**
   * Créer un nouveau niveau pour une langue
   */
  const addLevel = async (payload: CreateLevelPayload) => {
    loading.value = true;
    error.value = null;

    try {
      // Vérifier index obligatoire
      if (payload.index === undefined || payload.index === null) payload.index = 0;

      const res: any = await api.createLevelForLanguage(payload.languageId, payload);

      let newLevel;
      if (res && res.id) {
        newLevel = res;
      } else if (res.success && res.data) {
        newLevel = res.data;
      } else {
        throw new Error(res.message || "Erreur inconnue");
      }

      levels.value.push(newLevel);
      invalidateLevelCaches();
      return newLevel;
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Erreur création niveau";
      throw e;
    } finally {
      loading.value = false;
    }
  };

  /**
   * Mettre à jour un niveau
   */
  const updateLevel = async (id: string, payload: UpdateLevelPayload) => {
    loading.value = true;
    error.value = null;

    try {
      // ⚡ transformer index undefined si nécessaire
      const payloadToSend = { ...payload };

      const res: any = await api.updateLevelForLanguage(id, payloadToSend);

      let updatedLevel;
      if (res && res.id) {
        updatedLevel = res;
      } else if (res.success && res.data) {
        updatedLevel = res.data;
      } else {
        throw new Error(res.message || "Erreur inconnue");
      }

      const index = levels.value.findIndex(l => l.id === id);
      if (index !== -1) levels.value[index] = { ...levels.value[index], ...updatedLevel };
      invalidateLevelCaches();

      return updatedLevel;
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Erreur mise à jour niveau";
      throw e;
    } finally {
      loading.value = false;
    }
  };

  /**
   * Supprimer un niveau
   */
  const deleteLevel = async (id: string, languageId: string) => {
    loading.value = true;
    error.value = null;

    try {
      // Correction: passer l'ID du niveau, pas le languageId
      const res: any = await api.deleteLevelForLanguage(id);

      // Accepter true, success:true, ou objet vide
      if (res === true || res?.success || (res && !res.error)) {
        levels.value = levels.value.filter(l => l.id !== id);
        invalidateLevelCaches();
      } else {
        throw new Error(res?.message || "Erreur suppression");
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Erreur suppression niveau";
      throw e;
    } finally {
      loading.value = false;
    }
  };

  /**
   * Récupérer tous les niveaux dans le store
   */
  const getLevelsForLanguage = (languageId: string) => {
    return levels.value.filter(lvl => lvl.languageId === languageId);
  };

  return {
    levels,
    loading,
    error,
    fetchLevels,
    fetchLevelsByLanguage,
    addLevel,
    updateLevel,
    deleteLevel,
    getLevelsForLanguage,
  };
})
