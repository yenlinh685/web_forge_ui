'use client'

import React, { useMemo, useState } from 'react'
import {
    ArrowDown,
    ArrowUp,
    Check,
    ChevronDown,
    ChevronRight,
    ChevronsDownUp,
    ChevronsUpDown,
    Clock,
    Code2,
    FileText,
    FolderOpen,
    HelpCircle,
    Layers,
    Pencil,
    Plus,
    Trash2,
    Video,
    X,
} from 'lucide-react'
import { toast } from 'sonner'

import LessonInlineForm from './LessonInlineForm'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import formatDuration from '~/helper/formatDuration'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as courseServices from '~/services/courseServices'
import { AdminChapterItem, AdminCourseDetailResponse, AdminLessonItem } from '~/services/courseServices'
import * as lessonService from '~/services/lessonService'
import { LessonType } from '~/types/lesson.type'

interface CourseCurriculumTreeProps {
    course: AdminCourseDetailResponse
}

const LESSON_TYPE_META: Record<
    LessonType,
    { label: string; icon: typeof Video; badgeClass: string; iconClass: string }
> = {
    VIDEO: {
        label: 'Video',
        icon: Video,
        badgeClass: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300',
        iconClass: 'text-sky-600 dark:text-sky-400',
    },
    DOCUMENT: {
        label: 'Tài liệu',
        icon: FileText,
        badgeClass: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        iconClass: 'text-emerald-600 dark:text-emerald-400',
    },
    QUESTION: {
        label: 'Trắc nghiệm',
        icon: HelpCircle,
        badgeClass: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        iconClass: 'text-amber-600 dark:text-amber-400',
    },
    CODING: {
        label: 'Thực hành Code',
        icon: Code2,
        badgeClass: 'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300',
        iconClass: 'text-violet-600 dark:text-violet-400',
    },
}

const getLessonQuickSummary = (lesson: AdminLessonItem): string | null => {
    if (lesson.type === 'VIDEO' && lesson.video?.duration !== undefined) {
        return formatDuration(lesson.video.duration)
    }
    if (lesson.type === 'CODING') {
        const fileCount = lesson.coding?.files?.length ?? 0
        const testCount = lesson.coding?.test_cases?.length ?? 0
        return `${fileCount} file · ${testCount} test`
    }
    if (lesson.type === 'QUESTION') {
        return `${lesson.answers?.length ?? 0} lựa chọn`
    }
    return null
}

