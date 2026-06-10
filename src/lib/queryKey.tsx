import { GetCoursesParams as CourseListParams } from '~/services/courseServices'

export const queryKeys = {
    courses: {
        all: ['courses'] as const,
        list: (params: CourseListParams) => ['courses', 'list', params] as const,
    },
} as const
