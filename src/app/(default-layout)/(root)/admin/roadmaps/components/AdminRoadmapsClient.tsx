'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
    ArrowDown,
    ArrowUp,
    BookOpen,
    Clock,
    ExternalLink,
    Layers,
    Pencil,
    Plus,
    ShieldAlert,
    Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import RoadmapIcon from '../../../roadmaps/components/RoadmapIcon'
import { CHECKPOINT_NODE_TYPE_META, COURSE_LEVEL_META, ROADMAP_STATUS_META } from '../../../roadmaps/constants'
import AdminCheckpointCoursesDialog from './AdminCheckpointCoursesDialog'
import AdminCheckpointFormDialog from './AdminCheckpointFormDialog'
import AdminRoadmapFormDialog from './AdminRoadmapFormDialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Skeleton } from '~/components/ui/skeleton'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { selectCurrentUser, selectIsAuthenticating } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as roadmapService from '~/services/roadmapService'
import { RoadmapCheckpointModel, RoadmapSummaryModel } from '~/types/roadmap.type'

const AdminRoadmapsClient = () => {
    const queryClient = useQueryClient()
    const currentUser = useAppSelector(selectCurrentUser)
    const isAuthenticating = useAppSelector(selectIsAuthenticating)
    const isAdmin = currentUser?.role === 'admin'

    const [selectedSlug, setSelectedSlug] = useState<string>('')

    const [roadmapDialogOpen, setRoadmapDialogOpen] = useState(false)
    const [editingRoadmap, setEditingRoadmap] = useState<RoadmapSummaryModel | null>(null)
    const [deletingRoadmap, setDeletingRoadmap] = useState<RoadmapSummaryModel | null>(null)

    const [checkpointDialogOpen, setCheckpointDialogOpen] = useState(false)
    const [editingCheckpoint, setEditingCheckpoint] = useState<RoadmapCheckpointModel | null>(null)
    const [deletingCheckpoint, setDeletingCheckpoint] = useState<RoadmapCheckpointModel | null>(null)
    const [linkingCoursesCheckpoint, setLinkingCoursesCheckpoint] = useState<RoadmapCheckpointModel | null>(null)

    const { data: roadmapsRes, isLoading: isLoadingList } = useQuery({
        queryKey: queryKeys.roadmaps.list({ include_all: true }),
        queryFn: () => roadmapService.getRoadmaps({ include_all: true }),
        enabled: isAdmin,
        staleTime: 30 * 1000,
    })

    const roadmaps = useMemo(() => roadmapsRes?.data ?? [], [roadmapsRes?.data])

    const activeSlug = useMemo(() => {
        if (roadmaps.length === 0) return ''
        if (selectedSlug && roadmaps.some((r) => r.slug === selectedSlug)) {
            return selectedSlug
        }
        return roadmaps[0].slug
    }, [roadmaps, selectedSlug])

    const { data: detailRes, isLoading: isLoadingDetail } = useQuery({
        queryKey: queryKeys.roadmaps.detail(activeSlug),
        queryFn: () => roadmapService.getRoadmapBySlug(activeSlug),
        enabled: isAdmin && Boolean(activeSlug),
        staleTime: 30 * 1000,
    })

    const activeRoadmap = detailRes?.data ?? null

    const deleteRoadmapMutation = useMutation({
        mutationFn: (roadmapId: string) => roadmapService.deleteRoadmap(roadmapId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all })
            toast.success('Đã xóa lộ trình!')
            setDeletingRoadmap(null)
            setSelectedSlug('')
        },
        onError: (error) => handleApiError(error),
    })

    const deleteCheckpointMutation = useMutation({
        mutationFn: ({ roadmapId, checkpointId }: { roadmapId: string; checkpointId: string }) =>
            roadmapService.deleteCheckpoint({ roadmapId, checkpointId }),
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.detail(activeSlug) }),
            ])
            toast.success('Đã xóa checkpoint!')
            setDeletingCheckpoint(null)
        },
        onError: (error) => handleApiError(error),
    })

    const reorderMutation = useMutation({
        mutationFn: ({ roadmapId, orderedIds }: { roadmapId: string; orderedIds: string[] }) =>
            roadmapService.reorderCheckpoints({ roadmapId, orderedIds }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.detail(activeSlug) })
            toast.success('Đã cập nhật thứ tự checkpoint!')
        },
        onError: (error) => handleApiError(error),
    })

    const handleMoveCheckpoint = (index: number, direction: -1 | 1) => {
        if (!activeRoadmap) return
        const list = activeRoadmap.checkpoints
        const target = index + direction
        if (target < 0 || target >= list.length) return

        const orderedIds = list.map((cp) => cp.id)
        const [moved] = orderedIds.splice(index, 1)
        orderedIds.splice(target, 0, moved)

        reorderMutation.mutate({
            roadmapId: activeRoadmap.id,
            orderedIds,
        })
    }

    if (isAuthenticating) {
        return (
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
                    <Skeleton className="h-96 rounded-2xl" />
                    <Skeleton className="h-96 rounded-2xl" />
                </div>
            </div>
        )
    }

    if (!isAdmin) {
        return (
            <div className="mx-auto max-w-xl px-4 py-20 text-center">
                <div className="bg-card border-border rounded-2xl border p-10 shadow-xs">
                    <ShieldAlert className="text-destructive mx-auto size-10" aria-hidden="true" />
                    <h1 className="text-foreground mt-4 text-xl font-bold">Không có quyền truy cập</h1>
                    <p className="text-muted-foreground mt-2 text-sm">
                        Trang quản lý lộ trình chỉ dành cho tài khoản Quản trị viên (Admin).
                    </p>
                    <Button asChild className="mt-6">
                        <Link href="/roadmaps">Quay lại trang Lộ trình</Link>
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
            {/* Header */}
            <header className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-6 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                        Quản lý Lộ trình học tập
                    </h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Tạo, chỉnh sửa nội dung lộ trình, sắp xếp các checkpoint và gắn khóa học liên kết.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {activeRoadmap && (
                        <Button asChild variant="outline" className="gap-2">
                            <Link href={{ pathname: '/roadmaps', query: { track: activeRoadmap.slug } }}>
                                <ExternalLink className="size-4" aria-hidden="true" />
                                Xem trang Lộ trình
                            </Link>
                        </Button>
                    )}
                    <Button
                        type="button"
                        onClick={() => {
                            setEditingRoadmap(null)
                            setRoadmapDialogOpen(true)
                        }}
                        className="gap-2"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        Tạo lộ trình mới
                    </Button>
                </div>
            </header>

            {isLoadingList ? (
                <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
                    <Skeleton className="h-96 rounded-2xl" />
                    <Skeleton className="h-96 rounded-2xl" />
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
                    {/* Left Panel: Roadmaps list */}
                    <aside className="bg-card border-border h-fit min-w-0 rounded-2xl border p-4 shadow-2xs">
                        <h2 className="text-foreground mb-3 px-1 text-sm font-bold tracking-tight">
                            Danh sách lộ trình ({roadmaps.length})
                        </h2>

                        {roadmaps.length === 0 ? (
                            <p className="text-muted-foreground px-1 py-6 text-center text-sm">
                                Chưa có lộ trình nào. Nhấn &quot;Tạo lộ trình mới&quot; để bắt đầu.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {roadmaps.map((roadmap) => {
                                    const statusMeta = ROADMAP_STATUS_META[roadmap.status]
                                    const isActive = roadmap.slug === activeSlug

                                    return (
                                        <button
                                            key={roadmap.id}
                                            type="button"
                                            onClick={() => setSelectedSlug(roadmap.slug)}
                                            className={cn(
                                                'w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all',
                                                isActive
                                                    ? 'border-chart-5 bg-chart-5/[0.06] ring-chart-5/20 ring-1'
                                                    : 'border-border bg-background hover:border-chart-4/50',
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-2.5">
                                                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                                    <div className="bg-chart-5/10 text-chart-5 flex size-9 shrink-0 items-center justify-center rounded-lg">
                                                        <RoadmapIcon iconName={roadmap.icon_name} className="size-4" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-foreground truncate text-sm font-bold">
                                                            {roadmap.title}
                                                        </p>
                                                        <p className="text-muted-foreground truncate font-mono text-[11px]">
                                                            /{roadmap.slug}
                                                        </p>
                                                    </div>
                                                </div>

                                                <span
                                                    className={cn(
                                                        'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                                                        statusMeta.badgeClass,
                                                    )}
                                                >
                                                    {statusMeta.label}
                                                </span>
                                            </div>

                                            <div className="text-muted-foreground mt-2.5 flex items-center gap-3 text-xs">
                                                <span>{roadmap.checkpoints_count} checkpoint</span>
                                                <span>·</span>
                                                <span>{roadmap.courses_count} khóa học</span>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </aside>

                    {/* Right Panel: Selected Roadmap Editor */}
                    <section className="min-w-0 space-y-6">
                        {!activeSlug || isLoadingDetail ? (
                            <Skeleton className="h-96 rounded-2xl" />
                        ) : !activeRoadmap ? (
                            <div className="bg-card border-border rounded-2xl border p-12 text-center">
                                <p className="text-muted-foreground text-sm">
                                    Chọn một lộ trình bên trái để chỉnh sửa.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Selected Roadmap Overview Card */}
                                <div className="bg-card border-border rounded-2xl border p-6 shadow-2xs">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="text-foreground text-xl font-bold">
                                                    {activeRoadmap.title}
                                                </h2>
                                                <span
                                                    className={cn(
                                                        'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                                                        ROADMAP_STATUS_META[activeRoadmap.status].badgeClass,
                                                    )}
                                                >
                                                    {ROADMAP_STATUS_META[activeRoadmap.status].label}
                                                </span>
                                            </div>
                                            {activeRoadmap.subtitle && (
                                                <p className="text-chart-5 text-sm font-medium">
                                                    {activeRoadmap.subtitle}
                                                </p>
                                            )}
                                            {activeRoadmap.description && (
                                                <p className="text-muted-foreground max-w-2xl text-sm">
                                                    {activeRoadmap.description}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    setEditingRoadmap(activeRoadmap)
                                                    setRoadmapDialogOpen(true)
                                                }}
                                                className="gap-1.5"
                                            >
                                                <Pencil className="size-3.5" aria-hidden="true" />
                                                Sửa thông tin
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setDeletingRoadmap(activeRoadmap)}
                                                className="text-destructive hover:text-destructive gap-1.5"
                                            >
                                                <Trash2 className="size-3.5" aria-hidden="true" />
                                                Xóa
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Checkpoints Editor */}
                                <div className="bg-card border-border rounded-2xl border p-6 shadow-2xs">
                                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <h3 className="text-foreground text-lg font-bold">
                                                Danh sách Checkpoint ({activeRoadmap.checkpoints.length})
                                            </h3>
                                            <p className="text-muted-foreground text-xs">
                                                Thứ tự từ trên xuống sẽ hiển thị tương ứng trên đường lộ trình.
                                            </p>
                                        </div>

                                        <Button
                                            type="button"
                                            onClick={() => {
                                                setEditingCheckpoint(null)
                                                setCheckpointDialogOpen(true)
                                            }}
                                            className="gap-1.5"
                                        >
                                            <Plus className="size-4" aria-hidden="true" />
                                            Thêm checkpoint
                                        </Button>
                                    </div>

                                    {activeRoadmap.checkpoints.length === 0 ? (
                                        <div className="border-border rounded-xl border border-dashed p-10 text-center">
                                            <p className="text-muted-foreground text-sm">
                                                Lộ trình chưa có checkpoint nào. Hãy thêm checkpoint đầu tiên!
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {activeRoadmap.checkpoints.map((cp, index) => {
                                                const nodeMeta = CHECKPOINT_NODE_TYPE_META[cp.node_type]
                                                const levelMeta = COURSE_LEVEL_META[cp.level]

                                                return (
                                                    <div
                                                        key={cp.id}
                                                        className="border-border bg-background hover:border-chart-4/50 flex flex-col gap-4 rounded-xl border p-4 transition-colors md:flex-row md:items-center md:justify-between"
                                                    >
                                                        <div className="min-w-0 flex-1 space-y-2">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="bg-chart-5 inline-flex size-6 items-center justify-center rounded-full font-mono text-xs font-bold text-white">
                                                                    {index + 1}
                                                                </span>
                                                                {cp.phase_label && (
                                                                    <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium">
                                                                        <Layers className="size-3" aria-hidden="true" />
                                                                        {cp.phase_label}
                                                                    </span>
                                                                )}
                                                                <span
                                                                    className={cn(
                                                                        'rounded-md border px-2 py-0.5 text-xs font-medium',
                                                                        nodeMeta.badgeClass,
                                                                    )}
                                                                >
                                                                    {nodeMeta.label}
                                                                </span>
                                                                <span
                                                                    className={cn(
                                                                        'rounded-md border px-2 py-0.5 text-xs font-medium',
                                                                        levelMeta.className,
                                                                    )}
                                                                >
                                                                    {levelMeta.label}
                                                                </span>
                                                                {cp.estimated_hours ? (
                                                                    <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                                                                        <Clock className="size-3" aria-hidden="true" />
                                                                        {cp.estimated_hours}h
                                                                    </span>
                                                                ) : null}
                                                            </div>

                                                            <h4 className="text-foreground text-base font-bold">
                                                                {cp.title}
                                                            </h4>

                                                            {cp.summary && (
                                                                <p className="text-muted-foreground line-clamp-2 text-xs leading-5">
                                                                    {cp.summary}
                                                                </p>
                                                            )}

                                                            {cp.courses.length > 0 && (
                                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                                    {cp.courses.map((course) => (
                                                                        <span
                                                                            key={course.id}
                                                                            className="bg-chart-5/10 text-chart-5 border-chart-5/20 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                                                                        >
                                                                            <BookOpen
                                                                                className="size-3"
                                                                                aria-hidden="true"
                                                                            />
                                                                            {course.title}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon-sm"
                                                                disabled={index === 0 || reorderMutation.isPending}
                                                                onClick={() => handleMoveCheckpoint(index, -1)}
                                                                aria-label="Di chuyển checkpoint lên"
                                                            >
                                                                <ArrowUp className="size-4" aria-hidden="true" />
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon-sm"
                                                                disabled={
                                                                    index === activeRoadmap.checkpoints.length - 1 ||
                                                                    reorderMutation.isPending
                                                                }
                                                                onClick={() => handleMoveCheckpoint(index, 1)}
                                                                aria-label="Di chuyển checkpoint xuống"
                                                            >
                                                                <ArrowDown className="size-4" aria-hidden="true" />
                                                            </Button>

                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => setLinkingCoursesCheckpoint(cp)}
                                                                className="gap-1.5"
                                                            >
                                                                <BookOpen className="size-3.5" aria-hidden="true" />
                                                                Khóa học ({cp.courses.length})
                                                            </Button>

                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setEditingCheckpoint(cp)
                                                                    setCheckpointDialogOpen(true)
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
                                                                onClick={() => setDeletingCheckpoint(cp)}
                                                                aria-label="Xóa checkpoint"
                                                            >
                                                                <Trash2
                                                                    className="text-destructive size-4"
                                                                    aria-hidden="true"
                                                                />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}

            {/* Roadmap Create / Edit Dialog */}
            <AdminRoadmapFormDialog
                open={roadmapDialogOpen}
                onOpenChange={setRoadmapDialogOpen}
                roadmap={editingRoadmap}
                onSuccess={(saved) => setSelectedSlug(saved.slug)}
            />

            {/* Checkpoint Create / Edit Dialog */}
            {activeRoadmap && (
                <AdminCheckpointFormDialog
                    open={checkpointDialogOpen}
                    onOpenChange={setCheckpointDialogOpen}
                    roadmapId={activeRoadmap.id}
                    roadmapSlug={activeRoadmap.slug}
                    checkpoint={editingCheckpoint}
                />
            )}

            {/* Checkpoint Courses Sync Dialog */}
            {activeRoadmap && (
                <AdminCheckpointCoursesDialog
                    open={Boolean(linkingCoursesCheckpoint)}
                    onOpenChange={(open) => {
                        if (!open) setLinkingCoursesCheckpoint(null)
                    }}
                    roadmapId={activeRoadmap.id}
                    roadmapSlug={activeRoadmap.slug}
                    checkpoint={linkingCoursesCheckpoint}
                />
            )}

            {/* Delete Roadmap Confirm */}
            <Dialog open={Boolean(deletingRoadmap)} onOpenChange={(open) => !open && setDeletingRoadmap(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xóa lộ trình</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc chắn muốn xóa lộ trình &quot;{deletingRoadmap?.title}&quot;? Toàn bộ checkpoint
                            thuộc lộ trình này cũng sẽ bị xóa.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeletingRoadmap(null)}>
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteRoadmapMutation.isPending}
                            onClick={() => deletingRoadmap && deleteRoadmapMutation.mutate(deletingRoadmap.id)}
                            className="gap-2"
                        >
                            {deleteRoadmapMutation.isPending && <Spinner className="size-4" />}
                            Xóa lộ trình
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Checkpoint Confirm */}
            <Dialog open={Boolean(deletingCheckpoint)} onOpenChange={(open) => !open && setDeletingCheckpoint(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xóa checkpoint</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc chắn muốn xóa checkpoint &quot;{deletingCheckpoint?.title}&quot;?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeletingCheckpoint(null)}>
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteCheckpointMutation.isPending}
                            onClick={() =>
                                activeRoadmap &&
                                deletingCheckpoint &&
                                deleteCheckpointMutation.mutate({
                                    roadmapId: activeRoadmap.id,
                                    checkpointId: deletingCheckpoint.id,
                                })
                            }
                            className="gap-2"
                        >
                            {deleteCheckpointMutation.isPending && <Spinner className="size-4" />}
                            Xóa checkpoint
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AdminRoadmapsClient
