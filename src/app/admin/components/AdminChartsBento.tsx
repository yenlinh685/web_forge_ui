'use client'

import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BarChart3, Code2, FileText, HelpCircle, Layers, Video } from 'lucide-react'

import { COURSE_LEVEL_META } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { cn } from '~/lib/utils'
import { CourseLevel } from '~/types/course.type'
import { LessonType } from '~/types/lesson.type'
import { AdminCategoryStat, AdminCourseLevelStat, AdminLessonTypeStat } from '~/types/stats.type'

interface AdminChartsBentoProps {
    categories: AdminCategoryStat[]
    levels: AdminCourseLevelStat[]
    lessonTypes: AdminLessonTypeStat[]
}

const LEVEL_ORDER: CourseLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
const LEVEL_BAR_COLORS: Record<CourseLevel, string> = {
    BEGINNER: 'bg-emerald-500',
    INTERMEDIATE: 'bg-sky-500',
    ADVANCED: 'bg-amber-500',
}

const LESSON_TYPE_META: Record<LessonType, { label: string; icon: typeof Video; iconClass: string; bgClass: string }> =
    {
        VIDEO: {
            label: 'Video bài giảng',
            icon: Video,
            iconClass: 'text-chart-5',
            bgClass: 'bg-chart-5/10',
        },
        CODING: {
            label: 'Thực hành Code',
            icon: Code2,
            iconClass: 'text-indigo-600 dark:text-indigo-400',
            bgClass: 'bg-indigo-500/10',
        },
        QUESTION: {
            label: 'Trắc nghiệm (Quiz)',
            icon: HelpCircle,
            iconClass: 'text-amber-600 dark:text-amber-400',
            bgClass: 'bg-amber-500/10',
        },
        DOCUMENT: {
            label: 'Tài liệu đọc',
            icon: FileText,
            iconClass: 'text-sky-600 dark:text-sky-400',
            bgClass: 'bg-sky-500/10',
        },
    }

