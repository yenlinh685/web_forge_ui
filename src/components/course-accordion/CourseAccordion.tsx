'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, CirclePlay, Code, FileQuestionMark, FileText, Lock } from 'lucide-react'
import { toast } from 'sonner'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '~/components/ui/accordion'
import formatDuration from '~/helper/formatDuration'
import { cn } from '~/lib/utils'
import { CourseDetailResponse } from '~/services/courseServices'
import { ApiResponse } from '~/types/apiResponse.type'

export type CourseAccordionLesson = CourseDetailResponse['chapters'][number]['lessons'][number]

interface CourseAccordionProps {
    course: NoInfer<ApiResponse<CourseDetailResponse, never>> | undefined
    activeLessonId?: string
    onSelectLesson?: (lesson: CourseAccordionLesson) => void
    compact?: boolean
}

const findDefaultChapterId = (
    course: ApiResponse<CourseDetailResponse, never> | undefined,
    activeLessonId?: string,
): string => {
    const chapters = course?.data.chapters ?? []
    if (chapters.length === 0) return ''

    if (activeLessonId) {
        const activeChapter = chapters.find((chapter) => chapter.lessons.some((lesson) => lesson.id === activeLessonId))
        if (activeChapter) return activeChapter.id
    }

    let lastLesson = chapters[0]?.lessons[0] ?? null

    for (let i = 0; i < chapters.length; i++) {
        const chapter = chapters[i]
        let isContinue = true

        for (let j = 0; j < chapter.lessons.length; j++) {
            const lesson = chapter.lessons[j]
            lastLesson = lesson

            if (lesson.progress === null) {
                isContinue = false
                break
            }
        }

        if (!isContinue) {
            break
        }
    }

    return lastLesson?.chapter_id || chapters[0]?.id || ''
}

const renderLessonIcon = (type: CourseAccordionLesson['type']) => {
    switch (type) {
        case 'VIDEO':
            return <CirclePlay size={15} className="shrink-0" />
        case 'CODING':
            return <Code size={15} className="shrink-0" />
        case 'QUESTION':
            return <FileQuestionMark size={15} className="shrink-0" />
        case 'DOCUMENT':
            return <FileText size={15} className="shrink-0" />
    }
}

