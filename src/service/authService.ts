import { signInWithPopup } from 'firebase/auth'

import config from '~/config'
import { ApiResponse } from '~/types/apiResponse.type'
import { UserModel } from '~/types/user.type'
import axiosClient from '~/utils/axiosClient'

export const loginWithToken = async (token: string) => {
    try {
        const res = await axiosClient.post('/auth/loginwithtoken', {
            token,
        })

        return res.data
    } catch (error) {
        throw error
    }
}

export const loginWithGoogle = async () => {
    try {
        const credential = await signInWithPopup(config.firebaseAuth, config.googleProvider)

        const token = await credential.user.getIdToken()

        const res = await loginWithToken(token)

        return res.data
    } catch (error) {
        throw error
    }
}

export const loginWithGithub = async () => {
    try {
        const credential = await signInWithPopup(config.firebaseAuth, config.githubProvider)

        const token = await credential.user.getIdToken()

        const res = await loginWithToken(token)

        return res.data
    } catch (error) {
        throw error
    }
}

export const login = async ({
    email,
    password,
}: {
    email: string
    password: string
}): Promise<ApiResponse<UserModel, { auth_challenge_id?: string }>> => {
    const res = await axiosClient.post('/auth/login', {
        email,
        password,
    })

    return res.data
}

export const register = async ({
    full_name,
    email,
    password,
}: {
    full_name: string
    email: string
    password: string
}): Promise<
    ApiResponse<
        UserModel,
        {
            auth_challenge_id: string
        }
    >
> => {
    const res = await axiosClient.post('/auth/register', {
        full_name,
        email,
        password,
    })

    return res.data
}
