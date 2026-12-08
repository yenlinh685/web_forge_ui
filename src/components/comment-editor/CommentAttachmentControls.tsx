'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '~/components/ui/button'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { uploadImageToS3 } from '~/services/s3Service'
import { CommentAttachmentInput, CommentAttachmentModel } from '~/types/comment.type'

const MAX_COMMENT_ATTACHMENTS = 5

export interface CommentAttachmentDraft {
    localId: string
    existingId?: string
    upload_id?: string
    url: string
    file_name?: string | null
    mime_type?: string | null
    file_size?: number | null
    isUploading: boolean
}

export const useCommentAttachments = (initialAttachments: CommentAttachmentModel[] = []) => {
    const [items, setItems] = useState<CommentAttachmentDraft[]>(() =>
        initialAttachments.map((att) => ({
            localId: att.id,
            existingId: att.id,
            url: att.file_url,
            file_name: att.file_name,
            mime_type: att.mime_type,
            file_size: att.file_size,
            isUploading: false,
        })),
    )

    const objectUrlsRef = useRef<Set<string>>(new Set())

    useEffect(() => {
        const urls = objectUrlsRef.current
        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url))
            urls.clear()
        }
    }, [])

    /**
     * Upload ngay từng ảnh được chọn lên RustFS (folder comments) và cập nhật preview
     */
    const handleSelectFiles = async (files: FileList | File[]) => {
        const fileList = Array.from(files)
        if (fileList.length === 0) return

        const remainingSlots = MAX_COMMENT_ATTACHMENTS - items.length
        if (remainingSlots <= 0) {
            toast.error(`Mỗi bình luận tối đa ${MAX_COMMENT_ATTACHMENTS} ảnh`)
            return
        }

        const selectedFiles = fileList.slice(0, remainingSlots)
        if (fileList.length > remainingSlots) {
            toast.warning(`Chỉ thêm được ${remainingSlots} ảnh (tối đa ${MAX_COMMENT_ATTACHMENTS} ảnh/bình luận)`)
        }

        for (const file of selectedFiles) {
            const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
            const previewUrl = URL.createObjectURL(file)
            objectUrlsRef.current.add(previewUrl)

            setItems((prev) => [
                ...prev,
                {
                    localId,
                    url: previewUrl,
                    file_name: file.name,
                    mime_type: file.type,
                    file_size: file.size,
                    isUploading: true,
                },
            ])

            try {
                const uploaded = await uploadImageToS3(file, 'comments')

                setItems((prev) =>
                    prev.map((item) =>
                        item.localId === localId
                            ? {
                                  ...item,
                                  upload_id: uploaded.upload_id,
                                  url: uploaded.url,
                                  isUploading: false,
                              }
                            : item,
                    ),
                )
            } catch (error) {
                setItems((prev) => prev.filter((item) => item.localId !== localId))
                handleApiError(error)
            } finally {
                URL.revokeObjectURL(previewUrl)
                objectUrlsRef.current.delete(previewUrl)
            }
        }
    }

    const removeAttachment = (localId: string) => {
        setItems((prev) => prev.filter((item) => item.localId !== localId))
    }

    const isUploading = items.some((item) => item.isUploading)

    const newAttachments: CommentAttachmentInput[] = items
        .filter((item): item is CommentAttachmentDraft & { upload_id: string } => Boolean(item.upload_id))
        .map((item) => ({
            upload_id: item.upload_id,
            file_name: item.file_name ?? undefined,
            mime_type: item.mime_type ?? undefined,
            file_size: item.file_size ?? undefined,
        }))

    const keepAttachmentIds: string[] = items.map((item) => item.existingId).filter((id): id is string => Boolean(id))

    return {
        items,
        isUploading,
        canAddMore: items.length < MAX_COMMENT_ATTACHMENTS,
        newAttachments,
        keepAttachmentIds,
        handleSelectFiles,
        removeAttachment,
    }
}

interface CommentAttachmentTriggerProps {
    disabled?: boolean
    canAddMore: boolean
    onFilesSelected: (files: FileList) => void
}

export const CommentAttachmentTrigger: React.FC<CommentAttachmentTriggerProps> = ({
    disabled = false,
    canAddMore,
    onFilesSelected,
}) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                        onFilesSelected(e.target.files)
                    }
                    e.target.value = ''
                }}
            />
            <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || !canAddMore}
                onClick={() => fileInputRef.current?.click()}
                className="text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2.5 text-xs"
            >
                <ImagePlus className="size-4" />
                <span>Đính kèm ảnh</span>
            </Button>
        </>
    )
}

interface CommentAttachmentPreviewListProps {
    items: CommentAttachmentDraft[]
    disabled?: boolean
    onRemove: (localId: string) => void
}

export const CommentAttachmentPreviewList: React.FC<CommentAttachmentPreviewListProps> = ({
    items,
    disabled = false,
    onRemove,
}) => {
    if (items.length === 0) return null

    return (
        <div className="flex flex-wrap gap-2 pt-1">
            {items.map((item) => (
                <div
                    key={item.localId}
                    className="border-border bg-muted/40 relative size-18 overflow-hidden rounded-lg border"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.file_name || 'attachment'} className="size-full object-cover" />

                    {item.isUploading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                            <Spinner className="size-4 text-white" />
                        </div>
                    )}

                    <button
                        type="button"
                        disabled={disabled}
                        aria-label="Xóa ảnh đính kèm"
                        onClick={() => onRemove(item.localId)}
                        className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/65 text-white transition-colors hover:bg-black/85"
                    >
                        <X className="size-3" />
                    </button>
                </div>
            ))}
        </div>
    )
}
