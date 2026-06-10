import { ResponsePagination } from '~/types/apiResponse.type'
import { CourseModel } from '~/types/course.type'
import { CourseCategoryModel } from '~/types/courseCategory.type'
import axiosClient from '~/utils/axiosClient'

export interface GetCoursesParams {
    page: number
    perPage: number
    category_id?: string
    level?: string
    trending?: boolean
}

export const getCourses = async ({
    page,
    perPage,
    category_id,
    level,
    trending,
}: GetCoursesParams): Promise<ResponsePagination<(CourseModel & { category: CourseCategoryModel })[]>> => {
    const response = await axiosClient.get('/courses', {
        params: {
            page,
            per_page: perPage,
            category_id,
            level,
            trending,
        },
    })

    return response.data
}
