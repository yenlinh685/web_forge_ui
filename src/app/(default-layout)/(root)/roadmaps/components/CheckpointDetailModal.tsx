'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    CheckCircle2,
    Clock,
    ExternalLink,
    GraduationCap,
    PlayCircle,
    Target,
    Users,
} from 'lucide-react'

import { CHECKPOINT_NODE_TYPE_META, CHECKPOINT_PROGRESS_META, COURSE_LEVEL_META } from '../constants'
import Markdown from '~/components/markdown/Markdown'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Separator } from '~/components/ui/separator'
import { cn } from '~/lib/utils'
import { RoadmapCheckpointModel } from '~/types/roadmap.type'

interface CheckpointDetailModalProps {
    checkpoint: RoadmapCheckpointModel | null
    checkpointIndex: number
    totalCheckpoints: number
    open: boolean
    onOpenChange: (open: boolean) => void
    onNavigatePrev: () => void
    onNavigateNext: () => void
    isAuthenticated: boolean
}

const CourseThumbnail: React.FC<{ src?: string | null; alt: string }> = ({ src, alt }) => {
    const [hasError, setHasError] = React.useState(false)

    React.useEffect(() => {
        setHasError(false)
    }, [src])

    if (!src || hasError) {
        return (
            <div className="flex size-full items-center justify-center">
                <BookOpen className="text-muted-foreground size-6" aria-hidden="true" />
            </div>
        )
    }

    return <Image src={src} alt={alt} fill unoptimized onError={() => setHasError(true)} className="object-cover" />
}

