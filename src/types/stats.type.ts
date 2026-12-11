import { CourseLevel, CourseStatus } from './course.type'
import { LessonType } from './lesson.type'
import { RoadmapStatus } from './roadmap.type'

export interface Stats {
    user_count: number
}

export interface AdminOverviewTotals {
    users_total: number
    users_active: number
    users_blocked: number
    admins_count: number
    courses_total: number
    courses_published: number
    chapters_total: number
    lessons_total: number
    enrollments_total: number
    enrollments_completed: number
    lesson_completions_total: number
    blogs_total: number
    comments_total: number
    roadmaps_total: number
    roadmaps_published: number
    checkpoints_total: number
    roadmap_linked_courses_total: number
}

export interface AdminCategoryStat {
    id: string
    name: string
    course_count: number
    total_students: number
}

export interface AdminCourseLevelStat {
    level: CourseLevel
    count: number
}

export interface AdminLessonTypeStat {
    type: LessonType
    count: number
}

export interface AdminTopCourse {
    id: string
    title: string
    slug: string
    level: CourseLevel
    student_count: number
    thumbnail_url?: string | null
    status: CourseStatus
    category?: {
        id: string
        name: string
    } | null
}

export interface AdminRecentUser {
    id: string
    first_name: string
    last_name: string
    full_name?: string
    nickname: string
    avatar_url?: string | null
    role: 'admin' | 'user'
    is_active: boolean
    is_blocked: boolean
    sign_in_provider: 'email' | 'google.com' | 'github.com'
    created_at: string
}

export interface AdminRecentBlog {
    id: string
    title: string
    slug: string
    created_at: string
    author?: {
        id: string
        first_name: string
        last_name: string
        full_name?: string
        nickname: string
        avatar_url?: string | null
    } | null
}

export interface AdminRoadmapStat {
    id: string
    title: string
    slug: string
    status: RoadmapStatus
    icon_name: string | null
    estimated_duration: string | null
    checkpoints_count: number
    courses_count: number
    total_estimated_hours: number
}

export interface AdminSystemOverview {
    overview: AdminOverviewTotals
    courses_by_category: AdminCategoryStat[]
    courses_by_level: AdminCourseLevelStat[]
    lessons_by_type: AdminLessonTypeStat[]
    top_courses: AdminTopCourse[]
    recent_users: AdminRecentUser[]
    recent_blogs: AdminRecentBlog[]
    roadmaps: AdminRoadmapStat[]
    generated_at: string
}
