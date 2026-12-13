'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ChevronDown, ChevronRight, ImagePlus, Save, Settings2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import { Textarea } from '~/components/ui/textarea'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import * as courseServices from '~/services/courseServices'
import { uploadImageToS3, validateImageFile } from '~/services/s3Service'
import { COURSE_LEVELS, COURSE_STATUS, CourseLevel, CourseModel, CourseStatus } from '~/types/course.type'

interface AdminCourseGeneralFormProps {
    course?: courseServices.AdminCourseDetailResponse | null
    onCreated?: (course: CourseModel) => void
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

const AdminCourseGeneralForm: React.FC<AdminCourseGeneralFormProps> = ({ course, onCreated }) => {
    const queryClient = useQueryClient()
    const fileInputRef = useRef<HTMLInputElement | null>(null)
    const isEditMode = Boolean(course)

    const [isExpanded, setIsExpanded] = useState(true)
    const [title, setTitle] = useState(course?.title ?? '')
    const [slug, setSlug] = useState(course?.slug ?? '')
    const [isSlugTouched, setIsSlugTouched] = useState(Boolean(course))
    const [description, setDescription] = useState(course?.description ?? '')
    const [selectedCategoryId, setSelectedCategoryId] = useState(course?.category_id ?? '')
    const [selectedTagId, setSelectedTagId] = useState(course?.tag?.id ?? '')
    const [level, setLevel] = useState<CourseLevel>(course?.level ?? 'BEGINNER')
    const [status, setStatus] = useState<CourseStatus>(course?.status ?? 'PUBLISHED')
    const [detail, setDetail] = useState(course?.detail ?? '')

    const [uploadId, setUploadId] = useState('')
    const [pendingImageFile, setPendingImageFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState(course?.thumbnail_url ?? '')
    const [previewError, setPreviewError] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const blobPreviewRef = useRef<string | null>(null)

    useEffect(() => {
        return () => {
            if (blobPreviewRef.current) {
                URL.revokeObjectURL(blobPreviewRef.current)
            }
        }
    }, [])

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

    const categoryId = selectedCategoryId || categories[0]?.id || ''
    const tagId = selectedTagId || tags[0]?.id || ''

    const handleTitleChange = (value: string) => {
        setTitle(value)
        if (!isEditMode && !isSlugTouched) {
            setSlug(toSlug(value))
        }
    }

    const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            validateImageFile(file)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Tệp ảnh không hợp lệ')
            e.target.value = ''
            return
        }

        if (blobPreviewRef.current) {
            URL.revokeObjectURL(blobPreviewRef.current)
        }
        const localObjectUrl = URL.createObjectURL(file)
        blobPreviewRef.current = localObjectUrl

        setPendingImageFile(file)
        setUploadId('')
        setPreviewUrl(localObjectUrl)
        setPreviewError(false)
        setErrorMessage(null)
        e.target.value = ''
    }

