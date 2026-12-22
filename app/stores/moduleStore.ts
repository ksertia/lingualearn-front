import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useApiService } from '~/services/api';
import type { module, moduleRequest } from '~/types/modules';

export const useModuleStore = defineStore('module', () => {
    const apiService = useApiService();
    const module = ref<module[]>([]);
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function fetchModule(levelId?: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.getModule(levelId);
            const data = response.data;
            if (data) {
                module.value = data;
            } else {
                error.value = response.message || 'Impossible de charger les modules';
            }
        } catch (err: any) {
            error.value = 'Erreur lors de la récupération des modules';
        } finally {
            isLoading.value = false;
        }
    }

    async function createModule(data: moduleRequest) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.createModule(data);
            const moduleData = response.data;
            if (moduleData) {
                module.value.push(moduleData);
                return true;
            } else {
                error.value = response.message || "Échec de la création du module";
                return false;
            }
        } catch (err: any) {
            error.value = err.data?.message || "Erreur lors de la création du module";
            return false;
        } finally {
            isLoading.value = false;
        }
    }

    async function updateModule(id: string, data: Partial<moduleRequest>) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.updateModule(id, data);
            const moduleData = response.data;
            if (moduleData) {
                const index = module.value.findIndex(m => m.id === id);
                if (index !== -1) {
                    module.value[index] = moduleData;
                }
                return true;
            } else {
                error.value = response.message || "Impossible de mettre à jour le module";
                return false;
            }
        } catch (err: any) {
            error.value = err.data?.message || "Erreur lors de la mise à jour du module";
            return false;
        } finally {
            isLoading.value = false;
        }
    }

    async function deleteModule(id: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.deleteModule(id);
            if (response.success !== false) {
                module.value = module.value.filter(m => m.id !== id);
                return true;
            } else {
                error.value = response.message || "Échec de la suppression du module";
                return false;
            }
        } catch (err: any) {
            error.value = err.data?.message || "Erreur lors de la suppression du module";
            return false;
        } finally {
            isLoading.value = false;
        }
    }

    return {
        module,
        isLoading,
        error,
        fetchModule,
        createModule,
        updateModule,
        deleteModule,
    };
});
