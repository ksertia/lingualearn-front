import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useApiService } from "~/services/api";
import { useLanguageStore } from "./languageStore";
import { useLevelStore } from "./levelStore";
import type {
  GestionnaireDashboardData,
  LanguageContent,
} from "~/types/gestionnaire-dashboard";

// Données de démonstration (à remplacer par de vraies données API)
const EMPTY_DATA: GestionnaireDashboardData = {
  trainers: { total: 0, active: 0 },
  languages: { total: 0, active: 0 },
  modules: { published: 0, disabled: 0, total: 0 },
  contents: { createdThisMonth: 0, total: 0 },
  reports: { pending: 0, resolved: 0 },
  charts: {
    publicationsLast30Days: [],
    contentsByLanguage: [],
  },
  formation: { themes: 0, subThemes: 0, contents: 0, levels: 0 },
};

const toTotal = (response?: any): number => {
  if (typeof response === "number") return Number.isFinite(response) ? response : 0;
  if (!response || typeof response !== "object") return 0;

  const candidates = [
    response.total,
    response.count,
    response.data?.total,
    response.data?.count,
    response.data?.data?.total,
    response.data?.data?.count,
  ];
  for (const candidate of candidates) {
    const parsed = Number(candidate);
    if (candidate !== undefined && candidate !== null && Number.isFinite(parsed)) return parsed;
  }

  if (typeof response.data === "number") return response.data;
  if (typeof response.data?.data === "number") return response.data.data;

  for (const value of Object.values(response.data && typeof response.data === "object" ? response.data : response)) {
    const parsed = Number(value);
    if (typeof value === "number" || (typeof value === "string" && value.trim() !== "" && Number.isFinite(parsed))) {
      return parsed;
    }
  }
  return 0;
};

const safeTotal = async (promise: Promise<any>) => {
  try {
    return toTotal(await promise);
  } catch (err) {
    console.warn("Compteur dashboard indisponible:", err);
    return 0;
  }
};

const extractListTotal = (response: any, keys: string[]): number => {
  const candidates = [
    response?.pagination?.total,
    response?.meta?.total,
    response?.data?.pagination?.total,
    response?.data?.meta?.total,
    response?.data?.total,
    response?.total,
  ];
  for (const candidate of candidates) {
    const parsed = Number(candidate);
    if (candidate !== undefined && candidate !== null && Number.isFinite(parsed)) return parsed;
  }

  const data = response?.data ?? response;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key].length;
  }
  if (Array.isArray(data)) return data.length;
  for (const key of keys) {
    if (Array.isArray(response?.[key])) return response[key].length;
  }
  return 0;
};