const CourseCurriculumTree: React.FC<CourseCurriculumTreeProps> = ({ course }) => {
    const queryClient = useQueryClient()
    const chapters = useMemo(() => course.chapters ?? [], [course.chapters])

    // Mặc định mở các chương để nhìn ngay cấu trúc cây
    const [collapsedChapterIds, setCollapsedChapterIds] = useState<Set<string>>(() => new Set())
    const [expandedLessonIds, setExpandedLessonIds] = useState<Set<string>>(() => new Set())
    const [creatingLessonChapterId, setCreatingLessonChapterId] = useState<string | null>(null)

    // Inline create chapter
    const [isAddingChapter, setIsAddingChapter] = useState(false)
    const [newChapterTitle, setNewChapterTitle] = useState('')

    // Inline edit chapter title
    const [editingChapterId, setEditingChapterId] = useState<string | null>(null)
    const [editingChapterTitle, setEditingChapterTitle] = useState('')

    // Delete confirms
    const [deletingChapter, setDeletingChapter] = useState<AdminChapterItem | null>(null)
    const [deletingLesson, setDeletingLesson] = useState<AdminLessonItem | null>(null)

    const invalidateCourseDetail = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.courses.adminDetail(course.id) }),
            queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
        ])
    }

    const createChapterMutation = useMutation({
        mutationFn: (title: string) => courseServices.createChapter({ courseId: course.id, title }),
        onSuccess: async () => {
            await invalidateCourseDetail()
            toast.success('Đã thêm chương mới!')
            setNewChapterTitle('')
            setIsAddingChapter(false)
        },
        onError: (error) => handleApiError(error),
    })

    const updateChapterMutation = useMutation({
        mutationFn: ({ chapterId, title }: { chapterId: string; title: string }) =>
            courseServices.updateChapter({ courseId: course.id, chapterId, title }),
        onSuccess: async () => {
            await invalidateCourseDetail()
            toast.success('Đã cập nhật tên chương!')
            setEditingChapterId(null)
            setEditingChapterTitle('')
        },
        onError: (error) => handleApiError(error),
    })

    const deleteChapterMutation = useMutation({
        mutationFn: (chapterId: string) => courseServices.deleteChapter({ courseId: course.id, chapterId }),
        onSuccess: async () => {
            await invalidateCourseDetail()
            toast.success('Đã xóa chương!')
            setDeletingChapter(null)
        },
        onError: (error) => handleApiError(error),
    })

    const reorderChaptersMutation = useMutation({
        mutationFn: (orderedIds: string[]) => courseServices.reorderChapters({ courseId: course.id, orderedIds }),
        onSuccess: async () => {
            await invalidateCourseDetail()
            toast.success('Đã cập nhật thứ tự chương!')
        },
        onError: (error) => handleApiError(error),
    })

    const deleteLessonMutation = useMutation({
        mutationFn: (lessonId: string) => lessonService.deleteLesson(lessonId),
        onSuccess: async (_res, lessonId) => {
            setExpandedLessonIds((prev) => {
                const next = new Set(prev)
                next.delete(lessonId)
                return next
            })
            await invalidateCourseDetail()
            toast.success('Đã xóa bài học!')
            setDeletingLesson(null)
        },
        onError: (error) => handleApiError(error),
    })

    const reorderLessonsMutation = useMutation({
        mutationFn: ({ chapterId, orderedIds }: { chapterId: string; orderedIds: string[] }) =>
            lessonService.reorderLessons({ courseId: course.id, chapterId, orderedIds }),
        onSuccess: async () => {
            await invalidateCourseDetail()
            toast.success('Đã cập nhật thứ tự bài học!')
        },
        onError: (error) => handleApiError(error),
    })

    const toggleChapter = (chapterId: string) => {
        setCollapsedChapterIds((prev) => {
            const next = new Set(prev)
            if (next.has(chapterId)) {
                next.delete(chapterId)
            } else {
                next.add(chapterId)
            }
            return next
        })
    }

    const openChapter = (chapterId: string) => {
        setCollapsedChapterIds((prev) => {
            if (!prev.has(chapterId)) return prev
            const next = new Set(prev)
            next.delete(chapterId)
            return next
        })
    }

    const toggleLessonExpand = (lessonId: string) => {
        setExpandedLessonIds((prev) => {
            const next = new Set(prev)
            if (next.has(lessonId)) {
                next.delete(lessonId)
            } else {
                next.add(lessonId)
            }
            return next
        })
    }

    const handleMoveChapter = (index: number, direction: -1 | 1) => {
        const target = index + direction
        if (target < 0 || target >= chapters.length) return
        const orderedIds = chapters.map((ch) => ch.id)
        const [moved] = orderedIds.splice(index, 1)
        orderedIds.splice(target, 0, moved)
        reorderChaptersMutation.mutate(orderedIds)
    }

    const handleMoveLesson = (chapter: AdminChapterItem, index: number, direction: -1 | 1) => {
        const lessons = chapter.lessons ?? []
        const target = index + direction
        if (target < 0 || target >= lessons.length) return
        const orderedIds = lessons.map((l) => l.id)
        const [moved] = orderedIds.splice(index, 1)
        orderedIds.splice(target, 0, moved)
        reorderLessonsMutation.mutate({ chapterId: chapter.id, orderedIds })
    }

    const handleCreateChapterSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        const trimmed = newChapterTitle.trim()
        if (!trimmed) {
            toast.error('Vui lòng nhập tiêu đề chương')
            return
        }
        createChapterMutation.mutate(trimmed)
    }

    const allCollapsed = chapters.length > 0 && chapters.every((ch) => collapsedChapterIds.has(ch.id))

    const totalLessons = chapters.reduce((acc, ch) => acc + (ch.lessons?.length ?? 0), 0)

    return (
        <section className="bg-card border-border rounded-2xl border p-5 shadow-2xs sm:p-6">
            {/* Toolbar */}
            <div className="border-border mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-foreground flex items-center gap-2 text-lg font-bold">
                        <Layers className="text-chart-5 size-5" aria-hidden="true" />
                        Cây Chương &amp; Bài học
                    </h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        {chapters.length} chương · {totalLessons} bài học. Bấm vào từng bài học để mở rộng trình soạn
                        thảo ngay tại chỗ.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {chapters.length > 0 && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (allCollapsed) {
                                    setCollapsedChapterIds(new Set())
                                } else {
                                    setCollapsedChapterIds(new Set(chapters.map((ch) => ch.id)))
                                }
                            }}
                            className="gap-1.5"
                        >
                            {allCollapsed ? (
                                <>
                                    <ChevronsUpDown className="size-4" aria-hidden="true" />
                                    Mở tất cả chương
                                </>
                            ) : (
                                <>
                                    <ChevronsDownUp className="size-4" aria-hidden="true" />
                                    Thu gọn chương
                                </>
                            )}
                        </Button>
                    )}

                    <Button type="button" onClick={() => setIsAddingChapter(true)} className="gap-1.5">
                        <Plus className="size-4" aria-hidden="true" />
                        Thêm chương mới
                    </Button>
                </div>
            </div>

            {/* Inline Create Chapter Box */}
            {isAddingChapter && (
                <form
                    onSubmit={handleCreateChapterSubmit}
                    className="border-chart-5/40 bg-chart-5/5 mb-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-end"
                >
                    <div className="flex-1 space-y-1.5">
                        <Label htmlFor="new-chapter-title">
                            Tiêu đề chương mới <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="new-chapter-title"
                            autoFocus
                            value={newChapterTitle}
                            onChange={(e) => setNewChapterTitle(e.target.value)}
                            placeholder="VD: Chương 1: Giới thiệu tổng quan và cài đặt môi trường"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setIsAddingChapter(false)
                                setNewChapterTitle('')
                            }}
                        >
                            Hủy
                        </Button>
                        <Button type="submit" disabled={createChapterMutation.isPending} className="gap-1.5">
                            {createChapterMutation.isPending && <Spinner className="size-4" />}
                            Tạo chương
                        </Button>
                    </div>
                </form>
            )}

            {/* Empty State */}
            {chapters.length === 0 ? (
                <div className="border-border rounded-2xl border border-dashed py-14 text-center">
                    <FolderOpen className="text-muted-foreground mx-auto size-9" aria-hidden="true" />
                    <p className="text-foreground mt-3 text-sm font-semibold">Khóa học này chưa có chương nào</p>
                    <p className="text-muted-foreground mt-1 text-xs">
                        Tạo chương đầu tiên để bắt đầu xây dựng cây bài học.
                    </p>
                    <Button type="button" onClick={() => setIsAddingChapter(true)} className="mt-4 gap-1.5">
                        <Plus className="size-4" aria-hidden="true" />
                        Thêm chương đầu tiên
                    </Button>
                </div>
            ) : (
                <div className="space-y-4">
                    {chapters.map((chapter, chapterIndex) => {
                        const lessons = chapter.lessons ?? []
                        const isCollapsed = collapsedChapterIds.has(chapter.id)
                        const isEditingTitle = editingChapterId === chapter.id
                        const isCreatingLessonHere = creatingLessonChapterId === chapter.id

                        return (
                            <div
                                key={chapter.id}
                                className="border-border bg-muted/15 rounded-2xl border transition-colors"
                            >
                                {/* Chapter Tree Root Node */}
                                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-4">
                                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => toggleChapter(chapter.id)}
                                            aria-label={isCollapsed ? 'Mở rộng chương' : 'Thu gọn chương'}
                                            className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors"
                                        >
                                            {isCollapsed ? (
                                                <ChevronRight className="size-4" aria-hidden="true" />
                                            ) : (
                                                <ChevronDown className="size-4" aria-hidden="true" />
                                            )}
                                        </button>

                                        <span className="bg-chart-5/15 text-chart-5 border-chart-5/25 shrink-0 rounded-lg border px-2 py-0.5 font-mono text-xs font-bold">
                                            C{String(chapterIndex + 1).padStart(2, '0')}
                                        </span>

                                        {isEditingTitle ? (
                                            <form
                                                onSubmit={(e) => {
                                                    e.preventDefault()
                                                    const trimmed = editingChapterTitle.trim()
                                                    if (!trimmed) {
                                                        toast.error('Tên chương không được để trống')
                                                        return
                                                    }
                                                    updateChapterMutation.mutate({
                                                        chapterId: chapter.id,
                                                        title: trimmed,
                                                    })
                                                }}
                                                className="flex min-w-0 flex-1 items-center gap-1.5"
                                            >
                                                <Input
                                                    autoFocus
                                                    value={editingChapterTitle}
                                                    onChange={(e) => setEditingChapterTitle(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Escape') {
                                                            setEditingChapterId(null)
                                                            setEditingChapterTitle('')
                                                        }
                                                    }}
                                                    className="h-8 max-w-md text-sm font-semibold"
                                                />
                                                <Button
                                                    type="submit"
                                                    size="icon-sm"
                                                    disabled={updateChapterMutation.isPending}
                                                    aria-label="Lưu tên chương"
                                                >
                                                    {updateChapterMutation.isPending ? (
                                                        <Spinner className="size-3.5" />
                                                    ) : (
                                                        <Check className="size-3.5" aria-hidden="true" />
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    onClick={() => {
                                                        setEditingChapterId(null)
                                                        setEditingChapterTitle('')
                                                    }}
                                                    aria-label="Hủy sửa tên chương"
                                                >
                                                    <X className="size-3.5" aria-hidden="true" />
                                                </Button>
                                            </form>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => toggleChapter(chapter.id)}
                                                className="min-w-0 flex-1 cursor-pointer text-left"
                                            >
                                                <p className="text-foreground truncate text-sm font-bold sm:text-base">
                                                    {chapter.title}
                                                </p>
                                            </button>
                                        )}
                                    </div>

                                    {/* Chapter meta + actions */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="bg-background border-border text-muted-foreground rounded-md border px-2 py-0.5 text-[11px] font-medium">
                                            {lessons.length} bài học
                                        </span>
                                        {Boolean(chapter.duration && chapter.duration > 0) && (
                                            <span className="bg-background border-border text-muted-foreground hidden items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium sm:inline-flex">
                                                <Clock className="size-3" aria-hidden="true" />
                                                {formatDuration(chapter.duration ?? 0)}
                                            </span>
                                        )}

                                        <div className="flex items-center gap-0.5">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                disabled={chapterIndex === 0 || reorderChaptersMutation.isPending}
                                                onClick={() => handleMoveChapter(chapterIndex, -1)}
                                                aria-label="Di chuyển chương lên"
                                            >
                                                <ArrowUp className="size-3.5" aria-hidden="true" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                disabled={
                                                    chapterIndex === chapters.length - 1 ||
                                                    reorderChaptersMutation.isPending
                                                }
                                                onClick={() => handleMoveChapter(chapterIndex, 1)}
                                                aria-label="Di chuyển chương xuống"
                                            >
                                                <ArrowDown className="size-3.5" aria-hidden="true" />
                                            </Button>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                openChapter(chapter.id)
                                                setCreatingLessonChapterId((prev) =>
                                                    prev === chapter.id ? null : chapter.id,
                                                )
                                            }}
                                            className={cn(
                                                'h-8 gap-1 text-xs',
                                                isCreatingLessonHere && 'border-chart-5 text-chart-5 bg-chart-5/10',
                                            )}
                                        >
                                            <Plus className="size-3.5" aria-hidden="true" />
                                            Thêm bài học
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => {
                                                setEditingChapterId(chapter.id)
                                                setEditingChapterTitle(chapter.title)
                                            }}
                                            aria-label="Sửa tên chương"
                                        >
                                            <Pencil className="size-3.5" aria-hidden="true" />
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() => setDeletingChapter(chapter)}
                                            aria-label="Xóa chương"
                                        >
                                            <Trash2 className="text-destructive size-3.5" aria-hidden="true" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Tree Branches: Lessons inside Chapter */}
                                {!isCollapsed && (
                                    <div className="border-border border-t px-3.5 pt-3 pb-4 sm:px-5">
                                        {lessons.length === 0 && !isCreatingLessonHere ? (
                                            <div className="border-border bg-background/70 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-4 py-3 text-xs">
                                                <span className="text-muted-foreground">
                                                    Chương này chưa có bài học nào.
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCreatingLessonChapterId(chapter.id)}
                                                    className="h-7 gap-1 text-xs"
                                                >
                                                    <Plus className="size-3.5" aria-hidden="true" />
                                                    Tạo bài học đầu tiên
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="border-border relative ml-2.5 space-y-2.5 border-l-2 pl-5 sm:ml-4 sm:pl-6">
                                                {lessons.map((lesson, lessonIndex) => {
                                                    const meta = LESSON_TYPE_META[lesson.type]
                                                    const TypeIcon = meta.icon
                                                    const isLessonExpanded = expandedLessonIds.has(lesson.id)
                                                    const summary = getLessonQuickSummary(lesson)

                                                    return (
                                                        <div key={lesson.id} className="relative">
                                                            {/* Horizontal tree connector */}
                                                            <span
                                                                aria-hidden="true"
                                                                className="bg-border absolute top-5 -left-5 h-0.5 w-5 sm:-left-6 sm:w-6"
                                                            />
                                                            <span
                                                                aria-hidden="true"
                                                                className={cn(
                                                                    'absolute top-[17px] -left-[25px] size-2 rounded-full border-2 sm:-left-[29px]',
                                                                    isLessonExpanded
                                                                        ? 'border-chart-5 bg-chart-5'
                                                                        : 'border-border bg-card',
                                                                )}
                                                            />

                                                            <div
                                                                className={cn(
                                                                    'bg-card border-border rounded-xl border transition-all',
                                                                    isLessonExpanded && 'border-chart-5/40 shadow-xs',
                                                                )}
                                                            >
                                                                {/* Lesson Tree Leaf Row */}
                                                                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => toggleLessonExpand(lesson.id)}
                                                                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                                                                    >
                                                                        <span
                                                                            className={cn(
                                                                                'flex size-8 shrink-0 items-center justify-center rounded-lg border',
                                                                                meta.badgeClass,
                                                                            )}
                                                                        >
                                                                            <TypeIcon
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                        </span>

                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <span className="text-muted-foreground font-mono text-[11px] font-semibold">
                                                                                    {chapterIndex + 1}.{lessonIndex + 1}
                                                                                </span>
                                                                                <p className="text-foreground truncate text-sm font-semibold">
                                                                                    {lesson.title}
                                                                                </p>
                                                                            </div>
                                                                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                                                                                <span
                                                                                    className={cn(
                                                                                        'inline-flex rounded border px-1.5 py-0 font-medium',
                                                                                        meta.badgeClass,
                                                                                    )}
                                                                                >
                                                                                    {meta.label}
                                                                                </span>
                                                                                {summary && (
                                                                                    <span className="text-muted-foreground font-mono">
                                                                                        {summary}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </button>

                                                                    <div className="flex items-center gap-1">
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon-sm"
                                                                            disabled={
                                                                                lessonIndex === 0 ||
                                                                                reorderLessonsMutation.isPending
                                                                            }
                                                                            onClick={() =>
                                                                                handleMoveLesson(
                                                                                    chapter,
                                                                                    lessonIndex,
                                                                                    -1,
                                                                                )
                                                                            }
                                                                            aria-label="Di chuyển bài học lên"
                                                                        >
                                                                            <ArrowUp
                                                                                className="size-3.5"
                                                                                aria-hidden="true"
                                                                            />
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon-sm"
                                                                            disabled={
                                                                                lessonIndex === lessons.length - 1 ||
                                                                                reorderLessonsMutation.isPending
                                                                            }
                                                                            onClick={() =>
                                                                                handleMoveLesson(
                                                                                    chapter,
                                                                                    lessonIndex,
                                                                                    1,
                                                                                )
                                                                            }
                                                                            aria-label="Di chuyển bài học xuống"
                                                                        >
                                                                            <ArrowDown
                                                                                className="size-3.5"
                                                                                aria-hidden="true"
                                                                            />
                                                                        </Button>

                                                                        <Button
                                                                            type="button"
                                                                            variant={
                                                                                isLessonExpanded
                                                                                    ? 'secondary'
                                                                                    : 'outline'
                                                                            }
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                toggleLessonExpand(lesson.id)
                                                                            }
                                                                            className="h-8 gap-1 text-xs"
                                                                        >
                                                                            {isLessonExpanded ? (
                                                                                <>
                                                                                    <ChevronDown
                                                                                        className="size-3.5"
                                                                                        aria-hidden="true"
                                                                                    />
                                                                                    Thu gọn
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <ChevronRight
                                                                                        className="size-3.5"
                                                                                        aria-hidden="true"
                                                                                    />
                                                                                    Mở rộng
                                                                                </>
                                                                            )}
                                                                        </Button>

                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon-sm"
                                                                            onClick={() => setDeletingLesson(lesson)}
                                                                            aria-label={`Xóa ${lesson.title}`}
                                                                        >
                                                                            <Trash2
                                                                                className="text-destructive size-3.5"
                                                                                aria-hidden="true"
                                                                            />
                                                                        </Button>
                                                                    </div>
                                                                </div>

                                                                {/* Expanded Inline Lesson Editor */}
                                                                {isLessonExpanded && (
                                                                    <div className="border-border border-t p-3 sm:p-4">
                                                                        <LessonInlineForm
                                                                            key={`${lesson.id}-${lesson.updated_at ?? ''}`}
                                                                            mode="edit"
                                                                            courseId={course.id}
                                                                            chapterId={chapter.id}
                                                                            lesson={lesson}
                                                                            onCancel={() =>
                                                                                toggleLessonExpand(lesson.id)
                                                                            }
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })}

                                                {/* Inline Create Lesson Node inside Tree */}
                                                {isCreatingLessonHere ? (
                                                    <div className="relative pt-1">
                                                        <span
                                                            aria-hidden="true"
                                                            className="bg-chart-5/60 absolute top-7 -left-5 h-0.5 w-5 sm:-left-6 sm:w-6"
                                                        />
                                                        <span
                                                            aria-hidden="true"
                                                            className="border-chart-5 bg-chart-5 absolute top-[23px] -left-[25px] size-2.5 rounded-full border-2 sm:-left-[29px]"
                                                        />
                                                        <LessonInlineForm
                                                            key={`create-${chapter.id}`}
                                                            mode="create"
                                                            courseId={course.id}
                                                            chapterId={chapter.id}
                                                            onCancel={() => setCreatingLessonChapterId(null)}
                                                            onSaved={(created) => {
                                                                setCreatingLessonChapterId(null)
                                                                setExpandedLessonIds((prev) => {
                                                                    const next = new Set(prev)
                                                                    next.add(created.id)
                                                                    return next
                                                                })
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="relative pt-1">
                                                        <span
                                                            aria-hidden="true"
                                                            className="bg-border absolute top-5 -left-5 h-0.5 w-5 sm:-left-6 sm:w-6"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setCreatingLessonChapterId(chapter.id)}
                                                            className="border-border text-muted-foreground hover:border-chart-5/50 hover:text-chart-5 hover:bg-chart-5/5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed py-2 text-xs font-medium transition-colors"
                                                        >
                                                            <Plus className="size-3.5" aria-hidden="true" />
                                                            Thêm bài học vào chương này
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Delete Chapter Confirm */}
            <Dialog open={Boolean(deletingChapter)} onOpenChange={(open) => !open && setDeletingChapter(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xóa chương</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc muốn xóa chương &quot;{deletingChapter?.title}&quot;? Toàn bộ bài học bên trong
                            chương này cũng sẽ bị xóa.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeletingChapter(null)}>
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteChapterMutation.isPending}
                            onClick={() => deletingChapter && deleteChapterMutation.mutate(deletingChapter.id)}
                            className="gap-2"
                        >
                            {deleteChapterMutation.isPending && <Spinner className="size-4" />}
                            Xóa chương
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Lesson Confirm */}
            <Dialog open={Boolean(deletingLesson)} onOpenChange={(open) => !open && setDeletingLesson(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xóa bài học</DialogTitle>
                        <DialogDescription>
                            Bạn có chắc muốn xóa bài học &quot;{deletingLesson?.title}&quot;? Hành động này không thể
                            hoàn tác.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeletingLesson(null)}>
                            Hủy
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteLessonMutation.isPending}
                            onClick={() => deletingLesson && deleteLessonMutation.mutate(deletingLesson.id)}
                            className="gap-2"
                        >
                            {deleteLessonMutation.isPending && <Spinner className="size-4" />}
                            Xóa bài học
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    )
}

export default CourseCurriculumTree
