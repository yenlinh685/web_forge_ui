'use client'

import { StickyNote } from 'lucide-react'

import { Button } from '~/components/ui/button'
import { useSidebar } from '~/components/ui/sidebar'

const RightSidebarTrigger = () => {
    const { open, openMobile, toggleSidebar, isMobile } = useSidebar()

    const isOpen = isMobile ? openMobile : open

    if (isOpen) return null

    return (
        <Button
            onClick={toggleSidebar}
            className="fixed top-[calc(var(--header-height)+20px)] right-0 z-40 -translate-y-1/2 gap-1.5 rounded-r-none border-y border-l pr-3 pl-2.5 shadow-md active:translate-y-[calc(-50%+3px)]!"
            size="sm"
            variant="secondary"
            aria-label="Mở ghi chú"
        >
            <StickyNote className="size-4" />
            <span className="text-xs font-medium">Ghi chú</span>
        </Button>
    )
}

export default RightSidebarTrigger
