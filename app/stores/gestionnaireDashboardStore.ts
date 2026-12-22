import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useApiService } from "~/services/api";
import { useLanguageStore } from "./languageStore";
import { useLevelStore } from "./levelStore";
import type {
  GestionnaireDashboardData,
  LanguageContent,
} from "~/types/gestionnaire-dashboard";
import type { ApiResponse, PaginatedResponse } from '~/types/api'
import type { Content } from '~/types/content'
import type { Theme } from '~/types/theme'

// Valeurs de repli si un compteur serveur est indisponible.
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

const extractListTotal = <T>(response: ApiResponse<T[] | PaginatedResponse<T>>): number => {
  const metaTotal = response.meta?.total
  if (typeof metaTotal === 'number') return metaTotal
  const data = response.data
  if (Array.isArray(data)) return data.length
  return data?.total ?? data?.items.length ?? 0
}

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
        return languageStore.languages.filter((language) => language.isActive).length;
      }
      return stats.value?.languages?.active ?? 0;
    });

    async function fetchDashboardData() {
      isLoading.value = true;
      error.value = null;

      try {
        // Récupération des données des formateurs via getFilterUsers (accessible aux gestionnaires)
        let trainersTotal = 0;
        let trainersActive = 0;
        try {
          const totalResponse = await apiService.getFilterUsers({
            accountType: "teacher",
            page: 1,
            limit: 20,
          });
          const teachers = totalResponse.data?.users ?? []
          trainersTotal = totalResponse.data?.pagination.total ?? teachers.length
          trainersActive = teachers.filter((user) => user.isActive).length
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
          themesTotal = extractListTotal<Theme>(themesResponse);
          subThemesTotal = extractListTotal(subThemesResponse);
          contentsTotal = extractListTotal<Content>(contentsResponse);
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
        const activeLanguagesReal = languageStore.languages.filter((language) => language.isActive).length;
        const levelsByLanguage = new Map<string, (typeof levelStore.levels)[number][]>();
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
          await Promise.all(languageLevels.map(async (level) => {
            try {
              const response = await apiService.getThemesByLevel(level.id);
              themeCount += response.data?.length ?? 0;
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
