'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { toast } from 'sonner'

import AdminCourseFormDialog from './AdminCourseFormDialog'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { COURSE_LEVEL_META } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { Skeleton } from '~/components/ui/skeleton'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as courseServices from '~/services/courseServices'
import { COURSE_LEVELS, COURSE_STATUS, CourseLevel, CourseStatus } from '~/types/course.type'

const PER_PAGE = 10

const STATUS_META: Record<CourseStatus, { label: string; className: string }> = {
    PUBLISHED: {
        label: 'Công khai',
        className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300',
    },
    ARCHIVED: {
        label: 'Lưu trữ',
        className: 'bg-slate-500/10 text-slate-600 border-slate-500/25 dark:text-slate-300',
    },
}

const CourseThumb: React.FC<{ src?: string | null; title: string }> = ({ src, title }) => {
    const [hasError, setHasError] = useState(false)

    if (!src || hasError) {
        return (
            <div className="bg-muted border-border flex aspect-video w-20 shrink-0 items-center justify-center rounded-lg border">
                <BookOpen className="text-muted-foreground size-4" aria-hidden="true" />
            </div>
        )
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt={title}
            onError={() => setHasError(true)}
            className="border-border aspect-video w-20 shrink-0 rounded-lg border object-cover"
        />
    )
}

