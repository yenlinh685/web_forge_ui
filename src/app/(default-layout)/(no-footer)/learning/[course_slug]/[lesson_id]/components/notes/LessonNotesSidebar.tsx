'use client'

import React, { useEffect, useState } from 'react'
import InfiniteScroll from 'react-infinite-scroll-component'
import { Plus, StickyNote, X } from 'lucide-react'
import { toast } from 'sonner'

import LessonNoteForm from './LessonNoteForm'
import LessonNoteItem from './LessonNoteItem'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { SidebarContent, SidebarHeader, useSidebar } from '~/components/ui/sidebar'
import { Skeleton } from '~/components/ui/skeleton'
import { Spinner } from '~/components/ui/spinner'
import { formatTimestamp } from '~/helper/formatDuration'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as lessonNoteServices from '~/services/lessonNoteService'
import { LessonNoteModel, LessonNoteSort } from '~/types/note.type'

const NOTES_LIMIT = 15
const NOTES_SCROLL_TARGET_ID = 'lesson-notes-scroll-container'

export interface CreateNoteRequest {
    id: number
    lessonTime: number
}

interface LessonNotesSidebarProps {
    lessonId: string
    isVideoLesson: boolean
    currentVideoSecond: number
    createRequest?: CreateNoteRequest | null
    onCreateRequestHandled?: () => void
    onSeekTo?: (seconds: number) => void
    onPauseVideo?: () => void
    onGetCurrentVideoTime?: () => number
}

