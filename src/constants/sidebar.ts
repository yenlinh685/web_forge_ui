import React from 'react'
import { LinkProps } from 'next/link'
import { Clapperboard, LucideProps, Map, MessagesSquare, User } from 'lucide-react'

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
        href: '/roadmaps',
        requireAuth: false,
    },
    {
        icon: MessagesSquare,
        label: 'Blog',
        href: '/blogs',
        requireAuth: false,
    },
    {
        icon: User,
        label: 'Hồ sơ cá nhân',
        href: '/profile' as LinkProps<string>['href'],
        requireAuth: true,
    },
]

export const resolveSidebarHref = (href: SidebarItem['href'], nickname?: string | null): LinkProps<string>['href'] => {
    if (String(href) === '/profile' && nickname) {
        return `/user/${encodeURIComponent(nickname)}` as LinkProps<string>['href']
    }
    return href
}
