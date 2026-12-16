import { BlogModel } from './blog.type'
import { CourseModel } from './course.type'

export type SignInProvider = 'email' | 'google.com' | 'github.com'

export interface UserModel {
    full_name: string
    avatar_url?: string
    id: string
    first_name: string
    last_name: string
    nickname: string
    email?: string | null
    sign_in_provider?: SignInProvider
    role: 'admin' | 'user'
    is_active: boolean
    is_blocked: boolean
    blocked_at: Date | null
    blocked_by: string | null
    blocked_reason: string | null
    created_at: Date
    updated_at: Date
}

export interface ProfileCourseItem extends CourseModel {
    category?: {
        id: string
        name: string
    } | null
    course_status: 'ENROLLED' | 'COMPLETED'
    joined_at?: string | Date
    completed_at?: string | Date | null
    total_lessons: number
    completed_lessons: number
    progress_percent: number
}

export interface UserProfileResponse {
    user: UserModel & {
        is_owner: boolean
    }
    stats: {
        enrolled_courses_count: number
        completed_courses_count: number
        completed_lessons_count: number
        blogs_count: number
    }
    courses: ProfileCourseItem[]
    blogs: BlogModel[]
    saved_blogs?: BlogModel[]
}
