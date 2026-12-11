'use client'

import React, { useEffect, useMemo, useState } from 'react'
import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Filter, Map, RotateCcw, Search, X } from 'lucide-react'

import CheckpointDetailModal from './CheckpointDetailModal'
import RoadmapHero from './RoadmapHero'
import WindingRoadmapCanvas from './WindingRoadmapCanvas'
import { useQuery } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Skeleton } from '~/components/ui/skeleton'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as roadmapService from '~/services/roadmapService'
import { CourseLevel } from '~/types/course.type'
import { RoadmapCheckpointModel } from '~/types/roadmap.type'

const LEVEL_FILTERS: Array<{ label: string; value?: CourseLevel }> = [
    { label: 'Tất cả cấp độ', value: undefined },
    { label: 'Cơ bản', value: 'BEGINNER' },
    { label: 'Trung cấp', value: 'INTERMEDIATE' },
    { label: 'Nâng cao', value: 'ADVANCED' },
]

const RoadmapsClient = () => {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const currentUser = useAppSelector(selectCurrentUser)
    const isAdmin = currentUser?.role === 'admin'
    const isAuthenticated = Boolean(currentUser)

    const trackParam = searchParams.get('track') || ''
    const checkpointParam = searchParams.get('checkpoint') || ''

    const [selectedSlug, setSelectedSlug] = useState(trackParam)
    const [searchText, setSearchText] = useState('')
    const [selectedLevel, setSelectedLevel] = useState<CourseLevel | undefined>(undefined)
    const [onlyIncomplete, setOnlyIncomplete] = useState(false)
    const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(checkpointParam || null)

    const {
        data: roadmapsRes,
        isLoading: isLoadingList,
        isError: isListError,
        refetch: refetchList,
    } = useQuery({
        queryKey: queryKeys.roadmaps.list(),
        queryFn: () => roadmapService.getRoadmaps(),
        staleTime: 60 * 1000,
    })

    const roadmaps = useMemo(() => roadmapsRes?.data ?? [], [roadmapsRes?.data])

    const resolvedSlug = useMemo(() => {
        if (roadmaps.length === 0) return ''
        if (selectedSlug && roadmaps.some((item) => item.slug === selectedSlug)) {
            return selectedSlug
        }
        if (trackParam && roadmaps.some((item) => item.slug === trackParam)) {
            return trackParam
        }
        return roadmaps[0].slug
    }, [roadmaps, selectedSlug, trackParam])

    useEffect(() => {
        if (trackParam && trackParam !== selectedSlug) {
            setSelectedSlug(trackParam)
        }
    }, [trackParam, selectedSlug])

    useEffect(() => {
        if (checkpointParam) {
            setActiveCheckpointId(checkpointParam)
        }
    }, [checkpointParam])

    const {
        data: detailRes,
        isLoading: isLoadingDetail,
        isError: isDetailError,
        refetch: refetchDetail,
    } = useQuery({
        queryKey: queryKeys.roadmaps.detail(resolvedSlug),
        queryFn: () => roadmapService.getRoadmapBySlug(resolvedSlug),
        enabled: Boolean(resolvedSlug),
        staleTime: 60 * 1000,
    })

    const activeRoadmap = detailRes?.data ?? null

    const filteredCheckpoints = useMemo(() => {
        const list = activeRoadmap?.checkpoints ?? []
        const keyword = searchText.trim().toLowerCase()

        return list.filter((cp) => {
            if (selectedLevel && cp.level !== selectedLevel) {
                return false
            }
            if (onlyIncomplete && cp.progress_status === 'COMPLETED') {
                return false
            }
            if (keyword) {
                const skillsText = (cp.resources?.skills ?? []).join(' ').toLowerCase()
                const coursesText = cp.courses
                    .map((c) => c.title)
                    .join(' ')
                    .toLowerCase()
                const haystack =
                    `${cp.title} ${cp.summary ?? ''} ${cp.phase_label ?? ''} ${skillsText} ${coursesText}`.toLowerCase()
                if (!haystack.includes(keyword)) {
                    return false
                }
            }
            return true
        })
    }, [activeRoadmap?.checkpoints, searchText, selectedLevel, onlyIncomplete])

    const activeCheckpointIndex = useMemo(() => {
        if (!activeCheckpointId) return -1
        return filteredCheckpoints.findIndex((cp) => cp.id === activeCheckpointId)
    }, [filteredCheckpoints, activeCheckpointId])

    const activeCheckpoint = useMemo(() => {
        if (!activeCheckpointId) return null
        return (activeRoadmap?.checkpoints ?? []).find((cp) => cp.id === activeCheckpointId) ?? null
    }, [activeRoadmap?.checkpoints, activeCheckpointId])

    const updateUrlParams = (nextTrack: string, nextCheckpoint?: string | null) => {
        const params = new URLSearchParams(searchParams.toString())
        if (nextTrack) {
            params.set('track', nextTrack)
        } else {
            params.delete('track')
        }
        if (nextCheckpoint) {
            params.set('checkpoint', nextCheckpoint)
        } else {
            params.delete('checkpoint')
        }
        const query = params.toString()
        router.replace((query ? `${pathname}?${query}` : pathname) as Route, { scroll: false })
    }

    const handleSelectRoadmap = (slug: string) => {
        setSelectedSlug(slug)
        setActiveCheckpointId(null)
        setSearchText('')
        setSelectedLevel(undefined)
        setOnlyIncomplete(false)
        updateUrlParams(slug, null)
    }

    const handleSelectCheckpoint = (checkpoint: RoadmapCheckpointModel) => {
        setActiveCheckpointId(checkpoint.id)
        updateUrlParams(resolvedSlug, checkpoint.id)
    }

    const handleSheetOpenChange = (open: boolean) => {
        if (!open) {
            setActiveCheckpointId(null)
            updateUrlParams(resolvedSlug, null)
        }
    }

    const handleNavigateCheckpoint = (direction: -1 | 1) => {
        const list = filteredCheckpoints
        if (list.length === 0) return

        const currentIndex = list.findIndex((cp) => cp.id === activeCheckpointId)
        if (currentIndex === -1) return

        const nextIndex = currentIndex + direction
        if (nextIndex >= 0 && nextIndex < list.length) {
            handleSelectCheckpoint(list[nextIndex])
        }
    }

    const hasActiveFilter = Boolean(searchText.trim() || selectedLevel || onlyIncomplete)

    if (isLoadingList) {
        return (
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                <Skeleton className="h-64 w-full rounded-2xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <div className="mx-auto max-w-4xl space-y-6 py-4">
                    <Skeleton className="h-40 w-full rounded-2xl" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                </div>
            </div>
        )
    }

    if (isListError || isDetailError) {
        return (
            <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
                <div className="bg-card border-border rounded-2xl border p-10 shadow-xs">
                    <p className="text-foreground text-lg font-semibold">Không thể tải dữ liệu lộ trình</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại sau.
                    </p>
                    <Button
                        type="button"
                        onClick={() => {
                            refetchList()
                            if (resolvedSlug) refetchDetail()
                        }}
                        className="mt-5 gap-2"
                    >
                        <RotateCcw className="size-4" aria-hidden="true" />
                        Tải lại
                    </Button>
                </div>
            </div>
        )
    }

    if (roadmaps.length === 0) {
        return (
            <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
                <div className="bg-card border-border rounded-2xl border p-12 shadow-xs">
                    <div className="bg-chart-5/10 text-chart-5 mx-auto flex size-14 items-center justify-center rounded-2xl">
                        <Map className="size-7" aria-hidden="true" />
                    </div>
                    <h1 className="text-foreground mt-4 text-2xl font-bold">Chưa có lộ trình công khai</h1>
                    <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm">
                        Hiện chưa có lộ trình học tập nào được xuất bản. Vui lòng quay lại sau nhé!
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
            <RoadmapHero
                roadmaps={roadmaps}
                activeRoadmap={activeRoadmap}
                activeSlug={resolvedSlug}
                onSelectRoadmap={handleSelectRoadmap}
                isAdmin={isAdmin}
                isAuthenticated={isAuthenticated}
            />

            {/* Filter & Search Toolbar */}
            <section
                aria-label="Bộ lọc checkpoint"
                className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between"
            >
                <div className="relative w-full lg:max-w-sm">
                    <Search
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden="true"
                    />
                    <Input
                        id="roadmap-checkpoint-search"
                        name="roadmap-checkpoint-search"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Tìm checkpoint, kỹ năng hoặc khóa học..."
                        aria-label="Tìm kiếm checkpoint"
                        className="pr-8 pl-9"
                    />
                    {searchText && (
                        <button
                            type="button"
                            onClick={() => setSearchText('')}
                            aria-label="Xóa từ khóa tìm kiếm"
                            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer"
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground mr-1 inline-flex items-center gap-1 text-xs font-medium">
                        <Filter className="size-3.5" aria-hidden="true" />
                        Lọc:
                    </span>
                    {LEVEL_FILTERS.map((item) => {
                        const active = selectedLevel === item.value
                        return (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => setSelectedLevel(item.value)}
                                className={cn(
                                    'cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                                    active
                                        ? 'bg-chart-5 border-chart-5 text-white'
                                        : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/50',
                                )}
                            >
                                {item.label}
                            </button>
                        )
                    })}

                    {isAuthenticated && (
                        <button
                            type="button"
                            onClick={() => setOnlyIncomplete((prev) => !prev)}
                            className={cn(
                                'cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                                onlyIncomplete
                                    ? 'border-sky-600 bg-sky-600 text-white'
                                    : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/50',
                            )}
                        >
                            Chưa hoàn thành
                        </button>
                    )}

                    {hasActiveFilter && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSearchText('')
                                setSelectedLevel(undefined)
                                setOnlyIncomplete(false)
                            }}
                            className="h-8 px-2.5 text-xs"
                        >
                            Xóa lọc
                        </Button>
                    )}
                </div>
            </section>

            {/* Winding Roadmap Path */}
            {isLoadingDetail ? (
                <div className="mx-auto max-w-4xl space-y-6 py-4">
                    <Skeleton className="h-44 w-full rounded-2xl" />
                    <Skeleton className="h-44 w-full rounded-2xl" />
                    <Skeleton className="h-44 w-full rounded-2xl" />
                </div>
            ) : filteredCheckpoints.length === 0 ? (
                <div className="bg-card border-border rounded-2xl border p-10 text-center">
                    <p className="text-foreground text-base font-semibold">
                        Không có checkpoint nào phù hợp với bộ lọc hiện tại
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setSearchText('')
                            setSelectedLevel(undefined)
                            setOnlyIncomplete(false)
                        }}
                        className="mt-4"
                    >
                        Hiển thị toàn bộ lộ trình
                    </Button>
                </div>
            ) : (
                <WindingRoadmapCanvas
                    checkpoints={filteredCheckpoints}
                    selectedCheckpointId={activeCheckpointId}
                    onSelectCheckpoint={handleSelectCheckpoint}
                />
            )}

            <CheckpointDetailModal
                checkpoint={activeCheckpoint}
                checkpointIndex={
                    activeCheckpointIndex >= 0
                        ? activeCheckpointIndex
                        : (activeRoadmap?.checkpoints ?? []).findIndex((cp) => cp.id === activeCheckpoint?.id)
                }
                totalCheckpoints={
                    activeCheckpointIndex >= 0 ? filteredCheckpoints.length : (activeRoadmap?.checkpoints ?? []).length
                }
                open={Boolean(activeCheckpoint)}
                onOpenChange={handleSheetOpenChange}
                onNavigatePrev={() => handleNavigateCheckpoint(-1)}
                onNavigateNext={() => handleNavigateCheckpoint(1)}
                isAuthenticated={isAuthenticated}
            />
        </div>
    )
}

export default RoadmapsClient