const AdminCoursesClient = () => {
    const queryClient = useQueryClient()

    const [page, setPage] = useState(1)
    const [searchText, setSearchText] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string>('')
    const [selectedLevel, setSelectedLevel] = useState<CourseLevel | ''>('')
    const [selectedStatus, setSelectedStatus] = useState<CourseStatus | ''>('')

    const [formOpen, setFormOpen] = useState(false)
    const [editingCourse, setEditingCourse] = useState<courseServices.AdminCourseListItem | null>(null)
    const [deletingCourse, setDeletingCourse] = useState<courseServices.AdminCourseListItem | null>(null)

    const { data: categoriesRes } = useQuery({
        queryKey: queryKeys.categories.all,
        queryFn: courseServices.getCategories,
        staleTime: Infinity,
    })

    const queryParams: courseServices.GetAdminCoursesParams = {
        page,
        perPage: PER_PAGE,
        q: searchText.trim() || undefined,
        category_id: selectedCategory || undefined,
        level: selectedLevel || undefined,
        status: selectedStatus || undefined,
    }

    const { data: coursesRes, isLoading } = useQuery({
        queryKey: queryKeys.courses.adminList(queryParams),
        queryFn: () => courseServices.getAdminCourses(queryParams),
        placeholderData: keepPreviousData,
        staleTime: 30 * 1000,
    })

    const deleteMutation = useMutation({
        mutationFn: (courseId: string) => courseServices.deleteCourse(courseId),
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.stats.adminOverview }),
            ])
            toast.success('Đã xóa khóa học!')
            setDeletingCourse(null)
        },
        onError: (error) => handleApiError(error),
    })

    const categories = categoriesRes?.data ?? []
    const courses = coursesRes?.data ?? []
    const pagination = coursesRes?.meta?.pagination

    const hasFilters = Boolean(searchText.trim() || selectedCategory || selectedLevel || selectedStatus)

    return (
        <div className="space-y-6">
            {/* Header */}
            <header className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">Quản lý Khóa học</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Tạo mới và cập nhật thông tin khóa học. Phần chương, bài học và video sẽ được quản lý riêng.
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={() => {
                        setEditingCourse(null)
                        setFormOpen(true)
                    }}
                    className="w-fit gap-2"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Tạo khóa học mới
                </Button>
            </header>

            {/* Filters */}
            <section
                aria-label="Bộ lọc khóa học"
                className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-4 shadow-2xs lg:flex-row lg:items-center"
            >
                <div className="relative flex-1">
                    <Search
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden="true"
                    />
                    <Input
                        id="admin-course-search"
                        name="admin-course-search"
                        value={searchText}
                        onChange={(e) => {
                            setSearchText(e.target.value)
                            setPage(1)
                        }}
                        placeholder="Tìm theo tên, slug hoặc mô tả khóa học..."
                        aria-label="Tìm kiếm khóa học"
                        className="pr-8 pl-9"
                    />
                    {searchText && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchText('')
                                setPage(1)
                            }}
                            aria-label="Xóa từ khóa tìm kiếm"
                            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer"
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Lọc theo danh mục"
                        value={selectedCategory}
                        onChange={(e) => {
                            setSelectedCategory(e.target.value)
                            setPage(1)
                        }}
                        className="border-input bg-background focus-visible:ring-ring h-9 rounded-md border px-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <option value="">Tất cả danh mục</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Lọc theo cấp độ"
                        value={selectedLevel}
                        onChange={(e) => {
                            setSelectedLevel(e.target.value as CourseLevel | '')
                            setPage(1)
                        }}
                        className="border-input bg-background focus-visible:ring-ring h-9 rounded-md border px-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <option value="">Tất cả cấp độ</option>
                        {COURSE_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                                {COURSE_LEVEL_META[lvl].label}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Lọc theo trạng thái"
                        value={selectedStatus}
                        onChange={(e) => {
                            setSelectedStatus(e.target.value as CourseStatus | '')
                            setPage(1)
                        }}
                        className="border-input bg-background focus-visible:ring-ring h-9 rounded-md border px-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <option value="">Tất cả trạng thái</option>
                        {COURSE_STATUS.map((st) => (
                            <option key={st} value={st}>
                                {STATUS_META[st].label}
                            </option>
                        ))}
                    </select>

                    {hasFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSearchText('')
                                setSelectedCategory('')
                                setSelectedLevel('')
                                setSelectedStatus('')
                                setPage(1)
                            }}
                            className="h-9 px-2.5 text-xs"
                        >
                            Xóa lọc
                        </Button>
                    )}
                </div>
            </section>

            {/* Courses Table */}
            <section className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-foreground text-base font-bold">
                        Danh sách khóa học ({pagination?.total ?? courses.length})
                    </h2>
                </div>

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-16 rounded-xl" />
                        <Skeleton className="h-16 rounded-xl" />
                        <Skeleton className="h-16 rounded-xl" />
                    </div>
                ) : courses.length === 0 ? (
                    <div className="border-border rounded-xl border border-dashed py-12 text-center">
                        <BookOpen className="text-muted-foreground mx-auto size-8" aria-hidden="true" />
                        <p className="text-foreground mt-3 text-sm font-semibold">Chưa có khóa học nào phù hợp</p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            Nhấn &quot;Tạo khóa học mới&quot; để thêm khóa học đầu tiên.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[780px] text-left text-sm">
                            <thead>
                                <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                                    <th className="pb-3 font-semibold">Khóa học</th>
                                    <th className="pb-3 font-semibold">Danh mục &amp; Tag</th>
                                    <th className="pb-3 font-semibold">Cấp độ</th>
                                    <th className="pb-3 text-center font-semibold">Chương</th>
                                    <th className="pb-3 text-center font-semibold">Học viên</th>
                                    <th className="pb-3 font-semibold">Trạng thái</th>
                                    <th className="pb-3 text-right font-semibold">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {courses.map((course) => {
                                    const levelMeta = COURSE_LEVEL_META[course.level]
                                    const statusMeta = STATUS_META[course.status]

                                    return (
                                        <tr key={course.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3.5 pr-4">
                                                <div className="flex items-center gap-3">
                                                    <CourseThumb src={course.thumbnail_url} title={course.title} />
                                                    <div className="max-w-xs min-w-0">
                                                        <p className="text-foreground truncate font-bold">
                                                            {course.title}
                                                        </p>
                                                        <p className="text-muted-foreground truncate font-mono text-[11px]">
                                                            /{course.slug}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-3.5 pr-4">
                                                <p className="text-foreground text-xs font-semibold">
                                                    {course.category?.name ?? '—'}
                                                </p>
                                                {course.tag?.name && (
                                                    <span className="bg-muted text-muted-foreground mt-1 inline-block rounded px-1.5 py-0.5 text-[11px]">
                                                        {course.tag.name}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 pr-4">
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                                                        levelMeta.className,
                                                    )}
                                                >
                                                    {levelMeta.label}
                                                </span>
                                            </td>

                                            <td className="text-foreground py-3.5 pr-4 text-center font-mono text-xs font-semibold">
                                                {course.chapters_count ?? 0}
                                            </td>

                                            <td className="text-foreground py-3.5 pr-4 text-center font-mono text-xs font-semibold">
                                                <span className="inline-flex items-center gap-1">
                                                    <Users
                                                        className="text-muted-foreground size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    {course.student_count}
                                                </span>
                                            </td>

                                            <td className="py-3.5 pr-4">
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
                                                        statusMeta.className,
                                                    )}
                                                >
                                                    {statusMeta.label}
                                                </span>
                                            </td>

                                            <td className="py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        title="Xem trang khóa học"
                                                    >
                                                        <Link
                                                            href={`/courses/${course.slug}`}
                                                            aria-label={`Xem ${course.title}`}
                                                        >
                                                            <ExternalLink className="size-4" aria-hidden="true" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setEditingCourse(course)
                                                            setFormOpen(true)
                                                        }}
                                                        className="gap-1.5"
                                                    >
                                                        <Pencil className="size-3.5" aria-hidden="true" />
                                                        Sửa
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        onClick={() => setDeletingCourse(course)}
                                                        aria-label={`Xóa ${course.title}`}
                                                    >
                                                        <Trash2
                                                            className="text-destructive size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {pagination && pagination.total_pages > 1 && (
                    <div className="border-border mt-4 flex items-center justify-between border-t pt-4 text-xs">
                        <span className="text-muted-foreground">
                            Trang {pagination.current_page} / {pagination.total_pages}
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="gap-1"
                            >
                                <ChevronLeft className="size-4" aria-hidden="true" />
                                Trước
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page >= pagination.total_pages}
                                onClick={() => setPage((p) => p + 1)}
                                className="gap-1"
                            >
                                Sau
                                <ChevronRight className="size-4" aria-hidden="true" />
                            </Button>
                        </div>
                    </div>
                )}
            </section>

            {/* Create / Edit Course Modal */}
            <AdminCourseFormDialog open={formOpen} onOpenChange={setFormOpen} course={editingCourse} />

            {/* Delete Confirm Modal */}
            <Dialog open={Boolean(deletingCourse)} onOpenChange={(open) => !open && setDeletingCourse(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xóa khóa học</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc chắn muốn xóa khóa học &quot;{deletingCourse?.title}&quot;? Hành động này không
                            thể hoàn tác.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeletingCourse(null)}>
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteMutation.isPending}
                            onClick={() => deletingCourse && deleteMutation.mutate(deletingCourse.id)}
                            className="gap-2"
                        >
                            {deleteMutation.isPending && <Spinner className="size-4" />}
                            Xóa khóa học
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AdminCoursesClient
