'use client'

import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react'

import UserAvatar from '~/components/user-avatar/UserAvatar'
import { cn } from '~/lib/utils'
import { MentionCandidate } from '~/types/comment.type'

export interface MentionListRef {
    onKeyDown: (props: { event: KeyboardEvent }) => boolean
}

interface MentionListProps {
    items: MentionCandidate[]
    command: (item: { id: string; label: string; nickname: string }) => void
}

const MentionList = forwardRef<MentionListRef, MentionListProps>(({ items, command }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0)

    useEffect(() => {
        setSelectedIndex(0)
    }, [items])

    const selectItem = (index: number) => {
        const item = items[index]
        if (!item) return

        command({
            id: item.id,
            label: item.full_name || item.nickname,
            nickname: item.nickname,
        })
    }

    useImperativeHandle(ref, () => ({
        onKeyDown: ({ event }) => {
            if (items.length === 0) return false

            if (event.key === 'ArrowUp') {
                setSelectedIndex((prev) => (prev + items.length - 1) % items.length)
                return true
            }

            if (event.key === 'ArrowDown') {
                setSelectedIndex((prev) => (prev + 1) % items.length)
                return true
            }

            if (event.key === 'Enter' || event.key === 'Tab') {
                selectItem(selectedIndex)
                return true
            }

            return false
        },
    }))

    return (
        <div className="border-border bg-popover text-popover-foreground z-[80] w-64 overflow-hidden rounded-lg border p-1 shadow-lg">
            {items.length === 0 ? (
                <div className="text-muted-foreground px-2.5 py-2 text-xs">Không tìm thấy người dùng</div>
            ) : (
                <div className="max-h-56 overflow-y-auto">
                    {items.map((item, index) => (
                        <button
                            key={item.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => selectItem(index)}
                            className={cn(
                                'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                                index === selectedIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
                            )}
                        >
                            <UserAvatar src={item.avatar_url} className="size-6 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                    <span className="truncate font-medium">{item.full_name || item.nickname}</span>
                                    {item.role === 'admin' && (
                                        <span className="bg-primary/10 text-primary py-0.2 shrink-0 rounded px-1 text-[10px] font-semibold">
                                            Admin
                                        </span>
                                    )}
                                </div>
                                <p className="text-muted-foreground truncate text-[11px]">@{item.nickname}</p>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
})

MentionList.displayName = 'MentionList'

export default MentionList
