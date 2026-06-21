import { BaseModel } from './apiResponse.type'

export interface LessonModel extends BaseModel {
    chapter_id: string
    uploaded_by: string
    title: string
    content: string
    order: number
    type: 'VIDEO' | 'CODING' | 'QUESTION'
}

export interface VideoModel extends BaseModel {
    thumbnail_url: string
    video_url: string
    lesson_id: string
    video_id: string | null
    video_provider: 'YOUTUBE' | 'UPLOAD'
    duration: number
}
