'use client'

import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import { cn } from '~/lib/utils'
import getUserNameFallback from '~/utils/getUserNameFallback'

const UserAvatar = ({ src, fullName, className = '' }: { src?: string; fullName: string; className?: string }) => {
    return (
        <Avatar className={cn('cursor-pointer', className)}>
            <AvatarImage src={src} />
            <AvatarFallback>{getUserNameFallback(fullName)}</AvatarFallback>
        </Avatar>
    )
}

export default UserAvatar
