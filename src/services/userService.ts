import { ApiResponse } from '~/types/apiResponse.type'
import { UserProfileResponse } from '~/types/user.type'
import axiosClient from '~/utils/axiosClient'

export const getUserProfileByNickname = async (nickname: string): Promise<ApiResponse<UserProfileResponse>> => {
    const response = await axiosClient.get(`/users/${encodeURIComponent(nickname)}`)
    return response.data
}