export const useGestionnaireDashboardStore = defineStore(
  "gestionnaireDashboard",
  () => {
    const apiService = useApiService();
    const languageStore = useLanguageStore();
    const levelStore = useLevelStore();

    const stats = ref<GestionnaireDashboardData | null>(null);
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    // Computed properties pour les indicateurs
    const trainersTotal = computed(() => stats.value?.trainers.total ?? 0);
    const coursesPublished = computed(
      () => stats.value?.modules.published ?? 0,
    );
    // const coursesDisabled = computed(() => stats.value?.modules.disabled ?? 0);
    // const contentsThisMonth = computed(
    //   () => stats.value?.contents.createdThisMonth ?? 0,
    // );
    const reportsPending = computed(() => stats.value?.reports.pending ?? 0);

    const publicationsLast30Days = computed(
      () => stats.value?.charts.publicationsLast30Days ?? [],
    );
    const contentsByLanguage = computed(
      () => stats.value?.charts.contentsByLanguage ?? [],
    );

    const totalThemes = computed(() => stats.value?.formation?.themes ?? 0);
    const totalSubThemes = computed(() => stats.value?.formation?.subThemes ?? 0);
    const totalContents = computed(() => stats.value?.formation?.contents ?? 0);
    const totalLevels = computed(() => stats.value?.formation?.levels ?? 0);
    const totalModules = computed(() => totalThemes.value);
    const totalParcours = computed(() => totalSubThemes.value);
    const totalEtapes = computed(() => totalContents.value);
    const contentsTotal = computed(() => totalThemes.value + totalSubThemes.value + totalContents.value);

    const totalLanguages = computed(() => {
      if (languageStore.languages.length > 0) {
        return languageStore.languages.length;
      }
      return stats.value?.languages?.total ?? 0;
    });

    // const disabledLanguages = computed(
    //   () => stats.value?.languages?.disabled ?? 0,
    // );
    const activeLanguages = computed(() => {
      if (languageStore.languages.length > 0) {
        return languageStore.languages.filter((l: any) => l.isActive).length;
      }
      return stats.value?.languages?.active ?? 0;
    });

    // Calcul des variations (demo)
    // const contentsVariation = computed(() => {
    //   // Variation simulée pour le demo
    //   return 12; // +12% ce mois
    // });

    const reportsVariation = computed(() => {
      // Variation simulée pour le demo
      return -5; // -5% de signalements en attente
    });

    async function fetchDashboardData() {
      isLoading.value = true;
      error.value = null;

      try {
        // Récupération des données des formateurs via getFilterUsers (accessible aux gestionnaires)
        let trainersTotal = 0;
        let trainersActive = 0;
        try {
          const totalResponse: any = await apiService.getFilterUsers({
            accountType: "teacher",
            page: 1,
            limit: 20,
          });
          trainersTotal =
            totalResponse?.data?.pagination?.total
            ?? totalResponse?.pagination?.total
            ?? totalResponse?.data?.users?.length
            ?? 0;
          const teachers =
            totalResponse?.data?.users
            ?? totalResponse?.users
            ?? [];
          trainersActive = Array.isArray(teachers)
            ? teachers.filter((user: any) => user.isActive).length
            : 0;
        } catch (err) {
          console.warn("Statistiques formateurs indisponibles:", err);
        }

        let levelsTotal = 0;
        let themesTotal = 0;
        let subThemesTotal = 0;
        let contentsTotal = 0;
        try {
          const [themesResponse, subThemesResponse, contentsResponse] =
            await Promise.all([
              apiService.getThemes(undefined, { page: 1, limit: 20 }),
              apiService.getSubThemes(undefined, { page: 1, limit: 20 }),
              apiService.getContents(undefined, { page: 1, limit: 20 }),
            ]);
          themesTotal = extractListTotal(themesResponse, ["themes", "items"]);
          subThemesTotal = extractListTotal(subThemesResponse, ["subThemes", "sub_themes", "items"]);
          contentsTotal = extractListTotal(contentsResponse, ["contents", "items"]);
        } catch (err) {
          console.warn("Compteurs formation indisponibles:", err);
        }

        try {
          await Promise.all([languageStore.fetchLanguages(), levelStore.fetchLevels()]);
          levelsTotal = levelStore.levels.length;
        } catch (err) {
          console.warn("Langues/niveaux indisponibles:", err);
        }

        const totalLanguagesReal = languageStore.languages.length;
        const activeLanguagesReal = languageStore.languages.filter(
          (l: any) => l.isActive,
        ).length;
        const levelsByLanguage = new Map<string, any[]>();
        for (const level of levelStore.levels) {
          const languageId = String(level.languageId ?? "");
          const levels = levelsByLanguage.get(languageId) ?? [];
          levels.push(level);
          levelsByLanguage.set(languageId, levels);
        }
        const contentsByLanguage: LanguageContent[] = [];
        for (const lang of languageStore.languages) {
          let themeCount = 0;
          const languageLevels = levelsByLanguage.get(String(lang.id)) ?? [];
          await Promise.all(languageLevels.map(async (level: any) => {
            try {
              const response: any = await apiService.getThemesByLevel(level.id);
              const data = response?.data ?? response;
              const themes = Array.isArray(data)
                ? data
                : Array.isArray(data?.themes)
                  ? data.themes
                  : Array.isArray(data?.items)
                    ? data.items
                    : [];
              themeCount += themes.length;
            } catch (err) {
              console.warn(`Thèmes indisponibles pour le niveau ${level.id}:`, err);
            }
          }));
          contentsByLanguage.push({
            languageId: lang.id,
            languageName: lang.name,
            courseCount: themeCount,
          });
        }

        stats.value = {
          trainers: {
            total: trainersTotal,
            active: trainersActive,
          },
          languages: {
            total: totalLanguagesReal,
            active: activeLanguagesReal,
          },
          modules: {
            published: themesTotal,
            disabled: 0,
            total: themesTotal,
          },
          contents: {
            createdThisMonth: contentsTotal,
            total: contentsTotal,
          },
          reports: {
            pending: 0,
            resolved: 0,
          },
          formation: {
            themes: themesTotal,
            subThemes: subThemesTotal,
            contents: contentsTotal,
            levels: levelsTotal,
          },

          charts: {
            publicationsLast30Days: [],
            contentsByLanguage,
          },
        };
      } catch (err: any) {
        console.warn("Erreur lors du chargement du dashboard:", err);
        error.value = err.message || "Erreur lors du chargement des données";
        if (!stats.value) stats.value = EMPTY_DATA;
      } finally {
        isLoading.value = false;
      }
    }

    // Fonction pour formater les nombres
    const formatNumber = (num: number) => {
      return new Intl.NumberFormat("fr-FR").format(num);
    };

    // Fonction pour calculer le pourcentage de cours désactivés
    // const disabledCoursesPercentage = computed(() => {
    //   if (!stats.value || stats.value.modules.total === 0) return 0;
    //   return Math.round(
    //     (stats.value.modules.disabled / stats.value.modules.total) * 100,
    //   );
    // });

    return {
      // State
      stats,
      isLoading,
      error,

      // Computed - Statistiques principales
      trainersTotal,
      coursesPublished,
      // coursesDisabled,
      // contentsThisMonth,
      reportsPending,

      // Computed - Données graphiques
      publicationsLast30Days,
      contentsByLanguage,

      // Computed - Variations
      // contentsVariation,
      reportsVariation,
      // disabledCoursesPercentage,

      totalParcours,
      totalEtapes,
      totalModules,
      totalThemes,
      totalSubThemes,
      totalContents,
      totalLevels,
      contentsTotal,

      totalLanguages,
      activeLanguages,

      // Actions
      fetchDashboardData,
      formatNumber,
    };
  },
);
