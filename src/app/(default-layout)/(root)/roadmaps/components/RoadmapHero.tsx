'use client'

import React from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { BookOpen, CheckCircle2, Clock, Compass, Milestone, Settings2 } from 'lucide-react'

import RoadmapIcon from './RoadmapIcon'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'
import { RoadmapDetailModel, RoadmapSummaryModel } from '~/types/roadmap.type'

interface RoadmapHeroProps {
    roadmaps: RoadmapSummaryModel[]
    activeRoadmap?: RoadmapDetailModel | null
    activeSlug: string
    onSelectRoadmap: (slug: string) => void
    isAdmin?: boolean
    isAuthenticated?: boolean
}

const RoadmapHero: React.FC<RoadmapHeroProps> = ({
    roadmaps,
    activeRoadmap,
    activeSlug,
    onSelectRoadmap,
    isAdmin = false,
    isAuthenticated = false,
}) => {
    const prefersReducedMotion = useReducedMotion()

    const totalCheckpoints = activeRoadmap?.checkpoints_count ?? 0
    const completedCheckpoints = activeRoadmap?.completed_checkpoints_count ?? 0
    const progressPercent = activeRoadmap?.progress_percent ?? 0

    return (
        <section className="hero-background border-border bg-card/60 relative overflow-hidden rounded-2xl border p-6 shadow-xs sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-3xl space-y-4">
                    <div className="bg-background/90 border-border inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium shadow-2xs">
                        <Compass className="text-chart-5 size-3.5" aria-hidden="true" />
                        <span>Lộ trình học tập tương tác H9N</span>
                    </div>

                    <div className="flex items-start gap-3.5">
                        <div className="bg-chart-5/10 border-chart-5/20 text-chart-5 hidden size-12 shrink-0 items-center justify-center rounded-xl border sm:flex">
                            <RoadmapIcon iconName={activeRoadmap?.icon_name} className="size-6" />
                        </div>
                        <div className="space-y-2">
                            <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                                {activeRoadmap?.title ?? 'Lộ trình học tập'}
                            </h1>
                            {activeRoadmap?.subtitle && (
                                <p className="text-chart-5 dark:text-chart-2 text-base font-medium">
                                    {activeRoadmap.subtitle}
                                </p>
                            )}
                            {activeRoadmap?.description && (
                                <p className="text-muted-foreground max-w-2xl text-sm leading-6">
                                    {activeRoadmap.description}
                                </p>
                            )}
                        </div>
                    </div>

                    {activeRoadmap && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <span className="bg-background border-border inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium">
                                <Milestone className="text-chart-4 size-3.5" aria-hidden="true" />
                                {totalCheckpoints} checkpoint
                            </span>
                            <span className="bg-background border-border inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium">
                                <BookOpen className="text-chart-4 size-3.5" aria-hidden="true" />
                                {activeRoadmap.courses_count} khóa học liên kết
                            </span>
                            {(activeRoadmap.estimated_duration || activeRoadmap.total_estimated_hours > 0) && (
                                <span className="bg-background border-border inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium">
                                    <Clock className="text-chart-4 size-3.5" aria-hidden="true" />
                                    {activeRoadmap.estimated_duration || `~${activeRoadmap.total_estimated_hours} giờ`}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex w-full flex-col gap-3 lg:w-80 lg:shrink-0">
                    {isAdmin && (
                        <div className="flex justify-start lg:justify-end">
                            <Button asChild variant="outline" className="gap-2">
                                <Link href="/admin/roadmaps">
                                    <Settings2 className="size-4" aria-hidden="true" />
                                    Quản lý lộ trình
                                </Link>
                            </Button>
                        </div>
                    )}

                    {activeRoadmap && (
                        <div className="bg-background/95 border-border rounded-xl border p-4 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-medium">
                                <span className="text-muted-foreground flex items-center gap-1.5">
                                    <CheckCircle2 className="text-chart-5 size-4" aria-hidden="true" />
                                    Tiến độ lộ trình
                                </span>
                                <span className="text-foreground font-mono font-semibold">{progressPercent}%</span>
                            </div>

                            <div className="bg-muted mt-2.5 h-2.5 w-full overflow-hidden rounded-full">
                                <motion.div
                                    className="from-chart-5 to-chart-3 h-full rounded-full bg-linear-to-r"
                                    initial={prefersReducedMotion ? { width: `${progressPercent}%` } : { width: 0 }}
                                    animate={{ width: `${progressPercent}%` }}
                                    transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: 'easeOut' }}
                                />
                            </div>

                            <p className="text-muted-foreground mt-2 text-xs">
                                {isAuthenticated ? (
                                    <>
                                        Hoàn thành{' '}
                                        <span className="text-foreground font-semibold">
                                            {completedCheckpoints}/{totalCheckpoints}
                                        </span>{' '}
                                        checkpoint dựa trên bài học đã học
                                    </>
                                ) : (
                                    'Đăng nhập và tham gia khóa học để tự động lưu tiến độ theo từng bài học'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {roadmaps.length > 0 && (
                <div className="border-border mt-6 border-t pt-5">
                    <p className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                        Chọn lộ trình mục tiêu
                    </p>
                    <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Danh sách lộ trình">
                        {roadmaps.map((roadmap) => {
                            const isActive = roadmap.slug === activeSlug

                            return (
                                <button
                                    key={roadmap.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => onSelectRoadmap(roadmap.slug)}
                                    className={cn(
                                        'focus-visible:ring-ring inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:ring-2 focus-visible:outline-none',
                                        isActive
                                            ? 'bg-chart-5 border-chart-5 text-white shadow-sm'
                                            : 'bg-background border-border text-foreground hover:border-chart-4/60 hover:bg-muted/60',
                                    )}
                                >
                                    <RoadmapIcon iconName={roadmap.icon_name} className="size-4 shrink-0" />
                                    <span>{roadmap.title}</span>
                                    <span
                                        className={cn(
                                            'rounded-full px-2 py-0.5 font-mono text-[11px]',
                                            isActive ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {roadmap.checkpoints_count}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}
        </section>
    )
}

export default RoadmapHero
