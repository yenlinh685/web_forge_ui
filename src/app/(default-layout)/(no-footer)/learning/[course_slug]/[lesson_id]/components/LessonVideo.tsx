'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import ReactPlayer from 'react-player'
import Image from 'next/image'
import { StickyNote } from 'lucide-react'

import Markdown from '~/components/markdown/Markdown'
import { Button } from '~/components/ui/button'
import { formatTimestamp } from '~/helper/formatDuration'
import usePassLesson from '~/hooks/usePassLession'
import { LessonDetailResponse } from '~/services/lessonService'
import { ApiResponse } from '~/types/apiResponse.type'

const WATCHED_THRESHOLD = 0.75
const SEEK_TOLERANCE_SECONDS = 2

export interface LessonVideoController {
    getCurrentTime: () => number
    seekTo: (seconds: number) => void
    pause: () => void
}

interface LessonVideoProps {
    lesson: NoInfer<ApiResponse<LessonDetailResponse, never>>
    videoControllerRef?: React.MutableRefObject<LessonVideoController | null>
    onTimeChange?: (seconds: number) => void
    onCreateNoteAtCurrentTime?: (seconds: number) => void
}

const LessonVideo: React.FC<LessonVideoProps> = ({
    lesson,
    videoControllerRef,
    onTimeChange,
    onCreateNoteAtCurrentTime,
}) => {
    const thumbnailUrl = lesson.data.video?.thumbnail_url?.trim() || ''

    const [hasStarted, setHasStarted] = useState(false)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentSecond, setCurrentSecond] = useState(0)
    const [isThumbnailLoaded, setIsThumbnailLoaded] = useState(!thumbnailUrl)
    const [hasThumbnailError, setHasThumbnailError] = useState(false)

    const { passLesson } = usePassLesson(lesson.data)

    const playerRef = useRef<ReactPlayer>(null)
    const isPlayerReadyRef = useRef(false)
    const pendingSeekRef = useRef<number | null>(null)
    const durationRef = useRef(lesson.data.video?.duration ?? 0)
    const lastTimeRef = useRef(0)
    const lastEmittedSecondRef = useRef(0)
    const watchedSecondsRef = useRef(0)

    const emitCurrentSecond = useCallback(
        (seconds: number) => {
            const rounded = Math.max(0, Math.floor(seconds))
            if (rounded !== lastEmittedSecondRef.current) {
                lastEmittedSecondRef.current = rounded
                setCurrentSecond(rounded)
                onTimeChange?.(rounded)
            }
        },
        [onTimeChange],
    )

    const seekToSeconds = useCallback(
        (seconds: number) => {
            const safeSeconds = Math.max(0, Math.floor(seconds))
            const target =
                durationRef.current > 0 ? Math.min(safeSeconds, Math.floor(durationRef.current)) : safeSeconds

            lastTimeRef.current = target
            emitCurrentSecond(target)

            setHasStarted(true)
            setIsPlaying(true)

            if (isPlayerReadyRef.current && playerRef.current) {
                playerRef.current.seekTo(target, 'seconds')
            } else {
                pendingSeekRef.current = target
            }

            window.scrollTo({ top: 0, behavior: 'smooth' })
        },
        [emitCurrentSecond],
    )

    const getCurrentTime = useCallback(() => {
        const liveTime = playerRef.current?.getCurrentTime()
        if (typeof liveTime === 'number' && Number.isFinite(liveTime)) {
            return Math.max(0, Math.floor(liveTime))
        }
        return Math.max(0, Math.floor(lastTimeRef.current))
    }, [])

    const pauseVideo = useCallback(() => {
        setIsPlaying(false)
    }, [])

    useEffect(() => {
        if (!videoControllerRef) return

        videoControllerRef.current = {
            getCurrentTime,
            seekTo: seekToSeconds,
            pause: pauseVideo,
        }

        return () => {
            videoControllerRef.current = null
        }
    }, [getCurrentTime, pauseVideo, seekToSeconds, videoControllerRef])

    /**
     * Chỉ tính thời gian video thực sự được phát vào tiến độ (không cộng thời gian tua).
     * Bài học được đánh dấu hoàn thành khi người dùng đã xem ít nhất 75% thời lượng video.
     */
    const handleProgress = useCallback(
        (state: { playedSeconds: number }) => {
            const currentTime = state.playedSeconds
            const delta = currentTime - lastTimeRef.current

            if (delta > 0 && delta <= SEEK_TOLERANCE_SECONDS) {
                watchedSecondsRef.current += delta
            }

            lastTimeRef.current = currentTime
            emitCurrentSecond(currentTime)

            if (durationRef.current > 0 && watchedSecondsRef.current >= durationRef.current * WATCHED_THRESHOLD) {
                passLesson()
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [emitCurrentSecond],
    )

    const handlePlayerReady = useCallback(() => {
        isPlayerReadyRef.current = true
        if (pendingSeekRef.current !== null && playerRef.current) {
            const target = pendingSeekRef.current
            pendingSeekRef.current = null
            playerRef.current.seekTo(target, 'seconds')
        }
    }, [])

    const handleCreateNoteClick = () => {
        const now = getCurrentTime()
        pauseVideo()
        emitCurrentSecond(now)
        onCreateNoteAtCurrentTime?.(now)
    }

    const hasValidThumbnail = Boolean(thumbnailUrl) && !hasThumbnailError
    const showThumbnail = !hasStarted && hasValidThumbnail
    const shouldMountPlayer = isThumbnailLoaded || !hasValidThumbnail || hasStarted

    return (
        <div className="mx-auto gap-x-8 pb-4">
            <div className="max-w-full min-w-0">
                <div className="3xl:px-60 relative w-full overflow-hidden bg-black px-0 xl:px-20">
                    <div className="mx-auto aspect-video w-full max-w-7xl">
                        {shouldMountPlayer && (
                            <ReactPlayer
                                ref={playerRef}
                                url={lesson.data.video?.video_url || ''}
                                width="100%"
                                height="100%"
                                controls
                                playing={isPlaying}
                                playsinline
                                onReady={handlePlayerReady}
                                onPlay={() => {
                                    setHasStarted(true)
                                    setIsPlaying(true)
                                }}
                                onPause={() => setIsPlaying(false)}
                                onProgress={handleProgress}
                                progressInterval={500}
                                onDuration={(duration) => {
                                    durationRef.current = duration
                                }}
                                config={{
                                    youtube: {
                                        playerVars: {
                                            enablejsapi: 1,
                                            rel: 0,
                                            origin: process.env.NEXT_PUBLIC_SITE_URL,
                                            cc_load_policy: 0,
                                        },
                                    },
                                }}
                            />
                        )}
                    </div>

                    {hasValidThumbnail && (
                        <button
                            type="button"
                            className={`group absolute inset-0 z-10 cursor-pointer bg-black transition-opacity duration-300 ${
                                showThumbnail ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                            }`}
                            onClick={() => {
                                setHasStarted(true)
                                setIsPlaying(true)
                            }}
                            aria-label="Phát video"
                            tabIndex={showThumbnail ? 0 : -1}
                        >
                            <Image
                                src={thumbnailUrl}
                                alt={lesson?.data.title || 'Video thumbnail'}
                                fill
                                className="object-cover"
                                sizes="(max-width: 1024px) 100vw, 66vw"
                                priority
                                onLoad={() => setIsThumbnailLoaded(true)}
                                onError={() => {
                                    setHasThumbnailError(true)
                                    setIsThumbnailLoaded(true)
                                }}
                            />

                            <div className="absolute inset-0 flex items-center justify-center bg-linear-to-t from-black/40 to-transparent">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/40 shadow-lg transition-transform duration-200 group-hover:scale-110">
                                    <svg className="ml-1 h-9 w-9 text-white" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                </div>
                            </div>
                        </button>
                    )}
                </div>

                <div className="3xl:px-60 mx-auto mt-6 max-w-7xl px-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <h1 className="line-clamp-2 flex-1 text-3xl leading-10 font-bold">{lesson?.data.title}</h1>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="shrink-0 gap-1.5"
                            onClick={handleCreateNoteClick}
                        >
                            <StickyNote className="size-4" />
                            <span>Tạo ghi chú tại {formatTimestamp(currentSecond)}</span>
                        </Button>
                    </div>

                    <div className="border-border mt-4 rounded-2xl border bg-white p-6 py-4 shadow-xs">
                        <Markdown>{lesson.data.content}</Markdown>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default LessonVideo
