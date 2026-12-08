'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, CornerDownRight, Pencil, Trash2 } from 'lucide-react'
import moment from 'moment-timezone'
import { toast } from 'sonner'

import 'moment/locale/vi'
import BlogCommentForm from './BlogCommentForm'
import { InfiniteData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import CommentAttachmentsGrid from '~/components/comment-editor/CommentAttachmentsGrid'
import Markdown from '~/components/markdown/Markdown'
import { Button } from '~/components/ui/button'
import { Spinner } from '~/components/ui/spinner'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as commentServices from '~/services/commentService'
import { CommentModel, CommentsResponse } from '~/types/comment.type'

const REPLIES_LIMIT = 10
const MAX_VISUAL_DEPTH = 2 // Tối đa 3 cấp hiển thị thụt lề

interface BlogCommentItemProps {
    blogId: string
    blogSlug: string
    comment: CommentModel
    visualDepth: number
    flashingIds: Set<string>
    onTriggerFlash: (commentId: string) => void
}

const BlogCommentItem: React.FC<BlogCommentItemProps> = ({
    blogId,
    blogSlug,
    comment,
    visualDepth,
    flashingIds,
    onTriggerFlash,
}) => {
    const router = useRouter()
    const queryClient = useQueryClient()
    const currentUser = useAppSelector(selectCurrentUser)

    const [isRepliesOpen, setIsRepliesOpen] = useState(false)
    const [isReplying, setIsReplying] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [confirmingDelete, setConfirmingDelete] = useState(false)

    const isOwner = currentUser?.id === comment.user_id
    const canDelete = isOwner || currentUser?.role === 'admin'
    const isFlashing = flashingIds.has(comment.id)

    const {
        data: repliesPages,
        isLoading: isLoadingReplies,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: queryKeys.blogComments.list(blogId, comment.id),
        queryFn: ({ pageParam }) =>
            commentServices.getBlogComments({
                blogId,
                parentId: comment.id,
                limit: REPLIES_LIMIT,
                cursor: pageParam,
            }),
        getNextPageParam: (lastPage) => {
            if (!lastPage.meta.pagination.has_next_page) {
                return undefined
            }
            return lastPage.meta.pagination.next_cursor ?? undefined
        },
        initialPageParam: undefined as string | undefined,
        enabled: isRepliesOpen,
    })

    const replies = repliesPages?.pages.flatMap((page) => page.data) ?? []
    const totalRepliesCount = Math.max(
        comment.children_count ?? 0,
        repliesPages?.pages[0]?.meta.total_count ?? 0,
        replies.length,
    )

    const replyMutation = useMutation({
        mutationFn: commentServices.createBlogComment,
        onSuccess: async (response) => {
            const created = response.data
            const repliesKey = queryKeys.blogComments.list(blogId, comment.id)
            const existing = queryClient.getQueryData<InfiniteData<CommentsResponse>>(repliesKey)

            let insertedNow = false

            if (existing) {
                const alreadyExists = existing.pages.some((page) => page.data.some((item) => item.id === created.id))
                if (!alreadyExists) {
                    insertedNow = true
                    queryClient.setQueryData<InfiniteData<CommentsResponse>>(repliesKey, {
                        ...existing,
                        pages: existing.pages.map((page, index) => {
                            if (index === existing.pages.length - 1) {
                                return {
                                    ...page,
                                    data: [...page.data, created],
                                    meta:
                                        index === 0
                                            ? { ...page.meta, total_count: page.meta.total_count + 1 }
                                            : page.meta,
                                }
                            }
                            if (index === 0) {
                                return {
                                    ...page,
                                    meta: { ...page.meta, total_count: page.meta.total_count + 1 },
                                }
                            }
                            return page
                        }),
                    })
                }
            }

            if (insertedNow) {
                const parentListKey = queryKeys.blogComments.list(blogId, comment.parent_id)
                queryClient.setQueryData<InfiniteData<CommentsResponse>>(parentListKey, (oldData) => {
                    if (!oldData) return oldData
                    return {
                        ...oldData,
                        pages: oldData.pages.map((page) => ({
                            ...page,
                            data: page.data.map((item) =>
                                item.id === comment.id
                                    ? { ...item, children_count: (item.children_count ?? 0) + 1 }
                                    : item,
                            ),
                        })),
                    }
                })
            }

            setIsReplying(false)
            setIsRepliesOpen(true)
            onTriggerFlash(created.id)
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.detail(blogSlug) })
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const updateMutation = useMutation({
        mutationFn: commentServices.updateBlogComment,
        onSuccess: (response) => {
            const updated = response.data
            const listKey = queryKeys.blogComments.list(blogId, comment.parent_id)
            queryClient.setQueryData<InfiniteData<CommentsResponse>>(listKey, (oldData) => {
                if (!oldData) return oldData
                return {
                    ...oldData,
                    pages: oldData.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
                    })),
                }
            })
            setIsEditing(false)
            toast.success('Đã cập nhật bình luận')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: commentServices.deleteBlogComment,
        onSuccess: async () => {
            const listKey = queryKeys.blogComments.list(blogId, comment.parent_id)
            queryClient.setQueryData<InfiniteData<CommentsResponse>>(listKey, (oldData) => {
                if (!oldData) return oldData
                return {
                    ...oldData,
                    pages: oldData.pages.map((page, index) => ({
                        ...page,
                        data: page.data.filter((item) => item.id !== comment.id),
                        meta:
                            index === 0
                                ? { ...page.meta, total_count: Math.max(0, page.meta.total_count - 1) }
                                : page.meta,
                    })),
                }
            })
            queryClient.removeQueries({
                queryKey: queryKeys.blogComments.list(blogId, comment.id),
            })
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.detail(blogSlug) })
            toast.success('Đã xóa bình luận')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const authorName = comment.user?.full_name || comment.user?.nickname || 'Người dùng'
    const relativeTime = moment.tz(comment.created_at, 'Asia/Ho_Chi_Minh').locale('vi').fromNow()
    const isEdited = comment.updated_at && comment.created_at && comment.updated_at !== comment.created_at

    const nextVisualDepth = Math.min(visualDepth + 1, MAX_VISUAL_DEPTH)
    const shouldIndentChildren = visualDepth < MAX_VISUAL_DEPTH

    const replyTarget =
        comment.user && comment.user.id !== currentUser?.id
            ? {
                  id: comment.user.id,
                  label: authorName,
                  nickname: comment.user.nickname,
              }
            : null

    const handleReplyClick = () => {
        if (!currentUser) {
            router.push(`/auth/login?redirect_to=${encodeURIComponent(`/blogs/${blogSlug}?openComments=1`)}`)
            return
        }

        setIsReplying((prev) => !prev)
    }

    return (
        <div className="space-y-2">
            <div className={cn('rounded-xl px-2.5 py-2 transition-colors', isFlashing && 'animate-comment-flash')}>
                <div className="flex items-start gap-2.5">
                    <UserAvatar
                        src={comment.user?.avatar_url}
                        fullName={authorName}
                        className="mt-0.5 size-8 shrink-0"
                    />

                    <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="text-foreground text-sm font-semibold">{authorName}</span>
                                {comment.user?.role === 'admin' && (
                                    <span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[10px] font-semibold">
                                        Quản trị viên
                                    </span>
                                )}
                                <span className="text-muted-foreground text-xs">{relativeTime}</span>
                                {isEdited && <span className="text-muted-foreground text-[11px]">(đã sửa)</span>}
                            </div>

                            {(isOwner || canDelete) && !isEditing && (
                                <div className="flex shrink-0 items-center gap-0.5">
                                    {confirmingDelete ? (
                                        <>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="xs"
                                                className="h-6 px-2 text-xs"
                                                disabled={deleteMutation.isPending}
                                                onClick={() =>
                                                    deleteMutation.mutate({
                                                        blogId,
                                                        commentId: comment.id,
                                                    })
                                                }
                                            >
                                                {deleteMutation.isPending ? <Spinner className="size-3" /> : 'Xóa'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="xs"
                                                className="h-6 px-2 text-xs"
                                                disabled={deleteMutation.isPending}
                                                onClick={() => setConfirmingDelete(false)}
                                            >
                                                Hủy
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            {isOwner && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    title="Chỉnh sửa bình luận"
                                                    aria-label="Chỉnh sửa bình luận"
                                                    onClick={() => {
                                                        setIsReplying(false)
                                                        setIsEditing(true)
                                                    }}
                                                    className="text-muted-foreground hover:text-foreground size-6"
                                                >
                                                    <Pencil className="size-3" />
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-xs"
                                                title="Xóa bình luận"
                                                aria-label="Xóa bình luận"
                                                onClick={() => setConfirmingDelete(true)}
                                                className="text-muted-foreground hover:text-destructive size-6"
                                            >
                                                <Trash2 className="size-3" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {isEditing ? (
                            <div className="mt-2">
                                <BlogCommentForm
                                    key={`edit-blog-comment-${comment.id}`}
                                    blogId={blogId}
                                    initialMarkdown={comment.content}
                                    initialMentions={comment.mentions}
                                    initialAttachments={comment.attachments}
                                    submitLabel="Lưu thay đổi"
                                    autoFocus
                                    showCancel
                                    isSubmitting={updateMutation.isPending}
                                    onCancel={() => setIsEditing(false)}
                                    onSubmit={({ markdown, mentionedUserIds, attachments, keepAttachmentIds }) => {
                                        updateMutation.mutate({
                                            blogId,
                                            commentId: comment.id,
                                            content: markdown,
                                            mentioned_user_ids: mentionedUserIds,
                                            attachments,
                                            keep_attachment_ids: keepAttachmentIds,
                                        })
                                    }}
                                />
                            </div>
                        ) : (
                            <>
                                {comment.content && (
                                    <div className="text-foreground/90 mt-1 text-sm leading-relaxed break-words">
                                        <Markdown allowHtml={false}>{comment.content}</Markdown>
                                    </div>
                                )}
                                <CommentAttachmentsGrid attachments={comment.attachments} />
                            </>
                        )}

                        {!isEditing && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleReplyClick}
                                    className="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-xs font-medium transition-colors"
                                >
                                    <CornerDownRight className="size-3" />
                                    <span>Phản hồi</span>
                                </button>

                                {totalRepliesCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsRepliesOpen((prev) => !prev)}
                                        className="text-primary/90 hover:text-primary inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                                    >
                                        {isRepliesOpen ? (
                                            <>
                                                <ChevronUp className="size-3.5" />
                                                <span>Ẩn {totalRepliesCount} câu trả lời</span>
                                            </>
                                        ) : (
                                            <>
                                                <ChevronDown className="size-3.5" />
                                                <span>Xem {totalRepliesCount} câu trả lời</span>
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        )}

                        {isReplying && (
                            <div className="mt-2.5">
                                <BlogCommentForm
                                    key={`reply-blog-comment-${comment.id}`}
                                    blogId={blogId}
                                    initialReplyTarget={replyTarget}
                                    placeholder={`Phản hồi ${authorName}... (gõ @ để nhắc đến ai đó)`}
                                    submitLabel="Phản hồi"
                                    autoFocus
                                    showCancel
                                    isSubmitting={replyMutation.isPending}
                                    onCancel={() => setIsReplying(false)}
                                    onSubmit={({ markdown, mentionedUserIds, attachments }) => {
                                        replyMutation.mutate({
                                            blogId,
                                            parent_id: comment.id,
                                            content: markdown,
                                            mentioned_user_ids: mentionedUserIds,
                                            attachments,
                                        })
                                    }}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {isRepliesOpen && (
                <div className={cn(shouldIndentChildren && 'border-border/70 ml-6 border-l-2 pl-3 sm:ml-9')}>
                    {isLoadingReplies ? (
                        <div className="flex items-center gap-2 py-2 text-xs">
                            <Spinner className="size-3.5" />
                            <span className="text-muted-foreground">Đang tải phản hồi...</span>
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            {replies.map((reply) => (
                                <BlogCommentItem
                                    key={reply.id}
                                    blogId={blogId}
                                    blogSlug={blogSlug}
                                    comment={reply}
                                    visualDepth={nextVisualDepth}
                                    flashingIds={flashingIds}
                                    onTriggerFlash={onTriggerFlash}
                                />
                            ))}

                            {hasNextPage && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    className="text-primary h-7 px-2 text-xs font-medium"
                                    disabled={isFetchingNextPage}
                                    onClick={() => fetchNextPage()}
                                >
                                    {isFetchingNextPage ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Spinner className="size-3" />
                                            <span>Đang tải...</span>
                                        </span>
                                    ) : (
                                        'Xem thêm câu trả lời'
                                    )}
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default BlogCommentItem