const CourseAccordion: React.FC<CourseAccordionProps> = ({
    course,
    activeLessonId,
    onSelectLesson,
    compact = false,
}) => {
    const defaultExpandChapter = useMemo(() => findDefaultChapterId(course, activeLessonId), [course, activeLessonId])

    const [expandedChapters, setExpandedChapters] = useState<string[]>([])

    useEffect(() => {
        if (!defaultExpandChapter) return
        setExpandedChapters((prev) => (prev.includes(defaultExpandChapter) ? prev : [...prev, defaultExpandChapter]))
    }, [defaultExpandChapter])

    if (!course?.data.chapters?.length) {
        return null
    }

    return (
        <Accordion type="multiple" value={expandedChapters} onValueChange={setExpandedChapters}>
            <div className={cn(compact ? 'space-y-2.5' : 'mt-6 space-y-3.5')}>
                {course.data.chapters.map((chapter, index) => {
                    const isHighlightedChapter = chapter.id === defaultExpandChapter
                    const completedCount = chapter.lessons.filter((l) => l.progress?.status === 'COMPLETED').length
                    const isChapterDone = chapter.lessons.length > 0 && completedCount === chapter.lessons.length

                    return (
                        <AccordionItem
                            value={chapter.id}
                            key={chapter.id}
                            className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs last:border-b"
                        >
                            <AccordionTrigger
                                className={cn(
                                    'flex items-center transition-colors hover:bg-slate-50/70 hover:no-underline',
                                    compact ? 'px-3.5 py-3' : 'px-4 py-3.5',
                                )}
                            >
                                <div className="flex min-w-0 items-center gap-3 text-left">
                                    <span
                                        className={cn(
                                            'flex shrink-0 items-center justify-center rounded-lg font-semibold transition-colors',
                                            compact ? 'size-7 text-xs' : 'size-8 text-sm',
                                            isHighlightedChapter
                                                ? 'bg-chart-5/12 text-chart-5 ring-chart-5/25 ring-1'
                                                : isChapterDone
                                                  ? 'bg-emerald-500/10 text-emerald-700'
                                                  : 'bg-slate-100 text-slate-600',
                                        )}
                                    >
                                        {index + 1}
                                    </span>

                                    <div className="min-w-0 space-y-0.5">
                                        <p
                                            className={cn(
                                                'font-semibold tracking-tight text-slate-900',
                                                compact ? 'text-[13.5px] leading-snug' : 'text-[15px] leading-snug',
                                            )}
                                        >
                                            Chương {index + 1}: {chapter.title}
                                        </p>

                                        <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs">
                                            {course.data.is_joined ? (
                                                <span>
                                                    {completedCount}/{chapter.lessons.length} bài học
                                                </span>
                                            ) : (
                                                <span>{chapter.lessons.length} bài học</span>
                                            )}
                                            <span aria-hidden="true">·</span>
                                            <span>{formatDuration(chapter.duration || 0)}</span>
                                        </p>
                                    </div>
                                </div>
                            </AccordionTrigger>

                            <AccordionContent
                                className={cn(
                                    'border-t border-slate-100 bg-slate-50/40',
                                    compact ? 'px-2 py-2' : 'px-3 py-2.5',
                                )}
                            >
                                <div className="space-y-1">
                                    {chapter.lessons.map((lesson, lessonIndex) => {
                                        const isActive = Boolean(activeLessonId && lesson.id === activeLessonId)
                                        const isLocked = !lesson.progress
                                        const isCompleted = lesson.progress?.status === 'COMPLETED'
                                        const isInProgress = lesson.progress?.status === 'IN_PROGRESS'

                                        const handleItemClick = () => {
                                            if (!onSelectLesson) return

                                            if (isLocked) {
                                                toast.info('Hoàn thành các bài học trước đó để mở khóa bài học này.')
                                                return
                                            }

                                            onSelectLesson(lesson)
                                        }

                                        return (
                                            <div
                                                key={lesson.id}
                                                role={onSelectLesson ? 'button' : undefined}
                                                tabIndex={onSelectLesson ? 0 : undefined}
                                                onClick={handleItemClick}
                                                onKeyDown={
                                                    onSelectLesson
                                                        ? (e) => {
                                                              if (e.key === 'Enter' || e.key === ' ') {
                                                                  e.preventDefault()
                                                                  handleItemClick()
                                                              }
                                                          }
                                                        : undefined
                                                }
                                                className={cn(
                                                    'flex items-center justify-between gap-2.5 rounded-lg px-2.5 transition-all',
                                                    compact ? 'py-2' : 'py-2.5',
                                                    onSelectLesson
                                                        ? isLocked
                                                            ? 'cursor-not-allowed opacity-60'
                                                            : 'cursor-pointer hover:bg-white hover:shadow-2xs'
                                                        : 'cursor-default hover:bg-white/80',
                                                    isInProgress && !isActive && 'text-slate-900',
                                                    isActive &&
                                                        'bg-chart-5/10 text-chart-5 ring-chart-5/20 hover:bg-chart-5/12 font-semibold ring-1',
                                                )}
                                            >
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <span
                                                        className={cn(
                                                            'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors',
                                                            isActive
                                                                ? 'bg-chart-5/15 text-chart-5'
                                                                : isCompleted
                                                                  ? 'bg-emerald-500/10 text-emerald-600'
                                                                  : isLocked
                                                                    ? 'bg-slate-100 text-slate-400'
                                                                    : 'bg-slate-100 text-slate-600',
                                                        )}
                                                    >
                                                        {renderLessonIcon(lesson.type)}
                                                    </span>

                                                    <p
                                                        className={cn(
                                                            'line-clamp-2 text-[13.5px] leading-snug',
                                                            isActive
                                                                ? 'text-chart-5 font-semibold'
                                                                : isLocked
                                                                  ? 'text-slate-500'
                                                                  : 'text-slate-700',
                                                            isInProgress && !isActive && 'font-medium text-slate-900',
                                                        )}
                                                    >
                                                        {lessonIndex + 1}. {lesson.title}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    {lesson.video?.duration ? (
                                                        <span className="mb-0! text-[11px] font-medium text-slate-400 tabular-nums">
                                                            {(() => {
                                                                const mins = Math.floor(lesson.video.duration / 60)
                                                                const secs = lesson.video.duration % 60
                                                                return `${String(mins).padStart(2, '0')}:${String(
                                                                    secs,
                                                                ).padStart(2, '0')}`
                                                            })()}
                                                        </span>
                                                    ) : null}

                                                    {isCompleted ? (
                                                        <CheckCircle2
                                                            size={15}
                                                            className="text-emerald-600"
                                                            aria-label="Đã hoàn thành"
                                                        />
                                                    ) : isLocked ? (
                                                        <Lock
                                                            size={13}
                                                            className="text-slate-400"
                                                            aria-label="Chưa mở khóa"
                                                        />
                                                    ) : null}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    )
                })}
            </div>
        </Accordion>
    )
}

export default CourseAccordion
