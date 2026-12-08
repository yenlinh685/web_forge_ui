'use client'

import React, { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, FileText, PenLine, Search } from 'lucide-react'
import { toast } from 'sonner'

import BlogItem from './components/BlogItem'
import CreateBlogSheet from './components/CreateBlogSheet'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Skeleton } from '~/components/ui/skeleton'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as blogService from '~/services/blogService'

const BLOGS_PER_PAGE = 10

/**
 * Tạo danh sách số trang hiển thị cho thanh phân trang (có rút gọn dấu ... khi nhiều trang)
 */
const buildPaginationPages = (currentPage: number, totalPages: number): (number | 'ellipsis')[] => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1)
    }

    const pages: (number | 'ellipsis')[] = [1]
    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)

    if (start > 2) {
        pages.push('ellipsis')
    }

    for (let i = start; i <= end; i++) {
        pages.push(i)
    }

    if (end < totalPages - 1) {
        pages.push('ellipsis')
    }

    pages.push(totalPages)
    return pages
}

const BlogsPage = () => {
    const router = useRouter()
    const queryClient = useQueryClient()
    const currentUser = useAppSelector(selectCurrentUser)

    const searchInputRef = useRef<HTMLInputElement | null>(null)

    const [page, setPage] = useState(1)
    const [searchQuery, setSearchQuery] = useState('')
    const [onlySaved, setOnlySaved] = useState(false)
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [togglingBlogId, setTogglingBlogId] = useState<string | null>(null)

    const queryParams = {
        page,
        per_page: BLOGS_PER_PAGE,
        q: searchQuery || undefined,
        saved: onlySaved ? true : undefined,
    }

    /**
     * Lấy danh sách bài blog theo page pagination bằng TanStack Query
     */
    const { data, isLoading, isFetching, isError, refetch } = useQuery({
        queryKey: queryKeys.blogs.list(queryParams),
        queryFn: () => blogService.getBlogs(queryParams),
        placeholderData: keepPreviousData,
        staleTime: 60 * 1000,
    })

    const toggleSaveMutation = useMutation({
        mutationFn: blogService.toggleSaveBlog,
        onMutate: (blogId) => {
            setTogglingBlogId(blogId)
        },
        onSuccess: async (res) => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all })
            toast.success(res.data.is_saved ? 'Đã lưu bài viết' : 'Đã bỏ lưu bài viết')
        },
        onError: (error) => {
            handleApiError(error)
        },
        onSettled: () => {
            setTogglingBlogId(null)
        },
    })

    const redirectToLogin = () => {
        router.push(`/auth/login?redirect_to=${encodeURIComponent('/blogs')}`)
    }

    /**
     * Nếu đã đăng nhập thì mở form tạo blog, nếu chưa thì điều hướng sang trang đăng nhập
     */
    const handleClickCreateBlog = () => {
        if (!currentUser) {
            redirectToLogin()
            return
        }

        setIsCreateOpen(true)
    }

    const handleToggleSave = (blogId: string) => {
        if (!currentUser) {
            redirectToLogin()
            return
        }

        toggleSaveMutation.mutate(blogId)
    }

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setPage(1)
        setSearchQuery(searchInputRef.current?.value.trim() || '')
    }

    const handleSelectSavedTab = (saved: boolean) => {
        if (saved && !currentUser) {
            redirectToLogin()
            return
        }

        setOnlySaved(saved)
        setPage(1)
    }

    const blogs = data?.data ?? []
    const pagination = data?.meta.pagination
    const totalPages = pagination?.total_pages ?? 1
    const totalBlogs = pagination?.total ?? 0
    const paginationItems = buildPaginationPages(page, totalPages)

    return (
        <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8 md:py-10">
            {/* Header trang Blog & nút Tạo bài viết */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Bài viết nổi bật</h1>
                    <p className="text-muted-foreground mt-1.5 text-sm">
                        Tổng hợp các bài viết chia sẻ kinh nghiệm tự học lập trình và công nghệ từ cộng đồng.
                    </p>
                </div>

                <Button onClick={handleClickCreateBlog} className="shrink-0 gap-2 px-5 py-5 font-semibold">
                    <PenLine className="size-4" />
                    <span>Tạo blog</span>
                </Button>
            </div>

            {/* Thanh tìm kiếm & bộ lọc Tất cả / Đã lưu */}
            <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant={!onlySaved ? 'default' : 'outline'}
                        onClick={() => handleSelectSavedTab(false)}
                    >
                        Tất cả bài viết
                    </Button>
                    <Button
                        type="button"
                        variant={onlySaved ? 'default' : 'outline'}
                        onClick={() => handleSelectSavedTab(true)}
                    >
                        Đã lưu
                    </Button>
                </div>

                <form onSubmit={handleSearchSubmit} className="flex w-full items-center gap-2 md:max-w-sm">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            ref={searchInputRef}
                            placeholder="Tìm kiếm bài viết..."
                            className="bg-white pl-9"
                            onChange={(e) => {
                                if (e.target.value === '' && searchQuery !== '') {
                                    setSearchQuery('')
                                    setPage(1)
                                }
                            }}
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Tìm kiếm
                    </Button>
                </form>
            </div>

            {/* Danh sách bài blog */}
            <div className="mt-8">
                {isLoading ? (
                    <div className="space-y-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index} className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-6">
                                <div className="flex items-center gap-3">
                                    <Skeleton className="size-9 rounded-full" />
                                    <div className="space-y-1.5">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-3 w-20" />
                                    </div>
                                </div>
                                <Skeleton className="h-6 w-3/4" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-2/3" />
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center">
                        <p className="text-base font-semibold text-slate-800">Không thể tải danh sách bài viết</p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Đã có lỗi xảy ra khi kết nối máy chủ. Vui lòng thử lại.
                        </p>
                        <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                            Thử lại
                        </Button>
                    </div>
                ) : blogs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
                        <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <FileText className="size-6" />
                        </div>
                        <p className="mt-4 text-lg font-semibold text-slate-900">
                            {onlySaved
                                ? 'Bạn chưa lưu bài viết nào'
                                : searchQuery
                                  ? 'Không tìm thấy bài viết phù hợp'
                                  : 'Chưa có bài viết nào'}
                        </p>
                        <p className="text-muted-foreground mt-1 max-w-md text-sm">
                            {onlySaved
                                ? 'Hãy nhấn vào biểu tượng đánh dấu ở các bài viết bạn yêu thích để lưu lại đọc sau.'
                                : searchQuery
                                  ? 'Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc hiện tại.'
                                  : 'Hãy là người đầu tiên chia sẻ kiến thức của bạn với cộng đồng.'}
                        </p>
                        {!onlySaved && !searchQuery && (
                            <Button onClick={handleClickCreateBlog} className="mt-5 gap-2">
                                <PenLine className="size-4" />
                                <span>Viết bài ngay</span>
                            </Button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="space-y-4">
                            {blogs.map((blog) => (
                                <BlogItem
                                    key={blog.id}
                                    blog={blog}
                                    isTogglingSave={togglingBlogId === blog.id}
                                    onToggleSave={handleToggleSave}
                                />
                            ))}
                        </div>

                        {/* Phân trang theo page pagination */}
                        {totalPages > 1 && (
                            <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
                                <p className="text-muted-foreground text-sm">
                                    Trang <span className="font-semibold text-slate-900">{page}</span> / {totalPages} (
                                    {totalBlogs} bài viết)
                                </p>

                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={page <= 1 || isFetching}
                                        onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                                        className="gap-1"
                                    >
                                        <ChevronLeft className="size-4" />
                                        <span>Trước</span>
                                    </Button>

                                    {paginationItems.map((item, index) =>
                                        item === 'ellipsis' ? (
                                            <span key={`ellipsis-${index}`} className="px-2 text-sm text-slate-400">
                                                ...
                                            </span>
                                        ) : (
                                            <Button
                                                key={item}
                                                type="button"
                                                size="sm"
                                                variant={item === page ? 'default' : 'outline'}
                                                disabled={isFetching}
                                                onClick={() => setPage(item)}
                                                className="min-w-8"
                                            >
                                                {item}
                                            </Button>
                                        ),
                                    )}

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={page >= totalPages || isFetching}
                                        onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                                        className="gap-1"
                                    >
                                        <span>Sau</span>
                                        <ChevronRight className="size-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <CreateBlogSheet
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
                onCreated={() => {
                    setOnlySaved(false)
                    setPage(1)
                }}
            />
        </div>
    )
}

export default BlogsPage
