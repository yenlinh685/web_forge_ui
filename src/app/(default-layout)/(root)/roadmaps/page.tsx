import { Suspense } from 'react'

import RoadmapsClient from './components/RoadmapsClient'
import { Skeleton } from '~/components/ui/skeleton'

const RoadmapsPage = () => {
    return (
        <Suspense
            fallback={
                <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                    <Skeleton className="h-64 w-full rounded-2xl" />
                    <Skeleton className="h-12 w-full rounded-xl" />
                    <Skeleton className="h-44 w-full rounded-2xl" />
                </div>
            }
        >
            <RoadmapsClient />
        </Suspense>
    )
}

export default RoadmapsPage
