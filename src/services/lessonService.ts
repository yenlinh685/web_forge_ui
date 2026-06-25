import { ApiResponse } from '~/types/apiResponse.type'
import { ProgressModel } from '~/types/course.type'
import { LessonCoddingModel, LessonModel, VideoModel } from '~/types/lesson.type'
import axiosClient from '~/utils/axiosClient'

export interface LessonDetailResponse extends LessonModel {
    next_lesson_id: string | null
    prev_lesson_id: string | null
    video?: VideoModel
    progress?: ProgressModel
    coding?: LessonCoddingModel
}

export const getLessonDetail = async (lessonId: string): Promise<ApiResponse<LessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/${lessonId}`)

    return data
}
