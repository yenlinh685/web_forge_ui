import React from 'react'
import { LinkProps } from 'next/link'
import {
    Clapperboard,
    FolderKanban,
    FolderOpenDot,
    LucideProps,
    Map,
    MessagesSquare,
    Plus,
    Settings,
    User,
} from 'lucide-react'

import NavLink from '~/components/nav-link/NavLink'
import { Button } from '~/components/ui/button'

interface SidebarItem {
    icon: React.ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
    label: string
    href: LinkProps<string>['href']
    requireAuth: boolean
}

export const SIDEBAR_ITEMS: SidebarItem[] = [
    {
        icon: FolderOpenDot,
        label: 'Dự án của tôi',
        href: '/',
        requireAuth: true,
    },
    {
        icon: Clapperboard,
        label: 'Khóa học',
        href: '/courses',
        requireAuth: false,
    },
    {
        icon: Map,
        label: 'Roadmap',
        href: '/',
        requireAuth: false,
    },
    {
        icon: FolderKanban,
        label: 'Phân tích',
        href: '/',
        requireAuth: true,
    },
    {
        icon: MessagesSquare,
        label: 'Cộng đồng',
        href: '/',
        requireAuth: false,
    },
    {
        icon: User,
        label: 'Hồ sơ cá nhân',
        href: '/',
        requireAuth: true,
    },
    {
        icon: Settings,
        label: 'Cài đặt tài khoản',
        href: '/',
        requireAuth: true,
    },
]

const Sidebar = () => {
    return (
        <aside className="sticky top-(--header-height) box-border h-[calc(100dvh-var(--header-height))] w-70 shrink-0 bg-white px-2 py-6">
            <Button className="w-full py-5">
                <Plus />
                Tạo dự án
            </Button>

            <div className="mt-6 flex flex-col gap-1">
                {SIDEBAR_ITEMS.map((item, index) => {
                    return (
                        <React.Fragment key={index}>
                            <NavLink
                                href={item.href}
                                className="group relative text-[#45464D]"
                                activeClassName="text-chart-4! [&_button]:hover:text-chart-4 is-active"
                            >
                                <div className="bg-chart-4 invisible absolute top-3 bottom-3 left-0.5 w-0.75 rounded group-[.is-active]:visible"></div>

                                <Button
                                    variant={'ghost'}
                                    className="w-full justify-start gap-2 py-6 text-sm font-semibold"
                                >
                                    <item.icon className="size-5 font-bold" />
                                    {item.label}
                                </Button>
                            </NavLink>
                        </React.Fragment>
                    )
                })}
            </div>
        </aside>
    )
}

export default Sidebar