const AdminChartsBento: React.FC<AdminChartsBentoProps> = ({ categories, levels, lessonTypes }) => {
    const prefersReducedMotion = useReducedMotion()
    const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null)

    const rawMaxCourses = Math.max(1, ...categories.map((c) => c.course_count))
    const tickStep = Math.max(1, Math.ceil(rawMaxCourses / 4))
    const yAxisMax = tickStep * 4
    const yTicks = [yAxisMax, tickStep * 3, tickStep * 2, tickStep, 0]

    const totalLevelCourses = levels.reduce((sum, item) => sum + item.count, 0)
    const totalLessons = lessonTypes.reduce((sum, item) => sum + item.count, 0)

    const levelCountMap = new Map<CourseLevel, number>(levels.map((l) => [l.level, l.count]))
    const lessonTypeCountMap = new Map<LessonType, number>(lessonTypes.map((t) => [t.type, t.count]))

    const highlightedCategory = categories.find((c) => c.id === activeCategoryId) ?? null

    return (
        <section aria-label="Biểu đồ phân bố học liệu" className="grid gap-4 lg:grid-cols-12">
            {/* Left: Vertical Column Chart - Courses by Category */}
            <div className="bg-card border-border flex min-w-0 flex-col rounded-2xl border p-5 shadow-2xs lg:col-span-7">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <h2 className="text-foreground flex items-center gap-2 text-base font-bold">
                            <BarChart3 className="text-chart-5 size-4" aria-hidden="true" />
                            Khóa học theo danh mục
                        </h2>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            {highlightedCategory ? (
                                <>
                                    <strong className="text-foreground">{highlightedCategory.name}</strong>:{' '}
                                    {highlightedCategory.course_count} khóa học ·{' '}
                                    {highlightedCategory.total_students.toLocaleString('vi-VN')} học viên ghi danh
                                </>
                            ) : (
                                'Biểu đồ cột đứng theo số lượng khóa học (trục dọc: số khóa học)'
                            )}
                        </p>
                    </div>
                    <span className="bg-muted text-muted-foreground rounded-md px-2 py-1 font-mono text-xs">
                        {categories.length} danh mục
                    </span>
                </div>

                {categories.length === 0 ? (
                    <p className="text-muted-foreground py-12 text-center text-sm">Chưa có dữ liệu danh mục.</p>
                ) : (
                    <div className="mt-auto space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                            <span className="text-muted-foreground">Số khóa học</span>
                            <span className="text-muted-foreground flex items-center gap-1.5">
                                <span aria-hidden="true" className="bg-chart-5 inline-block size-2.5 rounded-xs" />
                                Cột: Số khóa học · Nhãn dưới: Danh mục &amp; Học viên (HV)
                            </span>
                        </div>

                        <div className="overflow-x-auto pt-6 pb-1">
                            <div className="flex min-w-fit">
                                {/* Trục tung (Y-Axis) */}
                                <div
                                    aria-hidden="true"
                                    className="text-muted-foreground flex h-56 w-8 shrink-0 flex-col justify-between pr-2 text-right font-mono text-[11px]"
                                >
                                    {yTicks.map((tick) => (
                                        <span key={tick} className="-translate-y-1/2 leading-none first:translate-y-0">
                                            {tick}
                                        </span>
                                    ))}
                                </div>

                                {/* Vùng biểu đồ + Cột + Nhãn trục hoành */}
                                <div className="relative flex-1">
                                    {/* Đường lưới ngang khớp chiều cao h-56 */}
                                    <div
                                        aria-hidden="true"
                                        className="border-border pointer-events-none absolute top-0 right-0 left-0 flex h-56 flex-col justify-between border-b border-l"
                                    >
                                        {yTicks.map((tick, idx) => (
                                            <div
                                                key={tick}
                                                className={cn(
                                                    'w-full',
                                                    idx < yTicks.length - 1 &&
                                                        'border-border/60 border-t border-dashed',
                                                )}
                                            />
                                        ))}
                                    </div>

                                    {/* Danh sách cột đứng kèm nhãn danh mục gắn liền bên dưới */}
                                    <div
                                        role="list"
                                        aria-label="Cột số lượng khóa học theo danh mục"
                                        className="relative z-10 flex items-start justify-around gap-2 px-3"
                                    >
                                        {categories.map((cat, idx) => {
                                            const heightPercent =
                                                cat.course_count > 0
                                                    ? Math.max(6, Math.round((cat.course_count / yAxisMax) * 100))
                                                    : 0
                                            const isHighlighted = activeCategoryId === cat.id

                                            return (
                                                <div
                                                    key={cat.id}
                                                    role="listitem"
                                                    className="flex min-w-[78px] flex-1 flex-col items-center"
                                                >
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setActiveCategoryId(cat.id)}
                                                        onMouseLeave={() => setActiveCategoryId(null)}
                                                        onFocus={() => setActiveCategoryId(cat.id)}
                                                        onBlur={() => setActiveCategoryId(null)}
                                                        aria-label={`${cat.name}: ${cat.course_count} khóa học, ${cat.total_students} học viên`}
                                                        className="focus-visible:ring-ring group relative flex h-56 w-full max-w-14 cursor-pointer items-end justify-center rounded-t-md focus-visible:ring-2 focus-visible:outline-none"
                                                    >
                                                        <span
                                                            style={{ bottom: `${heightPercent}%` }}
                                                            className="text-foreground pointer-events-none absolute left-1/2 -translate-x-1/2 pb-1 font-mono text-xs font-bold"
                                                        >
                                                            {cat.course_count}
                                                        </span>

                                                        {heightPercent > 0 ? (
                                                            <motion.div
                                                                className={cn(
                                                                    'w-8 rounded-t-md transition-colors sm:w-10',
                                                                    isHighlighted
                                                                        ? 'bg-chart-4'
                                                                        : 'bg-chart-5 group-hover:bg-chart-4',
                                                                )}
                                                                initial={
                                                                    prefersReducedMotion
                                                                        ? { height: `${heightPercent}%` }
                                                                        : { height: 0 }
                                                                }
                                                                animate={{ height: `${heightPercent}%` }}
                                                                transition={{
                                                                    duration: prefersReducedMotion ? 0 : 0.45,
                                                                    delay: prefersReducedMotion ? 0 : idx * 0.04,
                                                                    ease: 'easeOut',
                                                                }}
                                                            />
                                                        ) : (
                                                            <div className="bg-border h-0.5 w-8 rounded sm:w-10" />
                                                        )}
                                                    </button>

                                                    <div className="mt-2.5 w-full px-0.5 text-center">
                                                        <p className="text-foreground text-xs leading-tight font-semibold break-words">
                                                            {cat.name}
                                                        </p>
                                                        <p className="text-muted-foreground mt-0.5 font-mono text-[11px]">
                                                            {cat.total_students.toLocaleString('vi-VN')} HV
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Right: Course Level + Lesson Type Breakdown */}
            <div className="flex flex-col gap-4 lg:col-span-5">
                {/* Course Level Stacked Distribution */}
                <div className="bg-card border-border rounded-2xl border p-5 shadow-2xs">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-foreground flex items-center gap-2 text-base font-bold">
                            <Layers className="text-chart-4 size-4" aria-hidden="true" />
                            Phân bố cấp độ khóa học
                        </h2>
                        <span className="text-muted-foreground font-mono text-xs">{totalLevelCourses} khóa</span>
                    </div>

                    <div
                        className="bg-muted flex h-3 w-full overflow-hidden rounded-full"
                        role="img"
                        aria-label="Thanh tỷ lệ cấp độ khóa học"
                    >
                        {LEVEL_ORDER.map((lvl) => {
                            const count = levelCountMap.get(lvl) ?? 0
                            const pct = totalLevelCourses > 0 ? (count / totalLevelCourses) * 100 : 0
                            if (pct <= 0) return null
                            return (
                                <div
                                    key={lvl}
                                    style={{ width: `${pct}%` }}
                                    className={cn('h-full transition-all', LEVEL_BAR_COLORS[lvl])}
                                />
                            )
                        })}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                        {LEVEL_ORDER.map((lvl) => {
                            const count = levelCountMap.get(lvl) ?? 0
                            const pct = totalLevelCourses > 0 ? Math.round((count / totalLevelCourses) * 100) : 0
                            const meta = COURSE_LEVEL_META[lvl]

                            return (
                                <div key={lvl} className="border-border bg-background rounded-xl border p-2.5">
                                    <div className="flex items-center gap-1.5">
                                        <span
                                            aria-hidden="true"
                                            className={cn('size-2 rounded-full', LEVEL_BAR_COLORS[lvl])}
                                        />
                                        <span className="text-muted-foreground truncate text-[11px] font-medium">
                                            {meta.label}
                                        </span>
                                    </div>
                                    <p className="text-foreground mt-1 font-mono text-base font-bold">{count}</p>
                                    <p className="text-muted-foreground font-mono text-[11px]">{pct}%</p>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Lesson Types Grid */}
                <div className="bg-card border-border flex-1 rounded-2xl border p-5 shadow-2xs">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-foreground text-base font-bold">Cấu trúc bài học</h2>
                        <span className="text-muted-foreground font-mono text-xs">{totalLessons} bài</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        {(Object.keys(LESSON_TYPE_META) as LessonType[]).map((type) => {
                            const meta = LESSON_TYPE_META[type]
                            const Icon = meta.icon
                            const count = lessonTypeCountMap.get(type) ?? 0
                            const pct = totalLessons > 0 ? Math.round((count / totalLessons) * 100) : 0

                            return (
                                <div
                                    key={type}
                                    className="border-border bg-background flex items-center gap-2.5 rounded-xl border p-3"
                                >
                                    <div
                                        className={cn(
                                            'flex size-9 shrink-0 items-center justify-center rounded-lg',
                                            meta.bgClass,
                                        )}
                                    >
                                        <Icon className={cn('size-4', meta.iconClass)} aria-hidden="true" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-muted-foreground truncate text-[11px] font-medium">
                                            {meta.label}
                                        </p>
                                        <p className="text-foreground font-mono text-sm font-bold">
                                            {count}{' '}
                                            <span className="text-muted-foreground text-[11px] font-normal">
                                                ({pct}%)
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default AdminChartsBento
