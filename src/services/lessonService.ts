import { ApiResponse } from '~/types/apiResponse.type'
import { ProgressModel } from '~/types/course.type'
import {
    LessonCoddingModel,
    LessonModel,
    LessonQuestionModel,
    UserCodingFileModel,
    VideoModel,
} from '~/types/lesson.type'
import axiosClient from '~/utils/axiosClient'

export interface LessonDetailResponse extends LessonModel {
    next_lesson_id: string | null
    prev_lesson_id: string | null
    video?: VideoModel
    progress?: ProgressModel
    coding?: LessonCoddingModel
    document?: string
    answers?: LessonQuestionModel[]
}

export interface AdminLessonDetailResponse extends LessonModel {
    video?: VideoModel | null
    coding?: LessonCoddingModel | null
    answers?: LessonQuestionModel[] | null
}

export interface VideoLessonDetailPayload {
    video_path?: string
    video_provider: 'YOUTUBE' | 'UPLOAD'
    duration: number
    upload_id?: string | null
    video_upload_id?: string | null
    thumbnail_url?: string | null
}

export interface YoutubeMetadataResponse {
    video_id: string
    title: string
    duration: number | null
    thumbnail_url: string
    source: 'youtube_api' | 'oembed'
    duration_available: boolean
    warning?: string
}

export interface CodingLessonDetailPayload {
    hints?: string | null
    files: {
        file_name: string
        code?: string
        read_only?: boolean
    }[]
    test_cases?: {
        name?: string | null
        assertion: string
    }[]
}

export interface QuestionLessonDetailPayload {
    options: {
        option: string
        is_correct: boolean
        explanation?: string | null
    }[]
}

export type AdminLessonMutationPayload =
    | {
          type: 'VIDEO'
          title: string
          content: string
          detail: VideoLessonDetailPayload
      }
    | {
          type: 'CODING'
          title: string
          content: string
          detail: CodingLessonDetailPayload
      }
    | {
          type: 'QUESTION'
          title: string
          content: string
          detail: QuestionLessonDetailPayload
      }
    | {
          type: 'DOCUMENT'
          title: string
          content: string
      }

export const getLessonDetail = async (lessonId: string): Promise<ApiResponse<LessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/${lessonId}`)

    return data
}

export const getAdminLessonDetail = async (lessonId: string): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/admin/${lessonId}`)

    return data
}

export const getYoutubeMetadata = async (url: string): Promise<ApiResponse<YoutubeMetadataResponse>> => {
    const { data } = await axiosClient.get('/lessons/admin/youtube-metadata', {
        params: { url },
    })

    return data
}

export const createLesson = async ({
    courseId,
    chapterId,
    payload,
}: {
    courseId: string
    chapterId: string
    payload: AdminLessonMutationPayload
}): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.post('/lessons', payload, {
        params: {
            course_id: courseId,
            chapter_id: chapterId,
        },
    })

    return data
}

export const updateLesson = async ({
    lessonId,
    payload,
}: {
    lessonId: string
    payload: AdminLessonMutationPayload
}): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.patch(`/lessons/${lessonId}`, payload)

    return data
}

export const deleteLesson = async (lessonId: string): Promise<ApiResponse<{ id: string }>> => {
    const { data } = await axiosClient.delete(`/lessons/${lessonId}`)

    return data
}

export const reorderLessons = async ({
    courseId,
    chapterId,
    orderedIds,
}: {
    courseId: string
    chapterId: string
    orderedIds: string[]
}): Promise<ApiResponse<{ course_id: string; chapter_id: string; ordered_ids: string[] }>> => {
    const { data } = await axiosClient.patch(`/courses/${courseId}/chapters/${chapterId}/lessons/reorder`, {
        ordered_ids: orderedIds,
    })

    return data
}

export const saveUserCode = async ({
    lessonId,
    files,
}: {
    lessonId: string
    files: {
        file_name: string
        code: string
    }[]
}) => {
    const { data } = await axiosClient.patch<ApiResponse<UserCodingFileModel[]>>(`/lessons/${lessonId}/code/save`, {
        files,
    })

    return data
}

export const passLesson = async (lessonId: string) => {
    const { data } = await axiosClient.post(`/lessons/${lessonId}/pass`)

    return data
}
