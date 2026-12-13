'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
    AlertCircle,
    CheckCircle2,
    Code2,
    FileCode2,
    FileText,
    Film,
    FlaskConical,
    HelpCircle,
    ImagePlus,
    Plus,
    Save,
    Sparkles,
    Trash2,
    Upload,
    Video,
    X,
} from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import { Textarea } from '~/components/ui/textarea'
import formatDuration from '~/helper/formatDuration'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { AdminLessonItem } from '~/services/courseServices'
import * as lessonService from '~/services/lessonService'
import {
    readVideoDurationSeconds,
    uploadImageToS3,
    uploadVideoToS3,
    validateImageFile,
    validateVideoFile,
} from '~/services/s3Service'
import { LessonType } from '~/types/lesson.type'

interface LessonInlineFormProps {
    mode: 'create' | 'edit'
    courseId: string
    chapterId: string
    lesson?: AdminLessonItem | null
    onCancel: () => void
    onSaved?: (savedLesson: lessonService.AdminLessonDetailResponse) => void
}

interface QuestionOptionDraft {
    key: string
    option: string
    is_correct: boolean
    explanation: string
}

interface CodingFileDraft {
    key: string
    file_name: string
    code: string
    read_only: boolean
}

interface TestCaseDraft {
    key: string
    name: string
    assertion: string
}

const LESSON_TYPE_OPTIONS: {
    type: LessonType
    label: string
    hint: string
    icon: typeof Video
    badgeClass: string
}[] = [
    {
        type: 'VIDEO',
        label: 'Video bài giảng',
        hint: 'YouTube hoặc link video',
        icon: Video,
        badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    },
    {
        type: 'DOCUMENT',
        label: 'Tài liệu đọc',
        hint: 'Bài viết Markdown',
        icon: FileText,
        badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    },
    {
        type: 'QUESTION',
        label: 'Trắc nghiệm',
        hint: 'Câu hỏi nhiều lựa chọn',
        icon: HelpCircle,
        badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    },
    {
        type: 'CODING',
        label: 'Thực hành Code',
        hint: 'Code editor & test case',
        icon: Code2,
        badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    },
]

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/

const isYoutubePlaylistOnlyUrl = (input: string): boolean => {
    try {
        const url = new URL(input.trim())
        if (!url.hostname.includes('youtube.com') && !url.hostname.includes('youtu.be')) return false
        const hasV = Boolean(url.searchParams.get('v'))
        return !hasV && (url.pathname.startsWith('/playlist') || url.searchParams.has('list'))
    } catch {
        return false
    }
}

