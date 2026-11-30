'use client'

import React, { useEffect, useRef } from 'react'
import {
    Bold,
    Code,
    Code2,
    Heading2,
    Heading3,
    Italic,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Undo2,
} from 'lucide-react'

import { Placeholder } from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'

interface TiptapMarkdownEditorProps {
    value: string
    onChange: (markdown: string) => void
    placeholder?: string
    className?: string
    editorClassName?: string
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
    placeholder = 'Nhập nội dung ghi chú (hỗ trợ Markdown)...',
    className,
    editorClassName,
}) => {
    const lastEmittedValueRef = useRef<string>(value)

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3],
                },
            }),
            Markdown,
            Placeholder.configure({
                placeholder,
            }),
        ],
        content: value,
        contentType: 'markdown',
        onUpdate: ({ editor: currentEditor }) => {
            const markdown = currentEditor.getMarkdown()
            lastEmittedValueRef.current = markdown
            onChange(markdown)
        },
    })

    useEffect(() => {
        if (!editor) return

        if (value !== lastEmittedValueRef.current) {
            lastEmittedValueRef.current = value
            editor.commands.setContent(value || '', { contentType: 'markdown' })
        }
    }, [editor, value])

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
