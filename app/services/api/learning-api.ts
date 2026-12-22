import type {
  ApiResponse,
  StepQuiz,
  CreateStepQuizRequest,
  CreateCourseRequest,
  UpdateCourseRequest,
  LessonBlockCreateRequest,
  LessonBlockUpdateRequest,
  LessonBlockReorderRequest,
} from '~/types/learning'
import { ContentApi } from './content-api'

type UploadKind = 'image' | 'video' | 'audio' | 'pdf' | 'content'

export class LearningApi extends ContentApi {
  /* ===================== LEARNING PATHS ===================== */

  async getLearningPaths(moduleId?: string): Promise<ApiResponse<any[]>> {
    return await this.api("/v1/learning-paths", {
      query: moduleId ? { moduleId } : {},
    });
  }

  async createLearningPath(data: any): Promise<ApiResponse<any>> {
    return await this.api("/v1/learning-paths", {
      method: "POST",
      body: data,
    });
  }

  async updateLearningPath(
      id: string,
      data: any,
  ): Promise<ApiResponse<any>> {
    return await this.api(`/v1/learning-paths/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteLearningPath(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/learning-paths/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== STEPS ===================== */

  async getSteps(pathId: string): Promise<ApiResponse<any[]>> {
    return await this.api("/v1/steps", {
      query: {
        pathId,
        learningPathId: pathId,
      },
    });
  }

  async getStep(id: string): Promise<ApiResponse<any>> {
    return await this.api(`/v1/steps/${id}`);
  }

  async createStep(data: any): Promise<ApiResponse<any>> {
    return await this.api("/v1/steps", {
      method: "POST",
      body: data,
    });
  }

  async updateStep(id: string, data: any): Promise<ApiResponse<any>> {
    return await this.api(`/v1/steps/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteStep(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/steps/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== COURSES ===================== */

  async getCourses(stepId?: string): Promise<ApiResponse<any[]>> {
    return await this.api("/v1/courses", {
      query: stepId ? { stepId } : {},
    });
  }

  async getCourse(id: string): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/${id}`);
  }

  async getCoursesByStep(stepId: string): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/step/${stepId}/lessons`);
  }

  async getCoursesByUser(userId: string): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/user/${userId}`);
  }

  async createCourse(data: CreateCourseRequest): Promise<ApiResponse<any>> {
    return await this.api("/v1/courses", {
      method: "POST",
      body: data,
    });
  }

  async updateCourse(id: string, data: UpdateCourseRequest): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/${id}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteCourse(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/courses/${id}`, {
      method: "DELETE",
    });
  }

  async createCourseBlock(courseId: string, data: LessonBlockCreateRequest): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/${courseId}/blocks`, {
      method: "POST",
      body: data,
    });
  }

  async reorderCourseBlocks(courseId: string, data: LessonBlockReorderRequest): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/${courseId}/blocks/reorder`, {
      method: "POST",
      body: data,
    });
  }

  async updateCourseBlock(courseId: string, blockId: string, data: LessonBlockUpdateRequest): Promise<ApiResponse<any>> {
    return await this.api(`/v1/courses/${courseId}/blocks/${blockId}`, {
      method: "PATCH",
      body: data,
    });
  }

  async deleteCourseBlock(courseId: string, blockId: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/courses/${courseId}/blocks/${blockId}`, {
      method: "DELETE",
    });
  }

  /* ===================== EXERCISES ===================== */

  async getExercises(lessonId?: string): Promise<ApiResponse<any[]>> {
    return await this.api("/v1/exercises", {
      query: lessonId ? { lessonId } : {},
    });
  }

  async getExercise(id: string): Promise<ApiResponse<any>> {
    return await this.api(`/v1/exercises/${id}`);
  }

  async createExercise(data: any): Promise<ApiResponse<any>> {
    return await this.api("/v1/exercises", {
      method: "POST",
      body: data,
    });
  }

  async updateExercise(id: string, data: any): Promise<ApiResponse<any>> {
    return await this.api(`/v1/exercises/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteExercise(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/exercises/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== STEP QUIZZES ===================== */

  async getStepQuizzes(stepId?: string): Promise<ApiResponse<StepQuiz[]>> {
    if (!stepId) {
      return await this.api("/v1/step-quizzes");
    }

    try {
      return await this.api("/v1/step-quizzes", {
        query: { stepId },
      });
    } catch (err: any) {
      const status = err?.statusCode ?? err?.status;
      if (status === 404) {
        return await this.api(`/v1/step-quizzes/${stepId}`);
      }
      throw err;
    }
  }

  async getStepQuiz(id: string): Promise<ApiResponse<StepQuiz>> {
    return await this.api(`/v1/step-quizzes/${id}`);
  }

  async createStepQuiz(
      data: CreateStepQuizRequest,
  ): Promise<ApiResponse<StepQuiz>> {
    return await this.api("/v1/step-quizzes", {
      method: "POST",
      body: {
        ...data,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateStepQuiz(
      id: string,
      data: Partial<StepQuiz>,
  ): Promise<ApiResponse<StepQuiz>> {
    return await this.api(`/v1/step-quizzes/${id}`, {
      method: "PUT",
      body: data,
    });
  }

  async deleteStepQuiz(id: string): Promise<ApiResponse<void>> {
    return await this.api(`/v1/step-quizzes/${id}`, {
      method: "DELETE",
    });
  }

  /* ===================== UPLOADS ===================== */

  async uploadMedia(mediaType: UploadKind | null, file: File): Promise<any> {
    const formData = new FormData();

    let fieldName = "content";
    if (mediaType) {
      switch (mediaType) {
        case "image":  fieldName = "image";   break;
        case "video":  fieldName = "video";   break;
        case "audio":  fieldName = "audio";   break;
        case "pdf":    fieldName = "pdf";     break;
        default:       fieldName = "content"; break;
      }
    } else {
      if (file.type.startsWith("image/"))           fieldName = "image";
      else if (file.type.startsWith("video/"))      fieldName = "video";
      else if (file.type.startsWith("audio/"))      fieldName = "audio";
      else if (file.type.startsWith("pdf/"))        fieldName = "pdf";
    }

    formData.append(fieldName, file);

    let endpoint = "/v1/uploads/content";
    if (mediaType) {
      switch (mediaType) {
        case "image":  endpoint = "/v1/uploads/image";   break;
        case "video":  endpoint = "/v1/uploads/video";   break;
        case "audio":  endpoint = "/v1/uploads/audio";   break;
        case "pdf":    endpoint = "/v1/uploads/pdf";     break;
        default:       endpoint = "/v1/uploads/content"; break;
      }
    } else {
      if (file.type.startsWith("image/"))           endpoint = "/v1/uploads/image";
      else if (file.type.startsWith("video/"))      endpoint = "/v1/uploads/video";
      else if (file.type.startsWith("audio/"))      endpoint = "/v1/uploads/audio";
      else if (file.type.startsWith("pdf/"))        endpoint = "/v1/uploads/pdf";
    }

    try {
      return await this.api(endpoint, {
        method: "POST",
        body: formData,
      });
    } catch (error) {
      console.error("❌ Erreur upload média :", error);
      throw new Error("Échec de l'upload du fichier");
    }
  }

  /**
   * Upload un fichier média pour les sections discover.
   * Détecte automatiquement le type et utilise uploadMedia en interne.
   */
  async uploadDiscoverMedia(file: File): Promise<any> {
    return this.uploadMedia(null, file);
  }

}
