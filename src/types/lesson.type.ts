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

export interface LessonCoddingModel extends BaseModel {
    test_cases: string
    hints: string
    lesson_id: string
    description: string
    files: CodingFileModel[]
}

export interface CodingFileModel extends BaseModel {
    coding_id: string
    file_name: string
    code: string
}
