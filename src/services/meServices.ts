import { ApiResponse } from '~/types/apiResponse.type'
import { UserModel } from '~/types/user.type'
import axiosClient from '~/utils/axiosClient'

export interface UpdateMePayload {
    first_name: string
    last_name: string
    nickname: string
    upload_id?: string | null
}

export interface ChangeMyPasswordPayload {
    current_password: string
    new_password: string
    confirm_password: string
}

export const getCurrentUser = async (): Promise<ApiResponse<UserModel>> => {
    const response = await axiosClient.get('/me')
    return response.data
}

export const updateMe = async (payload: UpdateMePayload): Promise<ApiResponse<UserModel>> => {
    const response = await axiosClient.patch('/me', payload)
    return response.data
}

export const changeMyPassword = async (payload: ChangeMyPasswordPayload): Promise<ApiResponse<{ message: string }>> => {
    const response = await axiosClient.patch('/me/password', payload)
    return response.data
}
