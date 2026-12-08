'use client'

import React, { useState } from 'react'
import { Send } from 'lucide-react'

import {
    CommentAttachmentPreviewList,
    CommentAttachmentTrigger,
    useCommentAttachments,
} from '~/components/comment-editor/CommentAttachmentControls'
import TiptapCommentEditor, { CommentEditorPayload } from '~/components/comment-editor/TiptapCommentEditor'
import { Button } from '~/components/ui/button'
import { Spinner } from '~/components/ui/spinner'
import { CommentAttachmentInput, CommentAttachmentModel, CommentMentionModel } from '~/types/comment.type'

export interface BlogCommentSubmitPayload extends CommentEditorPayload {
    attachments: CommentAttachmentInput[]
    keepAttachmentIds: string[]
}

interface BlogCommentFormProps {
    blogId: string
    initialMarkdown?: string
    initialMentions?: CommentMentionModel[]
    initialAttachments?: CommentAttachmentModel[]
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
    onSubmit: (payload: BlogCommentSubmitPayload) => void
    onCancel?: () => void
}

const BlogCommentForm: React.FC<BlogCommentFormProps> = ({
    blogId,
    initialMarkdown = '',
    initialMentions,
    initialAttachments,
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

    const { items, isUploading, canAddMore, newAttachments, keepAttachmentIds, handleSelectFiles, removeAttachment } =
        useCommentAttachments(initialAttachments)

    const hasContent = Boolean(payload.markdown.trim()) || items.length > 0

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (isUploading) return

        const trimmed = payload.markdown.trim()
        if (!trimmed && items.length === 0) {
            setErrorMessage('Vui lòng nhập nội dung hoặc đính kèm ít nhất 1 ảnh')
            return
        }

        setErrorMessage(null)
        onSubmit({
            markdown: trimmed,
            mentionedUserIds: payload.mentionedUserIds,
            attachments: newAttachments,
            keepAttachmentIds,
        })
    }

    return (
        <form onSubmit={handleFormSubmit} className="space-y-2">
            <TiptapCommentEditor
                targetType="BLOG"
                targetId={blogId}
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

            <CommentAttachmentPreviewList
                items={items}
                disabled={isSubmitting}
                onRemove={(localId) => {
                    removeAttachment(localId)
                    if (errorMessage) setErrorMessage(null)
                }}
            />

            {errorMessage && <p className="text-destructive text-xs font-medium">{errorMessage}</p>}

            <div className="flex items-center justify-between gap-2">
                <CommentAttachmentTrigger
                    disabled={isSubmitting}
                    canAddMore={canAddMore}
                    onFilesSelected={(files) => {
                        if (errorMessage) setErrorMessage(null)
                        void handleSelectFiles(files)
                    }}
                />

                <div className="flex items-center gap-2">
                    {showCancel && onCancel && (
                        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>
                            Hủy
                        </Button>
                    )}
                    <Button
                        type="submit"
                        size="sm"
                        disabled={isSubmitting || isUploading || !hasContent}
                        className="gap-1.5"
                    >
                        {isSubmitting || isUploading ? <Spinner className="size-3.5" /> : <Send className="size-3.5" />}
                        <span>{isUploading ? 'Đang tải ảnh...' : submitLabel}</span>
                    </Button>
                </div>
            </div>
        </form>
    )
}

export default BlogCommentForm
