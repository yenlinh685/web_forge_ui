import { BaseModel, ResponseCursorPagination } from './apiResponse.type'
import { UserModel } from './user.type'

export type CommentableType = 'LESSON' | 'BLOG'

export type CommentAuthorModel = Pick<
    UserModel,
    'id' | 'first_name' | 'last_name' | 'full_name' | 'nickname' | 'avatar_url' | 'role'
>

export interface MentionCandidate {
    id: string
    full_name: string
    nickname: string
    avatar_url: string
    role: 'admin' | 'user'
}

export interface CommentMentionModel {
    id: string
    mentioned_user_id: string
    mentioned_user?: CommentAuthorModel
}

export interface CommentAttachmentModel {
    id: string
    comment_id: string
    file_url: string
    file_name?: string | null
    mime_type?: string | null
    file_size?: number | null
    created_at?: Date
}

export interface CommentAttachmentInput {
    upload_id: string
    file_name?: string
    mime_type?: string
    file_size?: number
}

export interface CommentModel extends BaseModel {
    commentable_type?: CommentableType
    commentable_id?: string
    lesson_id?: string
    blog_id?: string
    user_id: string
    parent_id: string | null
    content: string
    user: CommentAuthorModel
    mentions?: CommentMentionModel[]
    attachments?: CommentAttachmentModel[]
    children_count: number
}

export interface CommentsResponse extends ResponseCursorPagination<CommentModel[]> {
    meta: ResponseCursorPagination<CommentModel[]>['meta'] & {
        total_count: number
    }
}

export interface GetCommentsParams {
    lessonId: string
    parentId?: string | null
    limit?: number
    cursor?: string
}

export interface CreateCommentPayload {
    lessonId: string
    content?: string
    parent_id?: string | null
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
}

export interface UpdateCommentPayload {
    lessonId: string
    commentId: string
    content?: string
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
    keep_attachment_ids?: string[]
}

export interface DeleteCommentPayload {
    lessonId: string
    commentId: string
}

export interface GetBlogCommentsParams {
    blogId: string
    parentId?: string | null
    limit?: number
    cursor?: string
}

export interface CreateBlogCommentPayload {
    blogId: string
    content?: string
    parent_id?: string | null
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
}

export interface UpdateBlogCommentPayload {
    blogId: string
    commentId: string
    content?: string
    mentioned_user_ids?: string[]
    attachments?: CommentAttachmentInput[]
    keep_attachment_ids?: string[]
}

export interface DeleteBlogCommentPayload {
    blogId: string
    commentId: string
}
