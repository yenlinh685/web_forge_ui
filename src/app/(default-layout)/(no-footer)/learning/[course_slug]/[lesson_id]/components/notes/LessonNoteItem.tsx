'use client'

import React, { useState } from 'react'
import { Pencil, Play, Trash2 } from 'lucide-react'
import moment from 'moment-timezone'

import Markdown from '~/components/markdown/Markdown'
import { Button } from '~/components/ui/button'
import { Spinner } from '~/components/ui/spinner'
import { formatTimestamp } from '~/helper/formatDuration'
import { cn } from '~/lib/utils'
import { LessonNoteModel } from '~/types/note.type'

interface LessonNoteItemProps {
    note: LessonNoteModel
    isVideoLesson: boolean
    isDeleting: boolean
    onSeekTo?: (seconds: number) => void
    onEdit: (note: LessonNoteModel) => void
    onDelete: (noteId: string) => void
}

const LessonNoteItem: React.FC<LessonNoteItemProps> = ({
    note,
    isVideoLesson,
    isDeleting,
    onSeekTo,
    onEdit,
    onDelete,
}) => {
    const [confirmingDelete, setConfirmingDelete] = useState(false)

    const canSeek = isVideoLesson && note.lesson_time !== null && note.lesson_time !== undefined

    const handleCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!canSeek || note.lesson_time === null) return

        const target = e.target as HTMLElement
        if (target.closest('button, a, pre, code')) {
            return
        }

        onSeekTo?.(note.lesson_time)
    }

    const formattedUpdatedAt = moment(note.updated_at || note.created_at)
        .tz('Asia/Ho_Chi_Minh')
        .format('HH:mm · DD/MM/YYYY')

    return (
        <div
            onClick={handleCardClick}
            className={cn(
                'border-border bg-card group rounded-xl border p-3 transition-colors',
                canSeek && 'hover:border-primary/40 hover:bg-accent/40 cursor-pointer',
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                    {canSeek && note.lesson_time !== null && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation()
                                onSeekTo?.(note.lesson_time!)
                            }}
                            className="bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold transition-colors"
                            title={`Tua đến ${formatTimestamp(note.lesson_time)}`}
                        >
                            <Play className="size-3 fill-current" />
                            <span>{formatTimestamp(note.lesson_time)}</span>
                        </button>
                    )}

                    <h4 className="text-foreground text-sm leading-snug font-semibold break-words">{note.title}</h4>
                </div>

                <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => {
                        e.stopPropagation()
                    }}
                >
                    {confirmingDelete ? (
                        <>
                            <Button
                                type="button"
                                variant="destructive"
                                size="xs"
                                className="h-6 px-2 text-xs"
                                disabled={isDeleting}
                                onClick={() => onDelete(note.id)}
                            >
                                {isDeleting ? <Spinner className="size-3" /> : 'Xóa'}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                className="h-6 px-2 text-xs"
                                disabled={isDeleting}
                                onClick={() => setConfirmingDelete(false)}
                            >
                                Hủy
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                className="text-muted-foreground hover:text-foreground size-7"
                                title="Chỉnh sửa ghi chú"
                                aria-label="Chỉnh sửa ghi chú"
                                onClick={() => onEdit(note)}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                className="text-muted-foreground hover:text-destructive size-7"
                                title="Xóa ghi chú"
                                aria-label="Xóa ghi chú"
                                onClick={() => setConfirmingDelete(true)}
                            >
                                <Trash2 className="size-3.5" />
                            </Button>
                        </>
                    )}
                </div>
            </div>

            <div className="text-foreground/90 mt-2 text-sm break-words">
                <Markdown allowHtml={false}>{note.content}</Markdown>
            </div>

            <div className="text-muted-foreground mt-2.5 flex items-center justify-between text-[11px]">
                <span>{formattedUpdatedAt}</span>
                {canSeek && <span className="opacity-0 transition-opacity group-hover:opacity-100">Click để tua</span>}
            </div>
        </div>
    )
}

export default LessonNoteItem
