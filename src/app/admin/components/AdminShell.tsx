'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Compass, ExternalLink, Home, LayoutDashboard, LogOut, Map, Menu, ShieldAlert } from 'lucide-react'

import NavLink from '~/components/nav-link/NavLink'
import { Button } from '~/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '~/components/ui/sheet'
import { Skeleton } from '~/components/ui/skeleton'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import handleApiError from '~/helper/handleApiError'
import { cn } from '~/lib/utils'
import { selectCurrentUser, selectIsAuthenticating } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'

const ADMIN_NAV_ITEMS = [
    {
        label: 'Tổng quan',
        href: '/admin' as const,
        icon: LayoutDashboard,
        exact: true,
    },
    {
        label: 'Khóa học',
        href: '/admin/courses' as const,
        icon: BookOpen,
        exact: false,
    },
    {
        label: 'Lộ trình học tập',
        href: '/admin/roadmaps' as const,
        icon: Map,
        exact: false,
    },
]

const AdminSidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => {
    const currentUser = useAppSelector(selectCurrentUser)

    const handleLogOut = async () => {
        try {
            const authServices = await import('~/services/authServices')
            await authServices.logOut()
            window.location.href = '/'
        } catch (error) {
            handleApiError(error)
        }
    }

    return (
        <div className="flex h-full flex-col">
            {/* Brand */}
            <div className="border-border flex h-16 shrink-0 items-center justify-between border-b px-4">
                <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2.5">
                    <Image
                        src="/static/logo.png"
                        alt="H9N Logo"
                        width={32}
                        height={32}
                        className="size-8 shrink-0"
                        priority
                    />
                    <div className="leading-tight">
                        <div className="flex items-center gap-1.5">
                            <span className="text-foreground text-sm font-bold tracking-tight">H9N Studio</span>
                            <span className="bg-chart-5/15 text-chart-5 border-chart-5/25 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                ADMIN
                            </span>
                        </div>
                        <p className="text-muted-foreground text-[11px]">Quản trị nội dung</p>
                    </div>
                </Link>
            </div>

            {/* Navigation */}
            <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
                <div className="space-y-1">
                    <p className="text-muted-foreground px-3 pb-1.5 text-[11px] font-semibold tracking-wider uppercase">
                        Quản lý
                    </p>
                    {ADMIN_NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.href}
                            href={item.href}
                            exact={item.exact}
                            onClick={onNavigate}
                            className="text-muted-foreground hover:bg-muted/70 hover:text-foreground relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                            activeClassName="bg-chart-5/10! text-chart-5! font-semibold"
                        >
                            <item.icon className="size-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </div>

                <div className="space-y-1">
                    <p className="text-muted-foreground px-3 pb-1.5 text-[11px] font-semibold tracking-wider uppercase">
                        Cổng học viên
                    </p>
                    <Link
                        href="/roadmaps"
                        onClick={onNavigate}
                        className="text-muted-foreground hover:bg-muted/70 hover:text-foreground flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                    >
                        <span className="flex items-center gap-2.5">
                            <Compass className="size-4 shrink-0" aria-hidden="true" />
                            Trang Lộ trình
                        </span>
                        <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
                    </Link>
                    <Link
                        href="/"
                        onClick={onNavigate}
                        className="text-muted-foreground hover:bg-muted/70 hover:text-foreground flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                    >
                        <span className="flex items-center gap-2.5">
                            <Home className="size-4 shrink-0" aria-hidden="true" />
                            Trang chủ H9N
                        </span>
                        <ExternalLink className="size-3.5 opacity-60" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {/* Admin User Profile & Logout */}
            <div className="border-border shrink-0 border-t p-3">
                <div className="bg-muted/40 border-border flex items-center gap-2.5 rounded-xl border p-2.5">
                    <UserAvatar
                        src={currentUser?.avatar_url}
                        fullName={currentUser?.full_name}
                        className="size-9 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                        <p className="text-foreground truncate text-xs font-semibold">
                            {currentUser?.full_name || 'Quản trị viên'}
                        </p>
                        <p className="text-muted-foreground truncate text-[11px]">
                            @{currentUser?.nickname || 'admin'}
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={handleLogOut}
                        aria-label="Đăng xuất"
                        className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                        <LogOut className="size-4" aria-hidden="true" />
                    </Button>
                </div>
            </div>
        </div>
    )
}

