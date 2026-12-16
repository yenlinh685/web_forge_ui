'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { AxiosError } from 'axios'
import { Menu, MessageSquare, X } from 'lucide-react'
import { toast } from 'sonner'

import LessonCommentsSheet from './components/comments/LessonCommentsSheet'
import LessonCoding from './components/LessonCoding'
import LessonDocument from './components/LessonDocument'
import LessonQuiz from './components/LessonQuiz'
import LessonVideo, { LessonVideoController } from './components/LessonVideo'
import LessonNotesSidebar, { CreateNoteRequest } from './components/notes/LessonNotesSidebar'
import RightSidebarTrigger from './components/RightSidebarTrigger'
import { useQuery } from '@tanstack/react-query'
import CourseAccordion from '~/components/course-accordion/CourseAccordion'
import { Button } from '~/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '~/components/ui/drawer'
import { Sidebar, SidebarProvider } from '~/components/ui/sidebar'
import { Skeleton } from '~/components/ui/skeleton'
import { getErrMessageFromAPI } from '~/helper/handleApiError'
import { useLessonCommentSocket } from '~/hooks/useLessonCommentSocket'
import { queryKeys } from '~/lib/queryKey'
import * as courseServices from '~/services/courseServices'
import * as lessonServices from '~/services/lessonService'

