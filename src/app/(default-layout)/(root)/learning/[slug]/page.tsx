'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '~/lib/queryKey'
import * as courseServices from '~/services/courseServices'

const LearningPage = () => {
    const router = useRouter()
    const { slug } = useParams()

    const { data: course } = useQuery({
        queryKey: queryKeys.courses.detail(slug as string),
        queryFn: () => courseServices.getCourseBySlug(slug as string),
        enabled: !!slug,
    })

    useEffect(() => {
        if (course) {
            let lastLesson = course.data.chapters[0]?.lessons[0] ?? null

            for (let i = 0; i < course.data.chapters.length; i++) {
                const chapter = course.data.chapters[i]

                let isContinue = true

                for (let j = 0; j < chapter.lessons.length; j++) {
                    const lesson = chapter.lessons[j]

                    lastLesson = lesson

                    if (lesson.progress === null) {
                        isContinue = false

                        break
                    }
                }

                if (!isContinue) {
                    break
                }
            }

            if (lastLesson) {
                router.push(`/learning/${slug}/${lastLesson.id}`)
            } else {
                toast.error('Không tìm thấy bài học')

                router.push('/courses')
            }
        }
    }, [course, router, slug])

    return <></>
}

export default LearningPage
