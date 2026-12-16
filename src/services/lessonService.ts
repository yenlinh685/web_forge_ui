import { ApiResponse } from '~/types/apiResponse.type'
import { ProgressModel } from '~/types/course.type'
import {
    LessonCoddingModel,
    LessonModel,
    LessonQuestionModel,
    UserCodingFileModel,
    VideoModel,
} from '~/types/lesson.type'
import axiosClient from '~/utils/axiosClient'

export interface LessonDetailResponse extends LessonModel {
    next_lesson_id: string | null
    prev_lesson_id: string | null
    video?: VideoModel
    progress?: ProgressModel
    coding?: LessonCoddingModel
    document?: string
    answers?: LessonQuestionModel[]
}

export interface AdminLessonDetailResponse extends LessonModel {
    video?: VideoModel | null
    coding?: LessonCoddingModel | null
    answers?: LessonQuestionModel[] | null
}

export interface VideoLessonDetailPayload {
    video_path?: string
    video_provider: 'YOUTUBE' | 'UPLOAD'
    duration: number
    upload_id?: string | null
    video_upload_id?: string | null
    thumbnail_url?: string | null
}

export interface YoutubeMetadataResponse {
    video_id: string
    title: string
    duration: number | null
    thumbnail_url: string
    source: 'youtube_api' | 'oembed'
    duration_available: boolean
    warning?: string
}

export interface CodingLessonDetailPayload {
    hints?: string | null
    files: {
        file_name: string
        code?: string
        read_only?: boolean
    }[]
    test_cases?: {
        name?: string | null
        assertion: string
    }[]
}

export interface QuestionLessonDetailPayload {
    options: {
        option: string
        is_correct: boolean
        explanation?: string | null
    }[]
}

export type AdminLessonMutationPayload =
    | {
          type: 'VIDEO'
          title: string
          content: string
          detail: VideoLessonDetailPayload
      }
    | {
          type: 'CODING'
          title: string
          content: string
          detail: CodingLessonDetailPayload
      }
    | {
          type: 'QUESTION'
          title: string
          content: string
          detail: QuestionLessonDetailPayload
      }
    | {
          type: 'DOCUMENT'
          title: string
          content: string
      }

