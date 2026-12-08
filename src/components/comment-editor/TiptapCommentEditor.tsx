'use client'

import React, { useEffect, useMemo, useRef } from 'react'
import { Bold, Code, Code2, Italic, List, ListOrdered, Quote, Strikethrough } from 'lucide-react'

import MentionList, { MentionListRef } from './MentionList'
import { JSONContent, MarkdownToken } from '@tiptap/core'
import Mention from '@tiptap/extension-mention'
import { Placeholder } from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import { EditorContent, ReactRenderer, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { SuggestionOptions, SuggestionProps } from '@tiptap/suggestion'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'
import * as commentServices from '~/services/commentService'
import { CommentableType, CommentMentionModel, MentionCandidate } from '~/types/comment.type'

export interface CommentEditorPayload {
    markdown: string
    mentionedUserIds: string[]
}

interface TiptapCommentEditorProps {
    lessonId?: string
    targetType?: CommentableType
    targetId?: string
    initialMarkdown?: string
    initialMentions?: CommentMentionModel[]
    initialReplyTarget?: {
        id: string
        label: string
        nickname: string
    } | null
    placeholder?: string
    autoFocus?: boolean
    className?: string
    onChange?: (payload: CommentEditorPayload) => void
}

const extractMentionedUserIds = (doc: JSONContent | undefined, fallbackNicknameMap: Map<string, string>): string[] => {
    const ids = new Set<string>()

    const walk = (node?: JSONContent) => {
        if (!node) return

        if (node.type === 'mention') {
            const id = node.attrs?.id as string | null | undefined
            const nickname = node.attrs?.nickname as string | null | undefined

            if (id) {
                ids.add(id)
            } else if (nickname && fallbackNicknameMap.has(nickname)) {
                ids.add(fallbackNicknameMap.get(nickname)!)
            }
        }

        if (Array.isArray(node.content)) {
            for (const child of node.content) {
                walk(child)
            }
        }
    }

    walk(doc)
    return Array.from(ids)
}

const CommentMentionExtension = Mention.extend({
    addAttributes() {
        return {
            id: {
                default: null,
                parseHTML: (element) => element.getAttribute('data-id'),
                renderHTML: (attributes) => (attributes.id ? { 'data-id': attributes.id } : {}),
            },
            label: {
                default: null,
                parseHTML: (element) => element.getAttribute('data-label'),
                renderHTML: (attributes) => (attributes.label ? { 'data-label': attributes.label } : {}),
            },
            nickname: {
                default: null,
                parseHTML: (element) => element.getAttribute('data-nickname'),
                renderHTML: (attributes) => (attributes.nickname ? { 'data-nickname': attributes.nickname } : {}),
            },
        }
    },

    renderMarkdown(node: { attrs?: Record<string, unknown> }) {
        const label = String(node.attrs?.label || node.attrs?.nickname || '')
        const nickname = String(node.attrs?.nickname || '')

        if (!nickname) {
            return `@${label}`
        }

        return `[@${label}](/user/${nickname})`
    },

    parseMarkdown(token: MarkdownToken) {
        const mentionToken = token as unknown as { label?: string; nickname?: string }

        return {
            type: 'mention',
            attrs: {
                id: null,
                label: mentionToken.label ?? mentionToken.nickname ?? '',
                nickname: mentionToken.nickname ?? '',
            },
        }
    },

    markdownTokenizer: {
        name: 'mention',
        level: 'inline' as const,
        start(src: string) {
            return src.indexOf('[@')
        },
        tokenize(src: string) {
            const match = /^\[@([^\]]+)\]\(\/user\/([a-zA-Z0-9._-]+)\)/.exec(src)
            if (!match) return undefined

            return {
                type: 'mention',
                raw: match[0],
                label: match[1],
                nickname: match[2],
            }
        },
    },
})

const createMentionSuggestion = (
    targetType: CommentableType,
    targetId: string,
): Omit<SuggestionOptions<MentionCandidate>, 'editor'> => ({
    char: '@',
    allowSpaces: false,
    items: async ({ query }) => {
        try {
            if (!targetId) return []

            const response =
                targetType === 'BLOG'
                    ? await commentServices.getBlogMentionCandidates({ blogId: targetId, q: query })
                    : await commentServices.getMentionCandidates({ lessonId: targetId, q: query })
            return response.data ?? []
        } catch {
            return []
        }
    },
    render: () => {
        let component: ReactRenderer<MentionListRef> | null = null
        let popupContainer: HTMLDivElement | null = null

        const updatePosition = (clientRect?: (() => DOMRect | null) | null) => {
            if (!popupContainer || !clientRect) return
            const rect = clientRect()
            if (!rect) return

            const spaceBelow = window.innerHeight - rect.bottom
            const popupHeight = 230
            const top = spaceBelow < popupHeight ? Math.max(8, rect.top - popupHeight - 6) : rect.bottom + 6
            const left = Math.min(window.innerWidth - 268, Math.max(8, rect.left))

            popupContainer.style.top = `${top}px`
            popupContainer.style.left = `${left}px`
        }

        const destroyPopup = () => {
            if (popupContainer) {
                popupContainer.remove()
                popupContainer = null
            }
            if (component) {
                component.destroy()
                component = null
            }
        }

        return {
            onStart: (props: SuggestionProps<MentionCandidate>) => {
                popupContainer = document.createElement('div')
                popupContainer.style.position = 'fixed'
                popupContainer.style.zIndex = '90'
                document.body.appendChild(popupContainer)

                component = new ReactRenderer(MentionList, {
                    props,
                    editor: props.editor,
                })

                popupContainer.appendChild(component.element)
                updatePosition(props.clientRect)
            },
            onUpdate: (props: SuggestionProps<MentionCandidate>) => {
                component?.updateProps(props)
                updatePosition(props.clientRect)
            },
            onKeyDown: (props: { event: KeyboardEvent }) => {
                if (props.event.key === 'Escape') {
                    destroyPopup()
                    return true
                }

                return component?.ref?.onKeyDown(props) ?? false
            },
            onExit: () => {
                destroyPopup()
            },
        }
    },
})