const AdminShell = ({ children }: { children: React.ReactNode }) => {
    const pathname = usePathname()
    const currentUser = useAppSelector(selectCurrentUser)
    const isAuthenticating = useAppSelector(selectIsAuthenticating)
    const [mobileOpen, setMobileOpen] = useState(false)

    const isAdmin = currentUser?.role === 'admin'

    const isCourseCreate = pathname === '/admin/courses/new'
    const isCourseDetail = pathname.startsWith('/admin/courses/') && pathname !== '/admin/courses'

    const pageTitle = pathname.startsWith('/admin/roadmaps')
        ? 'Quản lý Lộ trình học tập'
        : isCourseCreate
          ? 'Tạo khóa học mới'
          : isCourseDetail
            ? 'Chi tiết khóa học'
            : pathname.startsWith('/admin/courses')
              ? 'Quản lý Khóa học'
              : 'Tổng quan quản trị'

    if (isAuthenticating) {
        return (
            <div className="dark:bg-background flex min-h-dvh w-full bg-[#F4F6F8]">
                <div className="border-border bg-card hidden w-64 shrink-0 border-r p-4 lg:block">
                    <Skeleton className="h-10 w-full rounded-xl" />
                    <div className="mt-6 space-y-2">
                        <Skeleton className="h-10 w-full rounded-xl" />
                        <Skeleton className="h-10 w-full rounded-xl" />
                    </div>
                </div>
                <div className="flex-1 p-6">
                    <Skeleton className="h-14 w-full rounded-xl" />
                    <Skeleton className="mt-6 h-96 w-full rounded-2xl" />
                </div>
            </div>
        )
    }

    if (!isAdmin) {
        return (
            <div className="dark:bg-background flex min-h-dvh w-full items-center justify-center bg-[#F4F6F8] px-4">
                <div className="bg-card border-border w-full max-w-md rounded-2xl border p-8 text-center shadow-sm">
                    <div className="bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-2xl">
                        <ShieldAlert className="size-6" aria-hidden="true" />
                    </div>
                    <h1 className="text-foreground mt-4 text-xl font-bold">Không có quyền truy cập</h1>
                    <p className="text-muted-foreground mt-2 text-sm">
                        Khu vực quản trị chỉ dành cho tài khoản Quản trị viên (Admin).
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                        <Button asChild variant="outline">
                            <Link href="/">Về trang chủ</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/roadmaps">Xem trang Lộ trình</Link>
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="dark:bg-background flex min-h-dvh w-full bg-[#F4F6F8]">
            {/* Desktop Admin Sidebar */}
            <aside className="border-border bg-card sticky top-0 hidden h-dvh w-64 shrink-0 border-r lg:block">
                <AdminSidebarContent />
            </aside>

            {/* Admin Content Column */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="border-border bg-card/95 sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b px-4 backdrop-blur-xs sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="lg:hidden"
                                    aria-label="Mở menu quản trị"
                                >
                                    <Menu className="size-5" aria-hidden="true" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-72 p-0" showCloseButton={false}>
                                <SheetHeader className="sr-only">
                                    <SheetTitle>Menu Quản trị H9N</SheetTitle>
                                    <SheetDescription>Điều hướng khu vực quản trị</SheetDescription>
                                </SheetHeader>
                                <AdminSidebarContent onNavigate={() => setMobileOpen(false)} />
                            </SheetContent>
                        </Sheet>

                        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
                            <Link
                                href="/admin"
                                className="text-muted-foreground hover:text-foreground hidden font-medium sm:inline"
                            >
                                Admin
                            </Link>
                            <span className="text-muted-foreground hidden sm:inline">/</span>
                            {isCourseDetail && (
                                <>
                                    <Link
                                        href="/admin/courses"
                                        className="text-muted-foreground hover:text-foreground hidden font-medium sm:inline"
                                    >
                                        Quản lý Khóa học
                                    </Link>
                                    <span className="text-muted-foreground hidden sm:inline">/</span>
                                </>
                            )}
                            <span className={cn('text-foreground truncate font-semibold')}>{pageTitle}</span>
                        </nav>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
        </div>
    )
}

export default AdminShell
