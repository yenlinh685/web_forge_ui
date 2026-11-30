import { BaseModel, ResponseCursorPagination } from './apiResponse.type'
import { UserModel } from './user.type'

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

export interface CommentModel extends BaseModel {
    lesson_id: string
    user_id: string
    parent_id: string | null
    content: string
    user: CommentAuthorModel
    mentions?: CommentMentionModel[]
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
    content: string
    parent_id?: string | null
    mentioned_user_ids?: string[]
}

export interface UpdateCommentPayload {
    lessonId: string
    commentId: string
    content: string
    mentioned_user_ids?: string[]
}

export interface DeleteCommentPayload {
    lessonId: string
    commentId: string
}