const TiptapCommentEditor: React.FC<TiptapCommentEditorProps> = ({
    lessonId,
    targetType = 'LESSON',
    targetId,
    initialMarkdown = '',
    initialMentions,
    initialReplyTarget = null,
    placeholder = 'Viết bình luận... (gõ @ để nhắc đến ai đó)',
    autoFocus = false,
    className,
    onChange,
}) => {
    const onChangeRef = useRef(onChange)

    useEffect(() => {
        onChangeRef.current = onChange
    }, [onChange])

    const fallbackNicknameMap = useMemo(() => {
        const map = new Map<string, string>()

        if (initialMentions) {
            for (const item of initialMentions) {
                if (item.mentioned_user?.nickname) {
                    map.set(item.mentioned_user.nickname, item.mentioned_user_id)
                }
            }
        }

        if (initialReplyTarget) {
            map.set(initialReplyTarget.nickname, initialReplyTarget.id)
        }

        return map
    }, [initialMentions, initialReplyTarget])

    const resolvedTargetId = targetId ?? lessonId ?? ''

    const mentionExtension = useMemo(
        () =>
            CommentMentionExtension.configure({
                HTMLAttributes: {
                    class: 'comment-mention-chip',
                },
                renderText({ node }) {
                    return `@${node.attrs.label ?? node.attrs.nickname ?? ''}`
                },
                suggestion: createMentionSuggestion(targetType, resolvedTargetId),
            }),
        [resolvedTargetId, targetType],
    )

    const initialEditorConfig = useMemo(() => {
        if (initialMarkdown) {
            return {
                content: initialMarkdown,
                contentType: 'markdown' as const,
            }
        }

        if (initialReplyTarget) {
            return {
                content: {
                    type: 'doc',
                    content: [
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'mention',
                                    attrs: {
                                        id: initialReplyTarget.id,
                                        label: initialReplyTarget.label,
                                        nickname: initialReplyTarget.nickname,
                                    },
                                },
                                {
                                    type: 'text',
                                    text: ' ',
                                },
                            ],
                        },
                    ],
                },
                contentType: 'json' as const,
            }
        }

        return {
            content: '',
            contentType: 'markdown' as const,
        }
    }, [initialMarkdown, initialReplyTarget])

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: false,
            }),
            Markdown,
            mentionExtension,
            Placeholder.configure({
                placeholder,
            }),
        ],
        content: initialEditorConfig.content,
        contentType: initialEditorConfig.contentType,
        onCreate: ({ editor: createdEditor }) => {
            const markdown = createdEditor.getMarkdown()
            const mentionedUserIds = extractMentionedUserIds(createdEditor.getJSON(), fallbackNicknameMap)
            onChangeRef.current?.({ markdown, mentionedUserIds })

            if (autoFocus) {
                createdEditor.commands.focus('end')
            }
        },
        onUpdate: ({ editor: currentEditor }) => {
            const markdown = currentEditor.getMarkdown()
            const mentionedUserIds = extractMentionedUserIds(currentEditor.getJSON(), fallbackNicknameMap)
            onChangeRef.current?.({ markdown, mentionedUserIds })
        },
    })

    useEffect(() => {
        if (!editor) return
        if (!initialMarkdown && initialReplyTarget) {
            const markdown = editor.getMarkdown()
            const mentionedUserIds = extractMentionedUserIds(editor.getJSON(), fallbackNicknameMap)
            onChangeRef.current?.({ markdown, mentionedUserIds })
        }
    }, [editor, fallbackNicknameMap, initialMarkdown, initialReplyTarget])

    if (!editor) {
        return (
            <div
                className={cn(
                    'border-input bg-background min-h-24 animate-pulse rounded-lg border p-3 text-sm',
                    className,
                )}
            />
        )
    }

    const toolbarActions = [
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
        {
            label: 'Khối code',
            icon: <Code2 className="size-3.5" />,
            isActive: editor.isActive('codeBlock'),
            onClick: () => editor.chain().focus().toggleCodeBlock().run(),
        },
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
    ]

    return (
        <div
            className={cn(
                'border-input bg-background focus-within:border-ring focus-within:ring-ring/50 overflow-hidden rounded-lg border transition-[color,box-shadow] focus-within:ring-[3px]',
                className,
            )}
        >
            <div className="border-border bg-muted/40 flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
                {toolbarActions.map((action) => (
                    <Button
                        key={action.label}
                        type="button"
                        variant={action.isActive ? 'secondary' : 'ghost'}
                        size="icon-xs"
                        title={action.label}
                        aria-label={action.label}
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
                <span className="text-muted-foreground ml-auto pr-1 text-[11px]">Gõ @ để nhắc tên</span>
            </div>

            <div
                className="max-h-48 min-h-20 cursor-text overflow-y-auto px-3 py-2"
                onClick={() => editor.commands.focus()}
            >
                <EditorContent editor={editor} />
            </div>
        </div>
    )
}

export default TiptapCommentEditor
