import { BaseModel, ResponseCursorPagination } from './apiResponse.type'

export type LessonNoteSort = 'newest' | 'oldest'

export interface LessonNoteModel extends BaseModel {
    user_id: string
    lesson_id: string
    title: string
    content: string
    lesson_time: number | null
}

export interface LessonNotesResponse extends ResponseCursorPagination<LessonNoteModel[]> {
    meta: ResponseCursorPagination<LessonNoteModel[]>['meta'] & {
        total_count: number
    }
}

export interface GetLessonNotesParams {
    lessonId: string
    sort?: LessonNoteSort
    limit?: number
    cursor?: string
}

export interface CreateLessonNotePayload {
    lessonId: string
    title: string
    content: string
    lesson_time?: number | null
}

export interface UpdateLessonNotePayload {
    lessonId: string
    noteId: string
    title?: string
    content?: string
    lesson_time?: number | null
}

export interface DeleteLessonNotePayload {
    lessonId: string
    noteId: string
}
