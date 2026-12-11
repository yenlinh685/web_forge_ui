import { CourseLevel, CourseModel, CourseTagModel } from './course.type'
import { CourseCategoryModel } from './courseCategory.type'

export type RoadmapStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type CheckpointNodeType = 'CORE' | 'MILESTONE' | 'PROJECT' | 'CAPSTONE'

export type CheckpointProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'

export interface CheckpointExternalLink {
    label: string
    url: string
}

export interface CheckpointResources {
    skills?: string[]
    deliverables?: string[]
    external_links?: CheckpointExternalLink[]
}

export interface RoadmapLinkedCoursePivot {
    id: string
    sort_order: number
    is_required: boolean
    note: string | null
}

export interface RoadmapLinkedCourse extends Omit<CourseModel, 'category' | 'tag'> {
    category?: CourseCategoryModel | null
    tag?: CourseTagModel | null
    is_joined: boolean
    total_lessons: number
    completed_lessons: number
    progress_percent: number
    course_status: 'ENROLLED' | 'COMPLETED' | null
    pivot: RoadmapLinkedCoursePivot
}

export interface RoadmapCheckpointModel {
    id: string
    roadmap_id: string
    title: string
    summary: string | null
    detail: string | null
    phase_label: string | null
    level: CourseLevel
    node_type: CheckpointNodeType
    estimated_hours: number | null
    resources: CheckpointResources | null
    sort_order: number
    is_optional: boolean
    created_at?: string
    updated_at?: string
    courses: RoadmapLinkedCourse[]
    progress_status: CheckpointProgressStatus
    progress_percent: number
}

export interface RoadmapSummaryModel {
    id: string
    title: string
    slug: string
    subtitle: string | null
    description: string | null
    icon_name: string | null
    accent_color: string | null
    estimated_duration: string | null
    status: RoadmapStatus
    sort_order: number
    created_by: string | null
    created_at?: string
    updated_at?: string
    checkpoints_count: number
    courses_count: number
    total_estimated_hours: number
    completed_checkpoints_count: number
    progress_percent: number
}

export interface RoadmapDetailModel extends RoadmapSummaryModel {
    checkpoints: RoadmapCheckpointModel[]
}

export interface CreateRoadmapPayload {
    title: string
    slug?: string
    subtitle?: string | null
    description?: string | null
    icon_name?: string | null
    accent_color?: string | null
    estimated_duration?: string | null
    status?: RoadmapStatus
    sort_order?: number
}

export type UpdateRoadmapPayload = Partial<CreateRoadmapPayload>

export interface CreateCheckpointPayload {
    title: string
    summary?: string | null
    detail?: string | null
    phase_label?: string | null
    level?: CourseLevel
    node_type?: CheckpointNodeType
    estimated_hours?: number | null
    resources?: CheckpointResources | null
    sort_order?: number
    is_optional?: boolean
}

export type UpdateCheckpointPayload = Partial<CreateCheckpointPayload>

export interface SyncCheckpointCourseItem {
    course_id: string
    sort_order?: number
    is_required?: boolean
    note?: string | null
}
