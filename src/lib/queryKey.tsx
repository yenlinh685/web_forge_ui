import { GetCoursesParams as CourseListParams } from '~/services/courseServices'
import { GetNotificationsParams } from '~/services/notificationService'
import { GetBlogsParams } from '~/types/blog.type'
import { LessonNoteSort } from '~/types/note.type'

export const queryKeys = {
    blogs: {
        all: ['blogs'] as const,
        list: (params: Partial<GetBlogsParams>) => ['blogs', 'list', params] as const,
        detail: (blogId: string) => ['blogs', 'detail', blogId] as const,
    },
    courses: {
        all: ['courses'] as const,
        list: (params: Partial<CourseListParams>) => ['courses', 'list', params] as const,
        detail: (slug: string) => ['courses', 'detail', slug] as const,
    },
    notifications: {
        all: ['notifications'] as const,
        list: (params: Partial<GetNotificationsParams>) => ['notifications', 'list', params] as const,
    },
    categories: {
        all: ['categories'] as const,
    },
    tags: {
        all: ['tags'] as const,
    },
    lessons: {
        all: ['lessons'] as const,
        detail: (lessonId: string) => ['lessons', 'detail', lessonId] as const,
    },
    lessonNotes: {
        all: ['lesson-notes'] as const,
        byLesson: (lessonId: string, sort?: LessonNoteSort) =>
            sort ? (['lesson-notes', lessonId, sort] as const) : (['lesson-notes', lessonId] as const),
    },
    lessonComments: {
        all: ['lesson-comments'] as const,
        byLesson: (lessonId: string) => ['lesson-comments', lessonId] as const,
        list: (lessonId: string, parentId: string | null) => ['lesson-comments', lessonId, parentId ?? 'root'] as const,
    },
} as const
