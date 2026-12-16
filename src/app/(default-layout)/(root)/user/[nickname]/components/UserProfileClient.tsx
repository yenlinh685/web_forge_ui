'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AxiosError } from 'axios'
import {
    Award,
    Bookmark,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    Copy,
    FileText,
    GraduationCap,
    KeyRound,
    Mail,
    Pencil,
    PlayCircle,
    ShieldCheck,
    UserCheck,
    UserX,
} from 'lucide-react'
import moment from 'moment-timezone'
import { toast } from 'sonner'

import 'moment/locale/vi'
import ChangePasswordDialog from './ChangePasswordDialog'
import EditProfileDialog from './EditProfileDialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import BlogItem from '~/app/(default-layout)/(root)/blogs/components/BlogItem'
import { Button } from '~/components/ui/button'
import { Skeleton } from '~/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as blogService from '~/services/blogService'
import * as userService from '~/services/userService'
import { CourseLevel } from '~/types/course.type'

interface UserProfileClientProps {
    nickname: string
}

const LEVEL_META: Record<CourseLevel, { label: string; className: string }> = {
    BEGINNER: {
        label: 'Cơ bản',
        className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700',
    },
    INTERMEDIATE: {
        label: 'Trung bình',
        className: 'border-amber-500/25 bg-amber-500/10 text-amber-700',
    },
    ADVANCED: {
        label: 'Nâng cao',
        className: 'border-rose-500/25 bg-rose-500/10 text-rose-700',
    },
}

const PROVIDER_LABELS: Record<string, string> = {
    email: 'Email & Mật khẩu',
    'google.com': 'Tài khoản Google',
    'github.com': 'Tài khoản GitHub',
}

