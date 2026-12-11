'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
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
import * as roadmapService from '~/services/roadmapService'
import { CourseLevel } from '~/types/course.type'
import { CheckpointExternalLink, CheckpointNodeType, RoadmapCheckpointModel } from '~/types/roadmap.type'

interface AdminCheckpointFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    roadmapId: string
    roadmapSlug: string
    checkpoint?: RoadmapCheckpointModel | null
}

const LEVEL_OPTIONS: Array<{ value: CourseLevel; label: string }> = [
    { value: 'BEGINNER', label: 'Cơ bản' },
    { value: 'INTERMEDIATE', label: 'Trung cấp' },
    { value: 'ADVANCED', label: 'Nâng cao' },
]

const NODE_TYPE_OPTIONS: Array<{ value: CheckpointNodeType; label: string }> = [
    { value: 'CORE', label: 'Kiến thức lõi (CORE)' },
    { value: 'MILESTONE', label: 'Cột mốc (MILESTONE)' },
    { value: 'PROJECT', label: 'Dự án thực hành (PROJECT)' },
    { value: 'CAPSTONE', label: 'Dự án tốt nghiệp (CAPSTONE)' },
]

const AdminCheckpointFormDialog: React.FC<AdminCheckpointFormDialogProps> = ({
    open,
    onOpenChange,
    roadmapId,
    roadmapSlug,
    checkpoint,
}) => {
    const queryClient = useQueryClient()
    const isEditMode = Boolean(checkpoint)

    const [title, setTitle] = useState('')
    const [summary, setSummary] = useState('')
    const [phaseLabel, setPhaseLabel] = useState('')
    const [level, setLevel] = useState<CourseLevel>('BEGINNER')
    const [nodeType, setNodeType] = useState<CheckpointNodeType>('CORE')
    const [estimatedHours, setEstimatedHours] = useState('')
    const [isOptional, setIsOptional] = useState(false)
    const [detail, setDetail] = useState('')

    const [skills, setSkills] = useState<string[]>([])
    const [skillInput, setSkillInput] = useState('')
    const [deliverablesText, setDeliverablesText] = useState('')
    const [externalLinks, setExternalLinks] = useState<CheckpointExternalLink[]>([])
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    useEffect(() => {
        if (!open) return

        setTitle(checkpoint?.title ?? '')
        setSummary(checkpoint?.summary ?? '')
        setPhaseLabel(checkpoint?.phase_label ?? '')
        setLevel(checkpoint?.level ?? 'BEGINNER')
        setNodeType(checkpoint?.node_type ?? 'CORE')
        setEstimatedHours(
            checkpoint?.estimated_hours !== null && checkpoint?.estimated_hours !== undefined
                ? String(checkpoint.estimated_hours)
                : '',
        )
        setIsOptional(checkpoint?.is_optional ?? false)
        setDetail(checkpoint?.detail ?? '')
        setSkills(checkpoint?.resources?.skills ?? [])
        setSkillInput('')
        setDeliverablesText((checkpoint?.resources?.deliverables ?? []).join('\n'))
        setExternalLinks(checkpoint?.resources?.external_links ?? [])
        setErrorMessage(null)
    }, [open, checkpoint])

    const handleAddSkill = () => {
        const trimmed = skillInput.trim()
        if (!trimmed) return
        if (!skills.includes(trimmed)) {
            setSkills((prev) => [...prev, trimmed])
        }
        setSkillInput('')
    }

    const saveMutation = useMutation({
        mutationFn: async () => {
            const parsedDeliverables = deliverablesText
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)

            const cleanedLinks = externalLinks
                .map((item) => ({ label: item.label.trim(), url: item.url.trim() }))
                .filter((item) => item.label && item.url)

            const hasResources = skills.length > 0 || parsedDeliverables.length > 0 || cleanedLinks.length > 0

            const payload = {
                title: title.trim(),
                summary: summary.trim() || null,
                phase_label: phaseLabel.trim() || null,
                level,
                node_type: nodeType,
                estimated_hours: estimatedHours.trim() ? Number(estimatedHours) : null,
                is_optional: isOptional,
                detail: detail.trim() || null,
                resources: hasResources
                    ? {
                          skills,
                          deliverables: parsedDeliverables,
                          external_links: cleanedLinks,
                      }
                    : null,
            }

            if (checkpoint) {
                return roadmapService.updateCheckpoint({
                    roadmapId,
                    checkpointId: checkpoint.id,
                    data: payload,
                })
            }

            return roadmapService.createCheckpoint({
                roadmapId,
                data: payload,
            })
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.detail(roadmapSlug) }),
            ])
            toast.success(isEditMode ? 'Đã cập nhật checkpoint!' : 'Đã thêm checkpoint mới!')
            onOpenChange(false)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!title.trim()) {
            setErrorMessage('Vui lòng nhập tiêu đề checkpoint')
            return
        }

        const invalidLink = externalLinks.some(
            (link) => (link.label.trim() && !link.url.trim()) || (!link.label.trim() && link.url.trim()),
        )
        if (invalidLink) {
            setErrorMessage('Vui lòng điền đủ nhãn và URL cho tài liệu tham khảo')
            return
        }

        setErrorMessage(null)
        saveMutation.mutate()
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{isEditMode ? 'Chỉnh sửa checkpoint' : 'Thêm checkpoint mới'}</DialogTitle>
                    <DialogDescription>
                        Cấu hình nội dung chặng học, kỹ năng trọng tâm và hướng dẫn chi tiết cho người học.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="cp-title">
                                Tiêu đề checkpoint <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="cp-title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="VD: HTML5, CSS3 & Tư duy Responsive"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cp-phase">Giai đoạn (Phase)</Label>
                            <Input
                                id="cp-phase"
                                value={phaseLabel}
                                onChange={(e) => setPhaseLabel(e.target.value)}
                                placeholder="VD: Giai đoạn 1: Nền tảng Web"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cp-hours">Thời lượng ước tính (giờ)</Label>
                            <Input
                                id="cp-hours"
                                type="number"
                                min={0}
                                value={estimatedHours}
                                onChange={(e) => setEstimatedHours(e.target.value)}
                                placeholder="VD: 24"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cp-level">Cấp độ</Label>
                            <select
                                id="cp-level"
                                value={level}
                                onChange={(e) => setLevel(e.target.value as CourseLevel)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {LEVEL_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cp-node-type">Loại checkpoint</Label>
                            <select
                                id="cp-node-type"
                                value={nodeType}
                                onChange={(e) => setNodeType(e.target.value as CheckpointNodeType)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {NODE_TYPE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="cp-summary">Tóm tắt ngắn (hiển thị trên đường line)</Label>
                        <Textarea
                            id="cp-summary"
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            rows={2}
                            placeholder="Mô tả ngắn gọn trọng tâm của checkpoint này..."
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="cp-optional"
                            checked={isOptional}
                            onCheckedChange={(checked) => setIsOptional(Boolean(checked))}
                        />
                        <Label htmlFor="cp-optional" className="cursor-pointer font-normal">
                            Đây là checkpoint tùy chọn (hiển thị viền nét đứt)
                        </Label>
                    </div>

                    <div className="space-y-1.5">
                        <Label>Nội dung hướng dẫn chi tiết (Markdown)</Label>
                        <TiptapMarkdownEditor
                            value={detail}
                            onChange={setDetail}
                            enableImage={false}
                            placeholder="Nhập mục tiêu chặng đường, kiến thức cần nắm và lưu ý..."
                            editorClassName="min-h-40 max-h-72 overflow-y-auto"
                        />
                    </div>

                    {/* Skills input */}
                    <div className="space-y-2">
                        <Label htmlFor="cp-skill-input">Kỹ năng trọng tâm</Label>
                        <div className="flex gap-2">
                            <Input
                                id="cp-skill-input"
                                value={skillInput}
                                onChange={(e) => setSkillInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleAddSkill()
                                    }
                                }}
                                placeholder="Nhập kỹ năng rồi nhấn Enter (VD: Flexbox)"
                            />
                            <Button type="button" variant="outline" onClick={handleAddSkill}>
                                Thêm
                            </Button>
                        </div>
                        {skills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                                {skills.map((skill) => (
                                    <span
                                        key={skill}
                                        className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                                    >
                                        {skill}
                                        <button
                                            type="button"
                                            onClick={() => setSkills((prev) => prev.filter((s) => s !== skill))}
                                            aria-label={`Xóa kỹ năng ${skill}`}
                                            className="hover:text-destructive cursor-pointer"
                                        >
                                            <X className="size-3" aria-hidden="true" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Deliverables */}
                    <div className="space-y-1.5">
                        <Label htmlFor="cp-deliverables">Mục tiêu đầu ra (mỗi dòng một mục tiêu)</Label>
                        <Textarea
                            id="cp-deliverables"
                            value={deliverablesText}
                            onChange={(e) => setDeliverablesText(e.target.value)}
                            rows={3}
                            placeholder="VD: Cắt giao diện Landing Page responsive&#10;Tổ chức CSS biến màu sạch sẽ"
                        />
                    </div>

                    {/* External links */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Tài liệu tham khảo ngoài</Label>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 gap-1 text-xs"
                                onClick={() => setExternalLinks((prev) => [...prev, { label: '', url: '' }])}
                            >
                                <Plus className="size-3.5" aria-hidden="true" />
                                Thêm liên kết
                            </Button>
                        </div>
                        {externalLinks.map((link, idx) => (
                            <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                                <Input
                                    value={link.label}
                                    onChange={(e) =>
                                        setExternalLinks((prev) =>
                                            prev.map((item, i) =>
                                                i === idx ? { ...item, label: e.target.value } : item,
                                            ),
                                        )
                                    }
                                    placeholder="Tên tài liệu"
                                />
                                <Input
                                    value={link.url}
                                    onChange={(e) =>
                                        setExternalLinks((prev) =>
                                            prev.map((item, i) =>
                                                i === idx ? { ...item, url: e.target.value } : item,
                                            ),
                                        )
                                    }
                                    placeholder="https://..."
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Xóa liên kết"
                                    onClick={() => setExternalLinks((prev) => prev.filter((_, i) => i !== idx))}
                                >
                                    <Trash2 className="text-destructive size-4" aria-hidden="true" />
                                </Button>
                            </div>
                        ))}
                    </div>

                    {errorMessage && <p className="text-destructive text-sm font-medium">{errorMessage}</p>}

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Hủy
                        </Button>
                        <Button type="submit" disabled={saveMutation.isPending} className="gap-2">
                            {saveMutation.isPending && <Spinner className="size-4" />}
                            {isEditMode ? 'Lưu thay đổi' : 'Thêm checkpoint'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default AdminCheckpointFormDialog
