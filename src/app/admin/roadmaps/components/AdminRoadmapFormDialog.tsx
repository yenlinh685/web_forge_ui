'use client'

import React, { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ROADMAP_ICONS, RoadmapIconName } from '~/app/(default-layout)/(root)/roadmaps/constants'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import { Textarea } from '~/components/ui/textarea'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as roadmapService from '~/services/roadmapService'
import { RoadmapStatus, RoadmapSummaryModel } from '~/types/roadmap.type'

interface AdminRoadmapFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    roadmap?: RoadmapSummaryModel | null
    onSuccess?: (saved: RoadmapSummaryModel) => void
}

const STATUS_OPTIONS: Array<{ value: RoadmapStatus; label: string }> = [
    { value: 'PUBLISHED', label: 'Công khai' },
    { value: 'DRAFT', label: 'Bản nháp' },
    { value: 'ARCHIVED', label: 'Lưu trữ' },
]

const AdminRoadmapFormDialog: React.FC<AdminRoadmapFormDialogProps> = ({ open, onOpenChange, roadmap, onSuccess }) => {
    const queryClient = useQueryClient()
    const isEditMode = Boolean(roadmap)

    const [title, setTitle] = useState('')
    const [slug, setSlug] = useState('')
    const [subtitle, setSubtitle] = useState('')
    const [description, setDescription] = useState('')
    const [estimatedDuration, setEstimatedDuration] = useState('')
    const [iconName, setIconName] = useState<RoadmapIconName>('CodeXml')
    const [status, setStatus] = useState<RoadmapStatus>('PUBLISHED')
    const [sortOrder, setSortOrder] = useState<string>('10')
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    useEffect(() => {
        if (!open) return

        setTitle(roadmap?.title ?? '')
        setSlug(roadmap?.slug ?? '')
        setSubtitle(roadmap?.subtitle ?? '')
        setDescription(roadmap?.description ?? '')
        setEstimatedDuration(roadmap?.estimated_duration ?? '')
        setIconName(
            roadmap?.icon_name && roadmap.icon_name in ROADMAP_ICONS
                ? (roadmap.icon_name as RoadmapIconName)
                : 'CodeXml',
        )
        setStatus(roadmap?.status ?? 'PUBLISHED')
        setSortOrder(roadmap?.sort_order !== undefined ? String(roadmap.sort_order) : '10')
        setErrorMessage(null)
    }, [open, roadmap])

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = {
                title: title.trim(),
                slug: slug.trim() || undefined,
                subtitle: subtitle.trim() || null,
                description: description.trim() || null,
                estimated_duration: estimatedDuration.trim() || null,
                icon_name: iconName,
                status,
                sort_order: Number(sortOrder) || 0,
            }

            if (roadmap) {
                return roadmapService.updateRoadmap({ roadmapId: roadmap.id, data: payload })
            }
            return roadmapService.createRoadmap(payload)
        },
        onSuccess: async (res) => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all })
            toast.success(isEditMode ? 'Đã cập nhật lộ trình!' : 'Đã tạo lộ trình mới!')
            onOpenChange(false)
            onSuccess?.(res.data)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) {
            setErrorMessage('Vui lòng nhập tên lộ trình')
            return
        }
        setErrorMessage(null)
        saveMutation.mutate()
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{isEditMode ? 'Chỉnh sửa lộ trình' : 'Tạo lộ trình mới'}</DialogTitle>
                    <DialogDescription>
                        Thiết lập thông tin tổng quan và trạng thái hiển thị cho lộ trình học tập.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="roadmap-title">
                            Tên lộ trình <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="roadmap-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="VD: Lộ trình Frontend Developer"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="roadmap-slug">Slug (để trống sẽ tự tạo)</Label>
                            <Input
                                id="roadmap-slug"
                                value={slug}
                                onChange={(e) => setSlug(e.target.value)}
                                placeholder="frontend-developer"
                                className="font-mono text-xs"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="roadmap-duration">Thời lượng ước tính</Label>
                            <Input
                                id="roadmap-duration"
                                value={estimatedDuration}
                                onChange={(e) => setEstimatedDuration(e.target.value)}
                                placeholder="VD: 4 - 6 tháng"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="roadmap-subtitle">Mô tả ngắn (Subtitle)</Label>
                        <Input
                            id="roadmap-subtitle"
                            value={subtitle}
                            onChange={(e) => setSubtitle(e.target.value)}
                            placeholder="VD: Từ HTML/CSS nền tảng đến React & Next.js thực chiến"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="roadmap-description">Mô tả chi tiết</Label>
                        <Textarea
                            id="roadmap-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            placeholder="Giới thiệu mục tiêu và đối tượng phù hợp của lộ trình..."
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>Biểu tượng</Label>
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(ROADMAP_ICONS) as RoadmapIconName[]).map((name) => {
                                const Icon = ROADMAP_ICONS[name]
                                const active = iconName === name
                                return (
                                    <button
                                        key={name}
                                        type="button"
                                        onClick={() => setIconName(name)}
                                        aria-label={`Chọn icon ${name}`}
                                        className={cn(
                                            'flex size-10 cursor-pointer items-center justify-center rounded-lg border transition-colors',
                                            active
                                                ? 'bg-chart-5 border-chart-5 text-white'
                                                : 'bg-background border-border text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <Icon className="size-4" aria-hidden="true" />
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="roadmap-status">Trạng thái</Label>
                            <select
                                id="roadmap-status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value as RoadmapStatus)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="roadmap-sort-order">Thứ tự ưu tiên</Label>
                            <Input
                                id="roadmap-sort-order"
                                type="number"
                                min={0}
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                            />
                        </div>
                    </div>

                    {errorMessage && <p className="text-destructive text-sm font-medium">{errorMessage}</p>}

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Hủy
                        </Button>
                        <Button type="submit" disabled={saveMutation.isPending} className="gap-2">
                            {saveMutation.isPending && <Spinner className="size-4" />}
                            {isEditMode ? 'Lưu thay đổi' : 'Tạo lộ trình'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default AdminRoadmapFormDialog