const CheckpointDetailModal: React.FC<CheckpointDetailModalProps> = ({
    checkpoint,
    checkpointIndex,
    totalCheckpoints,
    open,
    onOpenChange,
    onNavigatePrev,
    onNavigateNext,
    isAuthenticated,
}) => {
    if (!checkpoint) {
        return null
    }

    const levelMeta = COURSE_LEVEL_META[checkpoint.level]
    const nodeTypeMeta = CHECKPOINT_NODE_TYPE_META[checkpoint.node_type]
    const progressMeta = CHECKPOINT_PROGRESS_META[checkpoint.progress_status]
    const NodeIcon = nodeTypeMeta.icon

    const skills = checkpoint.resources?.skills ?? []
    const deliverables = checkpoint.resources?.deliverables ?? []
    const externalLinks = checkpoint.resources?.external_links ?? []

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl lg:max-w-3xl">
                <DialogHeader className="border-border bg-card shrink-0 border-b px-6 py-5 pr-12">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-chart-5/10 text-chart-5 border-chart-5/20 rounded-md border px-2 py-0.5 font-mono text-xs font-semibold">
                            Bước {checkpointIndex + 1}/{totalCheckpoints}
                        </span>
                        {checkpoint.phase_label && (
                            <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                                {checkpoint.phase_label}
                            </span>
                        )}
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
                                nodeTypeMeta.badgeClass,
                            )}
                        >
                            <NodeIcon className="size-3" aria-hidden="true" />
                            {nodeTypeMeta.label}
                        </span>
                    </div>

                    <DialogTitle className="mt-2 text-xl leading-7 font-bold">{checkpoint.title}</DialogTitle>
                    {checkpoint.summary && (
                        <DialogDescription className="text-muted-foreground text-sm leading-6">
                            {checkpoint.summary}
                        </DialogDescription>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                            className={cn(
                                'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium',
                                levelMeta.className,
                            )}
                        >
                            {levelMeta.label}
                        </span>
                        <span
                            className={cn(
                                'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium',
                                progressMeta.badgeClass,
                            )}
                        >
                            {progressMeta.label}
                        </span>
                        {checkpoint.estimated_hours ? (
                            <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                                <Clock className="size-3.5" aria-hidden="true" />~{checkpoint.estimated_hours} giờ học
                            </span>
                        ) : null}
                        {checkpoint.is_optional && (
                            <span className="border-border text-muted-foreground rounded-md border border-dashed px-2 py-0.5 text-xs">
                                Checkpoint tùy chọn
                            </span>
                        )}
                    </div>
                </DialogHeader>

                <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                    {/* Single source of truth progress summary */}
                    {checkpoint.courses.length > 0 && (
                        <div className="bg-muted/40 border-border rounded-xl border p-4">
                            <div className="flex items-center justify-between text-xs font-medium">
                                <span className="text-foreground flex items-center gap-1.5">
                                    <CheckCircle2 className="text-chart-5 size-4" aria-hidden="true" />
                                    Tiến độ từ khóa học liên kết
                                </span>
                                <span className="font-mono font-semibold">{checkpoint.progress_percent}%</span>
                            </div>
                            <div className="bg-muted mt-2 h-2 w-full overflow-hidden rounded-full">
                                <div
                                    className="from-chart-5 to-chart-3 h-full rounded-full bg-linear-to-r transition-all duration-300"
                                    style={{ width: `${checkpoint.progress_percent}%` }}
                                />
                            </div>
                            {!isAuthenticated && (
                                <p className="text-muted-foreground mt-2 text-xs">
                                    Đăng nhập và học các bài học trong khóa học bên dưới để tiến độ tự động cập nhật.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Linked Courses */}
                    <section className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-foreground flex items-center gap-2 text-sm font-bold tracking-tight">
                                <GraduationCap className="text-chart-5 size-4" aria-hidden="true" />
                                Khóa học liên kết ({checkpoint.courses.length})
                            </h4>
                        </div>

                        {checkpoint.courses.length === 0 ? (
                            <div className="bg-muted/30 border-border rounded-xl border border-dashed p-4 text-center">
                                <p className="text-muted-foreground text-sm">
                                    Checkpoint này hiện chưa liên kết khóa học cụ thể. Bạn có thể tham khảo hướng dẫn và
                                    tài liệu bên dưới.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {checkpoint.courses.map((course) => {
                                    const courseLevel = COURSE_LEVEL_META[course.level]
                                    const targetHref =
                                        isAuthenticated && course.is_joined
                                            ? (`/learning/${course.slug}` as const)
                                            : (`/courses/${course.slug}` as const)

                                    return (
                                        <div
                                            key={course.id}
                                            className="bg-card border-border hover:border-chart-4/60 flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center"
                                        >
                                            <Link
                                                href={targetHref}
                                                className="bg-muted relative aspect-video w-full shrink-0 overflow-hidden rounded-lg sm:w-36"
                                            >
                                                <CourseThumbnail src={course.thumbnail_url} alt={course.title} />
                                            </Link>

                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={cn(
                                                            'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                                                            course.pivot.is_required
                                                                ? 'bg-chart-5/10 text-chart-5'
                                                                : 'bg-muted text-muted-foreground',
                                                        )}
                                                    >
                                                        {course.pivot.is_required ? 'Bắt buộc' : 'Tham khảo'}
                                                    </span>
                                                    {course.category?.name && (
                                                        <span className="text-muted-foreground text-[11px] font-medium">
                                                            {course.category.name}
                                                        </span>
                                                    )}
                                                    <span
                                                        className={cn(
                                                            'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                                            courseLevel.className,
                                                        )}
                                                    >
                                                        {courseLevel.label}
                                                    </span>
                                                </div>

                                                <Link
                                                    href={targetHref}
                                                    className="text-foreground hover:text-chart-5 block truncate text-sm font-bold transition-colors"
                                                >
                                                    {course.title}
                                                </Link>

                                                {course.pivot.note && (
                                                    <p className="text-muted-foreground text-xs">{course.pivot.note}</p>
                                                )}

                                                <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Users className="size-3" aria-hidden="true" />
                                                        {course.student_count} học viên
                                                    </span>
                                                    {course.total_lessons > 0 && (
                                                        <span className="font-mono">
                                                            {isAuthenticated
                                                                ? `${course.completed_lessons}/${course.total_lessons} bài (${course.progress_percent}%)`
                                                                : `${course.total_lessons} bài học`}
                                                        </span>
                                                    )}
                                                </div>

                                                {isAuthenticated && course.is_joined && (
                                                    <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                                        <div
                                                            className="bg-chart-5 h-full rounded-full transition-all"
                                                            style={{ width: `${course.progress_percent}%` }}
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="shrink-0">
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant={course.is_joined ? 'default' : 'outline'}
                                                    className={cn(
                                                        'w-full gap-1.5 sm:w-auto',
                                                        !course.is_joined &&
                                                            'border-chart-4 text-chart-5 hover:text-chart-5',
                                                    )}
                                                >
                                                    <Link href={targetHref}>
                                                        {isAuthenticated && course.is_joined ? (
                                                            <>
                                                                <PlayCircle className="size-3.5" aria-hidden="true" />
                                                                Vào học ngay
                                                            </>
                                                        ) : (
                                                            <>
                                                                Xem khóa học
                                                                <ArrowRight className="size-3.5" aria-hidden="true" />
                                                            </>
                                                        )}
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </section>

                    <Separator />

                    {/* Detailed Markdown description */}
                    {checkpoint.detail && (
                        <section className="space-y-2.5">
                            <h4 className="text-foreground text-sm font-bold tracking-tight">Hướng dẫn chi tiết</h4>
                            <div className="text-foreground/90 text-sm leading-6">
                                <Markdown>{checkpoint.detail}</Markdown>
                            </div>
                        </section>
                    )}

                    {/* Skills */}
                    {skills.length > 0 && (
                        <section className="space-y-2.5">
                            <h4 className="text-foreground text-sm font-bold tracking-tight">Kỹ năng trọng tâm</h4>
                            <div className="flex flex-wrap gap-2">
                                {skills.map((skill, idx) => (
                                    <span
                                        key={`${skill}-${idx}`}
                                        className="bg-secondary text-secondary-foreground border-border rounded-full border px-3 py-1 text-xs font-medium"
                                    >
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Deliverables */}
                    {deliverables.length > 0 && (
                        <section className="space-y-2.5">
                            <h4 className="text-foreground flex items-center gap-1.5 text-sm font-bold tracking-tight">
                                <Target className="text-chart-5 size-4" aria-hidden="true" />
                                Mục tiêu cần đạt
                            </h4>
                            <ul className="space-y-2">
                                {deliverables.map((item, idx) => (
                                    <li key={idx} className="text-muted-foreground flex items-start gap-2 text-sm">
                                        <CheckCircle2
                                            className="text-chart-4 mt-0.5 size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* External Links */}
                    {externalLinks.length > 0 && (
                        <section className="space-y-2.5">
                            <h4 className="text-foreground text-sm font-bold tracking-tight">Tài liệu tham khảo</h4>
                            <div className="flex flex-col gap-2">
                                {externalLinks.map((link, idx) => (
                                    <a
                                        key={idx}
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="border-border hover:border-chart-4/60 hover:bg-muted/40 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors"
                                    >
                                        <span>{link.label}</span>
                                        <ExternalLink
                                            className="text-muted-foreground size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </a>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                <DialogFooter className="border-border bg-card shrink-0 flex-row items-center justify-between border-t px-6 py-4 sm:justify-between">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={checkpointIndex <= 0}
                        onClick={onNavigatePrev}
                        className="gap-1.5"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Checkpoint trước
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={checkpointIndex >= totalCheckpoints - 1}
                        onClick={onNavigateNext}
                        className="gap-1.5"
                    >
                        Checkpoint tiếp
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default CheckpointDetailModal
