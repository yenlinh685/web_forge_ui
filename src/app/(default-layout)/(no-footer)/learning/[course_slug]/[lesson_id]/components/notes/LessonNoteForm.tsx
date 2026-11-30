'use client'

import React, { useState } from 'react'
import { Clock, RefreshCw } from 'lucide-react'

import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import { formatTimestamp } from '~/helper/formatDuration'

interface LessonNoteFormProps {
    isVideoLesson: boolean
    initialTitle?: string
    initialContent?: string
    initialLessonTime?: number | null
    currentVideoSecond: number
    isSubmitting: boolean
    submitLabel: string
    onSubmit: (values: { title: string; content: string; lesson_time: number | null }) => void
    onCancel: () => void
    onGetCurrentVideoTime?: () => number
}

const LessonNoteForm: React.FC<LessonNoteFormProps> = ({
    isVideoLesson,
    initialTitle = '',
    initialContent = '',
    initialLessonTime = null,
    currentVideoSecond,
    isSubmitting,
    submitLabel,
    onSubmit,
    onCancel,
    onGetCurrentVideoTime,
}) => {
    const [title, setTitle] = useState(initialTitle)
    const [content, setContent] = useState(initialContent)
    const [lessonTime, setLessonTime] = useState<number | null>(
        isVideoLesson ? (initialLessonTime ?? currentVideoSecond) : null,
    )
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const handleSyncCurrentTime = () => {
        const liveSecond = onGetCurrentVideoTime ? onGetCurrentVideoTime() : currentVideoSecond
        setLessonTime(Math.max(0, Math.floor(liveSecond)))
    }

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        const trimmedTitle = title.trim()
        const trimmedContent = content.trim()

        if (!trimmedTitle) {
            setErrorMessage('Vui lòng nhập tiêu đề ghi chú')
            return
        }

        if (!trimmedContent) {
            setErrorMessage('Vui lòng nhập nội dung ghi chú')
            return
        }

        setErrorMessage(null)

        onSubmit({
            title: trimmedTitle,
            content: trimmedContent,
            lesson_time: isVideoLesson ? Math.max(0, Math.floor(lessonTime ?? 0)) : null,
        })
    }

    return (
        <form onSubmit={handleFormSubmit} className="border-border bg-card space-y-3 rounded-xl border p-3 shadow-xs">
            {isVideoLesson && lessonTime !== null && (
                <div className="flex items-center justify-between gap-2">
                    <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
                        <Clock className="size-3.5" />
                        <span>Tại {formatTimestamp(lessonTime)}</span>
                    </span>

                    {currentVideoSecond !== lessonTime && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="text-muted-foreground hover:text-foreground h-6 gap-1 px-2 text-xs"
                            onClick={handleSyncCurrentTime}
                        >
                            <RefreshCw className="size-3" />
                            <span>Lấy mốc {formatTimestamp(currentVideoSecond)}</span>
                        </Button>
                    )}
                </div>
            )}

            <div className="space-y-1.5">
                <Label htmlFor="lesson-note-title" className="text-xs font-medium">
                    Tiêu đề
                </Label>
                <Input
                    id="lesson-note-title"
                    value={title}
                    onChange={(e) => {
                        setTitle(e.target.value)
                        if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="Nhập tiêu đề ghi chú..."
                    maxLength={255}
                    disabled={isSubmitting}
                    autoFocus
                />
            </div>

            <div className="space-y-1.5">
                <Label className="text-xs font-medium">Nội dung</Label>
                <TiptapMarkdownEditor
                    value={content}
                    onChange={(markdown) => {
                        setContent(markdown)
                        if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="Viết ghi chú của bạn..."
                />
            </div>

            {errorMessage && <p className="text-destructive text-xs font-medium">{errorMessage}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>
                    Hủy
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
                    {isSubmitting && <Spinner className="size-3.5" />}
                    <span>{submitLabel}</span>
                </Button>
            </div>
        </form>
    )
}

export default LessonNoteForm
