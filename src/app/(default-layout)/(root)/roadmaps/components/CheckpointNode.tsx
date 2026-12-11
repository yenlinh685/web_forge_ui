'use client'

import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BookOpen, Check, ChevronRight, Clock, Sparkles } from 'lucide-react'

import { CHECKPOINT_NODE_TYPE_META, CHECKPOINT_PROGRESS_META, COURSE_LEVEL_META } from '../constants'
import { cn } from '~/lib/utils'
import { RoadmapCheckpointModel } from '~/types/roadmap.type'

interface CheckpointNodeProps {
    checkpoint: RoadmapCheckpointModel
    index: number
    isFirst: boolean
    isLast: boolean
    isSelected: boolean
    isTopLineActive: boolean
    isBottomLineActive: boolean
    onSelect: (checkpoint: RoadmapCheckpointModel) => void
}

const CheckpointNode: React.FC<CheckpointNodeProps> = ({
    checkpoint,
    index,
    isFirst,
    isLast,
    isSelected,
    isTopLineActive,
    isBottomLineActive,
    onSelect,
}) => {
    const prefersReducedMotion = useReducedMotion()
    const levelMeta = COURSE_LEVEL_META[checkpoint.level]
    const nodeTypeMeta = CHECKPOINT_NODE_TYPE_META[checkpoint.node_type]
    const progressMeta = CHECKPOINT_PROGRESS_META[checkpoint.progress_status]
    const NodeIcon = nodeTypeMeta.icon

    const isCompleted = checkpoint.progress_status === 'COMPLETED'
    const isInProgress = checkpoint.progress_status === 'IN_PROGRESS'
    const isLeftSide = index % 2 === 0
    const stepNumber = String(index + 1).padStart(2, '0')

    const topLineClass = isTopLineActive ? 'bg-chart-5' : 'bg-chart-5/25 dark:bg-chart-3/25'
    const bottomLineClass = isBottomLineActive ? 'bg-chart-5' : 'bg-chart-5/25 dark:bg-chart-3/25'

    const markerButton = (
        <button
            type="button"
            onClick={() => onSelect(checkpoint)}
            aria-label={`Mở chi tiết checkpoint ${index + 1}: ${checkpoint.title}`}
            aria-pressed={isSelected}
            className={cn(
                'focus-visible:ring-ring relative z-10 flex size-12 cursor-pointer items-center justify-center rounded-full border-2 shadow-sm transition-transform duration-200 hover:scale-105 focus-visible:ring-2 focus-visible:outline-none',
                isCompleted && 'bg-chart-5 border-chart-5 text-white shadow-emerald-950/15',
                isInProgress && 'border-chart-4 bg-card text-chart-5 ring-chart-4/25 ring-4',
                !isCompleted && !isInProgress && 'bg-card border-border text-foreground hover:border-chart-4',
                isSelected && 'ring-chart-5/35 scale-105 ring-4',
                checkpoint.is_optional && !isCompleted && 'border-dashed',
            )}
        >
            {isInProgress && !prefersReducedMotion && (
                <span aria-hidden="true" className="bg-chart-4/25 absolute inset-0 animate-ping rounded-full" />
            )}
            {isCompleted ? (
                <Check className="size-5 stroke-[2.5]" aria-hidden="true" />
            ) : (
                <span className="font-mono text-xs font-bold">{stepNumber}</span>
            )}
        </button>
    )

    const cardContent = (
        <motion.button
            type="button"
            onClick={() => onSelect(checkpoint)}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: prefersReducedMotion ? 0 : 0.25,
                delay: prefersReducedMotion ? 0 : Math.min(index * 0.04, 0.2),
            }}
            className={cn(
                'group bg-card focus-visible:ring-ring relative w-full cursor-pointer rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-2 focus-visible:outline-none',
                checkpoint.is_optional ? 'border-dashed' : 'border-solid',
                isSelected
                    ? 'border-chart-5 ring-chart-5/20 shadow-md ring-2'
                    : isCompleted
                      ? 'border-emerald-500/40 bg-emerald-500/[0.03]'
                      : isInProgress
                        ? 'border-chart-4/60 shadow-sm'
                        : 'dark:border-border border-[#E2E8F0]',
            )}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span
                        className={cn(
                            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium',
                            nodeTypeMeta.badgeClass,
                        )}
                    >
                        <NodeIcon className="size-3" aria-hidden="true" />
                        {nodeTypeMeta.label}
                    </span>
                    <span
                        className={cn(
                            'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                            levelMeta.className,
                        )}
                    >
                        {levelMeta.label}
                    </span>
                    {checkpoint.is_optional && (
                        <span className="bg-muted text-muted-foreground border-border inline-flex items-center rounded-md border border-dashed px-2 py-0.5 text-[11px] font-medium">
                            Tùy chọn
                        </span>
                    )}
                </div>

                <span
                    className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                        progressMeta.badgeClass,
                    )}
                >
                    {progressMeta.label}
                    {checkpoint.progress_status === 'IN_PROGRESS' && checkpoint.progress_percent > 0
                        ? ` · ${checkpoint.progress_percent}%`
                        : ''}
                </span>
            </div>

            <h3 className="text-foreground group-hover:text-chart-5 mt-3 text-lg font-bold tracking-tight transition-colors">
                {checkpoint.title}
            </h3>

            {checkpoint.summary && (
                <p className="text-muted-foreground mt-1.5 line-clamp-2 text-sm leading-6">{checkpoint.summary}</p>
            )}

            {(isInProgress || isCompleted) && checkpoint.courses.length > 0 && (
                <div className="bg-muted mt-3 h-1.5 w-full overflow-hidden rounded-full">
                    <div
                        className="from-chart-5 to-chart-3 h-full rounded-full bg-linear-to-r transition-all duration-300"
                        style={{ width: `${checkpoint.progress_percent}%` }}
                    />
                </div>
            )}

            <div className="border-border/70 mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium">
                        <BookOpen className="text-chart-4 size-3.5" aria-hidden="true" />
                        {checkpoint.courses.length > 0
                            ? `${checkpoint.courses.length} khóa học liên kết`
                            : 'Chưa gắn khóa học'}
                    </span>
                    {checkpoint.estimated_hours ? (
                        <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" />~{checkpoint.estimated_hours} giờ
                        </span>
                    ) : null}
                </div>

                <span className="text-chart-5 inline-flex items-center gap-1 text-xs font-semibold transition-transform group-hover:translate-x-0.5">
                    Xem chi tiết
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                </span>
            </div>
        </motion.button>
    )

    const sideHint = (
        <div
            className={cn(
                'hidden flex-col gap-2 md:flex',
                isLeftSide ? 'items-start text-left' : 'items-end text-right',
            )}
        >
            <span className="text-muted-foreground font-mono text-xs font-semibold">CHECKPOINT {stepNumber}</span>
            {checkpoint.courses.length > 0 ? (
                <div className={cn('flex flex-wrap gap-1.5', isLeftSide ? 'justify-start' : 'justify-end')}>
                    {checkpoint.courses.slice(0, 2).map((course) => (
                        <span
                            key={course.id}
                            className="bg-card border-border text-muted-foreground inline-flex max-w-56 items-center gap-1.5 truncate rounded-full border px-3 py-1 text-xs shadow-2xs"
                        >
                            <Sparkles className="text-chart-4 size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{course.title}</span>
                        </span>
                    ))}
                    {checkpoint.courses.length > 2 && (
                        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs">
                            +{checkpoint.courses.length - 2}
                        </span>
                    )}
                </div>
            ) : (
                <span className="text-muted-foreground/70 text-xs">Nhấn để xem hướng dẫn chi tiết</span>
            )}
        </div>
    )

    return (
        <div className="relative">
            {/* Mobile (< md): 1 đường thẳng dọc bên trái nối từng checkpoint */}
            <div className="grid grid-cols-[48px_1fr] items-stretch gap-3 md:hidden">
                <div className="relative flex items-center justify-center">
                    {!isFirst && (
                        <div
                            aria-hidden="true"
                            className={cn('absolute top-0 left-[22.5px] h-1/2 w-[3px]', topLineClass)}
                        />
                    )}
                    {!isLast && (
                        <div
                            aria-hidden="true"
                            className={cn('absolute bottom-0 left-[22.5px] h-1/2 w-[3px]', bottomLineClass)}
                        />
                    )}
                    <div className="relative z-10">{markerButton}</div>
                </div>

                <div className="py-2.5">{cardContent}</div>
            </div>

            {/* Desktop (>= md): mỗi chặng đi thẳng xuống rồi rẽ đúng 1 góc vuông 90° vào checkpoint kế tiếp */}
            <div className="hidden md:grid md:grid-cols-[1fr_180px_1fr] md:items-stretch md:gap-4 lg:gap-6">
                <div className="flex items-center justify-end py-3">{isLeftSide ? cardContent : sideHint}</div>

                <div className="relative flex items-center justify-center">
                    {/* Đoạn dọc từ đáy checkpoint trước đi thẳng xuống ngang tâm checkpoint hiện tại */}
                    {!isFirst && (
                        <div
                            aria-hidden="true"
                            className={cn(
                                'absolute top-0 h-[calc(50%+1.5px)] w-[3px]',
                                isLeftSide ? 'right-[34.5px]' : 'left-[34.5px]',
                                topLineClass,
                            )}
                        />
                    )}

                    {/* 1 góc vuông 90° duy nhất: rẽ ngang từ đường dọc vào cạnh nút checkpoint hiện tại */}
                    {!isFirst && (
                        <div
                            aria-hidden="true"
                            className={cn(
                                'absolute top-1/2 right-[34.5px] left-[34.5px] h-[3px] -translate-y-1/2',
                                topLineClass,
                            )}
                        />
                    )}

                    {/* Đoạn dọc đi ra từ đáy nút checkpoint hiện tại xuống chặng sau */}
                    {!isLast && (
                        <div
                            aria-hidden="true"
                            className={cn(
                                'absolute bottom-0 h-1/2 w-[3px]',
                                isLeftSide ? 'left-[34.5px]' : 'right-[34.5px]',
                                bottomLineClass,
                            )}
                        />
                    )}

                    {/* Nhánh nối ngang từ nút tròn vào thẻ checkpoint */}
                    <div
                        aria-hidden="true"
                        className={cn(
                            'pointer-events-none absolute top-1/2 h-[3px] w-8 -translate-y-1/2 transition-colors',
                            isCompleted ? 'bg-chart-5/70' : 'bg-border',
                            isLeftSide ? '-left-4' : '-right-4',
                        )}
                    />

                    <div
                        className={cn(
                            'relative z-10 flex w-full items-center',
                            isLeftSide ? 'justify-start pl-3' : 'justify-end pr-3',
                        )}
                    >
                        {markerButton}
                    </div>
                </div>

                <div className="flex items-center justify-start py-3">{isLeftSide ? sideHint : cardContent}</div>
            </div>
        </div>
    )
}

export default CheckpointNode
