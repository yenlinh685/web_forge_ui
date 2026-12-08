import { ApiResponse } from '~/types/apiResponse.type'
import {
    CommentAttachmentInput,
    CommentModel,
    CommentsResponse,
    CreateBlogCommentPayload,
    CreateCommentPayload,
    DeleteBlogCommentPayload,
    DeleteCommentPayload,
    GetBlogCommentsParams,
    GetCommentsParams,
    MentionCandidate,
    UpdateBlogCommentPayload,
    UpdateCommentPayload,
} from '~/types/comment.type'
import axiosClient from '~/utils/axiosClient'

type CommentRouteScope = 'lessons' | 'blogs'

const getCommentsByScope = async ({
    scope,
    targetId,
    parentId = null,
    limit = 15,
    cursor,
}: {
    scope: CommentRouteScope
    targetId: string
    parentId?: string | null
    limit?: number
    cursor?: string
}): Promise<CommentsResponse> => {
    const { data } = await axiosClient.get<CommentsResponse>(`/${scope}/${targetId}/comments`, {
        params: {
            ...(parentId ? { parent_id: parentId } : {}),
            limit,
            cursor,
        },
    })

    return data
}

const createCommentByScope = async ({
    scope,
    targetId,
    content = '',
    parent_id = null,
    mentioned_user_ids = [],
    attachments = [],
}: {
    scope: CommentRouteScope
    targetId: string
    content?: string
    parent_id?: string | null
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
}): Promise<ApiResponse<CommentModel>> => {
    const { data } = await axiosClient.post<ApiResponse<CommentModel>>(`/${scope}/${targetId}/comments`, {
        content,
        parent_id,
        mentioned_user_ids,
        attachments,
    })

    return data
}

const updateCommentByScope = async ({
    scope,
    targetId,
    commentId,
    content = '',
    mentioned_user_ids,
    attachments,
    keep_attachment_ids,
}: {
    scope: CommentRouteScope
    targetId: string
    commentId: string
    content?: string
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
    keep_attachment_ids?: string[]
}): Promise<ApiResponse<CommentModel>> => {
    const { data } = await axiosClient.patch<ApiResponse<CommentModel>>(`/${scope}/${targetId}/comments/${commentId}`, {
        content,
        mentioned_user_ids,
        attachments,
        keep_attachment_ids,
    })

    return data
}

const deleteCommentByScope = async ({
    scope,
    targetId,
    commentId,
}: {
    scope: CommentRouteScope
    targetId: string
    commentId: string
}): Promise<void> => {
    await axiosClient.delete(`/${scope}/${targetId}/comments/${commentId}`)
}

const getMentionCandidatesByScope = async ({
    scope,
    targetId,
    q = '',
}: {
    scope: CommentRouteScope
    targetId: string
    q?: string
}): Promise<ApiResponse<MentionCandidate[]>> => {
    const { data } = await axiosClient.get<ApiResponse<MentionCandidate[]>>(
        `/${scope}/${targetId}/comments/mention-candidates`,
        {
            params: { q },
        },
    )

    return data
}

/**
 * API bình luận bài học
 */
export const getLessonComments = ({ lessonId, ...rest }: GetCommentsParams) =>
    getCommentsByScope({ scope: 'lessons', targetId: lessonId, ...rest })

export const createLessonComment = ({ lessonId, ...rest }: CreateCommentPayload) =>
    createCommentByScope({ scope: 'lessons', targetId: lessonId, ...rest })

export const updateLessonComment = ({ lessonId, ...rest }: UpdateCommentPayload) =>
    updateCommentByScope({ scope: 'lessons', targetId: lessonId, ...rest })

export const deleteLessonComment = ({ lessonId, commentId }: DeleteCommentPayload) =>
    deleteCommentByScope({ scope: 'lessons', targetId: lessonId, commentId })

export const getMentionCandidates = ({ lessonId, q }: { lessonId: string; q?: string }) =>
    getMentionCandidatesByScope({ scope: 'lessons', targetId: lessonId, q })

/**
 * API bình luận blog
 */
export const getBlogComments = ({ blogId, ...rest }: GetBlogCommentsParams) =>
    getCommentsByScope({ scope: 'blogs', targetId: blogId, ...rest })

export const createBlogComment = ({ blogId, ...rest }: CreateBlogCommentPayload) =>
    createCommentByScope({ scope: 'blogs', targetId: blogId, ...rest })

export const updateBlogComment = ({ blogId, ...rest }: UpdateBlogCommentPayload) =>
    updateCommentByScope({ scope: 'blogs', targetId: blogId, ...rest })

export const deleteBlogComment = ({ blogId, commentId }: DeleteBlogCommentPayload) =>
    deleteCommentByScope({ scope: 'blogs', targetId: blogId, commentId })

export const getBlogMentionCandidates = ({ blogId, q }: { blogId: string; q?: string }) =>
    getMentionCandidatesByScope({ scope: 'blogs', targetId: blogId, q })