    const saveMutation = useMutation({
        mutationFn: async () => {
            let finalUploadId = uploadId
            if (pendingImageFile) {
                const uploaded = await uploadImageToS3(pendingImageFile, 'courses')
                finalUploadId = uploaded.upload_id
                setUploadId(uploaded.upload_id)
                setPendingImageFile(null)
            }

            if (course) {
                const res = await courseServices.updateCourse({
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
                        ...(finalUploadId ? { upload_id: finalUploadId } : {}),
                    },
                })
                return { mode: 'edit' as const, data: res.data }
            }

            const res = await courseServices.createCourse({
                title: title.trim(),
                slug: slug.trim(),
                description: description.trim(),
                category_id: categoryId,
                tag_id: tagId,
                level,
                status,
                upload_id: finalUploadId,
                detail: detail.trim() || null,
            })
            return { mode: 'create' as const, data: res.data }
        },
        onSuccess: async (result) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.stats.adminOverview }),
                ...(course
                    ? [queryClient.invalidateQueries({ queryKey: queryKeys.courses.adminDetail(course.id) })]
                    : []),
            ])
            toast.success(result.mode === 'edit' ? 'Đã cập nhật thông tin khóa học!' : 'Đã tạo khóa học mới!')
            if (result.mode === 'create') {
                onCreated?.(result.data)
            }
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
        if (!isEditMode && !uploadId && !pendingImageFile) {
            setErrorMessage('Vui lòng chọn ảnh bìa khóa học')
            return
        }

        setErrorMessage(null)
        saveMutation.mutate()
    }

    return (
        <section className="bg-card border-border rounded-2xl border p-5 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-foreground flex items-center gap-2 text-lg font-bold">
                        <Settings2 className="text-chart-5 size-5" aria-hidden="true" />
                        Thông tin chung khóa học
                    </h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        {isEditMode
                            ? 'Chỉnh sửa tiêu đề, slug, ảnh bìa, phân loại và mô tả chi tiết trực tiếp tại đây.'
                            : 'Điền thông tin cơ bản để khởi tạo khóa học, sau đó quản lý chương và bài học ngay bên dưới.'}
                    </p>
                </div>

                {isEditMode && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsExpanded((prev) => !prev)}
                        className="gap-1.5"
                    >
                        {isExpanded ? (
                            <>
                                <ChevronDown className="size-4" aria-hidden="true" />
                                Thu gọn
                            </>
                        ) : (
                            <>
                                <ChevronRight className="size-4" aria-hidden="true" />
                                Mở rộng chỉnh sửa
                            </>
                        )}
                    </Button>
                )}
            </div>

            {isExpanded && (
                <form onSubmit={handleSubmit} className="border-border mt-5 space-y-5 border-t pt-5">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                                onChange={(e) => setSelectedCategoryId(e.target.value)}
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

                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="course-tag">
                                Tag <span className="text-destructive">*</span>
                            </Label>
                            <select
                                id="course-tag"
                                value={tagId}
                                onChange={(e) => setSelectedTagId(e.target.value)}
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

                    <div className="grid gap-5 lg:grid-cols-3">
                        <div className="space-y-4 lg:col-span-2">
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
                                    rows={3}
                                    placeholder="Mô tả ngắn gọn nội dung và giá trị của khóa học..."
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>Giới thiệu chi tiết khóa học (Markdown)</Label>
                                <TiptapMarkdownEditor
                                    value={detail}
                                    onChange={setDetail}
                                    placeholder="Nội dung giới thiệu, đối tượng phù hợp, kết quả đạt được..."
                                    imageUploadFolder="courses"
                                    editorClassName="min-h-[160px] max-h-[300px]"
                                />
                            </div>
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

                            <div className="border-border bg-muted/20 flex flex-col gap-3 rounded-xl border border-dashed p-4">
                                <div className="bg-muted border-border relative aspect-video w-full overflow-hidden rounded-lg border">
                                    {previewUrl && !previewError ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={previewUrl}
                                            alt="Ảnh bìa khóa học"
                                            onError={() => setPreviewError(true)}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-1.5 text-xs">
                                            <ImagePlus className="size-6" aria-hidden="true" />
                                            <span>Chưa có ảnh bìa</span>
                                        </div>
                                    )}

                                    {saveMutation.isPending && pendingImageFile && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                                            <Spinner className="size-5 text-white" />
                                        </div>
                                    )}
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={saveMutation.isPending}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full gap-1.5"
                                >
                                    <Upload className="size-4" aria-hidden="true" />
                                    {previewUrl ? 'Thay đổi ảnh bìa' : 'Tải ảnh bìa lên'}
                                </Button>
                                <p className="text-muted-foreground text-center text-[11px]">
                                    Hỗ trợ JPG, PNG, WEBP, GIF tối đa 5MB.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="border-border space-y-3 border-t pt-4">
                        {errorMessage && (
                            <div
                                role="alert"
                                className="border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                            >
                                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-2">
                            <Button type="submit" disabled={saveMutation.isPending} className="gap-2">
                                {saveMutation.isPending ? (
                                    <Spinner className="size-4" />
                                ) : (
                                    <Save className="size-4" aria-hidden="true" />
                                )}
                                {isEditMode ? 'Lưu thông tin chung' : 'Tạo khóa học & Quản lý chương/bài'}
                            </Button>
                        </div>
                    </div>
                </form>
            )}
        </section>
    )
}

export default AdminCourseGeneralForm
