'use client'

import React from 'react'
import Link from 'next/link'
import { Bookmark, Clock, Hash, MessageSquare } from 'lucide-react'
import moment from 'moment-timezone'

import 'moment/locale/vi'
import { Button } from '~/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import { cn } from '~/lib/utils'
import { BlogModel } from '~/types/blog.type'

interface BlogItemProps {
    blog: BlogModel
    isTogglingSave?: boolean
    onToggleSave: (blogId: string) => void
    onSelectTag?: (tagSlug: string) => void
}

/**
 * Tách URL ảnh đầu tiên trong markdown (nếu có) và chuẩn hóa nội dung thành text thuần để hiển thị preview
 */
const parseBlogPreview = (markdown: string) => {
    const firstImageMatch = markdown.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+|\/[^\s)]+)(?:\s+"[^"]*")?\)/)
    const thumbnailUrl = firstImageMatch?.[1] ?? null

    const plainText = markdown
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/^\s{0,3}(#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm, '')
        .replace(/(\*\*|__|~~|\*|_)/g, '')
        .replace(/\s+/g, ' ')
        .trim()

    return { thumbnailUrl, plainText }
}

/**
 * Ước lượng thời gian đọc tối thiểu 1 phút dựa trên số từ trong bài viết
 */
const estimateReadingMinutes = (text: string) => {
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0
    return Math.max(1, Math.ceil(wordCount / 200))
}

const BlogItem: React.FC<BlogItemProps> = ({ blog, isTogglingSave = false, onToggleSave, onSelectTag }) => {
    const authorName = blog.author?.full_name || blog.author?.nickname || 'Thành viên H9N'
    const { thumbnailUrl, plainText } = parseBlogPreview(blog.content)
    const readingMinutes = estimateReadingMinutes(plainText)

    return (
        <article className="group rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all duration-200 hover:border-slate-300 hover:shadow-md sm:p-6">
            {/* Thông tin tác giả và nút lưu bài viết */}
            <div className="flex items-center justify-between gap-3">
                {blog.author?.nickname ? (
                    <Link
                        href={`/user/${encodeURIComponent(blog.author.nickname)}`}
                        className="flex min-w-0 items-center gap-3 transition-opacity hover:opacity-80"
                    >
                        <UserAvatar src={blog.author?.avatar_url} fullName={authorName} className="size-9 shrink-0" />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">{authorName}</p>
                            <p className="text-muted-foreground text-xs">{moment(blog.created_at).fromNow()}</p>
                        </div>
                    </Link>
                ) : (
                    <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar src={blog.author?.avatar_url} fullName={authorName} className="size-9 shrink-0" />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">{authorName}</p>
                            <p className="text-muted-foreground text-xs">{moment(blog.created_at).fromNow()}</p>
                        </div>
                    </div>
                )}

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isTogglingSave}
                            aria-label={blog.is_saved ? 'Bỏ lưu bài viết' : 'Lưu bài viết'}
                            onClick={() => onToggleSave(blog.id)}
                            className={cn(
                                'shrink-0 rounded-full',
                                blog.is_saved ? 'text-chart-4 hover:text-chart-4/80' : 'text-slate-500',
                            )}
                        >
                            <Bookmark className={cn('size-4', blog.is_saved && 'fill-current')} />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>{blog.is_saved ? 'Bỏ lưu bài viết' : 'Lưu bài viết'}</TooltipContent>
                </Tooltip>
            </div>

            {/* Tiêu đề, đoạn trích đã chuẩn hóa và ảnh thumbnail (click để xem chi tiết blog) */}
            <Link href={`/blogs/${blog.slug}`} className="mt-4 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                    <h2 className="group-hover:text-chart-4 line-clamp-2 text-lg leading-snug font-bold text-slate-900 transition-colors sm:text-xl">
                        {blog.title}
                    </h2>
                    {plainText && (
                        <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{plainText}</p>
                    )}
                </div>

                {thumbnailUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={thumbnailUrl}
                        alt={blog.title}
                        loading="lazy"
                        className="h-20 w-28 shrink-0 rounded-xl border border-slate-200 object-cover sm:h-24 sm:w-36"
                    />
                )}
            </Link>

            {/* Thông số phụ và danh sách tag của bài viết */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {readingMinutes} phút đọc
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <MessageSquare className="size-3.5" />
                        {blog.comments_count} bình luận
                    </span>
                </div>

                {blog.tags && blog.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {blog.tags.map((tag) => (
                            <button
                                key={tag.id}
                                type="button"
                                onClick={() => onSelectTag?.(tag.slug)}
                                className="hover:border-chart-4/40 hover:text-chart-4 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors"
                            >
                                <Hash className="size-3" />
                                <span>{tag.name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </article>
    )
}

export default BlogItem
