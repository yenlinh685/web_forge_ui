import { useEffect, useRef } from 'react'
import { useParams } from 'next/navigation'

import { useMutation } from '@tanstack/react-query'
import handleApiError from '~/helper/handleApiError'
import { queryClient } from '~/lib/queryClient'
import { queryKeys } from '~/lib/queryKey'
import * as lessonServices from '~/services/lessonService'
import { LessonDetailResponse } from '~/services/lessonService'
import { ApiResponse } from '~/types/apiResponse.type'

const usePassLesson = (lesson: LessonDetailResponse) => {
    const { course_slug } = useParams()

    const isPassedRef = useRef(lesson.progress?.status === 'COMPLETED')

    useEffect(() => {
        isPassedRef.current = lesson.progress?.status === 'COMPLETED'
    }, [lesson.id, lesson.progress?.status])

    const { mutate, isPending } = useMutation({
        mutationFn: () => lessonServices.passLesson(lesson.id),
        onSuccess: () => {
            queryClient.setQueryData<ApiResponse<LessonDetailResponse>>(queryKeys.lessons.detail(lesson.id), (old) => {
                if (!old?.data) return old
                return {
                    ...old,
                    data: {
                        ...old.data,
                        progress: {
                            ...(old.data.progress ?? {
                                id: '',
                                user_id: '',
                                lesson_id: lesson.id,
                                created_at: new Date(),
                                updated_at: new Date(),
                            }),
                            status: 'COMPLETED',
                            completed_at: new Date(),
                        },
                    },
                }
            })
            queryClient.invalidateQueries({ queryKey: queryKeys.lessons.detail(lesson.id) })
            queryClient.invalidateQueries({ queryKey: queryKeys.courses.detail(course_slug as string) })
        },
        onError: (error) => {
            isPassedRef.current = false
            handleApiError(error)
        },
    })

    const passLesson = () => {
        if (isPassedRef.current || isPending) {
            return
        }

        isPassedRef.current = true
        mutate()
    }

    return { passLesson }
}

export default usePassLesson
