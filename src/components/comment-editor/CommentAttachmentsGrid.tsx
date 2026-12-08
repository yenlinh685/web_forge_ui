'use client'

import React, { useState } from 'react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '~/components/ui/dialog'
import { CommentAttachmentModel } from '~/types/comment.type'

interface CommentAttachmentsGridProps {
    attachments?: CommentAttachmentModel[]
}

const CommentAttachmentsGrid: React.FC<CommentAttachmentsGridProps> = ({ attachments }) => {
    const [previewItem, setPreviewItem] = useState<CommentAttachmentModel | null>(null)

    if (!attachments || attachments.length === 0) {
        return null
    }

    return (
        <>
            <div className="mt-2 flex flex-wrap gap-2">
                {attachments.map((attachment) => (
                    <button
                        key={attachment.id}
                        type="button"
                        onClick={() => setPreviewItem(attachment)}
                        className="border-border group relative overflow-hidden rounded-lg border bg-slate-50 transition-opacity hover:opacity-95"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={attachment.file_url}
                            alt={attachment.file_name || 'Ảnh đính kèm bình luận'}
                            loading="lazy"
                            className="max-h-48 max-w-64 object-cover"
                        />
                    </button>
                ))}
            </div>

            <Dialog open={Boolean(previewItem)} onOpenChange={(open) => !open && setPreviewItem(null)}>
                <DialogContent className="max-h-[90vh] overflow-hidden p-3 sm:max-w-3xl">
                    <DialogHeader className="sr-only">
                        <DialogTitle>{previewItem?.file_name || 'Xem ảnh đính kèm'}</DialogTitle>
                    </DialogHeader>
                    {previewItem && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={previewItem.file_url}
                            alt={previewItem.file_name || 'Ảnh đính kèm bình luận'}
                            className="mx-auto max-h-[82vh] w-auto rounded-lg object-contain"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}

export default CommentAttachmentsGrid
