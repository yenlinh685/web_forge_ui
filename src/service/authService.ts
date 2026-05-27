import { signInWithPopup } from 'firebase/auth'

import config from '~/config'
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
