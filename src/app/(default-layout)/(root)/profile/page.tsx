'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { Skeleton } from '~/components/ui/skeleton'
import { selectCurrentUser, selectIsAuthenticating } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'

const ProfileRedirectPage = () => {
    const router = useRouter()
    const currentUser = useAppSelector(selectCurrentUser)
    const isAuthenticating = useAppSelector(selectIsAuthenticating)

    useEffect(() => {
        if (isAuthenticating) return

        if (currentUser?.nickname) {
            router.replace(`/user/${encodeURIComponent(currentUser.nickname)}`)
        } else {
            router.replace('/auth/login?redirect_to=/profile')
        }
    }, [currentUser, isAuthenticating, router])

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((item) => (
                    <Skeleton key={item} className="h-24 rounded-2xl" />
                ))}
            </div>
        </div>
    )
}

export default ProfileRedirectPage
