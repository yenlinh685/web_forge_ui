import { Suspense } from 'react'

import AdminRoadmapsClient from './components/AdminRoadmapsClient'
import { Skeleton } from '~/components/ui/skeleton'

const AdminRoadmapsPage = () => {
    return (
        <Suspense
            fallback={
                <div className="space-y-6">
                    <Skeleton className="h-24 w-full rounded-2xl" />
                    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
                        <Skeleton className="h-96 rounded-2xl" />
                        <Skeleton className="h-96 rounded-2xl" />
                    </div>
                </div>
            }
        >
            <AdminRoadmapsClient />
        </Suspense>
    )
}

export default AdminRoadmapsPage
