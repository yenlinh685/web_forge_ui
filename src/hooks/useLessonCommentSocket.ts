'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { InfiniteData, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '~/lib/queryKey'
import { CommentDeletedPayload, CommentRealtimePayload, getSocket } from '~/lib/socket'
import { CommentModel, CommentsResponse } from '~/types/comment.type'

const FLASH_DURATION_MS = 1600

interface UseLessonCommentSocketOptions {
    lessonId: string
    isCommentsOpen: boolean
}

export const useLessonCommentSocket = ({ lessonId, isCommentsOpen }: UseLessonCommentSocketOptions) => {
    const queryClient = useQueryClient()

    const joinedLessonIdRef = useRef<string | null>(null)
    const isCommentsOpenRef = useRef(isCommentsOpen)
    const flashTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

    const [flashingIds, setFlashingIds] = useState<Set<string>>(new Set())
    const [unreadCount, setUnreadCount] = useState(0)

    useEffect(() => {
        isCommentsOpenRef.current = isCommentsOpen
        if (isCommentsOpen) {
            setUnreadCount(0)
        }
    }, [isCommentsOpen])

    const triggerFlash = useCallback((commentId: string) => {
        const existingTimer = flashTimersRef.current.get(commentId)
        if (existingTimer) {
            clearTimeout(existingTimer)
        }

        setFlashingIds((prev) => {
            const next = new Set(prev)
            next.add(commentId)
            return next
        })

        const timer = setTimeout(() => {
            flashTimersRef.current.delete(commentId)
            setFlashingIds((prev) => {
                if (!prev.has(commentId)) return prev
                const next = new Set(prev)
                next.delete(commentId)
                return next
            })
        }, FLASH_DURATION_MS)

        flashTimersRef.current.set(commentId, timer)
    }, [])

    const adjustParentChildrenCount = useCallback(
        (targetLessonId: string, parentId: string, delta: number) => {
            const cachedQueries = queryClient.getQueriesData<InfiniteData<CommentsResponse>>({
                queryKey: queryKeys.lessonComments.byLesson(targetLessonId),
            })

            for (const [key, oldData] of cachedQueries) {
                if (!oldData) continue

                let changed = false
                const nextPages = oldData.pages.map((page) => {
                    let pageChanged = false
                    const nextItems = page.data.map((item) => {
                        if (item.id === parentId) {
                            pageChanged = true
                            changed = true
                            return {
                                ...item,
                                children_count: Math.max(0, (item.children_count ?? 0) + delta),
                            }
                        }
                        return item
                    })

                    return pageChanged ? { ...page, data: nextItems } : page
                })

                if (changed) {
                    queryClient.setQueryData<InfiniteData<CommentsResponse>>(key, {
                        ...oldData,
                        pages: nextPages,
                    })
                }
            }
        },
        [queryClient],
    )

    // Join room ONLY when user opens comments on the current lesson.
    useEffect(() => {
        if (!lessonId || !isCommentsOpen) return
        if (joinedLessonIdRef.current === lessonId) return

        const socket = getSocket()

        if (!socket.connected) {
            socket.connect()
        }

        socket.emit('comment:join', { lesson_id: lessonId })
        joinedLessonIdRef.current = lessonId
    }, [lessonId, isCommentsOpen])

    // Leave room ONLY when switching lesson or unmounting learning page.
    useEffect(() => {
        const currentTimers = flashTimersRef.current

        return () => {
            const joinedId = joinedLessonIdRef.current
            if (joinedId) {
                const socket = getSocket()
                if (socket.connected) {
                    socket.emit('comment:leave', { lesson_id: joinedId })
                }
                joinedLessonIdRef.current = null
            }

            currentTimers.forEach((timer) => clearTimeout(timer))
            currentTimers.clear()
            setFlashingIds(new Set())
            setUnreadCount(0)
        }
    }, [lessonId])

    // Subscribe to realtime comment events for the active lesson
    useEffect(() => {
        if (!lessonId) return

        const socket = getSocket()

        const handleReconnect = () => {
            if (joinedLessonIdRef.current === lessonId) {
                socket.emit('comment:join', { lesson_id: lessonId })
            }
        }

        const handleCommentCreated = (payload: CommentRealtimePayload) => {
            if (payload.lesson_id !== lessonId) return

            const incoming: CommentModel = payload.comment
            const targetKey = queryKeys.lessonComments.list(lessonId, incoming.parent_id)
            const existingList = queryClient.getQueryData<InfiniteData<CommentsResponse>>(targetKey)

            let alreadyInCache = false

            if (existingList) {
                alreadyInCache = existingList.pages.some((page) => page.data.some((item) => item.id === incoming.id))

                if (!alreadyInCache) {
                    const updatedPages = existingList.pages.map((page, index) => {
                        const isRoot = incoming.parent_id === null

                        if (isRoot && index === 0) {
                            return {
                                ...page,
                                data: [incoming, ...page.data],
                                meta: {
                                    ...page.meta,
                                    total_count: page.meta.total_count + 1,
                                },
                            }
                        }

                        if (!isRoot && index === existingList.pages.length - 1) {
                            return {
                                ...page,
                                data: [...page.data, incoming],
                                meta: {
                                    ...page.meta,
                                    total_count: page.meta.total_count + 1,
                                },
                            }
                        }

                        if (index === 0) {
                            return {
                                ...page,
                                meta: {
                                    ...page.meta,
                                    total_count: page.meta.total_count + 1,
                                },
                            }
                        }

                        return page
                    })

                    queryClient.setQueryData<InfiniteData<CommentsResponse>>(targetKey, {
                        ...existingList,
                        pages: updatedPages,
                    })
                }
            }

            if (incoming.parent_id && !alreadyInCache) {
                adjustParentChildrenCount(lessonId, incoming.parent_id, 1)
                if (!existingList) {
                    triggerFlash(incoming.parent_id)
                }
            }

            triggerFlash(incoming.id)

            if (!isCommentsOpenRef.current) {
                setUnreadCount((prev) => prev + 1)
            }
        }

        const handleCommentUpdated = (payload: CommentRealtimePayload) => {
            if (payload.lesson_id !== lessonId) return

            const updated = payload.comment
            const targetKey = queryKeys.lessonComments.list(lessonId, updated.parent_id)

            queryClient.setQueryData<InfiniteData<CommentsResponse>>(targetKey, (oldData) => {
                if (!oldData) return oldData

                return {
                    ...oldData,
                    pages: oldData.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
                    })),
                }
            })
        }

        const handleCommentDeleted = (payload: CommentDeletedPayload) => {
            if (payload.lesson_id !== lessonId) return

            const { comment_id, parent_id } = payload
            const targetKey = queryKeys.lessonComments.list(lessonId, parent_id)

            let existedInTarget = false

            queryClient.setQueryData<InfiniteData<CommentsResponse>>(targetKey, (oldData) => {
                if (!oldData) return oldData

                const nextPages = oldData.pages.map((page, index) => {
                    const filtered = page.data.filter((item) => item.id !== comment_id)
                    if (filtered.length !== page.data.length) {
                        existedInTarget = true
                    }

                    return {
                        ...page,
                        data: filtered,
                        meta:
                            index === 0
                                ? {
                                      ...page.meta,
                                      total_count: Math.max(0, page.meta.total_count - 1),
                                  }
                                : page.meta,
                    }
                })

                return {
                    ...oldData,
                    pages: nextPages,
                }
            })

            queryClient.removeQueries({
                queryKey: queryKeys.lessonComments.list(lessonId, comment_id),
            })

            if (parent_id && existedInTarget) {
                adjustParentChildrenCount(lessonId, parent_id, -1)
            } else if (parent_id && !queryClient.getQueryData(targetKey)) {
                adjustParentChildrenCount(lessonId, parent_id, -1)
            }
        }

        socket.on('connect', handleReconnect)
        socket.on('comment:created', handleCommentCreated)
        socket.on('comment:updated', handleCommentUpdated)
        socket.on('comment:deleted', handleCommentDeleted)

        return () => {
            socket.off('connect', handleReconnect)
            socket.off('comment:created', handleCommentCreated)
            socket.off('comment:updated', handleCommentUpdated)
            socket.off('comment:deleted', handleCommentDeleted)
        }
    }, [adjustParentChildrenCount, lessonId, queryClient, triggerFlash])

    return {
        flashingIds,
        unreadCount,
        triggerFlash,
    }
}
