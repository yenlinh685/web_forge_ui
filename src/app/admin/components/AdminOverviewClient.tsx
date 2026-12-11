'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers, Map } from 'lucide-react'

import { useQuery } from '@tanstack/react-query'
import RoadmapIcon from '~/app/(default-layout)/(root)/roadmaps/components/RoadmapIcon'
import { ROADMAP_STATUS_META } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { Button } from '~/components/ui/button'
import { Skeleton } from '~/components/ui/skeleton'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as roadmapService from '~/services/roadmapService'

const AdminOverviewClient = () => {
    const { data: roadmapsRes, isLoading } = useQuery({
        queryKey: queryKeys.roadmaps.list({ include_all: true }),
        queryFn: () => roadmapService.getRoadmaps({ include_all: true }),
        staleTime: 30 * 1000,
    })

    const roadmaps = roadmapsRes?.data ?? []
    const publishedCount = roadmaps.filter((r) => r.status === 'PUBLISHED').length
    const totalCheckpoints = roadmaps.reduce((sum, r) => sum + r.checkpoints_count, 0)
    const totalCourses = roadmaps.reduce((sum, r) => sum + r.courses_count, 0)
    const totalHours = roadmaps.reduce((sum, r) => sum + r.total_estimated_hours, 0)

    return (
        <div className="space-y-6">
            <section className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-foreground text-2xl font-bold tracking-tight">Tổng quan Quản trị</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Theo dõi nhanh số liệu lộ trình học tập và truy cập trình biên tập dành riêng cho Admin.
                    </p>
                </div>

                <Button asChild className="w-fit gap-2">
                    <Link href="/admin/roadmaps">
                        <Map className="size-4" aria-hidden="true" />
                        Mở trình quản lý Lộ trình
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </Button>
            </section>

            {/* KPI Cards */}
            {isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Skeleton className="h-28 rounded-2xl" />
                    <Skeleton className="h-28 rounded-2xl" />
                    <Skeleton className="h-28 rounded-2xl" />
                    <Skeleton className="h-28 rounded-2xl" />
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-medium">Tổng lộ trình</span>
                            <Map className="text-chart-5 size-4" aria-hidden="true" />
                        </div>
                        <p className="text-foreground mt-3 text-3xl font-bold">{roadmaps.length}</p>
                        <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                            <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden="true" />
                            {publishedCount} đang công khai
                        </p>
                    </div>

                    <div className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-medium">Tổng Checkpoint</span>
                            <Layers className="text-chart-4 size-4" aria-hidden="true" />
                        </div>
                        <p className="text-foreground mt-3 text-3xl font-bold">{totalCheckpoints}</p>
                        <p className="text-muted-foreground mt-1 text-xs">Chặng học trên toàn hệ thống</p>
                    </div>

                    <div className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-medium">Khóa học liên kết</span>
                            <BookOpen className="text-chart-4 size-4" aria-hidden="true" />
                        </div>
                        <p className="text-foreground mt-3 text-3xl font-bold">{totalCourses}</p>
                        <p className="text-muted-foreground mt-1 text-xs">Khóa học gắn vào checkpoint</p>
                    </div>

                    <div className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-medium">Tổng thời lượng</span>
                            <Clock className="text-chart-4 size-4" aria-hidden="true" />
                        </div>
                        <p className="text-foreground mt-3 text-3xl font-bold">{totalHours}h</p>
                        <p className="text-muted-foreground mt-1 text-xs">Ước tính toàn bộ lộ trình</p>
                    </div>
                </div>
            )}

            {/* Quick Roadmap List */}
            <section className="bg-card border-border rounded-2xl border p-6 shadow-2xs">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-foreground text-lg font-bold">Lộ trình hiện có</h2>
                    <Button asChild variant="ghost" size="sm" className="text-chart-5 gap-1">
                        <Link href="/admin/roadmaps">
                            Quản lý chi tiết
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    </Button>
                </div>

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-16 rounded-xl" />
                        <Skeleton className="h-16 rounded-xl" />
                    </div>
                ) : roadmaps.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center text-sm">
                        Chưa có lộ trình nào trong hệ thống.
                    </p>
                ) : (
                    <div className="space-y-2.5">
                        {roadmaps.map((roadmap) => {
                            const statusMeta = ROADMAP_STATUS_META[roadmap.status]
                            return (
                                <div
                                    key={roadmap.id}
                                    className="border-border bg-background flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="bg-chart-5/10 text-chart-5 flex size-10 shrink-0 items-center justify-center rounded-xl">
                                            <RoadmapIcon iconName={roadmap.icon_name} className="size-5" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="text-foreground truncate text-sm font-bold">
                                                    {roadmap.title}
                                                </p>
                                                <span
                                                    className={cn(
                                                        'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                                        statusMeta.badgeClass,
                                                    )}
                                                >
                                                    {statusMeta.label}
                                                </span>
                                            </div>
                                            <p className="text-muted-foreground mt-0.5 text-xs">
                                                {roadmap.checkpoints_count} checkpoint · {roadmap.courses_count} khóa
                                                học
                                                {roadmap.estimated_duration ? ` · ${roadmap.estimated_duration}` : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
                                        <Link href={{ pathname: '/admin/roadmaps', query: { track: roadmap.slug } }}>
                                            Chỉnh sửa
                                        </Link>
                                    </Button>
                                </div>
                            )
                        })}
                    </div>
                )}
            </section>
        </div>
    )
}

export default AdminOverviewClient
