'use client'

import React from 'react'
import Link from 'next/link'
import { Clock, ExternalLink, FileText, RefreshCw, RotateCcw, UserPlus } from 'lucide-react'
import moment from 'moment-timezone'

import 'moment/locale/vi'
import AdminChartsBento from './AdminChartsBento'
import AdminKpiGrid from './AdminKpiGrid'
import { useQuery } from '@tanstack/react-query'
import { COURSE_LEVEL_META } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { Button } from '~/components/ui/button'
import { Skeleton } from '~/components/ui/skeleton'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as statsService from '~/services/statsService'

const AdminOverviewClient = () => {
    const {
        data: overviewRes,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useQuery({
        queryKey: queryKeys.stats.adminOverview,
        queryFn: statsService.getAdminOverview,
        staleTime: 60 * 1000,
    })

    const data = overviewRes?.data

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Skeleton className="h-32 rounded-2xl" />
                    <Skeleton className="h-32 rounded-2xl" />
                    <Skeleton className="h-32 rounded-2xl" />
                    <Skeleton className="h-32 rounded-2xl" />
                </div>
                <div className="grid gap-4 lg:grid-cols-12">
                    <Skeleton className="h-80 rounded-2xl lg:col-span-7" />
                    <Skeleton className="h-80 rounded-2xl lg:col-span-5" />
                </div>
                <Skeleton className="h-72 rounded-2xl" />
            </div>
        )
    }

    if (isError || !data) {
        return (
            <div className="bg-card border-border rounded-2xl border p-10 text-center shadow-2xs">
                <p className="text-foreground text-lg font-semibold">Không thể tải số liệu tổng quan hệ thống</p>
                <p className="text-muted-foreground mt-1 text-sm">
                    Vui lòng kiểm tra kết nối máy chủ hoặc quyền truy cập quản trị viên.
                </p>
                <Button type="button" onClick={() => refetch()} className="mt-5 gap-2">
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Thử lại
                </Button>
            </div>
        )
    }

    const updatedLabel = moment(data.generated_at).tz('Asia/Ho_Chi_Minh').format('HH:mm:ss · DD/MM/YYYY')

    return (
        <div className="space-y-6">
            {/* Top Operations Bar */}
            <section className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-foreground text-2xl font-bold tracking-tight">Tổng quan hệ thống H9N</h1>
                    <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" />
                            Số liệu cập nhật lúc: <strong className="text-foreground font-mono">{updatedLabel}</strong>
                        </span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => refetch()}
                        className="gap-1.5"
                    >
                        <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} aria-hidden="true" />
                        Làm mới
                    </Button>
                </div>
            </section>

            {/* Row 1: 4 Primary KPI Cards */}
            <AdminKpiGrid overview={data.overview} />

            {/* Row 2: Distribution Charts Bento */}
            <AdminChartsBento
                categories={data.courses_by_category}
                levels={data.courses_by_level}
                lessonTypes={data.lessons_by_type}
            />

            {/* Row 3: Top Courses Table */}
            <section className="bg-card border-border min-w-0 rounded-2xl border p-5 shadow-2xs">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                        <h2 className="text-foreground text-base font-bold">Top khóa học nổi bật</h2>
                        <p className="text-muted-foreground text-xs">Xếp hạng theo số lượng học viên đã ghi danh</p>
                    </div>
                    <Button asChild variant="ghost" size="sm" className="text-chart-5 gap-1">
                        <Link href="/courses">
                            Xem tất cả
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                        </Link>
                    </Button>
                </div>

                {data.top_courses.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center text-sm">Chưa có khóa học nào.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-sm">
                            <thead>
                                <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                                    <th className="pb-2.5 font-semibold">Khóa học</th>
                                    <th className="pb-2.5 font-semibold">Danh mục</th>
                                    <th className="pb-2.5 font-semibold">Cấp độ</th>
                                    <th className="pb-2.5 text-right font-semibold">Học viên</th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {data.top_courses.map((course) => {
                                    const levelMeta = COURSE_LEVEL_META[course.level]
                                    return (
                                        <tr key={course.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 pr-3 font-medium">
                                                <Link
                                                    href={`/courses/${course.slug}`}
                                                    className="text-foreground hover:text-chart-5 line-clamp-1 font-semibold transition-colors"
                                                >
                                                    {course.title}
                                                </Link>
                                            </td>
                                            <td className="text-muted-foreground py-3 pr-3 text-xs">
                                                {course.category?.name ?? '—'}
                                            </td>
                                            <td className="py-3 pr-3">
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
                                                        levelMeta.className,
                                                    )}
                                                >
                                                    {levelMeta.label}
                                                </span>
                                            </td>
                                            <td className="text-foreground py-3 text-right font-mono text-sm font-semibold">
                                                {course.student_count.toLocaleString('vi-VN')}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Row 4: Recent Users & Recent Blogs */}
            <section className="grid gap-4 lg:grid-cols-2">
                {/* Recent Users */}
                <div className="bg-card border-border min-w-0 rounded-2xl border p-5 shadow-2xs">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <h2 className="text-foreground flex items-center gap-2 text-base font-bold">
                            <UserPlus className="text-chart-5 size-4" aria-hidden="true" />
                            Thành viên mới tham gia
                        </h2>
                        <span className="text-muted-foreground text-xs">{data.recent_users.length} gần nhất</span>
                    </div>

                    {data.recent_users.length === 0 ? (
                        <p className="text-muted-foreground py-8 text-center text-sm">Chưa có thành viên nào.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {data.recent_users.map((user) => {
                                const displayName =
                                    user.full_name || `${user.first_name} ${user.last_name}`.trim() || user.nickname
                                return (
                                    <div
                                        key={user.id}
                                        className="border-border bg-background flex items-center justify-between gap-3 rounded-xl border p-3"
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                            <UserAvatar
                                                src={user.avatar_url ?? undefined}
                                                fullName={displayName}
                                                className="size-9 shrink-0"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="text-foreground truncate text-sm font-semibold">
                                                        {displayName}
                                                    </p>
                                                    {user.role === 'admin' && (
                                                        <span className="bg-chart-5/15 text-chart-5 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                                            ADMIN
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-muted-foreground truncate text-xs">
                                                    @{user.nickname} · {user.sign_in_provider}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <span
                                                className={cn(
                                                    'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                                    user.is_blocked
                                                        ? 'bg-destructive/10 text-destructive'
                                                        : user.is_active
                                                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
                                                )}
                                            >
                                                {user.is_blocked
                                                    ? 'Bị chặn'
                                                    : user.is_active
                                                      ? 'Hoạt động'
                                                      : 'Chưa xác thực'}
                                            </span>
                                            <p className="text-muted-foreground mt-1 text-[11px]">
                                                {moment(user.created_at).fromNow()}
                                            </p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Recent Blogs */}
                <div className="bg-card border-border min-w-0 rounded-2xl border p-5 shadow-2xs">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <h2 className="text-foreground flex items-center gap-2 text-base font-bold">
                            <FileText className="text-chart-4 size-4" aria-hidden="true" />
                            Bài viết Blog mới nhất
                        </h2>
                        <Button asChild variant="ghost" size="sm" className="text-chart-5 gap-1">
                            <Link href="/blogs">
                                Xem Blog
                                <ExternalLink className="size-3.5" aria-hidden="true" />
                            </Link>
                        </Button>
                    </div>

                    {data.recent_blogs.length === 0 ? (
                        <p className="text-muted-foreground py-8 text-center text-sm">Chưa có bài viết blog nào.</p>
                    ) : (
                        <div className="space-y-2.5">
                            {data.recent_blogs.map((blog) => {
                                const authorName =
                                    blog.author?.full_name ||
                                    `${blog.author?.first_name ?? ''} ${blog.author?.last_name ?? ''}`.trim() ||
                                    blog.author?.nickname ||
                                    'Thành viên H9N'

                                return (
                                    <Link
                                        key={blog.id}
                                        href={`/blogs/${blog.slug}`}
                                        className="border-border bg-background hover:border-chart-4/60 flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="text-foreground truncate text-sm font-semibold">
                                                {blog.title}
                                            </p>
                                            <p className="text-muted-foreground mt-1 truncate text-xs">
                                                {authorName} · {moment(blog.created_at).fromNow()}
                                            </p>
                                        </div>
                                        <ExternalLink
                                            className="text-muted-foreground size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                )
                            })}
                        </div>
                    )}
                </div>
            </section>
        </div>
    )
}

export default AdminOverviewClient
