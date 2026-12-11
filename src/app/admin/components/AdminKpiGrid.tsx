'use client'

import React from 'react'
import { BookOpen, GraduationCap, MessageSquare, ShieldCheck, UserCheck, Users } from 'lucide-react'

import { AdminOverviewTotals } from '~/types/stats.type'

interface AdminKpiGridProps {
    overview: AdminOverviewTotals
}

const AdminKpiGrid: React.FC<AdminKpiGridProps> = ({ overview }) => {
    const completionRate =
        overview.enrollments_total > 0
            ? Math.round((overview.enrollments_completed / overview.enrollments_total) * 100)
            : 0

    return (
        <section aria-label="Chỉ số tổng quan hệ thống" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* KPI 1: Người dùng */}
            <article className="bg-card border-border rounded-2xl border p-5 shadow-2xs transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Người dùng
                    </span>
                    <div className="bg-chart-5/10 text-chart-5 flex size-9 items-center justify-center rounded-xl">
                        <Users className="size-4" aria-hidden="true" />
                    </div>
                </div>

                <p className="text-foreground mt-3 font-mono text-3xl font-bold tracking-tight">
                    {overview.users_total.toLocaleString('vi-VN')}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                        <UserCheck className="size-3" aria-hidden="true" />
                        {overview.users_active} hoạt động
                    </span>
                    <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium">
                        <ShieldCheck className="size-3" aria-hidden="true" />
                        {overview.admins_count} admin
                    </span>
                    {overview.users_blocked > 0 && (
                        <span className="bg-destructive/10 text-destructive rounded-md px-2 py-0.5 font-medium">
                            {overview.users_blocked} bị chặn
                        </span>
                    )}
                </div>
            </article>

            {/* KPI 2: Khóa học & Học liệu */}
            <article className="bg-card border-border rounded-2xl border p-5 shadow-2xs transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Khóa học &amp; Bài học
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <BookOpen className="size-4" aria-hidden="true" />
                    </div>
                </div>

                <p className="text-foreground mt-3 font-mono text-3xl font-bold tracking-tight">
                    {overview.courses_total.toLocaleString('vi-VN')}
                </p>

                <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-foreground font-medium">{overview.courses_published} công khai</span>
                    <span>·</span>
                    <span>{overview.chapters_total} chương</span>
                    <span>·</span>
                    <span>{overview.lessons_total} bài học</span>
                </div>
            </article>

            {/* KPI 3: Ghi danh & Hoàn thành */}
            <article className="bg-card border-border rounded-2xl border p-5 shadow-2xs transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Ghi danh &amp; Tiến độ
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                        <GraduationCap className="size-4" aria-hidden="true" />
                    </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                    <p className="text-foreground font-mono text-3xl font-bold tracking-tight">
                        {overview.enrollments_total.toLocaleString('vi-VN')}
                    </p>
                    <span className="text-chart-5 font-mono text-xs font-semibold">{completionRate}% xong khóa</span>
                </div>

                <div className="bg-muted mt-2.5 h-1.5 w-full overflow-hidden rounded-full">
                    <div
                        className="bg-chart-5 h-full rounded-full transition-all duration-300"
                        style={{ width: `${completionRate}%` }}
                    />
                </div>

                <p className="text-muted-foreground mt-2 text-xs">
                    {overview.lesson_completions_total.toLocaleString('vi-VN')} lượt hoàn thành bài học
                </p>
            </article>

            {/* KPI 4: Blog & Cộng đồng */}
            <article className="bg-card border-border rounded-2xl border p-5 shadow-2xs transition-shadow hover:shadow-sm">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Blog &amp; Cộng đồng
                    </span>
                    <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <MessageSquare className="size-4" aria-hidden="true" />
                    </div>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                    <p className="text-foreground font-mono text-3xl font-bold tracking-tight">
                        {overview.blogs_total.toLocaleString('vi-VN')}
                    </p>
                    <span className="text-muted-foreground text-xs">bài viết</span>
                </div>

                <p className="text-muted-foreground mt-3 text-xs">
                    {overview.comments_total.toLocaleString('vi-VN')} bình luận trên khóa học &amp; blog
                </p>
            </article>
        </section>
    )
}

export default AdminKpiGrid
