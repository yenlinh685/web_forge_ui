'use client'

import React, { useState } from 'react'
import { Send } from 'lucide-react'

import TiptapCommentEditor, { CommentEditorPayload } from '~/components/comment-editor/TiptapCommentEditor'
import { Button } from '~/components/ui/button'
import { Spinner } from '~/components/ui/spinner'
import { CommentMentionModel } from '~/types/comment.type'

interface CommentFormProps {
    lessonId: string
    initialMarkdown?: string
    initialMentions?: CommentMentionModel[]
    initialReplyTarget?: {
        id: string
        label: string
        nickname: string
    } | null
    placeholder?: string
    submitLabel?: string
    autoFocus?: boolean
    isSubmitting: boolean
    showCancel?: boolean
    onSubmit: (payload: CommentEditorPayload) => void
    onCancel?: () => void
}

const CommentForm: React.FC<CommentFormProps> = ({
    lessonId,
    initialMarkdown = '',
    initialMentions,
    initialReplyTarget = null,
    placeholder,
    submitLabel = 'Gửi bình luận',
    autoFocus = false,
    isSubmitting,
    showCancel = false,
    onSubmit,
    onCancel,
}) => {
    const [payload, setPayload] = useState<CommentEditorPayload>({
        markdown: initialMarkdown,
        mentionedUserIds: [],
    })
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        const trimmed = payload.markdown.trim()
        if (!trimmed) {
            setErrorMessage('Vui lòng nhập nội dung bình luận')
            return
        }

        setErrorMessage(null)
        onSubmit({
            markdown: trimmed,
            mentionedUserIds: payload.mentionedUserIds,
        })
    }

    return (
        <form onSubmit={handleFormSubmit} className="space-y-2">
            <TiptapCommentEditor
                lessonId={lessonId}
                initialMarkdown={initialMarkdown}
                initialMentions={initialMentions}
                initialReplyTarget={initialReplyTarget}
                placeholder={placeholder}
                autoFocus={autoFocus}
                onChange={(next) => {
                    setPayload(next)
                    if (errorMessage) setErrorMessage(null)
                }}
            />

            {errorMessage && <p className="text-destructive text-xs font-medium">{errorMessage}</p>}

            <div className="flex items-center justify-end gap-2">
                {showCancel && onCancel && (
                    <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>
                        Hủy
                    </Button>
                )}
                <Button type="submit" size="sm" disabled={isSubmitting || !payload.markdown.trim()} className="gap-1.5">
                    {isSubmitting ? <Spinner className="size-3.5" /> : <Send className="size-3.5" />}
                    <span>{submitLabel}</span>
                </Button>
            </div>
        </form>
    )
}

export default CommentForm
