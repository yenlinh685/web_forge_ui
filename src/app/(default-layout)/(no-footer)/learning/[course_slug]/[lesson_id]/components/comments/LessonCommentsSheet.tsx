'use client'

import React, { useState } from 'react'
import InfiniteScroll from 'react-infinite-scroll-component'
import { MessageSquare, X } from 'lucide-react'

import CommentForm from './CommentForm'
import CommentItem from './CommentItem'
import { InfiniteData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle } from '~/components/ui/drawer'
import { Skeleton } from '~/components/ui/skeleton'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import * as commentServices from '~/services/commentService'
import { CommentsResponse } from '~/types/comment.type'

const ROOT_COMMENTS_LIMIT = 15
const COMMENTS_SCROLL_CONTAINER_ID = 'lesson-comments-scroll-container'

interface LessonCommentsSheetProps {
    lessonId: string
    open: boolean
    onOpenChange: (open: boolean) => void
    flashingIds: Set<string>
    onTriggerFlash: (commentId: string) => void
}

const LessonCommentsSheet: React.FC<LessonCommentsSheetProps> = ({
    lessonId,
    open,
    onOpenChange,
    flashingIds,
    onTriggerFlash,
}) => {
    const queryClient = useQueryClient()
    const [formResetKey, setFormResetKey] = useState(0)

    const {
        data: rootPages,
        isLoading,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: queryKeys.lessonComments.list(lessonId, null),
        queryFn: ({ pageParam }) =>
            commentServices.getLessonComments({
                lessonId,
                parentId: null,
                limit: ROOT_COMMENTS_LIMIT,
                cursor: pageParam,
            }),
        getNextPageParam: (lastPage) => {
            if (!lastPage.meta.pagination.has_next_page) {
                return undefined
            }
            return lastPage.meta.pagination.next_cursor ?? undefined
        },
        initialPageParam: undefined as string | undefined,
        enabled: Boolean(lessonId) && open,
    })

    const rootComments = rootPages?.pages.flatMap((page) => page.data) ?? []
    const totalRootCount = rootPages?.pages[0]?.meta.total_count ?? rootComments.length

    const createRootMutation = useMutation({
        mutationFn: commentServices.createLessonComment,
        onSuccess: (response) => {
            const created = response.data
            const rootKey = queryKeys.lessonComments.list(lessonId, null)

            queryClient.setQueryData<InfiniteData<CommentsResponse>>(rootKey, (oldData) => {
                if (!oldData) return oldData

                const alreadyExists = oldData.pages.some((page) => page.data.some((item) => item.id === created.id))
                if (alreadyExists) return oldData

                return {
                    ...oldData,
                    pages: oldData.pages.map((page, index) =>
                        index === 0
                            ? {
                                  ...page,
                                  data: [created, ...page.data],
                                  meta: {
                                      ...page.meta,
                                      total_count: page.meta.total_count + 1,
                                  },
                              }
                            : page,
                    ),
                }
            })

            setFormResetKey((prev) => prev + 1)
            onTriggerFlash(created.id)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    return (
        <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
            <DrawerContent
                data-vaul-no-drag=""
                className="flex h-dvh w-full max-w-full flex-col gap-0 rounded-none p-0 data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-2xl"
            >
                <DrawerHeader className="border-border flex shrink-0 flex-row items-center justify-between border-b px-5 py-4 text-left">
                    <DrawerTitle className="flex items-center gap-2 text-lg font-semibold">
                        <MessageSquare className="text-primary size-5" />
                        <span>Bình luận &amp; Hỏi đáp</span>
                        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
                            {totalRootCount}
                        </span>
                    </DrawerTitle>

                    <DrawerClose asChild>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Đóng bình luận">
                            <X className="size-4" />
                        </Button>
                    </DrawerClose>
                </DrawerHeader>

                <div id={COMMENTS_SCROLL_CONTAINER_ID} className="flex-1 overflow-y-auto px-5 py-4">
                    {isLoading ? (
                        <div className="space-y-3">
                            <Skeleton className="h-24 w-full rounded-xl" />
                            <Skeleton className="h-24 w-full rounded-xl" />
                            <Skeleton className="h-24 w-full rounded-xl" />
                        </div>
                    ) : rootComments.length === 0 ? (
                        <div className="border-border flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
                            <MessageSquare className="text-muted-foreground/50 mb-2 size-9" />
                            <p className="text-sm font-medium">Chưa có bình luận nào</p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                Hãy là người đầu tiên đặt câu hỏi hoặc trao đổi về bài học này!
                            </p>
                        </div>
                    ) : (
                        <InfiniteScroll
                            dataLength={rootComments.length}
                            next={() => {
                                if (!isFetchingNextPage) {
                                    fetchNextPage()
                                }
                            }}
                            hasMore={Boolean(hasNextPage)}
                            scrollableTarget={COMMENTS_SCROLL_CONTAINER_ID}
                            loader={
                                <div className="flex items-center justify-center py-4">
                                    <Spinner className="size-4" />
                                </div>
                            }
                            className="space-y-3 overflow-visible!"
                        >
                            {rootComments.map((comment) => (
                                <CommentItem
                                    key={comment.id}
                                    lessonId={lessonId}
                                    comment={comment}
                                    visualDepth={0}
                                    flashingIds={flashingIds}
                                    onTriggerFlash={onTriggerFlash}
                                />
                            ))}
                        </InfiniteScroll>
                    )}
                </div>

                <div className="border-border bg-background shrink-0 border-t px-5 py-3.5">
                    <CommentForm
                        key={`root-comment-form-${lessonId}-${formResetKey}`}
                        lessonId={lessonId}
                        placeholder="Đặt câu hỏi hoặc chia sẻ thảo luận..."
                        submitLabel="Bình luận"
                        isSubmitting={createRootMutation.isPending}
                        onSubmit={({ markdown, mentionedUserIds, attachments }) => {
                            createRootMutation.mutate({
                                lessonId,
                                parent_id: null,
                                content: markdown,
                                mentioned_user_ids: mentionedUserIds,
                                attachments,
                            })
                        }}
                    />
                </div>
            </DrawerContent>
        </Drawer>
    )
}

export default LessonCommentsSheet
