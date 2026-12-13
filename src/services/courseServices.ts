import { ResponsePagination } from '~/types/apiResponse.type'
import {
    ChapterModel,
    CourseLevel,
    CourseModel,
    CourseStatus,
    CourseTagModel,
    ProgressModel,
} from '~/types/course.type'
import { CourseCategoryModel } from '~/types/courseCategory.type'
import { LessonCoddingModel, LessonQuestionModel, VideoModel } from '~/types/lesson.type'
import axiosClient from '~/utils/axiosClient'

export interface GetCoursesParams {
    page: number
    perPage: number
    category_id?: string
    level?: string
    trending?: boolean
    tag_id?: string
    q?: string
}

export interface GetAdminCoursesParams {
    page: number
    perPage: number
    category_id?: string
    level?: CourseLevel
    status?: CourseStatus
    tag_id?: string
    q?: string
}

export interface AdminCourseListItem extends CourseModel {
    category?: CourseCategoryModel | null
    chapters_count?: number
}

export interface CreateCoursePayload {
    title: string
    slug: string
    description: string
    category_id: string
    tag_id: string
    level: CourseLevel
    status?: CourseStatus
    upload_id: string
    detail?: string | null
}

export type UpdateCoursePayload = Partial<CreateCoursePayload> & {
    sort_order?: number
}

export const getCourses = async ({
    page,
    perPage,
    category_id,
    level,
    trending,
    tag_id,
    q,
}: GetCoursesParams): Promise<ResponsePagination<(CourseModel & { category: CourseCategoryModel })[]>> => {
    const response = await axiosClient.get('/courses', {
        params: {
            page,
            per_page: perPage,
            category_id,
            level,
            trending,
            tag_id,
            q,
        },
    })

    return response.data
}

import { ApiResponse } from '~/types/apiResponse.type'
import { LessonModel } from '~/types/lesson.type'
import { UserModel } from '~/types/user.type'

export const getCategories = async (): Promise<ApiResponse<CourseCategoryModel[]>> => {
    const response = await axiosClient.get('/courses/categories')
    return response.data
}

export const getAllTags = async (): Promise<ApiResponse<CourseTagModel[]>> => {
    const response = await axiosClient.get('/courses/tags')
    return response.data
}

export interface CourseDetailResponse extends CourseModel {
    chapters: (ChapterModel & {
        lessons: (LessonModel & {
            progress?: ProgressModel
            video?: {
                duration: number
            }
        })[]
    })[]
    creator?: UserModel
}

export const getCourseBySlug = async (slug: string): Promise<ApiResponse<CourseDetailResponse>> => {
    const response = await axiosClient.get(`/courses/${slug}`)
    return response.data
}

export const registerCourse = async ({ courseId }: { courseId: string }): Promise<ApiResponse<CourseModel>> => {
    const response = await axiosClient.post(`/courses/${courseId}/register`)

    return response.data
}

export const getAdminCourses = async ({
    page,
    perPage,
    category_id,
    level,
    status,
    tag_id,
    q,
}: GetAdminCoursesParams): Promise<ResponsePagination<AdminCourseListItem[]>> => {
    const response = await axiosClient.get('/courses/admin', {
        params: {
            page,
            per_page: perPage,
            category_id,
            level,
            status,
            tag_id,
            q,
        },
    })

    return response.data
}

export const createCourse = async (payload: CreateCoursePayload): Promise<ApiResponse<CourseModel>> => {
    const response = await axiosClient.post('/courses', payload)
    return response.data
}

export const updateCourse = async ({
    courseId,
    data,
}: {
    courseId: string
    data: UpdateCoursePayload
}): Promise<ApiResponse<AdminCourseListItem>> => {
    const response = await axiosClient.patch(`/courses/${courseId}`, data)
    return response.data
}

export const deleteCourse = async (courseId: string): Promise<ApiResponse<{ id: string }>> => {
    const response = await axiosClient.delete(`/courses/${courseId}`)
    return response.data
}

export interface AdminLessonItem extends LessonModel {
    video?: VideoModel | null
    coding?: LessonCoddingModel | null
    answers?: LessonQuestionModel[] | null
}

export interface AdminChapterItem extends ChapterModel {
    lessons: AdminLessonItem[]
}

export interface AdminCourseDetailResponse extends CourseModel {
    category?: CourseCategoryModel | null
    creator?: UserModel | null
    chapters: AdminChapterItem[]
}

export const getAdminCourseDetail = async (courseId: string): Promise<ApiResponse<AdminCourseDetailResponse>> => {
    const response = await axiosClient.get(`/courses/admin/${courseId}`)
    return response.data
}

export const createChapter = async ({
    courseId,
    title,
}: {
    courseId: string
    title: string
}): Promise<ApiResponse<ChapterModel>> => {
    const response = await axiosClient.post(`/courses/${courseId}/chapters`, { title })
    return response.data
}

export const updateChapter = async ({
    courseId,
    chapterId,
    title,
}: {
    courseId: string
    chapterId: string
    title: string
}): Promise<ApiResponse<ChapterModel>> => {
    const response = await axiosClient.patch(`/courses/${courseId}/chapters/${chapterId}`, { title })
    return response.data
}

export const deleteChapter = async ({
    courseId,
    chapterId,
}: {
    courseId: string
    chapterId: string
}): Promise<ApiResponse<{ id: string; course_id: string }>> => {
    const response = await axiosClient.delete(`/courses/${courseId}/chapters/${chapterId}`)
    return response.data
}

export const reorderChapters = async ({
    courseId,
    orderedIds,
}: {
    courseId: string
    orderedIds: string[]
}): Promise<ApiResponse<{ course_id: string; ordered_ids: string[] }>> => {
    const response = await axiosClient.patch(`/courses/${courseId}/chapters/reorder`, {
        ordered_ids: orderedIds,
    })
    return response.data
}
