import { LessonDetailResponse } from '~/services/lessonService'
import { ApiResponse } from '~/types/apiResponse.type'

interface LessonCodingProps {
    lesson: NoInfer<ApiResponse<LessonDetailResponse, never>>
}

const LessonCoding = ({ lesson }: LessonCodingProps) => {
    return <div></div>
}

export default LessonCoding
