import { BaseModel, MetaCursorPagination, ResponseCursorPagination } from './apiResponse.type'
import { UserModel } from './user.type'

export type NotificationMetadata =
    | { type: 'course'; course_id: string }
    | { type: 'group'; group_id: string }
    | {
          type: 'comment_mention' | 'comment_reply'
          course_slug?: string
          lesson_id?: string
          blog_slug?: string
          blog_id?: string
          comment_id: string
          parent_id: string | null
      }

export interface NotificationModel extends BaseModel {
    content: string
    metadata: NotificationMetadata | null
    meta_data?: NotificationMetadata | null
    actor_id: string
}

export interface NotificationRecipientModel extends BaseModel {
    is_read: boolean
    is_seen: boolean
    notification_id: string
    recipient_id: string
}

export interface NotificationResponse extends Omit<
    ResponseCursorPagination<
        (NotificationModel & {
            recipient: NotificationRecipientModel
            actor: UserModel
        })[]
    >,
    'meta'
> {
    meta: MetaCursorPagination['meta'] & {
        unseen_count: number
    }
}
