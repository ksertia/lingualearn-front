import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useApiService } from '~/services/api';
import type {
    Course,
    CreateCourseRequest,
    UpdateCourseRequest,
    LessonBlockCreateRequest,
    LessonBlockUpdateRequest,
    LessonBlockReorderRequest,
} from '~/types/learning';

export const useCourseStore = defineStore('course', () => {
    const apiService = useApiService();
    const courses = ref<Course[]>([]);
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    async function fetchCourses(stepId?: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.getCourses(stepId);
            if (response.data) {
                courses.value = response.data;
            } else {
                courses.value = [];
                error.value = response.message || 'Échec du chargement des cours';
            }
        } catch (err: any) {
            error.value = 'Erreur lors de la récupération des cours';
            console.error('fetchCourses error:', err);
        } finally {
            isLoading.value = false;
        }
    }
    async function createCourse(data: CreateCourseRequest): Promise<Course> {
    isLoading.value = true;
    error.value = null;

    try {
        const response = await apiService.createCourse(data);
        const courseData = response.data;

        if (!courseData) {
            throw new Error(response.message || 'Échec de la création');
        }

        courses.value.push(courseData);
        return courseData;

    } catch (err: any) {
        error.value = err.message || 'Erreur création';
        throw err;
    } finally {
        isLoading.value = false;
    }
}

    async function fetchCourseById(id: string): Promise<Course | null> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.getCourse(id);
            const courseData = response.data;
            if (courseData) {
                const existingIndex = courses.value.findIndex(c => c.id === id);
                if (existingIndex !== -1) {
                    courses.value[existingIndex] = courseData;
                } else {
                    courses.value.push(courseData);
                }
                return courseData;
            }
            return null;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la récupération du cours';
            return null;
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchCoursesByStep(stepId: string): Promise<Course[]> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.getCoursesByStep(stepId);
            courses.value = response.data ?? [];
            return courses.value;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la récupération des leçons de l\'étape';
            return [];
        } finally {
            isLoading.value = false;
        }
    }

    async function fetchCoursesByUser(userId: string): Promise<Course[]> {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.getCoursesByUser(userId);
            courses.value = response.data ?? [];
            return courses.value;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la récupération des leçons utilisateur';
            return [];
        } finally {
            isLoading.value = false;
        }
    }

    async function updateCourse(id: string, data: UpdateCourseRequest) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.updateCourse(id, data);
            const courseData = response.data;
            if (courseData) {
                const index = courses.value.findIndex(c => c.id === id);
                if (index !== -1) {
                    courses.value[index] = courseData;
                }
                return true;
            } else {
                error.value = response.message || 'Échec de la mise à jour du cours';
                return false;
            }
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la mise à jour du cours';
            return false;
        } finally {
            isLoading.value = false;
        }
    }

    async function deleteCourse(id: string) {
        isLoading.value = true;
        error.value = null;
        try {
            const response = await apiService.deleteCourse(id);
            if (response.success !== false) {
                courses.value = courses.value.filter(c => c.id !== id);
                return true;
            } else {
                error.value = response.message || 'Échec de la suppression du cours';
                return false;
            }
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la suppression du cours';
            return false;
        } finally {
            isLoading.value = false;
        }
    }

    async function createBlock(courseId: string, data: LessonBlockCreateRequest) {
        try {
            const response = await apiService.createCourseBlock(courseId, data);
            const blockData = response.data;
            if (!blockData) throw new Error(response.message || "Échec de l'ajout du bloc");
            const course = courses.value.find((item) => item.id === courseId);
            if (course) {
                course.blocks = [...(course.blocks ?? []), blockData];
            }
            return blockData;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de l\'ajout du bloc';
            throw err;
        }
    }

    async function reorderBlocks(courseId: string, orderedIds: string[]) {
        try {
            const payload: LessonBlockReorderRequest = { orderedIds };
            const response = await apiService.reorderCourseBlocks(courseId, payload);
            return response;
        } catch (err: any) {
            // L'endpoint reorder peut ne pas exister sur le backend
            // On log l'erreur mais on ne la relève pas pour éviter de bloquer la sauvegarde
            console.warn('Endpoint reorder non disponible, les blocs ont été ordonnés localement:', err?.message);
            return null;
        }
    }

    async function updateBlock(courseId: string, blockId: string, data: LessonBlockUpdateRequest) {
        try {
            const response = await apiService.updateCourseBlock(courseId, blockId, data);
            const blockData = response.data;
            if (!blockData) throw new Error(response.message || 'Échec de la mise à jour du bloc');
            const course = courses.value.find((item) => item.id === courseId);
            if (course?.blocks) {
                course.blocks = course.blocks.map((block) => block.id === blockId ? { ...block, ...blockData } : block);
            }
            return blockData;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la mise à jour du bloc';
            throw err;
        }
    }

    async function deleteBlock(courseId: string, blockId: string) {
        try {
            const response = await apiService.deleteCourseBlock(courseId, blockId);
            const course = courses.value.find((item) => item.id === courseId);
            if (course?.blocks) {
                course.blocks = course.blocks.filter((block) => block.id !== blockId);
            }
            return response;
        } catch (err: any) {
            error.value = err.data?.message || 'Erreur lors de la suppression du bloc';
            throw err;
        }
    }

    return {
        courses,
        isLoading,
        error,
        fetchCourses,
        fetchCourseById,
        fetchCoursesByStep,
        fetchCoursesByUser,
        createCourse,
        updateCourse,
        deleteCourse,
        createBlock,
        reorderBlocks,
        updateBlock,
        deleteBlock
    };
});
