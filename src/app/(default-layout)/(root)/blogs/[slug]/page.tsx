'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Bookmark, Clock, Hash, MessageSquare, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import moment from 'moment-timezone'
import { toast } from 'sonner'

import 'moment/locale/vi'
import BlogFormModal from '../components/BlogFormModal'
import BlogCommentsSheet from './components/BlogCommentsSheet'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Markdown from '~/components/markdown/Markdown'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import { Separator } from '~/components/ui/separator'
import { Skeleton } from '~/components/ui/skeleton'
import { Spinner } from '~/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import handleApiError from '~/helper/handleApiError'
import { useBlogCommentSocket } from '~/hooks/useBlogCommentSocket'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as blogService from '~/services/blogService'

/**
 * Ước lượng thời gian đọc tối thiểu 1 phút dựa trên số từ trong bài viết
 */
const estimateReadingMinutes = (content: string) => {
    const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0
    return Math.max(1, Math.ceil(wordCount / 200))
}

const BlogDetailContent = () => {
    const { slug } = useParams<{ slug: string }>()
    const searchParams = useSearchParams()
    const router = useRouter()
    const queryClient = useQueryClient()
    const currentUser = useAppSelector(selectCurrentUser)

    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [isCommentsOpen, setIsCommentsOpen] = useState(false)

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: queryKeys.blogs.detail(slug),
        queryFn: () => blogService.getBlogBySlug(slug),
        enabled: Boolean(slug),
    })

    const blog = data?.data

    const { flashingIds, unreadCount, triggerFlash } = useBlogCommentSocket({
        blogId: blog?.id ?? '',
        isCommentsOpen,
    })

    useEffect(() => {
        setIsCommentsOpen(searchParams.get('openComments') === '1')
    }, [slug, searchParams])

    const toggleSaveMutation = useMutation({
        mutationFn: blogService.toggleSaveBlog,
        onSuccess: async (res) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.blogs.detail(slug) }),
            ])
            toast.success(res.data.is_saved ? 'Đã lưu bài viết' : 'Đã bỏ lưu bài viết')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const deleteMutation = useMutation({
        mutationFn: blogService.deleteBlog,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all })
            queryClient.removeQueries({ queryKey: queryKeys.blogs.detail(slug) })
            toast.success('Đã xóa bài viết')
            setIsDeleteOpen(false)
            router.push('/blogs')
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleToggleSave = () => {
        if (!currentUser) {
            router.push(`/auth/login?redirect_to=${encodeURIComponent(`/blogs/${slug}`)}`)
            return
        }

        if (!blog) return
        toggleSaveMutation.mutate(blog.id)
    }

    const isAuthor = Boolean(currentUser && blog && currentUser.id === blog.user_id)
    const canDelete = Boolean(isAuthor || currentUser?.role === 'admin')
    const authorName = blog?.author?.full_name || blog?.author?.nickname || 'Thành viên H9N'

    return (
        <div className="w-full px-4 py-8 md:px-12 md:py-10">
            <div className="mb-6">
                <Link
                    href="/blogs"
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    <span>Quay lại danh sách blog</span>
                </Link>
            </div>

            {isLoading ? (
                <div className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10">
                    <Skeleton className="h-10 w-3/4" />
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-10 rounded-full" />
                        <div className="space-y-1.5">
                            <Skeleton className="h-4 w-36" />
                            <Skeleton className="h-3 w-28" />
                        </div>
                    </div>
                    <Separator />
                    <div className="space-y-3">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-48 w-full rounded-xl" />
                    </div>
                </div>
            ) : isError || !blog ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
                    <p className="text-lg font-semibold text-slate-900">Không tìm thấy bài viết</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Bài viết có thể đã bị xóa hoặc đường dẫn không hợp lệ.
                    </p>
                    <div className="mt-5 flex items-center gap-3">
                        <Button variant="outline" onClick={() => refetch()}>
                            Thử lại
                        </Button>
                        <Button asChild>
                            <Link href="/blogs">Về trang Blog</Link>
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    <article className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-10">
                        <header className="space-y-5">
                            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                                {blog.title}
                            </h1>

                            <div className="flex flex-wrap items-center justify-between gap-4">
                                {/* Thông tin tác giả & thời gian */}
                                <div className="flex min-w-0 items-center gap-3">
                                    <UserAvatar
                                        src={blog.author?.avatar_url}
                                        fullName={authorName}
                                        className="size-10 shrink-0"
                                    />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-900">{authorName}</p>
                                        <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                                            <span>{moment(blog.created_at).format('DD/MM/YYYY · HH:mm')}</span>
                                            <span>•</span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="size-3.5" />
                                                {estimateReadingMinutes(blog.content)} phút đọc
                                            </span>
                                            <span>•</span>
                                            <button
                                                type="button"
                                                onClick={() => setIsCommentsOpen(true)}
                                                className="hover:text-foreground inline-flex items-center gap-1 transition-colors"
                                            >
                                                <MessageSquare className="size-3.5" />
                                                {blog.comments_count} bình luận
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Nút lưu bài viết & menu Popover sửa/xóa */}
                                <div className="flex items-center gap-1.5">
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                disabled={toggleSaveMutation.isPending}
                                                aria-label={blog.is_saved ? 'Bỏ lưu bài viết' : 'Lưu bài viết'}
                                                onClick={handleToggleSave}
                                                className={cn(
                                                    'rounded-full',
                                                    blog.is_saved
                                                        ? 'text-chart-4 hover:text-chart-4/80'
                                                        : 'text-slate-500',
                                                )}
                                            >
                                                <Bookmark className={cn('size-4', blog.is_saved && 'fill-current')} />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {blog.is_saved ? 'Bỏ lưu bài viết' : 'Lưu bài viết'}
                                        </TooltipContent>
                                    </Tooltip>

                                    {(isAuthor || canDelete) && (
                                        <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label="Tùy chọn bài viết"
                                                    className="rounded-full text-slate-500"
                                                >
                                                    <MoreHorizontal className="size-4" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent align="end" className="w-44 gap-1 p-1.5">
                                                {isAuthor && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="w-full justify-start gap-2 font-medium"
                                                        onClick={() => {
                                                            setIsMenuOpen(false)
                                                            setIsEditOpen(true)
                                                        }}
                                                    >
                                                        <Pencil className="size-4" />
                                                        <span>Chỉnh sửa</span>
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive w-full justify-start gap-2 font-medium"
                                                        onClick={() => {
                                                            setIsMenuOpen(false)
                                                            setIsDeleteOpen(true)
                                                        }}
                                                    >
                                                        <Trash2 className="size-4" />
                                                        <span>Xóa bài viết</span>
                                                    </Button>
                                                )}
                                            </PopoverContent>
                                        </Popover>
                                    )}
                                </div>
                            </div>
                        </header>

                        <Separator className="my-6" />

                        {/* Nội dung bài viết Markdown */}
                        <div className="text-[15px] leading-7 break-words text-slate-800 sm:text-base">
                            <Markdown>{blog.content}</Markdown>
                        </div>

                        {/* Danh sách thẻ bài viết ở cuối */}
                        {blog.tags && blog.tags.length > 0 && (
                            <footer className="mt-8 border-t border-slate-100 pt-6">
                                <p className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                                    Thẻ bài viết
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {blog.tags.map((tag) => (
                                        <Link
                                            key={tag.id}
                                            href={`/blogs?tag=${encodeURIComponent(tag.slug)}`}
                                            className="hover:border-chart-4 hover:bg-chart-4/5 hover:text-chart-4 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors"
                                        >
                                            <Hash className="size-3.5" />
                                            <span>{tag.name}</span>
                                        </Link>
                                    ))}
                                </div>
                            </footer>
                        )}
                    </article>

                    {/* Nút mở bình luận fixed góc dưới bên phải & Drawer trượt từ phải giống trang bài học */}
                    <Button
                        type="button"
                        variant="default"
                        onClick={() => setIsCommentsOpen(true)}
                        className="fixed right-5 bottom-6 z-40 h-11 gap-2 rounded-full px-4 shadow-lg"
                        aria-label="Mở bình luận"
                    >
                        <MessageSquare className="size-4" />
                        <span>Bình luận</span>
                        {unreadCount > 0 ? (
                            <span className="bg-destructive text-destructive-foreground flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        ) : (
                            blog.comments_count > 0 && (
                                <span className="bg-primary-foreground/20 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold">
                                    {blog.comments_count > 99 ? '99+' : blog.comments_count}
                                </span>
                            )
                        )}
                    </Button>

                    <BlogCommentsSheet
                        blogId={blog.id}
                        blogSlug={blog.slug}
                        open={isCommentsOpen}
                        onOpenChange={setIsCommentsOpen}
                        flashingIds={flashingIds}
                        onTriggerFlash={triggerFlash}
                    />
                </>
            )}

            {/* Modal chỉnh sửa bài viết */}
            <BlogFormModal open={isEditOpen} onOpenChange={setIsEditOpen} blog={blog} />

            {/* Modal xác nhận xóa bài viết */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xóa bài viết</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc chắn muốn xóa bài viết này không? Hành động này không thể hoàn tác.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsDeleteOpen(false)}
                            disabled={deleteMutation.isPending}
                        >
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                                if (blog) deleteMutation.mutate(blog.id)
                            }}
                            className="gap-2"
                        >
                            {deleteMutation.isPending && <Spinner className="size-4" />}
                            <span>Xóa bài viết</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

const BlogDetailPage = () => {
    return (
        <Suspense>
            <BlogDetailContent />
        </Suspense>
    )
}

export default BlogDetailPage
