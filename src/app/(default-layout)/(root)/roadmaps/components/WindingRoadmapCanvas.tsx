'use client'

import React from 'react'
import { Layers, Trophy } from 'lucide-react'

import CheckpointNode from './CheckpointNode'
import { cn } from '~/lib/utils'
import { RoadmapCheckpointModel } from '~/types/roadmap.type'

interface WindingRoadmapCanvasProps {
    checkpoints: RoadmapCheckpointModel[]
    selectedCheckpointId?: string | null
    onSelectCheckpoint: (checkpoint: RoadmapCheckpointModel) => void
}

const WindingRoadmapCanvas: React.FC<WindingRoadmapCanvasProps> = ({
    checkpoints,
    selectedCheckpointId,
    onSelectCheckpoint,
}) => {
    if (checkpoints.length === 0) {
        return (
            <div className="bg-card border-border rounded-2xl border p-12 text-center">
                <p className="text-foreground text-base font-semibold">Lộ trình này chưa có checkpoint nào</p>
                <p className="text-muted-foreground mt-1 text-sm">
                    Admin có thể thêm checkpoint và gắn khóa học trong trang quản lý lộ trình.
                </p>
            </div>
        )
    }

    // Xác định checkpoint có tiến độ xa nhất để tô sáng đoạn đường line đi qua
    let lastActiveIndex = -1
    checkpoints.forEach((cp, idx) => {
        if (cp.progress_status === 'COMPLETED' || cp.progress_status === 'IN_PROGRESS') {
            lastActiveIndex = idx
        }
    })

    return (
        <div className="relative mx-auto flex w-full max-w-5xl flex-col py-4">
            {checkpoints.map((checkpoint, index) => {
                const prevPhase = index > 0 ? checkpoints[index - 1].phase_label : null
                const showPhaseHeader = Boolean(checkpoint.phase_label && checkpoint.phase_label !== prevPhase)

                const isTopLineActive = index > 0 && index <= lastActiveIndex
                const isBottomLineActive = index < checkpoints.length - 1 && index + 1 <= lastActiveIndex

                const isPrevLeft = (index - 1) % 2 === 0
                const lineColorClass = isTopLineActive ? 'bg-chart-5' : 'bg-chart-5/25 dark:bg-chart-3/25'

                return (
                    <React.Fragment key={checkpoint.id}>
                        {showPhaseHeader && (
                            <div className="relative flex items-center justify-start py-4 md:justify-center">
                                {/* Mobile: đường thẳng đứng nối qua nhãn giai đoạn */}
                                {index > 0 && (
                                    <div
                                        aria-hidden="true"
                                        className={cn(
                                            'absolute top-0 bottom-0 left-[22.5px] w-[3px] md:hidden',
                                            lineColorClass,
                                        )}
                                    />
                                )}

                                {/* Desktop: giữ đường dọc thẳng từ checkpoint trước đi qua nhãn giai đoạn, chưa rẽ cho tới khi gặp checkpoint sau */}
                                {index > 0 && (
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-0 bottom-0 left-1/2 hidden w-[180px] -translate-x-1/2 md:block"
                                    >
                                        <div
                                            className={cn(
                                                'absolute top-0 bottom-0 w-[3px]',
                                                isPrevLeft ? 'left-[34.5px]' : 'right-[34.5px]',
                                                lineColorClass,
                                            )}
                                        />
                                    </div>
                                )}

                                <div className="bg-background/95 border-border relative z-10 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide shadow-xs backdrop-blur-xs">
                                    <Layers className="text-chart-5 size-3.5" aria-hidden="true" />
                                    <span>{checkpoint.phase_label}</span>
                                </div>
                            </div>
                        )}

                        <CheckpointNode
                            checkpoint={checkpoint}
                            index={index}
                            isFirst={index === 0}
                            isLast={index === checkpoints.length - 1}
                            isSelected={selectedCheckpointId === checkpoint.id}
                            isTopLineActive={isTopLineActive}
                            isBottomLineActive={isBottomLineActive}
                            onSelect={onSelectCheckpoint}
                        />
                    </React.Fragment>
                )
            })}

            {/* Mốc kết thúc lộ trình */}
            <div className="relative z-10 mt-4 flex justify-start pl-1 md:justify-center md:pl-0">
                <div className="bg-card border-chart-5/30 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-xs">
                    <Trophy className="text-chart-5 size-4" aria-hidden="true" />
                    <span>Hoàn thành mục tiêu lộ trình</span>
                </div>
            </div>
        </div>
    )
}

export default WindingRoadmapCanvas
