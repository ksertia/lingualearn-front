import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useApiService } from '~/services/api';
import { isRecord } from '~/types/api'
import type { ApiResponse } from '~/types/api'
import type { StepQuiz, StepQuizzesResponseData, CreateStepQuizRequest } from '~/types/learning';

const unwrapResponse = <T>(response: ApiResponse<T> | T): T | undefined => {
  if (isRecord(response) && 'data' in response) return response.data as T | undefined
  return response as T
}

export const useQuizStore = defineStore('quiz', () => {
  const apiService = useApiService();

  const quizzes = ref<StepQuiz[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function fetchQuizzes(stepId?: string) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await apiService.getStepQuizzes(stepId);
      const data = unwrapResponse<StepQuizzesResponseData>(response);
      if (Array.isArray(data)) {
        quizzes.value = data;
      } else if (isRecord(data) && Array.isArray(data.quizzes)) {
        quizzes.value = data.quizzes as StepQuiz[];
      } else {
        quizzes.value = [];
        error.value = isRecord(response) && typeof response.message === 'string'
          ? response.message
          : 'Échec du chargement des quiz';
      }
    } catch (err: any) {
      const status = err?.statusCode ?? err?.status;
      if (status === 404) {
        quizzes.value = [];
        error.value = null;
      } else {
        error.value = 'Erreur lors de la récupération des quiz';
      }
    } finally {
      isLoading.value = false;
    }
  }

  async function createQuiz(data: CreateStepQuizRequest): Promise<StepQuiz | null> {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await apiService.createStepQuiz(data);
      const quizData = unwrapResponse<StepQuiz>(response);

      if (quizData && typeof quizData.id === 'string') {
        quizzes.value.push(quizData);
        return quizData;
      } else {
        error.value = isRecord(response) && typeof response.message === 'string'
          ? response.message
          : 'Echec de la création du quiz';
        return null;
      }
    } catch (err: any) {
      error.value = err.data?.message || 'Erreur lors de la création du quiz';
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function updateQuiz(id: string, data: Partial<StepQuiz>) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await apiService.updateStepQuiz(id, data);
      const quizData = unwrapResponse<StepQuiz>(response);

      if (quizData && typeof quizData.id === 'string') {
        const index = quizzes.value.findIndex(q => q.id === id);
        if (index !== -1) {
          quizzes.value[index] = quizData;
        }
        return true;
      } else {
        error.value = isRecord(response) && typeof response.message === 'string'
          ? response.message
          : 'Echec de la mise à jour du quiz';
        return false;
      }
    } catch (err: any) {
      error.value = err.data?.message || 'Erreur lors de la mise à jour du quiz';
      return false;
    } finally {
      isLoading.value = false;
    }
  }


  async function deleteQuiz(id: string) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await apiService.deleteStepQuiz(id);

      if (response.success !== false) {
        quizzes.value = quizzes.value.filter(q => q.id !== id);
        return true;
      } else {
        error.value = response.message || 'Echec de la suppression du quiz';
        return false;
      }
    } catch (err: any) {
      error.value = err.data?.message || 'Erreur lors de la suppression du quiz';
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  return {
    quizzes,
    isLoading,
    error,
    fetchQuizzes,
    createQuiz,
    updateQuiz,
    deleteQuiz
  };
});
