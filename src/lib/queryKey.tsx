import { GetAdminCoursesParams, GetCoursesParams as CourseListParams } from '~/services/courseServices'
import { GetNotificationsParams } from '~/services/notificationService'
import { GetRoadmapsParams } from '~/services/roadmapService'
import { GetBlogsParams, GetBlogTagsParams } from '~/types/blog.type'
import { LessonNoteSort } from '~/types/note.type'

export const queryKeys = {
    blogs: {
        all: ['blogs'] as const,
        list: (params: Partial<GetBlogsParams>) => ['blogs', 'list', params] as const,
        detail: (slug: string) => ['blogs', 'detail', slug] as const,
        tags: (params: Partial<GetBlogTagsParams> = {}) => ['blogs', 'tags', params] as const,
    },
    courses: {
        all: ['courses'] as const,
        list: (params: Partial<CourseListParams>) => ['courses', 'list', params] as const,
        adminList: (params: Partial<GetAdminCoursesParams>) => ['courses', 'admin-list', params] as const,
        adminDetail: (courseId: string) => ['courses', 'admin-detail', courseId] as const,
        detail: (slug: string) => ['courses', 'detail', slug] as const,
    },
    roadmaps: {
        all: ['roadmaps'] as const,
        list: (params: Partial<GetRoadmapsParams> = {}) => ['roadmaps', 'list', params] as const,
        detail: (slug: string) => ['roadmaps', 'detail', slug] as const,
    },
    stats: {
        all: ['stats'] as const,
        adminOverview: ['stats', 'admin-overview'] as const,
    },
    users: {
        all: ['users'] as const,
        profile: (nickname: string) => ['users', 'profile', nickname] as const,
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
        adminDetail: (lessonId: string) => ['lessons', 'admin-detail', lessonId] as const,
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
    blogComments: {
        all: ['blog-comments'] as const,
        byBlog: (blogId: string) => ['blog-comments', blogId] as const,
        list: (blogId: string, parentId: string | null) => ['blog-comments', blogId, parentId ?? 'root'] as const,
    },
} as const
