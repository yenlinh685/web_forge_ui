import React from 'react'
import { LinkProps } from 'next/link'
import { Clapperboard, LucideProps, Map, MessagesSquare, Settings, User } from 'lucide-react'

export interface SidebarItem {
    icon: React.ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & React.RefAttributes<SVGSVGElement>>
    label: string
    href: LinkProps<string>['href']
    requireAuth: boolean
}

export const SIDEBAR_ITEMS: SidebarItem[] = [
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
        icon: MessagesSquare,
        label: 'Blog',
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