const extractYoutubeId = (input: string): string => {
    const trimmed = input.trim()
    if (!trimmed) return ''

    try {
        if (/^https?:\/\//i.test(trimmed)) {
            const url = new URL(trimmed)
            if (url.hostname.includes('youtu.be')) {
                const candidate = url.pathname.replace(/^\/+/, '').split('/')[0] || ''
                return YOUTUBE_ID_REGEX.test(candidate) ? candidate : ''
            }
            if (url.hostname.includes('youtube.com') || url.hostname.includes('youtube-nocookie.com')) {
                const vParam = url.searchParams.get('v')
                if (vParam && YOUTUBE_ID_REGEX.test(vParam)) return vParam

                const embedMatch = url.pathname.match(/\/(?:embed|shorts|live|v)\/([^/?#]+)/)
                if (embedMatch?.[1] && YOUTUBE_ID_REGEX.test(embedMatch[1])) return embedMatch[1]
            }
            return ''
        }
    } catch {
        return ''
    }

    return YOUTUBE_ID_REGEX.test(trimmed) ? trimmed : ''
}

const makeKey = () => Math.random().toString(36).slice(2, 10)

const createDefaultOptions = (): QuestionOptionDraft[] => [
    { key: makeKey(), option: '', is_correct: true, explanation: '' },
    { key: makeKey(), option: '', is_correct: false, explanation: '' },
]

const createDefaultCodingFiles = (): CodingFileDraft[] => [
    {
        key: makeKey(),
        file_name: 'index.html',
        code: '<h1>Xin chào H9N</h1>\n',
        read_only: false,
    },
]

const ASSERTION_SNIPPET = `() => {\n  const el = document.querySelector('h1');\n  assert.notEqual(el, null, 'Phải có thẻ h1');\n}`

const LessonInlineForm: React.FC<LessonInlineFormProps> = ({
    mode,
    courseId,
    chapterId,
    lesson,
    onCancel,
    onSaved,
}) => {
    const queryClient = useQueryClient()
    const thumbInputRef = useRef<HTMLInputElement | null>(null)
    const videoInputRef = useRef<HTMLInputElement | null>(null)
    const blobThumbUrlRef = useRef<string | null>(null)
    const blobVideoUrlRef = useRef<string | null>(null)
    const ytDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastFetchedYtIdRef = useRef<string>(
        lesson?.video?.video_provider === 'YOUTUBE' ? (lesson.video.video_id ?? '') : '',
    )
    const lastAutoTitleRef = useRef<string>('')

    const [type, setType] = useState<LessonType>(lesson?.type ?? 'VIDEO')
    const [title, setTitle] = useState(lesson?.title ?? '')
    const [content, setContent] = useState(lesson?.content ?? '')

    // Video state
    const [videoProvider, setVideoProvider] = useState<'YOUTUBE' | 'UPLOAD'>(lesson?.video?.video_provider ?? 'YOUTUBE')
    const [videoPath, setVideoPath] = useState(() => {
        if (!lesson?.video || lesson.video.video_provider !== 'YOUTUBE') return ''
        return lesson.video.video_id || lesson.video.video_url || ''
    })
    const [duration, setDuration] = useState<string>(lesson?.video?.duration ? String(lesson.video.duration) : '300')
    const [thumbUploadId, setThumbUploadId] = useState('')
    const [pendingThumbFile, setPendingThumbFile] = useState<File | null>(null)
    const [youtubeThumbUrl, setYoutubeThumbUrl] = useState<string>('')
    const [thumbPreviewUrl, setThumbPreviewUrl] = useState(lesson?.video?.thumbnail_url ?? '')
    const [thumbError, setThumbError] = useState(false)
    const [videoUploadId, setVideoUploadId] = useState('')
    const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null)
    const [videoUploadProgress, setVideoUploadProgress] = useState(0)
    const [isSubmittingUploads, setIsSubmittingUploads] = useState(false)
    const [uploadedVideoName, setUploadedVideoName] = useState('')
    const [videoPreviewUrl, setVideoPreviewUrl] = useState(
        lesson?.video?.video_provider === 'UPLOAD' ? (lesson.video.video_url ?? '') : '',
    )
    const [isFetchingYoutube, setIsFetchingYoutube] = useState(false)
    const [youtubeWarning, setYoutubeWarning] = useState<string | null>(null)
    const [suggestedYoutubeTitle, setSuggestedYoutubeTitle] = useState<string | null>(null)

    // Question state
    const [options, setOptions] = useState<QuestionOptionDraft[]>(() => {
        if (lesson?.answers && lesson.answers.length >= 2) {
            return lesson.answers.map((ans) => ({
                key: ans.id || makeKey(),
                option: ans.option,
                is_correct: Boolean(ans.is_correct),
                explanation: ans.explanation ?? '',
            }))
        }
        return createDefaultOptions()
    })

    // Coding state
    const [codingHints, setCodingHints] = useState(lesson?.coding?.hints ?? '')
    const [codingFiles, setCodingFiles] = useState<CodingFileDraft[]>(() => {
        if (lesson?.coding?.files && lesson.coding.files.length > 0) {
            return lesson.coding.files.map((file) => ({
                key: file.id || makeKey(),
                file_name: file.file_name,
                code: file.code ?? '',
                read_only: Boolean(file.read_only),
            }))
        }
        return createDefaultCodingFiles()
    })
    const [testCases, setTestCases] = useState<TestCaseDraft[]>(() => {
        if (lesson?.coding?.test_cases && lesson.coding.test_cases.length > 0) {
            return lesson.coding.test_cases.map((tc) => ({
                key: tc.id || makeKey(),
                name: tc.name ?? '',
                assertion: typeof tc.assertion === 'string' ? tc.assertion : JSON.stringify(tc.assertion),
            }))
        }
        return []
    })

    const [formError, setFormError] = useState<string | null>(null)

    const youtubeIdPreview = useMemo(() => {
        if (videoProvider !== 'YOUTUBE') return ''
        return extractYoutubeId(videoPath)
    }, [videoProvider, videoPath])

    const effectiveThumbPreview = useMemo(() => {
        if (thumbPreviewUrl && !thumbError) return thumbPreviewUrl
        if (videoProvider === 'YOUTUBE' && youtubeIdPreview) {
            return `https://img.youtube.com/vi/${youtubeIdPreview}/hqdefault.jpg`
        }
        return ''
    }, [thumbPreviewUrl, thumbError, videoProvider, youtubeIdPreview])

    useEffect(() => {
        return () => {
            if (ytDebounceRef.current) {
                clearTimeout(ytDebounceRef.current)
            }
            if (blobThumbUrlRef.current) {
                URL.revokeObjectURL(blobThumbUrlRef.current)
            }
            if (blobVideoUrlRef.current) {
                URL.revokeObjectURL(blobVideoUrlRef.current)
            }
        }
    }, [])

    const fetchYoutubeInfo = async (
        rawInput: string,
        { showSuccessToast = true }: { showSuccessToast?: boolean } = {},
    ) => {
        const trimmed = rawInput.trim()
        if (!trimmed) return

        setIsFetchingYoutube(true)
        setYoutubeWarning(null)
        setSuggestedYoutubeTitle(null)

        try {
            const res = await lessonService.getYoutubeMetadata(trimmed)
            const meta = res.data
            lastFetchedYtIdRef.current = meta.video_id

            if (meta.title) {
                const currentTitle = title.trim()
                if (!currentTitle || currentTitle === lastAutoTitleRef.current) {
                    setTitle(meta.title)
                    lastAutoTitleRef.current = meta.title
                } else if (currentTitle !== meta.title) {
                    setSuggestedYoutubeTitle(meta.title)
                }
            }

            if (meta.duration !== null) {
                setDuration(String(meta.duration))
            }

            if (meta.thumbnail_url && !thumbUploadId) {
                setYoutubeThumbUrl(meta.thumbnail_url)
                setThumbPreviewUrl(meta.thumbnail_url)
                setThumbError(false)
            }

            if (meta.warning) {
                setYoutubeWarning(meta.warning)
            }

            if (showSuccessToast) {
                toast.success(
                    meta.duration !== null
                        ? 'Đã tự động điền thông tin từ YouTube!'
                        : 'Đã lấy tiêu đề và thumbnail từ YouTube!',
                )
            }
        } catch (error) {
            if (showSuccessToast) {
                handleApiError(error)
            }
        } finally {
            setIsFetchingYoutube(false)
        }
    }

    const handleVideoPathChange = (value: string) => {
        setVideoPath(value)
        setYoutubeWarning(null)

        if (videoProvider !== 'YOUTUBE') return

        if (ytDebounceRef.current) {
            clearTimeout(ytDebounceRef.current)
        }

        const extractedId = extractYoutubeId(value)
        if (/^[a-zA-Z0-9_-]{11}$/.test(extractedId) && extractedId !== lastFetchedYtIdRef.current) {
            ytDebounceRef.current = setTimeout(() => {
                void fetchYoutubeInfo(value, { showSuccessToast: true })
            }, 500)
        }
    }

    const handleSelectThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            validateImageFile(file)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Tệp ảnh không hợp lệ')
            e.target.value = ''
            return
        }

        if (blobThumbUrlRef.current) {
            URL.revokeObjectURL(blobThumbUrlRef.current)
        }
        const localUrl = URL.createObjectURL(file)
        blobThumbUrlRef.current = localUrl

        setPendingThumbFile(file)
        setThumbUploadId('')
        setThumbPreviewUrl(localUrl)
        setThumbError(false)
        setFormError(null)
        e.target.value = ''
    }

    const handleSelectVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            validateVideoFile(file)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Tệp video không hợp lệ')
            e.target.value = ''
            return
        }

        if (blobVideoUrlRef.current) {
            URL.revokeObjectURL(blobVideoUrlRef.current)
        }
        const localObjectUrl = URL.createObjectURL(file)
        blobVideoUrlRef.current = localObjectUrl

        setFormError(null)
        setPendingVideoFile(file)
        setVideoUploadId('')
        setVideoUploadProgress(0)
        setUploadedVideoName(file.name)
        setVideoPreviewUrl(localObjectUrl)
        e.target.value = ''

        const detectedDuration = await readVideoDurationSeconds(file)
        if (detectedDuration !== null) {
            setDuration(String(detectedDuration))
        }
    }

    const mutation = useMutation({
        mutationFn: async (basePayload: lessonService.AdminLessonMutationPayload) => {
            let finalPayload = basePayload

            if (basePayload.type === 'VIDEO') {
                setIsSubmittingUploads(true)
                try {
                    let finalThumbUploadId = thumbUploadId
                    let finalVideoUploadId = videoUploadId

                    if (pendingThumbFile) {
                        const uploadedThumb = await uploadImageToS3(pendingThumbFile, 'lessons')
                        finalThumbUploadId = uploadedThumb.upload_id
                        setThumbUploadId(uploadedThumb.upload_id)
                        setPendingThumbFile(null)
                    }

                    if (basePayload.detail.video_provider === 'UPLOAD' && pendingVideoFile) {
                        setVideoUploadProgress(0)
                        const uploadedVideo = await uploadVideoToS3(pendingVideoFile, 'lessons', (percent) => {
                            setVideoUploadProgress(percent)
                        })
                        finalVideoUploadId = uploadedVideo.upload_id
                        setVideoUploadId(uploadedVideo.upload_id)
                        setPendingVideoFile(null)
                        setVideoUploadProgress(100)
                    }

                    finalPayload = {
                        ...basePayload,
                        detail: {
                            ...basePayload.detail,
                            ...(finalThumbUploadId
                                ? { upload_id: finalThumbUploadId }
                                : basePayload.detail.video_provider === 'YOUTUBE' && youtubeThumbUrl
                                  ? { thumbnail_url: youtubeThumbUrl }
                                  : {}),
                            ...(basePayload.detail.video_provider === 'UPLOAD' && finalVideoUploadId
                                ? { video_upload_id: finalVideoUploadId }
                                : {}),
                        },
                    }
                } finally {
                    setIsSubmittingUploads(false)
                }
            }

            if (mode === 'edit' && lesson) {
                return lessonService.updateLesson({ lessonId: lesson.id, payload: finalPayload })
            }
            return lessonService.createLesson({ courseId, chapterId, payload: finalPayload })
        },
        onSuccess: async (res) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.courses.adminDetail(courseId) }),
                queryClient.invalidateQueries({ queryKey: queryKeys.courses.all }),
            ])
            toast.success(mode === 'edit' ? 'Đã cập nhật bài học!' : 'Đã thêm bài học mới!')
            onSaved?.(res.data)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setFormError(null)

        const trimmedTitle = title.trim()
        const trimmedContent = content.trim()

        if (!trimmedTitle) {
            setFormError('Vui lòng nhập tiêu đề bài học.')
            return
        }

        if (!trimmedContent) {
            setFormError('Vui lòng nhập nội dung hoặc mô tả bài học.')
            return
        }

        let payload: lessonService.AdminLessonMutationPayload

        if (type === 'VIDEO') {
            const trimmedPath = videoPath.trim()
            const hasExistingUploadedVideo = mode === 'edit' && lesson?.video?.video_provider === 'UPLOAD'

            if (videoProvider === 'YOUTUBE' && !trimmedPath) {
                setFormError('Vui lòng nhập URL hoặc ID video YouTube.')
                return
            }

            if (videoProvider === 'UPLOAD' && !pendingVideoFile && !videoUploadId && !hasExistingUploadedVideo) {
                setFormError('Vui lòng chọn tệp video từ máy tính.')
                return
            }

            const parsedDuration = Number(duration)
            if (!Number.isFinite(parsedDuration) || parsedDuration < 0) {
                setFormError('Thời lượng video phải là số giây lớn hơn hoặc bằng 0.')
                return
            }

            if (videoProvider === 'UPLOAD' && !pendingThumbFile && !thumbUploadId && !lesson?.video?.thumbnail_url) {
                setFormError('Vui lòng chọn ảnh bìa cho video tự tải lên.')
                return
            }

            payload = {
                type: 'VIDEO',
                title: trimmedTitle,
                content: trimmedContent,
                detail: {
                    video_provider: videoProvider,
                    duration: Math.round(parsedDuration),
                    ...(videoProvider === 'YOUTUBE' ? { video_path: trimmedPath } : {}),
                },
            }
        } else if (type === 'QUESTION') {
            if (options.length < 2) {
                setFormError('Câu hỏi trắc nghiệm phải có ít nhất 2 lựa chọn.')
                return
            }

            const cleanedOptions = options.map((o) => ({
                option: o.option.trim(),
                is_correct: o.is_correct,
                explanation: o.explanation.trim() || null,
            }))

            if (cleanedOptions.some((o) => !o.option)) {
                setFormError('Vui lòng điền đầy đủ nội dung cho tất cả lựa chọn.')
                return
            }

            if (cleanedOptions.filter((o) => o.is_correct).length !== 1) {
                setFormError('Vui lòng chọn duy nhất 1 đáp án đúng.')
                return
            }

            payload = {
                type: 'QUESTION',
                title: trimmedTitle,
                content: trimmedContent,
                detail: {
                    options: cleanedOptions,
                },
            }
        } else if (type === 'CODING') {
            if (codingFiles.length < 1) {
                setFormError('Bài học thực hành code phải có ít nhất 1 file.')
                return
            }

            const cleanedFiles = codingFiles.map((f) => ({
                file_name: f.file_name.trim(),
                code: f.code,
                read_only: f.read_only,
            }))

            if (cleanedFiles.some((f) => !f.file_name)) {
                setFormError('Tên file code không được để trống.')
                return
            }

            const cleanedTests = testCases
                .filter((tc) => tc.name.trim() || tc.assertion.trim())
                .map((tc) => ({
                    name: tc.name.trim() || null,
                    assertion: tc.assertion.trim(),
                }))

            if (cleanedTests.some((tc) => !tc.assertion)) {
                setFormError('Vui lòng nhập mã assertion cho tất cả test case đã thêm.')
                return
            }

            payload = {
                type: 'CODING',
                title: trimmedTitle,
                content: trimmedContent,
                detail: {
                    hints: codingHints.trim() || null,
                    files: cleanedFiles,
                    ...(cleanedTests.length > 0 ? { test_cases: cleanedTests } : {}),
                },
            }
        } else {
            payload = {
                type: 'DOCUMENT',
                title: trimmedTitle,
                content: trimmedContent,
            }
        }

        mutation.mutate(payload)
    }

    const durationNumber = Number(duration)
    const durationReadable =
        Number.isFinite(durationNumber) && durationNumber > 0 ? formatDuration(durationNumber) : null

    return (
        <form
            onSubmit={handleSubmit}
            className="border-chart-5/30 bg-card rounded-2xl border p-4 shadow-sm transition-all sm:p-5"
        >
            {/* Header thanh công cụ */}
            <div className="border-border mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center gap-2">
                    <span className="bg-chart-5/15 text-chart-5 rounded-md px-2 py-0.5 text-xs font-semibold">
                        {mode === 'create' ? 'Tạo bài học mới' : 'Chỉnh sửa bài học'}
                    </span>
                    <span className="text-muted-foreground text-xs">
                        Nhập thông tin trực tiếp ngay trên cây chương trình
                    </span>
                </div>

                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={onCancel}
                    aria-label="Đóng khung soạn bài học"
                >
                    <X className="size-4" aria-hidden="true" />
                </Button>
            </div>

            <div className="space-y-5">
                {/* Chọn loại bài học */}
                <div className="space-y-2">
                    <Label>
                        Loại bài học <span className="text-destructive">*</span>
                    </Label>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {LESSON_TYPE_OPTIONS.map((item) => {
                            const Icon = item.icon
                            const isSelected = type === item.type
                            return (
                                <button
                                    key={item.type}
                                    type="button"
                                    onClick={() => {
                                        setType(item.type)
                                        setFormError(null)
                                    }}
                                    className={cn(
                                        'flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all',
                                        isSelected
                                            ? 'border-chart-5 bg-chart-5/8 ring-chart-5/20 ring-2'
                                            : 'border-border bg-background hover:bg-muted/50',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'flex size-8 shrink-0 items-center justify-center rounded-lg border',
                                            item.badgeClass,
                                        )}
                                    >
                                        <Icon className="size-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-foreground truncate text-xs font-bold">{item.label}</p>
                                        <p className="text-muted-foreground truncate text-[11px]">{item.hint}</p>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Tiêu đề bài học */}
                <div className="space-y-1.5">
                    <Label htmlFor={`lesson-title-${lesson?.id ?? 'new'}`}>
                        Tiêu đề bài học <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id={`lesson-title-${lesson?.id ?? 'new'}`}
                        value={title}
                        onChange={(e) => {
                            setTitle(e.target.value)
                            setSuggestedYoutubeTitle(null)
                        }}
                        placeholder="VD: Giới thiệu Component và Props trong React"
                    />
                    {suggestedYoutubeTitle && (
                        <div className="bg-chart-5/10 border-chart-5/25 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
                            <span className="text-foreground truncate">
                                Tiêu đề trên YouTube: <strong>{suggestedYoutubeTitle}</strong>
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-6 px-2 text-[11px]"
                                onClick={() => {
                                    setTitle(suggestedYoutubeTitle)
                                    lastAutoTitleRef.current = suggestedYoutubeTitle
                                    setSuggestedYoutubeTitle(null)
                                }}
                            >
                                Áp dụng tiêu đề này
                            </Button>
                        </div>
                    )}
                </div>

                {/* Chi tiết theo loại bài học */}
                {type === 'VIDEO' && (
                    <div className="border-border bg-muted/20 space-y-4 rounded-xl border p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-foreground text-xs font-bold uppercase">Cấu hình Video bài giảng</p>
                            <div className="flex items-center gap-1.5">
                                {(['YOUTUBE', 'UPLOAD'] as const).map((provider) => (
                                    <button
                                        key={provider}
                                        type="button"
                                        onClick={() => setVideoProvider(provider)}
                                        className={cn(
                                            'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                                            videoProvider === provider
                                                ? 'border-chart-5 bg-chart-5 text-white'
                                                : 'border-border bg-background text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {provider === 'YOUTUBE' ? 'YouTube URL / ID' : 'Tải video lên RustFS (S3)'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {videoProvider === 'UPLOAD' && (
                            <div className="border-border bg-card space-y-3 rounded-xl border border-dashed p-3.5">
                                <input
                                    ref={videoInputRef}
                                    type="file"
                                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                                    onChange={handleSelectVideoFile}
                                    className="hidden"
                                />

                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="bg-chart-5/10 text-chart-5 flex size-10 shrink-0 items-center justify-center rounded-xl">
                                            <Film className="size-5" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-foreground truncate text-xs font-semibold">
                                                {uploadedVideoName
                                                    ? `${uploadedVideoName}${pendingVideoFile ? ' (Chờ tải lên khi bấm lưu)' : ''}`
                                                    : videoPreviewUrl
                                                      ? 'Video đã tải lên RustFS / S3'
                                                      : 'Chọn file video từ máy tính (chỉ tải lên RustFS khi bấm Tạo/Lưu)'}
                                            </p>
                                            <p className="text-muted-foreground text-[11px]">
                                                Hỗ trợ MP4, WEBM, OGG, MOV tối đa 1GB · Tự động nhận thời lượng video
                                            </p>
                                        </div>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={mutation.isPending}
                                        onClick={() => videoInputRef.current?.click()}
                                        className="w-fit shrink-0 gap-1.5"
                                    >
                                        <Upload className="size-3.5" aria-hidden="true" />
                                        {videoPreviewUrl ? 'Đổi file video' : 'Chọn video từ máy'}
                                    </Button>
                                </div>

                                {mutation.isPending && isSubmittingUploads && pendingVideoFile && (
                                    <div className="space-y-1">
                                        <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                                            <div
                                                className="bg-chart-5 h-full rounded-full transition-all duration-200"
                                                style={{ width: `${videoUploadProgress}%` }}
                                            />
                                        </div>
                                        <p className="text-muted-foreground text-right font-mono text-[11px]">
                                            Đang tải trực tiếp lên RustFS: {videoUploadProgress}%
                                        </p>
                                    </div>
                                )}

                                {videoPreviewUrl && (
                                    <video
                                        src={videoPreviewUrl}
                                        controls
                                        preload="metadata"
                                        className="border-border aspect-video max-h-56 w-full rounded-lg border bg-black"
                                    />
                                )}
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-3">
                            {videoProvider === 'YOUTUBE' && (
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor={`video-path-${lesson?.id ?? 'new'}`}>
                                        Link hoặc Video ID YouTube <span className="text-destructive">*</span>
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            id={`video-path-${lesson?.id ?? 'new'}`}
                                            value={videoPath}
                                            onChange={(e) => handleVideoPathChange(e.target.value)}
                                            placeholder="https://www.youtube.com/watch?v=... hoặc dQw4w9WgXcQ"
                                            className="flex-1 font-mono text-xs"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={!videoPath.trim() || isFetchingYoutube}
                                            onClick={() => void fetchYoutubeInfo(videoPath, { showSuccessToast: true })}
                                            className="h-9 shrink-0 gap-1.5 text-xs"
                                        >
                                            {isFetchingYoutube ? (
                                                <Spinner className="size-3.5" />
                                            ) : (
                                                <Sparkles className="size-3.5" aria-hidden="true" />
                                            )}
                                            Lấy thông tin
                                        </Button>
                                    </div>
                                    {isYoutubePlaylistOnlyUrl(videoPath) && (
                                        <p className="text-destructive text-[11px]">
                                            Đây là link Playlist (không có ID video đơn lẻ). Vui lòng mở 1 video cụ thể
                                            và copy link dạng <span className="font-mono">youtube.com/watch?v=...</span>
                                            .
                                        </p>
                                    )}
                                    {youtubeIdPreview && (
                                        <p className="text-muted-foreground text-[11px]">
                                            YouTube ID nhận diện:{' '}
                                            <span className="font-mono font-semibold">{youtubeIdPreview}</span>
                                        </p>
                                    )}
                                    {youtubeWarning && (
                                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                            {youtubeWarning}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor={`video-duration-${lesson?.id ?? 'new'}`}>
                                    Thời lượng (giây) <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id={`video-duration-${lesson?.id ?? 'new'}`}
                                    type="number"
                                    min={0}
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                    placeholder="300"
                                    className="font-mono text-xs"
                                />
                                {durationReadable && (
                                    <p className="text-muted-foreground text-[11px]">Hiển thị: {durationReadable}</p>
                                )}
                            </div>
                        </div>

                        {/* Thumbnail video */}
                        <div className="space-y-2">
                            <Label>
                                Ảnh thumbnail video{' '}
                                {videoProvider === 'UPLOAD' && !lesson?.video?.thumbnail_url ? (
                                    <span className="text-destructive">*</span>
                                ) : (
                                    <span className="text-muted-foreground font-normal">
                                        (Tùy chọn, YouTube tự lấy ảnh mặc định)
                                    </span>
                                )}
                            </Label>

                            <input
                                ref={thumbInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                onChange={handleSelectThumbnail}
                                className="hidden"
                            />

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="bg-muted border-border relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border sm:w-40">
                                    {effectiveThumbPreview ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={effectiveThumbPreview}
                                            alt="Thumbnail bài học"
                                            onError={() => setThumbError(true)}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-1 text-[11px]">
                                            <ImagePlus className="size-5" aria-hidden="true" />
                                            <span>Chưa có ảnh</span>
                                        </div>
                                    )}

                                    {mutation.isPending && isSubmittingUploads && pendingThumbFile && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                                            <Spinner className="size-5 text-white" />
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={mutation.isPending}
                                        onClick={() => thumbInputRef.current?.click()}
                                        className="gap-1.5"
                                    >
                                        <Upload className="size-3.5" aria-hidden="true" />
                                        {effectiveThumbPreview ? 'Đổi ảnh thumbnail' : 'Tải ảnh thumbnail'}
                                    </Button>
                                    <p className="text-muted-foreground text-[11px]">
                                        Hỗ trợ JPG, PNG, WEBP, GIF tối đa 5MB.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {type === 'QUESTION' && (
                    <div className="border-border bg-muted/20 space-y-3 rounded-xl border p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-foreground text-xs font-bold uppercase">
                                    Danh sách lựa chọn <span className="text-destructive">*</span>
                                </p>
                                <p className="text-muted-foreground text-[11px]">
                                    Tối thiểu 2 lựa chọn và đánh dấu đúng 1 đáp án chính xác.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setOptions((prev) => [
                                        ...prev,
                                        { key: makeKey(), option: '', is_correct: false, explanation: '' },
                                    ])
                                }
                                className="h-8 gap-1 text-xs"
                            >
                                <Plus className="size-3.5" aria-hidden="true" />
                                Thêm đáp án
                            </Button>
                        </div>

                        <div className="space-y-3">
                            {options.map((opt, idx) => (
                                <div
                                    key={opt.key}
                                    className={cn(
                                        'bg-card rounded-xl border p-3 transition-colors',
                                        opt.is_correct ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-border',
                                    )}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setOptions((prev) =>
                                                    prev.map((item) => ({
                                                        ...item,
                                                        is_correct: item.key === opt.key,
                                                    })),
                                                )
                                            }
                                            className={cn(
                                                'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                                                opt.is_correct
                                                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                            {opt.is_correct
                                                ? `Đáp án ${idx + 1} (Đúng)`
                                                : `Đặt đáp án ${idx + 1} là đúng`}
                                        </button>

                                        {options.length > 2 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() =>
                                                    setOptions((prev) => {
                                                        const next = prev.filter((item) => item.key !== opt.key)
                                                        if (!next.some((item) => item.is_correct) && next[0]) {
                                                            next[0] = { ...next[0], is_correct: true }
                                                        }
                                                        return next
                                                    })
                                                }
                                                aria-label={`Xóa lựa chọn ${idx + 1}`}
                                            >
                                                <Trash2 className="text-destructive size-3.5" aria-hidden="true" />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label htmlFor={`opt-text-${opt.key}`} className="text-xs">
                                                Nội dung lựa chọn <span className="text-destructive">*</span>
                                            </Label>
                                            <Input
                                                id={`opt-text-${opt.key}`}
                                                value={opt.option}
                                                onChange={(e) =>
                                                    setOptions((prev) =>
                                                        prev.map((item) =>
                                                            item.key === opt.key
                                                                ? { ...item, option: e.target.value }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                                placeholder={`Nhập lựa chọn ${idx + 1}...`}
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <Label htmlFor={`opt-exp-${opt.key}`} className="text-xs">
                                                Giải thích khi chọn đáp án này
                                            </Label>
                                            <Input
                                                id={`opt-exp-${opt.key}`}
                                                value={opt.explanation}
                                                onChange={(e) =>
                                                    setOptions((prev) =>
                                                        prev.map((item) =>
                                                            item.key === opt.key
                                                                ? { ...item, explanation: e.target.value }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                                placeholder="Tùy chọn: Giải thích vì sao đúng/sai..."
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {type === 'CODING' && (
                    <div className="border-border bg-muted/20 space-y-5 rounded-xl border p-4">
                        {/* Hints */}
                        <div className="space-y-1.5">
                            <Label htmlFor={`coding-hints-${lesson?.id ?? 'new'}`}>Gợi ý bài tập (Hints)</Label>
                            <Input
                                id={`coding-hints-${lesson?.id ?? 'new'}`}
                                value={codingHints}
                                onChange={(e) => setCodingHints(e.target.value)}
                                placeholder="VD: Sử dụng thẻ <h1> và thuộc tính color trong CSS..."
                            />
                        </div>

                        {/* Coding Files */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-foreground flex items-center gap-1.5 text-xs font-bold uppercase">
                                    <FileCode2 className="size-4" aria-hidden="true" />
                                    Tệp code khởi tạo <span className="text-destructive">*</span>
                                </p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setCodingFiles((prev) => [
                                            ...prev,
                                            { key: makeKey(), file_name: 'style.css', code: '', read_only: false },
                                        ])
                                    }
                                    className="h-8 gap-1 text-xs"
                                >
                                    <Plus className="size-3.5" aria-hidden="true" />
                                    Thêm file code
                                </Button>
                            </div>

                            <div className="space-y-3">
                                {codingFiles.map((file, idx) => (
                                    <div
                                        key={file.key}
                                        className="border-border bg-card space-y-2.5 rounded-xl border p-3"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex min-w-[200px] flex-1 items-center gap-2">
                                                <Label htmlFor={`file-name-${file.key}`} className="shrink-0 text-xs">
                                                    Tên file <span className="text-destructive">*</span>
                                                </Label>
                                                <Input
                                                    id={`file-name-${file.key}`}
                                                    value={file.file_name}
                                                    onChange={(e) =>
                                                        setCodingFiles((prev) =>
                                                            prev.map((item) =>
                                                                item.key === file.key
                                                                    ? { ...item, file_name: e.target.value }
                                                                    : item,
                                                            ),
                                                        )
                                                    }
                                                    placeholder="index.html"
                                                    className="h-8 max-w-xs font-mono text-xs"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                                                    <Checkbox
                                                        checked={file.read_only}
                                                        onCheckedChange={(checked) =>
                                                            setCodingFiles((prev) =>
                                                                prev.map((item) =>
                                                                    item.key === file.key
                                                                        ? { ...item, read_only: Boolean(checked) }
                                                                        : item,
                                                                ),
                                                            )
                                                        }
                                                    />
                                                    <span>Chỉ đọc</span>
                                                </label>

                                                {codingFiles.length > 1 && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        onClick={() =>
                                                            setCodingFiles((prev) =>
                                                                prev.filter((item) => item.key !== file.key),
                                                            )
                                                        }
                                                        aria-label={`Xóa file ${idx + 1}`}
                                                    >
                                                        <Trash2
                                                            className="text-destructive size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                )}
                                            </div>
                                        </div>

                                        <Textarea
                                            value={file.code}
                                            onChange={(e) =>
                                                setCodingFiles((prev) =>
                                                    prev.map((item) =>
                                                        item.key === file.key
                                                            ? { ...item, code: e.target.value }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            rows={7}
                                            placeholder="// Nhập mã nguồn khởi tạo..."
                                            className="font-mono text-xs"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Test Cases */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="text-foreground flex items-center gap-1.5 text-xs font-bold uppercase">
                                        <FlaskConical className="size-4" aria-hidden="true" />
                                        Test Cases kiểm tra (Tùy chọn)
                                    </p>
                                    <p className="text-muted-foreground text-[11px]">
                                        Hàm arrow JS chạy trong iframe với helper{' '}
                                        <code className="font-mono">assert.equal</code> /{' '}
                                        <code className="font-mono">assert.notEqual</code>.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setTestCases((prev) => [
                                            ...prev,
                                            {
                                                key: makeKey(),
                                                name: `Kiểm tra điều kiện ${prev.length + 1}`,
                                                assertion: ASSERTION_SNIPPET,
                                            },
                                        ])
                                    }
                                    className="h-8 gap-1 text-xs"
                                >
                                    <Plus className="size-3.5" aria-hidden="true" />
                                    Thêm test case
                                </Button>
                            </div>

                            {testCases.length > 0 && (
                                <div className="space-y-2.5">
                                    {testCases.map((tc, idx) => (
                                        <div
                                            key={tc.key}
                                            className="border-border bg-card space-y-2 rounded-xl border p-3"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <Input
                                                    value={tc.name}
                                                    onChange={(e) =>
                                                        setTestCases((prev) =>
                                                            prev.map((item) =>
                                                                item.key === tc.key
                                                                    ? { ...item, name: e.target.value }
                                                                    : item,
                                                            ),
                                                        )
                                                    }
                                                    placeholder={`Tên test case ${idx + 1}`}
                                                    className="h-8 text-xs"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    onClick={() =>
                                                        setTestCases((prev) =>
                                                            prev.filter((item) => item.key !== tc.key),
                                                        )
                                                    }
                                                    aria-label={`Xóa test case ${idx + 1}`}
                                                >
                                                    <Trash2 className="text-destructive size-3.5" aria-hidden="true" />
                                                </Button>
                                            </div>
                                            <Textarea
                                                value={tc.assertion}
                                                onChange={(e) =>
                                                    setTestCases((prev) =>
                                                        prev.map((item) =>
                                                            item.key === tc.key
                                                                ? { ...item, assertion: e.target.value }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                                rows={3}
                                                placeholder={ASSERTION_SNIPPET}
                                                className="font-mono text-xs"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Nội dung Markdown */}
                <div className="space-y-1.5">
                    <Label>
                        {type === 'DOCUMENT'
                            ? 'Nội dung tài liệu'
                            : type === 'QUESTION'
                              ? 'Nội dung câu hỏi'
                              : type === 'CODING'
                                ? 'Đề bài & Hướng dẫn thực hành'
                                : 'Mô tả / Tài liệu đính kèm video'}{' '}
                        <span className="text-destructive">*</span>
                    </Label>
                    <TiptapMarkdownEditor
                        value={content}
                        onChange={setContent}
                        placeholder="Soạn nội dung bài học bằng Markdown..."
                        imageUploadFolder="lessons"
                        editorClassName="min-h-[220px] max-h-[420px]"
                    />
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-border mt-5 space-y-3 border-t pt-4">
                {formError && (
                    <div
                        role="alert"
                        className="border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                    >
                        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                        <span>{formError}</span>
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onCancel}>
                        Hủy
                    </Button>
                    <Button type="submit" disabled={mutation.isPending} className="gap-2">
                        {mutation.isPending ? (
                            <Spinner className="size-4" />
                        ) : (
                            <Save className="size-4" aria-hidden="true" />
                        )}
                        {mutation.isPending && isSubmittingUploads
                            ? pendingVideoFile
                                ? `Đang tải video (${videoUploadProgress}%)...`
                                : 'Đang tải tệp lên S3...'
                            : mode === 'edit'
                              ? 'Lưu thay đổi bài học'
                              : 'Tạo bài học'}
                    </Button>
                </div>
            </div>
        </form>
    )
}

export default LessonInlineForm
