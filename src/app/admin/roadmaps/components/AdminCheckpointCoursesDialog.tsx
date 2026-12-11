'use client'

import React, { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, BookOpen, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import * as courseServices from '~/services/courseServices'
import * as roadmapService from '~/services/roadmapService'
import { CourseModel } from '~/types/course.type'
import { CourseCategoryModel } from '~/types/courseCategory.type'
import { RoadmapCheckpointModel } from '~/types/roadmap.type'

interface AttachedCourseDraft {
    course_id: string
    title: string
    slug: string
    category_name?: string
    is_required: boolean
    note: string
}

interface AdminCheckpointCoursesDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    roadmapId: string
    roadmapSlug: string
    checkpoint: RoadmapCheckpointModel | null
}

const AdminCheckpointCoursesDialog: React.FC<AdminCheckpointCoursesDialogProps> = ({
    open,
    onOpenChange,
    roadmapId,
    roadmapSlug,
    checkpoint,
}) => {
    const queryClient = useQueryClient()
    const [searchQuery, setSearchQuery] = useState('')
    const [attached, setAttached] = useState<AttachedCourseDraft[]>([])

    useEffect(() => {
        if (!open || !checkpoint) return

        setSearchQuery('')
        setAttached(
            checkpoint.courses.map((course) => ({
                course_id: course.id,
                title: course.title,
                slug: course.slug,
                category_name: course.category?.name,
                is_required: course.pivot.is_required,
                note: course.pivot.note ?? '',
            })),
        )
    }, [open, checkpoint])

    const { data: coursesData, isLoading } = useQuery({
        queryKey: queryKeys.courses.list({ page: 1, perPage: 30, q: searchQuery || undefined }),
        queryFn: () =>
            courseServices.getCourses({
                page: 1,
                perPage: 30,
                q: searchQuery.trim() || undefined,
            }),
        enabled: open,
        staleTime: 30 * 1000,
    })

    const availableCourses = coursesData?.data ?? []
    const attachedIdSet = new Set(attached.map((item) => item.course_id))

    const addCourse = (course: CourseModel & { category?: CourseCategoryModel }) => {
        if (attachedIdSet.has(course.id)) return
        setAttached((prev) => [
            ...prev,
            {
                course_id: course.id,
                title: course.title,
                slug: course.slug,
                category_name: course.category?.name,
                is_required: true,
                note: '',
            },
        ])
    }

    const moveItem = (index: number, direction: -1 | 1) => {
        const target = index + direction
        if (target < 0 || target >= attached.length) return
        setAttached((prev) => {
            const next = [...prev]
            const [moved] = next.splice(index, 1)
            next.splice(target, 0, moved)
            return next
        })
    }

    const syncMutation = useMutation({
        mutationFn: async () => {
            if (!checkpoint) return
            return roadmapService.syncCheckpointCourses({
                roadmapId,
                checkpointId: checkpoint.id,
                courses: attached.map((item, idx) => ({
                    course_id: item.course_id,
                    sort_order: (idx + 1) * 10,
                    is_required: item.is_required,
                    note: item.note.trim() || null,
                })),
            })
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.detail(roadmapSlug) }),
            ])
            toast.success('Đã cập nhật danh sách khóa học liên kết!')
            onOpenChange(false)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Liên kết khóa học cho checkpoint</DialogTitle>
                    <DialogDescription>
                        {checkpoint?.title} — Chọn các khóa học tương ứng để người học bấm vào học và hệ thống tự động
                        tính tiến độ.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Left: Course Picker */}
                    <div className="space-y-3">
                        <Label htmlFor="course-search">Tìm khóa học trong hệ thống</Label>
                        <div className="relative">
                            <Search
                                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                aria-hidden="true"
                            />
                            <Input
                                id="course-search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Nhập tên khóa học..."
                                className="pl-9"
                            />
                        </div>

                        <div className="border-border max-h-80 space-y-2 overflow-y-auto rounded-xl border p-2.5">
                            {isLoading ? (
                                <div className="flex items-center justify-center py-8">
                                    <Spinner className="size-5" />
                                </div>
                            ) : availableCourses.length === 0 ? (
                                <p className="text-muted-foreground py-8 text-center text-sm">
                                    Không tìm thấy khóa học phù hợp
                                </p>
                            ) : (
                                availableCourses.map((course) => {
                                    const isAdded = attachedIdSet.has(course.id)
                                    return (
                                        <div
                                            key={course.id}
                                            className="border-border bg-card flex items-center justify-between gap-2 rounded-lg border p-2.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">{course.title}</p>
                                                <p className="text-muted-foreground truncate text-xs">
                                                    {course.category?.name ?? 'Khóa học'} · {course.level}
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={isAdded ? 'secondary' : 'outline'}
                                                disabled={isAdded}
                                                onClick={() => addCourse(course)}
                                                className="shrink-0 gap-1"
                                            >
                                                <Plus className="size-3.5" aria-hidden="true" />
                                                {isAdded ? 'Đã gắn' : 'Gắn'}
                                            </Button>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>

                    {/* Right: Attached courses */}
                    <div className="space-y-3">
                        <Label>Khóa học đã gắn ({attached.length})</Label>

                        <div className="border-border max-h-92 space-y-2.5 overflow-y-auto rounded-xl border p-2.5">
                            {attached.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 text-center">
                                    <BookOpen className="text-muted-foreground size-7" aria-hidden="true" />
                                    <p className="text-muted-foreground mt-2 text-sm">
                                        Chưa có khóa học nào được gắn vào checkpoint này.
                                    </p>
                                </div>
                            ) : (
                                attached.map((item, idx) => (
                                    <div
                                        key={item.course_id}
                                        className="border-border bg-muted/30 space-y-2 rounded-lg border p-3"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">
                                                    {idx + 1}. {item.title}
                                                </p>
                                                {item.category_name && (
                                                    <p className="text-muted-foreground text-xs">
                                                        {item.category_name}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    disabled={idx === 0}
                                                    onClick={() => moveItem(idx, -1)}
                                                    aria-label="Đưa lên"
                                                >
                                                    <ArrowUp className="size-3.5" aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    disabled={idx === attached.length - 1}
                                                    onClick={() => moveItem(idx, 1)}
                                                    aria-label="Đưa xuống"
                                                >
                                                    <ArrowDown className="size-3.5" aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    onClick={() =>
                                                        setAttached((prev) =>
                                                            prev.filter((c) => c.course_id !== item.course_id),
                                                        )
                                                    }
                                                    aria-label="Gỡ khóa học"
                                                >
                                                    <Trash2 className="text-destructive size-3.5" aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </div>

                                        <Input
                                            value={item.note}
                                            onChange={(e) =>
                                                setAttached((prev) =>
                                                    prev.map((c) =>
                                                        c.course_id === item.course_id
                                                            ? { ...c, note: e.target.value }
                                                            : c,
                                                    ),
                                                )
                                            }
                                            placeholder="Ghi chú hiển thị (VD: Khóa học trọng tâm)"
                                            className="h-8 text-xs"
                                        />

                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id={`req-${item.course_id}`}
                                                checked={item.is_required}
                                                onCheckedChange={(checked) =>
                                                    setAttached((prev) =>
                                                        prev.map((c) =>
                                                            c.course_id === item.course_id
                                                                ? { ...c, is_required: Boolean(checked) }
                                                                : c,
                                                        ),
                                                    )
                                                }
                                            />
                                            <Label
                                                htmlFor={`req-${item.course_id}`}
                                                className="cursor-pointer text-xs font-normal"
                                            >
                                                Khóa học bắt buộc để hoàn thành checkpoint
                                            </Label>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        Hủy
                    </Button>
                    <Button
                        type="button"
                        disabled={syncMutation.isPending}
                        onClick={() => syncMutation.mutate()}
                        className="gap-2"
                    >
                        {syncMutation.isPending && <Spinner className="size-4" />}
                        Lưu danh sách khóa học
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default AdminCheckpointCoursesDialog
