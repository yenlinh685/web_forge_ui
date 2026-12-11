import {
    BookOpenCheck,
    CodeXml,
    Cpu,
    Flag,
    FolderKanban,
    Globe,
    Layers,
    Map,
    Rocket,
    Server,
    Sparkles,
    Terminal,
} from 'lucide-react'

import { CourseLevel } from '~/types/course.type'
import { CheckpointNodeType, CheckpointProgressStatus, RoadmapStatus } from '~/types/roadmap.type'

export const ROADMAP_ICONS = {
    CodeXml,
    Server,
    Layers,
    Globe,
    Cpu,
    Terminal,
    Sparkles,
    Map,
} as const

export type RoadmapIconName = keyof typeof ROADMAP_ICONS

export const getRoadmapIcon = (iconName?: string | null) => {
    if (iconName && iconName in ROADMAP_ICONS) {
        return ROADMAP_ICONS[iconName as RoadmapIconName]
    }
    return Map
}

export const COURSE_LEVEL_META: Record<CourseLevel, { label: string; className: string }> = {
    BEGINNER: {
        label: 'Cơ bản',
        className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300',
    },
    INTERMEDIATE: {
        label: 'Trung cấp',
        className: 'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300',
    },
    ADVANCED: {
        label: 'Nâng cao',
        className: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300',
    },
}

export const CHECKPOINT_NODE_TYPE_META: Record<
    CheckpointNodeType,
    { label: string; icon: typeof BookOpenCheck; badgeClass: string }
> = {
    CORE: {
        label: 'Kiến thức lõi',
        icon: BookOpenCheck,
        badgeClass:
            'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    },
    MILESTONE: {
        label: 'Cột mốc',
        icon: Flag,
        badgeClass: 'bg-teal-500/10 text-teal-700 border-teal-500/25 dark:text-teal-300',
    },
    PROJECT: {
        label: 'Dự án thực hành',
        icon: FolderKanban,
        badgeClass: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/25 dark:text-indigo-300',
    },
    CAPSTONE: {
        label: 'Dự án tốt nghiệp',
        icon: Rocket,
        badgeClass: 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300',
    },
}

export const CHECKPOINT_PROGRESS_META: Record<CheckpointProgressStatus, { label: string; badgeClass: string }> = {
    NOT_STARTED: {
        label: 'Chưa bắt đầu',
        badgeClass: 'bg-muted text-muted-foreground border-border',
    },
    IN_PROGRESS: {
        label: 'Đang học',
        badgeClass: 'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300',
    },
    COMPLETED: {
        label: 'Đã hoàn thành',
        badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
    },
}

export const ROADMAP_STATUS_META: Record<RoadmapStatus, { label: string; badgeClass: string }> = {
    PUBLISHED: {
        label: 'Công khai',
        badgeClass: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300',
    },
    DRAFT: {
        label: 'Bản nháp',
        badgeClass: 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300',
    },
    ARCHIVED: {
        label: 'Lưu trữ',
        badgeClass: 'bg-slate-500/10 text-slate-600 border-slate-500/25 dark:text-slate-300',
    },
}