const UserProfileClient: React.FC<UserProfileClientProps> = ({ nickname }) => {
    const router = useRouter()
    const queryClient = useQueryClient()
    const currentUser = useAppSelector(selectCurrentUser)

    const [activeTab, setActiveTab] = useState<'courses' | 'blogs' | 'saved' | 'account'>('courses')
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [isPasswordOpen, setIsPasswordOpen] = useState(false)
    const [togglingBlogId, setTogglingBlogId] = useState<string | null>(null)

    const { data, isLoading, isError, error, refetch } = useQuery({
        queryKey: queryKeys.users.profile(nickname),
        queryFn: () => userService.getUserProfileByNickname(nickname),
        enabled: Boolean(nickname),
        retry: 1,
    })

    const toggleSaveMutation = useMutation({
        mutationFn: (blogId: string) => blogService.toggleSaveBlog(blogId),
        onMutate: (blogId) => setTogglingBlogId(blogId),
        onSuccess: async (res) => {
            toast.success(res.data.is_saved ? 'Đã lưu bài viết' : 'Đã bỏ lưu bài viết')
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.users.profile(nickname) }),
                queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all }),
            ])
        },
        onError: (error) => handleApiError(error),
        onSettled: () => setTogglingBlogId(null),
    })

    const handleToggleSave = (blogId: string) => {
        if (!currentUser) {
            toast.info('Vui lòng đăng nhập để lưu bài viết')
            router.push(`/auth/login?redirect_to=/user/${encodeURIComponent(nickname)}`)
            return
        }
        toggleSaveMutation.mutate(blogId)
    }

    const handleCopyProfileLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href)
            toast.success('Đã sao chép liên kết trang cá nhân!')
        } catch {
            toast.error('Không thể sao chép liên kết')
        }
    }

    if (isLoading) {
        return (
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center gap-4">
                        <Skeleton className="size-20 rounded-full sm:size-24" />
                        <div className="space-y-2">
                            <Skeleton className="h-6 w-52" />
                            <Skeleton className="h-4 w-36" />
                        </div>
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((item) => (
                        <Skeleton key={item} className="h-24 rounded-2xl" />
                    ))}
                </div>
                <Skeleton className="h-72 rounded-2xl" />
            </div>
        )
    }

    if (isError || !data?.data) {
        const status = error instanceof AxiosError ? error.response?.status : undefined
        const isNotFound = status === 404 || (!isError && !data?.data)

        return (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500">
                    <UserX className="size-8" aria-hidden="true" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">
                    {isNotFound ? 'Không tìm thấy hồ sơ người dùng' : 'Không thể tải hồ sơ người dùng'}
                </h1>
                <p className="text-muted-foreground mt-2 text-sm">
                    {isNotFound ? (
                        <>
                            Tài khoản <span className="font-mono font-medium">@{nickname}</span> không tồn tại hoặc đã
                            bị vô hiệu hóa.
                        </>
                    ) : (
                        'Đã xảy ra lỗi khi tải dữ liệu hồ sơ từ máy chủ. Vui lòng thử lại sau.'
                    )}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {!isNotFound && (
                        <Button variant="outline" onClick={() => void refetch()}>
                            Thử lại
                        </Button>
                    )}
                    <Button variant="outline" asChild>
                        <Link href="/">Về trang chủ</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/courses">Khám phá khóa học</Link>
                    </Button>
                </div>
            </div>
        )
    }

    const profile = data.data
    const { user, stats, courses, blogs, saved_blogs = [] } = profile
    const isOwner = Boolean(user.is_owner)
    const displayName = user.full_name?.trim() || user.nickname
    const joinedFormatted = user.created_at ? moment(user.created_at).format('DD/MM/YYYY') : ''
    const canChangePassword = isOwner && user.sign_in_provider === 'email'

    const statCards = [
        {
            label: 'Khóa học tham gia',
            value: stats.enrolled_courses_count,
            icon: BookOpen,
            accent: 'bg-sky-500/10 text-sky-600',
        },
        {
            label: 'Khóa học hoàn thành',
            value: stats.completed_courses_count,
            icon: Award,
            accent: 'bg-emerald-500/10 text-emerald-600',
        },
        {
            label: 'Bài học đã hoàn thành',
            value: stats.completed_lessons_count,
            icon: CheckCircle2,
            accent: 'bg-teal-500/10 text-teal-600',
        },
        {
            label: 'Bài viết đã đăng',
            value: stats.blogs_count,
            icon: FileText,
            accent: 'bg-amber-500/10 text-amber-600',
        },
    ]

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
            {/* Profile Header Card */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <UserAvatar
                            src={user.avatar_url || undefined}
                            fullName={displayName}
                            className="border-border size-20 shrink-0 border bg-slate-100 text-2xl font-bold sm:size-24"
                        />

                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{displayName}</h1>
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                                        user.role === 'admin'
                                            ? 'border-chart-4/35 bg-chart-4/10 text-chart-4'
                                            : 'border-slate-200 bg-slate-50 text-slate-700',
                                    )}
                                >
                                    {user.role === 'admin' ? (
                                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                                    ) : (
                                        <UserCheck className="size-3.5" aria-hidden="true" />
                                    )}
                                    {user.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
                                </span>
                            </div>

                            <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                                <span className="font-mono text-slate-600">@{user.nickname}</span>
                                {joinedFormatted && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <CalendarDays className="size-3.5" aria-hidden="true" />
                                        Tham gia từ {joinedFormatted}
                                    </span>
                                )}
                                {isOwner && user.email && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Mail className="size-3.5" aria-hidden="true" />
                                        {user.email}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleCopyProfileLink}
                            className="gap-1.5"
                        >
                            <Copy className="size-3.5" aria-hidden="true" />
                            Chia sẻ
                        </Button>

                        {isOwner && (
                            <>
                                <Button type="button" size="sm" onClick={() => setIsEditOpen(true)} className="gap-1.5">
                                    <Pencil className="size-3.5" aria-hidden="true" />
                                    Chỉnh sửa hồ sơ
                                </Button>

                                {canChangePassword && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsPasswordOpen(true)}
                                        className="gap-1.5"
                                    >
                                        <KeyRound className="size-3.5" aria-hidden="true" />
                                        Đổi mật khẩu
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </section>

            {/* Stat Summary Bento */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {statCards.map((item) => {
                    const Icon = item.icon
                    return (
                        <div
                            key={item.label}
                            className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs"
                        >
                            <div
                                className={cn(
                                    'flex size-11 shrink-0 items-center justify-center rounded-xl',
                                    item.accent,
                                )}
                            >
                                <Icon className="size-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-2xl font-bold text-slate-900">{item.value}</p>
                                <p className="text-muted-foreground truncate text-xs font-medium">{item.label}</p>
                            </div>
                        </div>
                    )
                })}
            </section>

            {/* Tabs Content */}
            <Tabs
                value={activeTab}
                onValueChange={(val) => setActiveTab(val as 'courses' | 'blogs' | 'saved' | 'account')}
                className="space-y-5"
            >
                <div className="rounded-2xl border border-[#E2E8F0] bg-white px-4 py-1.5">
                    <TabsList variant="line" className="h-auto w-full flex-wrap justify-start gap-2 py-1">
                        <TabsTrigger value="courses" className="flex-none gap-2 px-3 py-2 text-sm font-semibold">
                            <GraduationCap className="size-4" aria-hidden="true" />
                            Khóa học ({courses.length})
                        </TabsTrigger>
                        <TabsTrigger value="blogs" className="flex-none gap-2 px-3 py-2 text-sm font-semibold">
                            <FileText className="size-4" aria-hidden="true" />
                            Bài viết ({blogs.length})
                        </TabsTrigger>
                        {isOwner && (
                            <TabsTrigger value="saved" className="flex-none gap-2 px-3 py-2 text-sm font-semibold">
                                <Bookmark className="size-4" aria-hidden="true" />
                                Đã lưu ({saved_blogs.length})
                            </TabsTrigger>
                        )}
                        {isOwner && (
                            <TabsTrigger value="account" className="flex-none gap-2 px-3 py-2 text-sm font-semibold">
                                <ShieldCheck className="size-4" aria-hidden="true" />
                                Tài khoản
                            </TabsTrigger>
                        )}
                    </TabsList>
                </div>

                {/* Courses Tab */}
                <TabsContent value="courses" className="mt-0">
                    {courses.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                            <BookOpen className="text-muted-foreground mb-3 size-10" aria-hidden="true" />
                            <h2 className="text-base font-semibold text-slate-900">
                                {isOwner ? 'Bạn chưa tham gia khóa học nào' : 'Chưa có khóa học công khai'}
                            </h2>
                            <p className="text-muted-foreground mt-1 max-w-md text-sm">
                                {isOwner
                                    ? 'Hãy chọn một khóa học hoặc lộ trình phù hợp để bắt đầu hành trình học lập trình web.'
                                    : 'Thành viên này chưa đăng ký tham gia khóa học nào trên hệ thống.'}
                            </p>
                            {isOwner && (
                                <Button asChild className="mt-5">
                                    <Link href="/courses">Khám phá khóa học</Link>
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {courses.map((course) => {
                                const levelMeta = LEVEL_META[course.level] ?? LEVEL_META.BEGINNER
                                const isCompleted = course.course_status === 'COMPLETED'
                                return (
                                    <article
                                        key={course.id}
                                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-all hover:border-slate-300 hover:shadow-md"
                                    >
                                        <Link
                                            href={`/courses/${course.slug}`}
                                            className="relative aspect-video overflow-hidden bg-slate-100"
                                        >
                                            {course.thumbnail_url ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={course.thumbnail_url}
                                                    alt={course.title}
                                                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center text-slate-400">
                                                    <BookOpen className="size-8" aria-hidden="true" />
                                                </div>
                                            )}

                                            <span
                                                className={cn(
                                                    'absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs',
                                                    isCompleted
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-slate-900/80 text-white',
                                                )}
                                            >
                                                {isCompleted ? 'Hoàn thành' : 'Đang học'}
                                            </span>
                                        </Link>

                                        <div className="flex flex-1 flex-col p-4">
                                            <div className="mb-2 flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                                                        levelMeta.className,
                                                    )}
                                                >
                                                    {levelMeta.label}
                                                </span>
                                                {course.category?.name && (
                                                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                                        {course.category.name}
                                                    </span>
                                                )}
                                            </div>

                                            <Link
                                                href={`/courses/${course.slug}`}
                                                className="group-hover:text-chart-5 line-clamp-2 text-base font-bold text-slate-900 transition-colors"
                                            >
                                                {course.title}
                                            </Link>

                                            <div className="mt-auto space-y-3 pt-4">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="text-muted-foreground">
                                                            {course.completed_lessons}/{course.total_lessons} bài học
                                                        </span>
                                                        <span className="font-semibold text-slate-800">
                                                            {course.progress_percent}%
                                                        </span>
                                                    </div>
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full transition-all',
                                                                isCompleted ? 'bg-emerald-600' : 'bg-chart-5',
                                                            )}
                                                            style={{ width: `${course.progress_percent}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                <Button
                                                    asChild
                                                    variant={isOwner ? 'default' : 'outline'}
                                                    size="sm"
                                                    className="w-full gap-1.5"
                                                >
                                                    <Link
                                                        href={
                                                            isOwner
                                                                ? `/learning/${course.slug}`
                                                                : `/courses/${course.slug}`
                                                        }
                                                    >
                                                        <PlayCircle className="size-4" aria-hidden="true" />
                                                        {isOwner
                                                            ? isCompleted
                                                                ? 'Ôn tập lại'
                                                                : 'Tiếp tục học'
                                                            : 'Xem khóa học'}
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </TabsContent>

                {/* Published Blogs Tab */}
                <TabsContent value="blogs" className="mt-0 space-y-4">
                    {blogs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                            <FileText className="text-muted-foreground mb-3 size-10" aria-hidden="true" />
                            <h2 className="text-base font-semibold text-slate-900">Chưa có bài viết nào</h2>
                            <p className="text-muted-foreground mt-1 max-w-md text-sm">
                                {isOwner
                                    ? 'Chia sẻ kiến thức hoặc ghi chú học tập của bạn với cộng đồng H9N.'
                                    : 'Thành viên này chưa xuất bản bài viết blog nào.'}
                            </p>
                            {isOwner && (
                                <Button asChild className="mt-5">
                                    <Link href="/blogs">Đi tới trang Blog</Link>
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {blogs.map((blog) => (
                                <BlogItem
                                    key={blog.id}
                                    blog={blog}
                                    isTogglingSave={togglingBlogId === blog.id}
                                    onToggleSave={handleToggleSave}
                                    onSelectTag={(tagSlug) => router.push(`/blogs?tag=${encodeURIComponent(tagSlug)}`)}
                                />
                            ))}
                        </div>
                    )}
                </TabsContent>

                {/* Saved Blogs Tab (Owner only) */}
                {isOwner && (
                    <TabsContent value="saved" className="mt-0 space-y-4">
                        {saved_blogs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                                <Bookmark className="text-muted-foreground mb-3 size-10" aria-hidden="true" />
                                <h2 className="text-base font-semibold text-slate-900">Chưa có bài viết đã lưu</h2>
                                <p className="text-muted-foreground mt-1 max-w-md text-sm">
                                    Nhấn biểu tượng lưu trên các bài viết hay để xem lại nhanh tại đây.
                                </p>
                                <Button asChild variant="outline" className="mt-5">
                                    <Link href="/blogs">Khám phá Blog</Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {saved_blogs.map((blog) => (
                                    <BlogItem
                                        key={blog.id}
                                        blog={blog}
                                        isTogglingSave={togglingBlogId === blog.id}
                                        onToggleSave={handleToggleSave}
                                        onSelectTag={(tagSlug) =>
                                            router.push(`/blogs?tag=${encodeURIComponent(tagSlug)}`)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                )}

                {/* Account & Security Tab (Owner only) */}
                {isOwner && (
                    <TabsContent value="account" className="mt-0">
                        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">Thông tin tài khoản</h2>
                                    <p className="text-muted-foreground text-sm">
                                        Quản lý thông tin định danh và bảo mật đăng nhập của bạn.
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button size="sm" onClick={() => setIsEditOpen(true)} className="gap-1.5">
                                        <Pencil className="size-3.5" aria-hidden="true" />
                                        Chỉnh sửa hồ sơ
                                    </Button>
                                    {canChangePassword && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setIsPasswordOpen(true)}
                                            className="gap-1.5"
                                        >
                                            <KeyRound className="size-3.5" aria-hidden="true" />
                                            Đổi mật khẩu
                                        </Button>
                                    )}
                                </div>
                            </div>

                            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                                    <dt className="text-muted-foreground text-xs font-medium uppercase">Họ và tên</dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">{displayName}</dd>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                                    <dt className="text-muted-foreground text-xs font-medium uppercase">Nickname</dt>
                                    <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">
                                        @{user.nickname}
                                    </dd>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                                    <dt className="text-muted-foreground text-xs font-medium uppercase">Email</dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                                        {user.email || 'Chưa cập nhật'}
                                    </dd>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                                    <dt className="text-muted-foreground text-xs font-medium uppercase">
                                        Phương thức đăng nhập
                                    </dt>
                                    <dd className="mt-1 text-sm font-semibold text-slate-900">
                                        {PROVIDER_LABELS[user.sign_in_provider || 'email'] || 'Email & Mật khẩu'}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </TabsContent>
                )}
            </Tabs>

            {isOwner && (
                <>
                    <EditProfileDialog
                        open={isEditOpen}
                        onOpenChange={setIsEditOpen}
                        user={user}
                        currentNicknameRoute={nickname}
                    />
                    {canChangePassword && (
                        <ChangePasswordDialog open={isPasswordOpen} onOpenChange={setIsPasswordOpen} />
                    )}
                </>
            )}
        </div>
    )
}

export default UserProfileClient