const LessonPage = () => {
    const router = useRouter()

    const { lesson_id, course_slug } = useParams()
    const searchParams = useSearchParams()
    const lessonId = lesson_id as string
    const courseSlug = course_slug as string

    const videoControllerRef = useRef<LessonVideoController | null>(null)
    const [currentVideoSecond, setCurrentVideoSecond] = useState(0)
    const [createNoteRequest, setCreateNoteRequest] = useState<CreateNoteRequest | null>(null)
    const [isCommentsOpen, setIsCommentsOpen] = useState(false)
    const [isCurriculumOpen, setIsCurriculumOpen] = useState(false)

    const { flashingIds, unreadCount, triggerFlash } = useLessonCommentSocket({
        lessonId,
        isCommentsOpen,
    })

    const {
        data: lesson,
        isFetching,
        isFetched,
        error,
    } = useQuery({
        queryKey: queryKeys.lessons.detail(lessonId),
        queryFn: () => lessonServices.getLessonDetail(lessonId),
        enabled: !!lessonId,
    })

    const { data: course, isLoading: isCourseLoading } = useQuery({
        queryKey: queryKeys.courses.detail(courseSlug),
        queryFn: () => courseServices.getCourseBySlug(courseSlug),
        enabled: !!courseSlug,
    })

    const curriculumProgress = useMemo(() => {
        const chapters = course?.data.chapters ?? []
        let total = 0
        let completed = 0
        chapters.forEach((chapter) => {
            chapter.lessons.forEach((item) => {
                total++
                if (item.progress?.status === 'COMPLETED') {
                    completed++
                }
            })
        })
        return { total, completed, chaptersCount: chapters.length }
    }, [course])

    useEffect(() => {
        setCurrentVideoSecond(0)
        setCreateNoteRequest(null)
        setIsCommentsOpen(searchParams.get('openComments') === '1')
    }, [lessonId, searchParams])

    useEffect(() => {
        if (!isFetching && isFetched && error) {
            toast.error(getErrMessageFromAPI(error), { id: 'lesson-detail-error' })

            const status = error instanceof AxiosError ? error.response?.status : undefined

            if (status === 404) {
                router.replace(`/learning/${course_slug}`)
            } else {
                router.replace(`/courses/${course_slug}`)
            }
        }
    }, [course_slug, error, isFetched, isFetching, router])

    const handleCreateNoteAtCurrentTime = useCallback((seconds: number) => {
        setCurrentVideoSecond(seconds)
        setCreateNoteRequest({
            id: Date.now(),
            lessonTime: seconds,
        })
    }, [])

    const handleCreateRequestHandled = useCallback(() => {
        setCreateNoteRequest(null)
    }, [])

    const handleSeekToVideo = useCallback((seconds: number) => {
        videoControllerRef.current?.seekTo(seconds)
    }, [])

    const handlePauseVideo = useCallback(() => {
        videoControllerRef.current?.pause()
    }, [])

    const handleGetCurrentVideoTime = useCallback(() => {
        return videoControllerRef.current?.getCurrentTime() ?? currentVideoSecond
    }, [currentVideoSecond])

    if (isFetching && !lesson) {
        return (
            <div className="mx-auto grid max-w-400 grid-cols-1 gap-x-8 p-6 px-0 md:px-6 lg:grid-cols-12">
                <div className="col-span-1 lg:col-span-8">
                    <Skeleton className="h-10 w-2/3 rounded-lg" />
                    <Skeleton className="mt-4 aspect-video w-full rounded-2xl" />
                </div>
                <div className="hidden lg:col-span-4 lg:block">
                    <Skeleton className="h-6 w-1/3 rounded-md" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                </div>
            </div>
        )
    }

    if (error) {
        return null
    }

    const handleNextLesson = () => {
        if (!lesson) {
            return
        }

        if (lesson.data.next_lesson_id) {
            router.push(`/learning/${course_slug}/${lesson.data.next_lesson_id}`)
        }
    }

    const handlePrevLesson = () => {
        if (!lesson) {
            return
        }

        if (lesson.data.prev_lesson_id) {
            router.push(`/learning/${course_slug}/${lesson.data.prev_lesson_id}`)
        }
    }

    const isVideoLesson = lesson?.data.type === 'VIDEO'

    return (
        <SidebarProvider
            className="min-h-0!"
            style={
                {
                    '--sidebar-width': '25rem',
                    '--sidebar-width-mobile': '100vw',
                } as React.CSSProperties
            }
        >
            <RightSidebarTrigger />

            <div className="min-w-0 flex-1 pb-(--footer-height)">
                {(() => {
                    switch (lesson?.data.type) {
                        case 'VIDEO':
                            return (
                                <LessonVideo
                                    key={lesson.data.id}
                                    lesson={lesson}
                                    videoControllerRef={videoControllerRef}
                                    onTimeChange={setCurrentVideoSecond}
                                    onCreateNoteAtCurrentTime={handleCreateNoteAtCurrentTime}
                                />
                            )
                        case 'CODING':
                            return <LessonCoding key={lesson.data.id} lesson={lesson} />
                        case 'DOCUMENT':
                            return <LessonDocument key={lesson.data.id} lesson={lesson} />
                        case 'QUESTION':
                            return <LessonQuiz key={lesson.data.id} lesson={lesson} />
                        default:
                            return null
                    }
                })()}
            </div>

            <Sidebar
                className="overflow-hidden pt-(--header-height) pb-(--footer-height)"
                side="right"
                collapsible="offcanvas"
                variant="sidebar"
            >
                {lesson && (
                    <LessonNotesSidebar
                        lessonId={lesson.data.id}
                        isVideoLesson={isVideoLesson}
                        currentVideoSecond={currentVideoSecond}
                        createRequest={createNoteRequest}
                        onCreateRequestHandled={handleCreateRequestHandled}
                        onSeekTo={handleSeekToVideo}
                        onPauseVideo={handlePauseVideo}
                        onGetCurrentVideoTime={handleGetCurrentVideoTime}
                    />
                )}
            </Sidebar>

            <footer className="rounded-0 border-border fixed right-0 bottom-0 left-0 z-50 flex h-(--footer-height) items-center justify-center gap-4 border-t bg-white">
                <Button
                    variant="outline"
                    size="lg"
                    className="rounded-0"
                    disabled={!lesson?.data.prev_lesson_id}
                    onClick={handlePrevLesson}
                >
                    Bài học trước đó
                </Button>

                <Button
                    variant="default"
                    size="lg"
                    className="rounded-0"
                    disabled={
                        !lesson?.data.next_lesson_id ||
                        !lesson?.data.progress ||
                        lesson?.data.progress.status !== 'COMPLETED'
                    }
                    title={
                        !lesson?.data.next_lesson_id
                            ? 'Đây là bài học cuối cùng'
                            : lesson?.data.progress?.status !== 'COMPLETED'
                              ? 'Hoàn thành bài học hiện tại để mở khóa bài tiếp theo'
                              : undefined
                    }
                    onClick={handleNextLesson}
                >
                    Bài học tiếp theo
                </Button>

                <Drawer direction="right" open={isCurriculumOpen} onOpenChange={setIsCurriculumOpen}>
                    <DrawerTrigger asChild>
                        <Button
                            className="absolute top-1/2 right-4 -translate-y-1/2 active:translate-y-[calc(-50%+3px)]!"
                            size={'icon'}
                            variant={'secondary'}
                            aria-label="Mở danh sách bài học"
                        >
                            <Menu />
                        </Button>
                    </DrawerTrigger>
                    <DrawerContent className="flex h-full w-full flex-col sm:max-w-md!">
                        <DrawerHeader className="border-border shrink-0 border-b text-left">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <DrawerTitle className="line-clamp-2 text-base font-bold">
                                        {course?.data.title || 'Nội dung khóa học'}
                                    </DrawerTitle>
                                    {course && (
                                        <p className="text-muted-foreground mt-1 text-xs">
                                            Hoàn thành {curriculumProgress.completed}/{curriculumProgress.total} bài học
                                            {' • '}
                                            {curriculumProgress.chaptersCount} chương
                                        </p>
                                    )}
                                </div>
                                <DrawerClose asChild>
                                    <Button variant="ghost" size="icon-sm" aria-label="Đóng danh sách bài học">
                                        <X className="size-4" />
                                    </Button>
                                </DrawerClose>
                            </div>
                        </DrawerHeader>

                        <div className="flex-1 overflow-y-auto px-4 py-4">
                            {isCourseLoading && !course ? (
                                <div className="space-y-3">
                                    <Skeleton className="h-16 w-full rounded-md" />
                                    <Skeleton className="h-16 w-full rounded-md" />
                                    <Skeleton className="h-16 w-full rounded-md" />
                                </div>
                            ) : (
                                <CourseAccordion
                                    course={course}
                                    activeLessonId={lessonId}
                                    compact
                                    onSelectLesson={(selectedLesson) => {
                                        setIsCurriculumOpen(false)
                                        if (selectedLesson.id !== lessonId) {
                                            router.push(`/learning/${courseSlug}/${selectedLesson.id}`)
                                        }
                                    }}
                                />
                            )}
                        </div>
                    </DrawerContent>
                </Drawer>
            </footer>

            {lesson && (
                <>
                    <Button
                        type="button"
                        variant="default"
                        onClick={() => setIsCommentsOpen(true)}
                        className="fixed right-5 bottom-[calc(var(--footer-height)+16px)] z-40 h-11 gap-2 rounded-full px-4 shadow-lg"
                        aria-label="Mở bình luận"
                    >
                        <MessageSquare className="size-4" />
                        <span>Hỏi đáp</span>
                        {unreadCount > 0 && (
                            <span className="bg-destructive text-destructive-foreground flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </Button>

                    <LessonCommentsSheet
                        lessonId={lesson.data.id}
                        open={isCommentsOpen}
                        onOpenChange={setIsCommentsOpen}
                        flashingIds={flashingIds}
                        onTriggerFlash={triggerFlash}
                    />
                </>
            )}
        </SidebarProvider>
    )
}

export default LessonPage
