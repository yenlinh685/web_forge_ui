import { ApiResponse } from '~/types/apiResponse.type'
import { ProgressModel } from '~/types/course.type'
import { LessonModel, VideoModel } from '~/types/lesson.type'
import axiosClient from '~/utils/axiosClient'

export interface LessonDetailResponse extends LessonModel {
    video?: VideoModel
    progress?: ProgressModel
}

export const getLessonDetail = async (lessonId: string): Promise<ApiResponse<LessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/${lessonId}`)

    return data
}
