import { BaseModel } from './apiResponse.type'

export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
export type CourseStatus = 'ARCHIVED' | 'PUBLISHED'

export interface CourseModel extends BaseModel {
    thumbnail_url: string
    category_id: string
    level: CourseLevel
    title: string
    description: string
    status: CourseStatus
    sort_order: number
    slug: string
    tag: string
    student_count: number
    is_joined?: boolean
}