const LessonNotesSidebar: React.FC<LessonNotesSidebarProps> = ({
    lessonId,
    isVideoLesson,
    currentVideoSecond,
    createRequest,
    onCreateRequestHandled,
    onSeekTo,
    onPauseVideo,
    onGetCurrentVideoTime,
}) => {
    const queryClient = useQueryClient()
    const { isMobile, setOpen, setOpenMobile } = useSidebar()

    const [sort, setSort] = useState<LessonNoteSort>('newest')
    const [isCreating, setIsCreating] = useState(false)
    const [draftLessonTime, setDraftLessonTime] = useState<number | null>(null)
    const [editingNote, setEditingNote] = useState<LessonNoteModel | null>(null)
    const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null)

    const {
        data: notesPages,
        isLoading,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteQuery({
        queryKey: queryKeys.lessonNotes.byLesson(lessonId, sort),
        queryFn: ({ pageParam }) =>
            lessonNoteServices.getLessonNotes({
                lessonId,
                sort,
                limit: NOTES_LIMIT,
                cursor: pageParam,
            }),
        getNextPageParam: (lastPage) => {
            if (!lastPage.meta.pagination.has_next_page) {
                return undefined
            }
            return lastPage.meta.pagination.next_cursor ?? undefined
        },
        initialPageParam: undefined as string | undefined,
        enabled: Boolean(lessonId),
    })

    const notes = notesPages?.pages.flatMap((page) => page.data) ?? []
    const totalCount = notesPages?.pages[0]?.meta.total_count ?? notes.length

    // Reset form state when switching lesson
    useEffect(() => {
        setIsCreating(false)
        setEditingNote(null)
        setDraftLessonTime(null)
    }, [lessonId])

    // Open sidebar and pre-fill timestamp when triggered from LessonVideo button
    useEffect(() => {
        if (!createRequest) return

        if (isMobile) {
            setOpenMobile(true)
        } else {
            setOpen(true)
        }

        setEditingNote(null)
        setDraftLessonTime(createRequest.lessonTime)
        setIsCreating(true)
        onCreateRequestHandled?.()
    }, [createRequest, isMobile, onCreateRequestHandled, setOpen, setOpenMobile])

    const invalidateNotes = () => {
        return queryClient.invalidateQueries({
            queryKey: queryKeys.lessonNotes.byLesson(lessonId),
        })
    }

    const createMutation = useMutation({
        mutationFn: lessonNoteServices.createLessonNote,
        onSuccess: async () => {
            await invalidateNotes()
            setIsCreating(false)
            setDraftLessonTime(null)
            toast.success('Đã tạo ghi chú')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const updateMutation = useMutation({
        mutationFn: lessonNoteServices.updateLessonNote,
        onSuccess: async () => {
            await invalidateNotes()
            setEditingNote(null)
            toast.success('Đã cập nhật ghi chú')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: lessonNoteServices.deleteLessonNote,
        onMutate: ({ noteId }) => {
            setDeletingNoteId(noteId)
        },
        onSuccess: async () => {
            await invalidateNotes()
            toast.success('Đã xóa ghi chú')
        },
        onError: (error) => {
            handleApiError(error)
        },
        onSettled: () => {
            setDeletingNoteId(null)
        },
    })

    const handleOpenCreateForm = () => {
        setEditingNote(null)

        if (isVideoLesson) {
            onPauseVideo?.()
            const capturedSecond = onGetCurrentVideoTime ? onGetCurrentVideoTime() : currentVideoSecond
            setDraftLessonTime(Math.max(0, Math.floor(capturedSecond)))
        } else {
            setDraftLessonTime(null)
        }

        setIsCreating(true)
    }

    const handleSeekToNote = (seconds: number) => {
        onSeekTo?.(seconds)
        if (isMobile) {
            setOpenMobile(false)
        }
    }

    const handleCloseSidebar = () => {
        if (isMobile) {
            setOpenMobile(false)
        } else {
            setOpen(false)
        }
    }

    const sortOptions: { value: LessonNoteSort; label: string }[] = [
        { value: 'newest', label: 'Mới nhất' },
        { value: 'oldest', label: 'Cũ nhất' },
    ]

    return (
        <div className="flex h-full flex-col">
            <SidebarHeader className="border-border shrink-0 gap-3 border-b p-3">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <StickyNote className="text-primary size-4" />
                        <h3 className="text-base font-semibold">Ghi chú</h3>
                        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                            {totalCount}
                        </span>
                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={handleCloseSidebar}
                        aria-label="Đóng ghi chú"
                    >
                        <X className="size-4" />
                    </Button>
                </div>

                <Button
                    type="button"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={handleOpenCreateForm}
                    disabled={isCreating}
                >
                    <Plus className="size-4" />
                    <span>
                        {isVideoLesson ? `Tạo ghi chú tại ${formatTimestamp(currentVideoSecond)}` : 'Tạo ghi chú mới'}
                    </span>
                </Button>

                <div className="flex items-center gap-1">
                    {sortOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setSort(option.value)}
                            className={cn(
                                'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                                sort === option.value
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </SidebarHeader>

            <SidebarContent id={NOTES_SCROLL_TARGET_ID} className="flex-1 space-y-3 overflow-y-auto p-3">
                {isCreating && (
                    <LessonNoteForm
                        key={`create-${draftLessonTime ?? 'none'}`}
                        isVideoLesson={isVideoLesson}
                        initialLessonTime={draftLessonTime}
                        currentVideoSecond={currentVideoSecond}
                        isSubmitting={createMutation.isPending}
                        submitLabel="Lưu ghi chú"
                        onGetCurrentVideoTime={onGetCurrentVideoTime}
                        onCancel={() => {
                            setIsCreating(false)
                            setDraftLessonTime(null)
                        }}
                        onSubmit={(values) => {
                            createMutation.mutate({
                                lessonId,
                                title: values.title,
                                content: values.content,
                                lesson_time: values.lesson_time,
                            })
                        }}
                    />
                )}

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-28 w-full rounded-xl" />
                        <Skeleton className="h-28 w-full rounded-xl" />
                    </div>
                ) : notes.length === 0 && !isCreating ? (
                    <div className="border-border flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center">
                        <StickyNote className="text-muted-foreground/60 mb-2 size-8" />
                        <p className="text-sm font-medium">Chưa có ghi chú nào</p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            {isVideoLesson
                                ? 'Bấm nút tạo ghi chú để lưu lại ý chính kèm mốc thời gian video.'
                                : 'Tạo ghi chú để lưu lại kiến thức quan trọng trong bài học này.'}
                        </p>
                    </div>
                ) : (
                    <InfiniteScroll
                        dataLength={notes.length}
                        next={() => {
                            if (!isFetchingNextPage) {
                                fetchNextPage()
                            }
                        }}
                        hasMore={Boolean(hasNextPage)}
                        scrollableTarget={NOTES_SCROLL_TARGET_ID}
                        loader={
                            <div className="flex items-center justify-center py-3">
                                <Spinner className="size-4" />
                            </div>
                        }
                        className="space-y-3 overflow-visible!"
                    >
                        {notes.map((note) =>
                            editingNote?.id === note.id ? (
                                <LessonNoteForm
                                    key={`edit-${note.id}`}
                                    isVideoLesson={isVideoLesson}
                                    initialTitle={note.title}
                                    initialContent={note.content}
                                    initialLessonTime={note.lesson_time}
                                    currentVideoSecond={currentVideoSecond}
                                    isSubmitting={updateMutation.isPending}
                                    submitLabel="Cập nhật"
                                    onGetCurrentVideoTime={onGetCurrentVideoTime}
                                    onCancel={() => setEditingNote(null)}
                                    onSubmit={(values) => {
                                        updateMutation.mutate({
                                            lessonId,
                                            noteId: note.id,
                                            title: values.title,
                                            content: values.content,
                                            lesson_time: values.lesson_time,
                                        })
                                    }}
                                />
                            ) : (
                                <LessonNoteItem
                                    key={note.id}
                                    note={note}
                                    isVideoLesson={isVideoLesson}
                                    isDeleting={deletingNoteId === note.id}
                                    onSeekTo={handleSeekToNote}
                                    onEdit={(targetNote) => {
                                        setIsCreating(false)
                                        setEditingNote(targetNote)
                                    }}
                                    onDelete={(noteId) => {
                                        deleteMutation.mutate({ lessonId, noteId })
                                    }}
                                />
                            ),
                        )}
                    </InfiniteScroll>
                )}
            </SidebarContent>
        </div>
    )
}

export default LessonNotesSidebar
