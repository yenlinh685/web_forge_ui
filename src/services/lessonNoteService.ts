import { ApiResponse } from '~/types/apiResponse.type'
import {
    CreateLessonNotePayload,
    DeleteLessonNotePayload,
    GetLessonNotesParams,
    LessonNoteModel,
    LessonNotesResponse,
    UpdateLessonNotePayload,
} from '~/types/note.type'
import axiosClient from '~/utils/axiosClient'

export const getLessonNotes = async ({
    lessonId,
    sort = 'newest',
    limit = 15,
    cursor,
}: GetLessonNotesParams): Promise<LessonNotesResponse> => {
    const { data } = await axiosClient.get<LessonNotesResponse>(`/lessons/${lessonId}/notes`, {
        params: {
            sort,
            limit,
            cursor,
        },
    })

    return data
}

export const createLessonNote = async ({
    lessonId,
    title,
    content,
    lesson_time,
}: CreateLessonNotePayload): Promise<ApiResponse<LessonNoteModel>> => {
    const { data } = await axiosClient.post<ApiResponse<LessonNoteModel>>(`/lessons/${lessonId}/notes`, {
        title,
        content,
        lesson_time,
    })

    return data
}

export const updateLessonNote = async ({
    lessonId,
    noteId,
    title,
    content,
    lesson_time,
}: UpdateLessonNotePayload): Promise<ApiResponse<LessonNoteModel>> => {
    const { data } = await axiosClient.patch<ApiResponse<LessonNoteModel>>(`/lessons/${lessonId}/notes/${noteId}`, {
        title,
        content,
        lesson_time,
    })

    return data
}

export const deleteLessonNote = async ({ lessonId, noteId }: DeleteLessonNotePayload): Promise<void> => {
    await axiosClient.delete(`/lessons/${lessonId}/notes/${noteId}`)
}
