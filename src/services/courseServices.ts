import { ResponsePagination } from '~/types/apiResponse.type'
import { CourseModel, CourseTagModel } from '~/types/course.type'
import { CourseCategoryModel } from '~/types/courseCategory.type'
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

export const getCategories = async (): Promise<ApiResponse<CourseCategoryModel[]>> => {
    const response = await axiosClient.get('/courses/categories')
    return response.data
}

export const getAllTags = async (): Promise<ApiResponse<CourseTagModel[]>> => {
    const response = await axiosClient.get('/courses/tags')
    return response.data
}
