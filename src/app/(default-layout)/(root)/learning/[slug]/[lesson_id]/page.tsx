'use client'

import { useParams } from 'next/navigation'

import LessonVideo from './components/LessonVideo'
import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '~/components/ui/skeleton'
import { queryKeys } from '~/lib/queryKey'
import * as lessonServices from '~/services/lessonService'

const LessonPage = () => {
    const { lesson_id } = useParams()

    const { data: lesson } = useQuery({
        queryKey: queryKeys.lessons.detail(lesson_id as string),
        queryFn: () => lessonServices.getLessonDetail(lesson_id as string),
        enabled: !!lesson_id,
    })

    if (!lesson) {
        return (
            <div className="mx-auto grid max-w-400 grid-cols-1 gap-x-8 p-6 px-0 md:px-6 lg:grid-cols-12">
                <div className="col-span-1 lg:col-span-8">
                    <Skeleton className="h-10 w-2/3 rounded-lg" />
                    <Skeleton className="mt-4 aspect-video w-full rounded-2xl" />
                </div>
                <div className="hidden lg:col-span-4 lg:block">
                    <Skeleton className="h-6 w-1/3 rounded-md" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                </div>
            </div>
        )
    }

    return (
        <div className="mx-auto grid max-w-400 grid-cols-1 gap-x-8 p-6 px-0 md:px-6 lg:grid-cols-12">
            {(() => {
                switch (lesson?.data.type) {
                    case 'VIDEO':
                        return <LessonVideo lesson={lesson} />
                }
            })()}
        </div>
    )
}

export default LessonPage
