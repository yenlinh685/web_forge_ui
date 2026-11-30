import { ApiResponse } from '~/types/apiResponse.type'
import {
    CommentModel,
    CommentsResponse,
    CreateCommentPayload,
    DeleteCommentPayload,
    GetCommentsParams,
    MentionCandidate,
    UpdateCommentPayload,
} from '~/types/comment.type'
import axiosClient from '~/utils/axiosClient'

export const getLessonComments = async ({
    lessonId,
    parentId = null,
    limit = 15,
    cursor,
}: GetCommentsParams): Promise<CommentsResponse> => {
    const { data } = await axiosClient.get<CommentsResponse>(`/lessons/${lessonId}/comments`, {
        params: {
            ...(parentId ? { parent_id: parentId } : {}),
            limit,
            cursor,
        },
    })

    return data
}

export const createLessonComment = async ({
    lessonId,
    content,
    parent_id = null,
    mentioned_user_ids = [],
}: CreateCommentPayload): Promise<ApiResponse<CommentModel>> => {
    const { data } = await axiosClient.post<ApiResponse<CommentModel>>(`/lessons/${lessonId}/comments`, {
        content,
        parent_id,
        mentioned_user_ids,
    })

    return data
}

export const updateLessonComment = async ({
    lessonId,
    commentId,
    content,
    mentioned_user_ids,
}: UpdateCommentPayload): Promise<ApiResponse<CommentModel>> => {
    const { data } = await axiosClient.patch<ApiResponse<CommentModel>>(`/lessons/${lessonId}/comments/${commentId}`, {
        content,
        mentioned_user_ids,
    })

    return data
}

export const deleteLessonComment = async ({ lessonId, commentId }: DeleteCommentPayload): Promise<void> => {
    await axiosClient.delete(`/lessons/${lessonId}/comments/${commentId}`)
}

export const getMentionCandidates = async ({
    lessonId,
    q = '',
}: {
    lessonId: string
    q?: string
}): Promise<ApiResponse<MentionCandidate[]>> => {
    const { data } = await axiosClient.get<ApiResponse<MentionCandidate[]>>(
        `/lessons/${lessonId}/comments/mention-candidates`,
        {
            params: { q },
        },
    )

    return data
}