export const getLessonDetail = async (lessonId: string): Promise<ApiResponse<LessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/${lessonId}`)

    return data
}

export const getAdminLessonDetail = async (lessonId: string): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.get(`/lessons/admin/${lessonId}`)

    return data
}

export const getYoutubeMetadata = async (url: string): Promise<ApiResponse<YoutubeMetadataResponse>> => {
    const { data } = await axiosClient.get('/lessons/admin/youtube-metadata', {
        params: { url },
    })

    return data
}

export const createLesson = async ({
    courseId,
    chapterId,
    payload,
}: {
    courseId: string
    chapterId: string
    payload: AdminLessonMutationPayload
}): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.post('/lessons', payload, {
        params: {
            course_id: courseId,
            chapter_id: chapterId,
        },
    })

    return data
}

export const updateLesson = async ({
    lessonId,
    payload,
}: {
    lessonId: string
    payload: AdminLessonMutationPayload
}): Promise<ApiResponse<AdminLessonDetailResponse>> => {
    const { data } = await axiosClient.patch(`/lessons/${lessonId}`, payload)

    return data
}

export const deleteLesson = async (lessonId: string): Promise<ApiResponse<{ id: string }>> => {
    const { data } = await axiosClient.delete(`/lessons/${lessonId}`)

    return data
}

export const reorderLessons = async ({
    courseId,
    chapterId,
    orderedIds,
}: {
    courseId: string
    chapterId: string
    orderedIds: string[]
}): Promise<ApiResponse<{ course_id: string; chapter_id: string; ordered_ids: string[] }>> => {
    const { data } = await axiosClient.patch(`/courses/${courseId}/chapters/${chapterId}/lessons/reorder`, {
        ordered_ids: orderedIds,
    })

    return data
}

export const saveUserCode = async ({
    lessonId,
    files,
}: {
    lessonId: string
    files: {
        file_name: string
        code: string
    }[]
}) => {
    const { data } = await axiosClient.patch<ApiResponse<UserCodingFileModel[]>>(`/lessons/${lessonId}/code/save`, {
        files,
    })

    return data
}

export const passLesson = async (lessonId: string) => {
    const { data } = await axiosClient.post(`/lessons/${lessonId}/pass`)

    return data
}

export interface GenerateCodingTestCasesPayload {
    title: string
    content: string
    hints?: string | null
    files: {
        file_name: string
        code: string
        read_only?: boolean
    }[]
    existing_test_cases?: {
        name?: string | null
        assertion?: string | null
    }[]
    mode?: 'replace' | 'append'
    count?: number
}

export interface GeneratedTestCaseItem {
    name: string
    assertion: string
}

interface StreamGenerateCallbacks {
    payload: GenerateCodingTestCasesPayload
    signal?: AbortSignal
    onStart?: (data: { model: string; mode: 'replace' | 'append' }) => void
    onChunk?: (data: { delta: string; total_length: number }) => void
    onTestCase?: (data: { index: number; test_case: GeneratedTestCaseItem }) => void
    onDone?: (data: { model: string; count: number; test_cases: GeneratedTestCaseItem[] }) => void
}

const buildApiEndpoint = (path: string) => {
    const base = (process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/+$/, '')
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    return `${base}${normalizedPath}`
}

const parseErrorResponseMessage = async (response: Response): Promise<string> => {
    try {
        const data = (await response.json()) as {
            message?: string
            error?: string | Array<{ field?: string; message?: string }>
        }

        if (response.status === 422 && Array.isArray(data.error)) {
            return data.error
                .map((item) => item.message || item.field)
                .filter(Boolean)
                .join('\n')
        }

        if (typeof data.message === 'string' && data.message.trim()) {
            return data.message
        }

        if (typeof data.error === 'string' && data.error.trim()) {
            return data.error
        }
    } catch {
        // ignore json parse failure
    }

    return `Không thể sinh test case AI (HTTP ${response.status}).`
}

export const streamGenerateCodingTestCases = async ({
    payload,
    signal,
    onStart,
    onChunk,
    onTestCase,
    onDone,
}: StreamGenerateCallbacks): Promise<void> => {
    const url = buildApiEndpoint('/lessons/admin/generate-test-cases')

    const performRequest = () =>
        fetch(url, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'text/event-stream',
            },
            body: JSON.stringify(payload),
            signal,
        })

    let response = await performRequest()

    if (response.status === 401 && response.headers.get('x-refresh-token-required') === 'true') {
        await axiosClient.get('/auth/refresh')
        response = await performRequest()
    }

    if (!response.ok) {
        const message = await parseErrorResponseMessage(response)
        throw new Error(message)
    }

    if (!response.body) {
        throw new Error('Trình duyệt không nhận được luồng streaming từ server.')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    const dispatchFrame = (frame: string) => {
        let eventName = 'message'
        const dataLines: string[] = []

        for (const line of frame.split(/\r?\n/)) {
            if (line.startsWith('event:')) {
                eventName = line.slice(6).trim()
            } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trimStart())
            }
        }

        if (dataLines.length === 0) return

        const rawJson = dataLines.join('\n').trim()
        if (!rawJson) return

        const parsed = JSON.parse(rawJson) as Record<string, unknown>

        if (eventName === 'start') {
            onStart?.(parsed as { model: string; mode: 'replace' | 'append' })
        } else if (eventName === 'chunk') {
            onChunk?.(parsed as { delta: string; total_length: number })
        } else if (eventName === 'test_case') {
            onTestCase?.(parsed as { index: number; test_case: GeneratedTestCaseItem })
        } else if (eventName === 'done') {
            onDone?.(parsed as { model: string; count: number; test_cases: GeneratedTestCaseItem[] })
        } else if (eventName === 'error') {
            const msg = typeof parsed.message === 'string' ? parsed.message : 'Lỗi khi sinh test case từ AI.'
            throw new Error(msg)
        }
    }

    while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const frames = buffer.split(/\r?\n\r?\n/)
        buffer = frames.pop() ?? ''

        for (const frame of frames) {
            if (frame.trim()) {
                dispatchFrame(frame)
            }
        }
    }

    if (buffer.trim()) {
        dispatchFrame(buffer)
    }
}
