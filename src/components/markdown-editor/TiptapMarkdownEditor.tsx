'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
    Bold,
    Code,
    Code2,
    Heading2,
    Heading3,
    ImagePlus,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Undo2,
    Upload,
    X,
} from 'lucide-react'
import { toast } from 'sonner'

import Image from '@tiptap/extension-image'
import { Placeholder } from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { cn } from '~/lib/utils'
import { S3Folder, uploadImageToS3 } from '~/services/s3Service'

interface TiptapMarkdownEditorProps {
    value: string
    onChange: (markdown: string) => void
    placeholder?: string
    className?: string
    editorClassName?: string
    enableImage?: boolean
    imageUploadFolder?: S3Folder
}

interface ToolbarAction {
    label: string
    icon: React.ReactNode
    isActive?: boolean
    disabled?: boolean
    onClick: () => void
}

const TiptapMarkdownEditor: React.FC<TiptapMarkdownEditorProps> = ({
    value,
    onChange,
    placeholder = 'Nhập nội dung ghi chú ...',
    className,
    editorClassName,
    enableImage = true,
    imageUploadFolder = 'blogs',
}) => {
    const lastEmittedValueRef = useRef<string>(value)
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    const uploadImageHandlerRef = useRef<(file: File) => Promise<void>>(async () => {})

    const [isImagePanelOpen, setIsImagePanelOpen] = useState(false)
    const [imageUrl, setImageUrl] = useState('')
    const [isUploadingImage, setIsUploadingImage] = useState(false)

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3],
                },
            }),
            Image.configure({
                inline: false,
                allowBase64: false,
                HTMLAttributes: {
                    class: 'border-border my-3 max-h-96 rounded-lg border object-contain',
                },
            }),
            Markdown,
            Placeholder.configure({
                placeholder,
            }),
        ],
        content: value,
        contentType: 'markdown',
        editorProps: {
            handlePaste: (_view, event) => {
                if (!enableImage) return false
                const items = Array.from(event.clipboardData?.items ?? [])
                const imageItem = items.find((item) => item.type.startsWith('image/'))
                const file = imageItem?.getAsFile()

                if (!file) return false

                event.preventDefault()
                void uploadImageHandlerRef.current(file)
                return true
            },
            handleDrop: (_view, event) => {
                if (!enableImage) return false
                const files = Array.from(event.dataTransfer?.files ?? [])
                const imageFile = files.find((file) => file.type.startsWith('image/'))

                if (!imageFile) return false

                event.preventDefault()
                void uploadImageHandlerRef.current(imageFile)
                return true
            },
        },
        onUpdate: ({ editor: currentEditor }) => {
            const markdown = currentEditor.getMarkdown()
            lastEmittedValueRef.current = markdown
            onChange(markdown)
        },
    })

    useEffect(() => {
        uploadImageHandlerRef.current = async (file: File) => {
            if (!editor) return

            setIsUploadingImage(true)
            try {
                const uploaded = await uploadImageToS3(file, imageUploadFolder)
                editor.chain().focus().setImage({ src: uploaded.url, alt: file.name }).run()
                setIsImagePanelOpen(false)
            } catch (error) {
                handleApiError(error)
            } finally {
                setIsUploadingImage(false)
            }
        }
    }, [editor, imageUploadFolder])

    useEffect(() => {
        if (!editor) return

        if (value !== lastEmittedValueRef.current) {
            lastEmittedValueRef.current = value
            editor.commands.setContent(value || '', { contentType: 'markdown' })
        }
    }, [editor, value])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''

        if (!file) return
        void uploadImageHandlerRef.current(file)
    }

    const handleInsertImageUrl = () => {
        if (!editor) return

        const trimmedUrl = imageUrl.trim()
        if (!/^https?:\/\/\S+$/i.test(trimmedUrl)) {
            toast.error('Vui lòng nhập đường dẫn ảnh hợp lệ (bắt đầu bằng http:// hoặc https://)')
            return
        }

        editor.chain().focus().setImage({ src: trimmedUrl }).run()
        setImageUrl('')
        setIsImagePanelOpen(false)
    }

    if (!editor) {
        return (
            <div
                className={cn(
                    'border-input bg-background min-h-36 animate-pulse rounded-lg border p-3 text-sm',
                    className,
                )}
            />
        )
    }

    const toolbarGroups: ToolbarAction[][] = [
        [
            {
                label: 'Tiêu đề 2',
                icon: <Heading2 className="size-3.5" />,
                isActive: editor.isActive('heading', { level: 2 }),
                onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            },
            {
                label: 'Tiêu đề 3',
                icon: <Heading3 className="size-3.5" />,
                isActive: editor.isActive('heading', { level: 3 }),
                onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
            },
        ],
        [
            {
                label: 'In đậm',
                icon: <Bold className="size-3.5" />,
                isActive: editor.isActive('bold'),
                onClick: () => editor.chain().focus().toggleBold().run(),
            },
            {
                label: 'In nghiêng',
                icon: <Italic className="size-3.5" />,
                isActive: editor.isActive('italic'),
                onClick: () => editor.chain().focus().toggleItalic().run(),
            },
            {
                label: 'Gạch ngang',
                icon: <Strikethrough className="size-3.5" />,
                isActive: editor.isActive('strike'),
                onClick: () => editor.chain().focus().toggleStrike().run(),
            },
            {
                label: 'Inline code',
                icon: <Code className="size-3.5" />,
                isActive: editor.isActive('code'),
                onClick: () => editor.chain().focus().toggleCode().run(),
            },
        ],
        [
            {
                label: 'Danh sách chấm',
                icon: <List className="size-3.5" />,
                isActive: editor.isActive('bulletList'),
                onClick: () => editor.chain().focus().toggleBulletList().run(),
            },
            {
                label: 'Danh sách số',
                icon: <ListOrdered className="size-3.5" />,
                isActive: editor.isActive('orderedList'),
                onClick: () => editor.chain().focus().toggleOrderedList().run(),
            },
            {
                label: 'Trích dẫn',
                icon: <Quote className="size-3.5" />,
                isActive: editor.isActive('blockquote'),
                onClick: () => editor.chain().focus().toggleBlockquote().run(),
            },
            {
                label: 'Khối code',
                icon: <Code2 className="size-3.5" />,
                isActive: editor.isActive('codeBlock'),
                onClick: () => editor.chain().focus().toggleCodeBlock().run(),
            },
            ...(enableImage
                ? [
                      {
                          label: 'Chèn ảnh',
                          icon: isUploadingImage ? (
                              <Spinner className="size-3.5" />
                          ) : (
                              <ImagePlus className="size-3.5" />
                          ),
                          isActive: isImagePanelOpen,
                          disabled: isUploadingImage,
                          onClick: () => setIsImagePanelOpen((prev) => !prev),
                      },
                  ]
                : []),
        ],
        [
            {
                label: 'Hoàn tác',
                icon: <Undo2 className="size-3.5" />,
                disabled: !editor.can().undo(),
                onClick: () => editor.chain().focus().undo().run(),
            },
            {
                label: 'Làm lại',
                icon: <Redo2 className="size-3.5" />,
                disabled: !editor.can().redo(),
                onClick: () => editor.chain().focus().redo().run(),
            },
        ],
    ]

    return (
        <div
            className={cn(
                'border-input bg-background focus-within:border-ring focus-within:ring-ring/50 overflow-hidden rounded-lg border transition-[color,box-shadow] focus-within:ring-[3px]',
                className,
            )}
        >
            <div className="border-border bg-muted/40 flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
                {toolbarGroups.map((group, groupIndex) => (
                    <React.Fragment key={groupIndex}>
                        {groupIndex > 0 && <div className="bg-border mx-1 h-4 w-px" />}
                        {group.map((action) => (
                            <Button
                                key={action.label}
                                type="button"
                                variant={action.isActive ? 'secondary' : 'ghost'}
                                size="icon-xs"
                                title={action.label}
                                aria-label={action.label}
                                disabled={action.disabled}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={action.onClick}
                                className={cn(
                                    'size-7 rounded-md',
                                    action.isActive && 'bg-primary/15 text-primary hover:bg-primary/20',
                                )}
                            >
                                {action.icon}
                            </Button>
                        ))}
                    </React.Fragment>
                ))}
            </div>

            {enableImage && isImagePanelOpen && (
                <div className="border-border bg-muted/20 flex flex-col gap-2 border-b px-3 py-2.5 sm:flex-row sm:items-center">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={handleFileChange}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 gap-1.5"
                    >
                        {isUploadingImage ? <Spinner className="size-3.5" /> : <Upload className="size-3.5" />}
                        <span>{isUploadingImage ? 'Đang tải ảnh...' : 'Tải ảnh từ máy'}</span>
                    </Button>

                    <div className="flex flex-1 items-center gap-1.5">
                        <div className="relative flex-1">
                            <Link2 className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                            <Input
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleInsertImageUrl()
                                    }
                                }}
                                placeholder="Hoặc dán URL ảnh (https://...)"
                                className="h-8 bg-white pl-8 text-xs"
                                disabled={isUploadingImage}
                            />
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            disabled={isUploadingImage || !imageUrl.trim()}
                            onClick={handleInsertImageUrl}
                        >
                            Chèn
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Đóng khung chèn ảnh"
                            onClick={() => setIsImagePanelOpen(false)}
                        >
                            <X className="size-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            <div
                className={cn('max-h-60 min-h-32 cursor-text overflow-y-auto px-3 py-2.5', editorClassName)}
                onClick={() => editor.commands.focus()}
            >
                <EditorContent editor={editor} />
            </div>
        </div>
    )
}

export default TiptapMarkdownEditor
