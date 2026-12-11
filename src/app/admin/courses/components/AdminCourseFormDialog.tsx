'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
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
import * as courseServices from '~/services/courseServices'
import { uploadImageToS3 } from '~/services/s3Service'
import { COURSE_LEVELS, COURSE_STATUS, CourseLevel, CourseStatus } from '~/types/course.type'

interface AdminCourseFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    course?: courseServices.AdminCourseListItem | null
}

const LEVEL_LABELS: Record<CourseLevel, string> = {
    BEGINNER: 'Cơ bản',
    INTERMEDIATE: 'Trung cấp',
    ADVANCED: 'Nâng cao',
}

const STATUS_LABELS: Record<CourseStatus, string> = {
    PUBLISHED: 'Công khai',
    ARCHIVED: 'Lưu trữ',
}

const toSlug = (text: string) =>
    text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')

const AdminCourseFormDialog: React.FC<AdminCourseFormDialogProps> = ({ open, onOpenChange, course }) => {
    const queryClient = useQueryClient()
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    const isEditMode = Boolean(course)

    const [title, setTitle] = useState('')
    const [slug, setSlug] = useState('')
    const [isSlugTouched, setIsSlugTouched] = useState(false)
    const [description, setDescription] = useState('')
    const [categoryId, setCategoryId] = useState('')
    const [tagId, setTagId] = useState('')
    const [level, setLevel] = useState<CourseLevel>('BEGINNER')
    const [status, setStatus] = useState<CourseStatus>('PUBLISHED')
    const [detail, setDetail] = useState('')

    const [uploadId, setUploadId] = useState('')
    const [previewUrl, setPreviewUrl] = useState('')
    const [previewError, setPreviewError] = useState(false)
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const { data: categoriesRes } = useQuery({
        queryKey: queryKeys.categories.all,
        queryFn: courseServices.getCategories,
        staleTime: Infinity,
    })

    const { data: tagsRes } = useQuery({
        queryKey: queryKeys.tags.all,
        queryFn: courseServices.getAllTags,
        staleTime: Infinity,
    })

    const categories = useMemo(() => categoriesRes?.data ?? [], [categoriesRes?.data])
    const tags = useMemo(() => tagsRes?.data ?? [], [tagsRes?.data])

    useEffect(() => {
        if (!open) return

        setTitle(course?.title ?? '')
        setSlug(course?.slug ?? '')
        setIsSlugTouched(Boolean(course))
        setDescription(course?.description ?? '')
        setCategoryId(course?.category_id ?? '')
        setTagId(course?.tag?.id ?? '')
        setLevel(course?.level ?? 'BEGINNER')
        setStatus(course?.status ?? 'PUBLISHED')
        setDetail(course?.detail ?? '')
        setUploadId('')
        setPreviewUrl(course?.thumbnail_url ?? '')
        setPreviewError(false)
        setErrorMessage(null)
    }, [open, course])

    useEffect(() => {
        if (open && !categoryId && categories.length > 0) {
            setCategoryId(categories[0].id)
        }
    }, [open, categoryId, categories])

    useEffect(() => {
        if (open && !tagId && tags.length > 0) {
            setTagId(tags[0].id)
        }
    }, [open, tagId, tags])

    const handleTitleChange = (value: string) => {
        setTitle(value)
        if (!isEditMode && !isSlugTouched) {
            setSlug(toSlug(value))
        }
    }

    const handleSelectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const localObjectUrl = URL.createObjectURL(file)
        setPreviewUrl(localObjectUrl)
        setPreviewError(false)
        setIsUploadingImage(true)
        setErrorMessage(null)

        try {
            const uploaded = await uploadImageToS3(file, 'courses')
            setUploadId(uploaded.upload_id)
            setPreviewUrl(uploaded.url || localObjectUrl)
            toast.success('Đã tải ảnh bìa lên thành công!')
        } catch (error) {
            setUploadId('')
            setPreviewUrl(course?.thumbnail_url ?? '')
            if (error instanceof Error && !('response' in error)) {
                toast.error(error.message)
            } else {
                handleApiError(error)
            }
        } finally {
            setIsUploadingImage(false)
            e.target.value = ''
        }
    }

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (course) {
                return courseServices.updateCourse({
                    courseId: course.id,
                    data: {
                        title: title.trim(),
                        slug: slug.trim(),
                        description: description.trim(),
                        category_id: categoryId,
                        tag_id: tagId,
                        level,
                        status,
                        detail: detail.trim() || null,
                        ...(uploadId ? { upload_id: uploadId } : {}),
                    },
                })
            }

            return courseServices.createCourse({
                title: title.trim(),
                slug: slug.trim(),
                description: description.trim(),
                category_id: categoryId,
                tag_id: tagId,
                level,
                status,
                upload_id: uploadId,
                detail: detail.trim() || null,
            })
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.stats.adminOverview }),
            ])
            toast.success(isEditMode ? 'Đã cập nhật khóa học!' : 'Đã tạo khóa học mới!')
            onOpenChange(false)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!title.trim()) {
            setErrorMessage('Vui lòng nhập tiêu đề khóa học')
            return
        }
        if (!slug.trim()) {
            setErrorMessage('Vui lòng nhập slug khóa học')
            return
        }
        if (!description.trim()) {
            setErrorMessage('Vui lòng nhập mô tả ngắn cho khóa học')
            return
        }
        if (!categoryId) {
            setErrorMessage('Vui lòng chọn danh mục khóa học')
            return
        }
        if (!tagId) {
            setErrorMessage('Vui lòng chọn tag khóa học')
            return
        }
        if (!isEditMode && !uploadId) {
            setErrorMessage('Vui lòng tải lên ảnh bìa khóa học')
            return
        }
        if (isUploadingImage) {
            setErrorMessage('Ảnh bìa đang được tải lên, vui lòng chờ giây lát')
            return
        }

        setErrorMessage(null)
        saveMutation.mutate()
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{isEditMode ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}</DialogTitle>
                    <DialogDescription>
                        Thiết lập thông tin cơ bản và ảnh bìa cho khóa học. Nội dung chương và bài học sẽ được thêm sau.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="course-title">
                                Tiêu đề khóa học <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="course-title"
                                value={title}
                                onChange={(e) => handleTitleChange(e.target.value)}
                                placeholder="VD: Khóa học Next.js App Router Thực chiến"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="course-slug">
                                Slug <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="course-slug"
                                value={slug}
                                onChange={(e) => {
                                    setIsSlugTouched(true)
                                    setSlug(e.target.value)
                                }}
                                placeholder="nextjs-app-router-thuc-chien"
                                className="font-mono text-xs"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="course-level">
                                Cấp độ <span className="text-destructive">*</span>
                            </Label>
                            <select
                                id="course-level"
                                value={level}
                                onChange={(e) => setLevel(e.target.value as CourseLevel)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {COURSE_LEVELS.map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                        {LEVEL_LABELS[lvl]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="course-category">
                                Danh mục <span className="text-destructive">*</span>
                            </Label>
                            <select
                                id="course-category"
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {categories.length === 0 ? (
                                    <option value="">Đang tải danh mục...</option>
                                ) : (
                                    categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="course-tag">
                                Tag <span className="text-destructive">*</span>
                            </Label>
                            <select
                                id="course-tag"
                                value={tagId}
                                onChange={(e) => setTagId(e.target.value)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {tags.length === 0 ? (
                                    <option value="">Đang tải tag...</option>
                                ) : (
                                    tags.map((tag) => (
                                        <option key={tag.id} value={tag.id}>
                                            {tag.name}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="course-status">Trạng thái</Label>
                            <select
                                id="course-status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value as CourseStatus)}
                                className="border-input bg-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {COURSE_STATUS.map((st) => (
                                    <option key={st} value={st}>
                                        {STATUS_LABELS[st]}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="course-description">
                                Mô tả ngắn <span className="text-destructive">*</span>
                            </Label>
                            <span className="text-muted-foreground font-mono text-[11px]">
                                {description.length}/255
                            </span>
                        </div>
                        <Textarea
                            id="course-description"
                            maxLength={255}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={2}
                            placeholder="Mô tả ngắn gọn nội dung và giá trị của khóa học..."
                        />
                    </div>

                    {/* Thumbnail upload */}
                    <div className="space-y-2">
                        <Label>Ảnh bìa khóa học {!isEditMode && <span className="text-destructive">*</span>}</Label>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleSelectImage}
                            className="hidden"
                        />

                        <div className="border-border bg-muted/20 flex flex-col gap-4 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center">
                            <div className="bg-muted border-border relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border sm:w-44">
                                {previewUrl && !previewError ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={previewUrl}
                                        alt="Ảnh bìa khóa học"
                                        onError={() => setPreviewError(true)}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-1 text-xs">
                                        <ImagePlus className="size-6" aria-hidden="true" />
                                        <span>Chưa có ảnh bìa</span>
                                    </div>
                                )}

                                {isUploadingImage && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                                        <Spinner className="size-5 text-white" />
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isUploadingImage}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="gap-1.5"
                                >
                                    {isUploadingImage ? (
                                        <Spinner className="size-3.5" />
                                    ) : (
                                        <Upload className="size-3.5" aria-hidden="true" />
                                    )}
                                    {previewUrl ? 'Chọn ảnh khác' : 'Tải ảnh bìa lên'}
                                </Button>
                                <p className="text-muted-foreground text-xs">
                                    Hỗ trợ JPG, PNG, WEBP, GIF (tối đa 5MB, tỷ lệ khuyến nghị 16:9).
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Course Detail Markdown */}
                    <div className="space-y-1.5">
                        <Label>Chi tiết giới thiệu khóa học (Markdown)</Label>
                        <TiptapMarkdownEditor
                            value={detail}
                            onChange={setDetail}
                            enableImage={false}
                            placeholder="Bạn sẽ học được gì, yêu cầu đầu vào, đối tượng phù hợp..."
                            editorClassName="min-h-36 max-h-64 overflow-y-auto"
                        />
                    </div>

                    {errorMessage && <p className="text-destructive text-sm font-medium">{errorMessage}</p>}

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Hủy
                        </Button>
                        <Button type="submit" disabled={saveMutation.isPending || isUploadingImage} className="gap-2">
                            {saveMutation.isPending && <Spinner className="size-4" />}
                            {isEditMode ? 'Lưu thay đổi' : 'Tạo khóa học'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default AdminCourseFormDialog
