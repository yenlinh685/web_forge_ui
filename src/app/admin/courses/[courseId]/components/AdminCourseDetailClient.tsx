'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, BookOpen, Clock, ExternalLink, Layers, PlayCircle, Users } from 'lucide-react'

import AdminCourseGeneralForm from './AdminCourseGeneralForm'
import CourseCurriculumTree from './CourseCurriculumTree'
import { useQuery } from '@tanstack/react-query'
import { COURSE_LEVEL_META } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { Button } from '~/components/ui/button'
import { Skeleton } from '~/components/ui/skeleton'
import formatDuration from '~/helper/formatDuration'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as courseServices from '~/services/courseServices'
import { CourseStatus } from '~/types/course.type'

const STATUS_META: Record<CourseStatus, { label: string; className: string }> = {
    PUBLISHED: {
        label: 'Công khai',
        className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    },
    ARCHIVED: {
        label: 'Lưu trữ',
        className: 'border-slate-500/25 bg-slate-500/10 text-slate-600 dark:text-slate-300',
    },
}

const CourseHeroThumb: React.FC<{ src?: string | null; title: string }> = ({ src, title }) => {
    const [hasError, setHasError] = useState(false)

    if (!src || hasError) {
        return (
            <div className="bg-muted border-border flex aspect-video w-full shrink-0 items-center justify-center rounded-xl border sm:w-52">
                <BookOpen className="text-muted-foreground size-7" aria-hidden="true" />
            </div>
        )
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt={title}
            onError={() => setHasError(true)}
            className="border-border aspect-video w-full shrink-0 rounded-xl border object-cover sm:w-52"
        />
    )
}

const AdminCourseDetailClient = ({ courseId }: { courseId: string }) => {
    const router = useRouter()
    const isCreateMode = courseId === 'new'

    const { data, isLoading, isError } = useQuery({
        queryKey: queryKeys.courses.adminDetail(courseId),
        queryFn: () => courseServices.getAdminCourseDetail(courseId),
        enabled: !isCreateMode,
        staleTime: 30 * 1000,
    })

    if (isCreateMode) {
        return (
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
                        <Link href="/admin/courses">
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Quay lại danh sách khóa học
                        </Link>
                    </Button>
                </div>

                <header className="bg-card border-border rounded-2xl border p-5 shadow-2xs sm:p-6">
                    <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">Tạo khóa học mới</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Điền thông tin chung của khóa học trực tiếp bên dưới. Ngay sau khi lưu, bạn có thể xây dựng cây
                        Chương &amp; Bài học ngay trên trang này.
                    </p>
                </header>

                <AdminCourseGeneralForm onCreated={(created) => router.replace(`/admin/courses/${created.id}`)} />

                <section className="bg-card border-border rounded-2xl border border-dashed p-8 text-center">
                    <Layers className="text-muted-foreground mx-auto size-8" aria-hidden="true" />
                    <h2 className="text-foreground mt-3 text-base font-bold">Cây Chương &amp; Bài học</h2>
                    <p className="text-muted-foreground mx-auto mt-1 max-w-md text-xs">
                        Sau khi nhấn &quot;Tạo khóa học &amp; Quản lý chương/bài&quot;, cây chương trình học sẽ tự động
                        mở ra tại đây để bạn thêm chương và soạn bài học.
                    </p>
                </section>
            </div>
        )
    }

    const course = data?.data

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-44 rounded-2xl" />
                <Skeleton className="h-72 rounded-2xl" />
                <Skeleton className="h-96 rounded-2xl" />
            </div>
        )
    }

    if (isError || !course) {
        return (
            <div className="bg-card border-border rounded-2xl border p-10 text-center shadow-2xs">
                <BookOpen className="text-muted-foreground mx-auto size-10" aria-hidden="true" />
                <h1 className="text-foreground mt-3 text-lg font-bold">Không tìm thấy khóa học</h1>
                <p className="text-muted-foreground mt-1 text-sm">
                    Khóa học không tồn tại hoặc đã bị xóa khỏi hệ thống.
                </p>
                <Button asChild variant="outline" className="mt-5 gap-2">
                    <Link href="/admin/courses">
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Quay lại danh sách khóa học
                    </Link>
                </Button>
            </div>
        )
    }

    const levelMeta = COURSE_LEVEL_META[course.level]
    const statusMeta = STATUS_META[course.status]
    const chaptersCount = course.chapters?.length ?? 0
    const lessonsCount = course.chapters?.reduce((acc, ch) => acc + (ch.lessons?.length ?? 0), 0) ?? 0
    const totalDuration = course.chapters?.reduce((acc, ch) => acc + (ch.duration ?? 0), 0) ?? 0

    return (
        <div className="space-y-6">
            {/* Back link */}
            <div>
                <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
                    <Link href="/admin/courses">
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Quay lại danh sách khóa học
                    </Link>
                </Button>
            </div>

            {/* Course Overview Card */}
            <header className="bg-card border-border rounded-2xl border p-5 shadow-2xs sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <CourseHeroThumb src={course.thumbnail_url} title={course.title} />

                        <div className="min-w-0 space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className={cn(
                                        'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                                        statusMeta.className,
                                    )}
                                >
                                    {statusMeta.label}
                                </span>
                                <span
                                    className={cn(
                                        'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                        levelMeta.className,
                                    )}
                                >
                                    {levelMeta.label}
                                </span>
                                {course.category?.name && (
                                    <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-[11px] font-medium">
                                        {course.category.name}
                                    </span>
                                )}
                                {course.tag?.name && (
                                    <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-[11px]">
                                        #{course.tag.name}
                                    </span>
                                )}
                            </div>

                            <div>
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                                    {course.title}
                                </h1>
                                <p className="text-muted-foreground mt-0.5 font-mono text-xs">/{course.slug}</p>
                            </div>

                            <p className="text-muted-foreground line-clamp-2 max-w-2xl text-sm">{course.description}</p>

                            <div className="text-muted-foreground flex flex-wrap items-center gap-4 pt-1 text-xs font-medium">
                                <span className="inline-flex items-center gap-1.5">
                                    <Layers className="text-chart-5 size-4" aria-hidden="true" />
                                    {chaptersCount} chương
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <PlayCircle className="text-chart-5 size-4" aria-hidden="true" />
                                    {lessonsCount} bài học
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock className="text-chart-5 size-4" aria-hidden="true" />
                                    {totalDuration > 0 ? formatDuration(totalDuration) : '00:00'}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Users className="text-chart-5 size-4" aria-hidden="true" />
                                    {course.student_count} học viên
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm" className="gap-1.5">
                            <Link href={`/courses/${course.slug}`}>
                                <ExternalLink className="size-3.5" aria-hidden="true" />
                                Xem trang công khai
                            </Link>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Inline General Info Form */}
            <AdminCourseGeneralForm key={`${course.id}-${course.updated_at ?? ''}`} course={course} />

            {/* Unified Chapters & Lessons Tree */}
            <CourseCurriculumTree course={course} />
        </div>
    )
}

export default AdminCourseDetailClient
