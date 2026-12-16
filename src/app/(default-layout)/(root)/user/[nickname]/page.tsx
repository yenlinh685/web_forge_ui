'use client'

import { useParams } from 'next/navigation'

import UserProfileClient from './components/UserProfileClient'

const UserPage = () => {
    const params = useParams<{ nickname: string }>()
    const rawNickname = params?.nickname ? decodeURIComponent(params.nickname) : ''

    return <UserProfileClient nickname={rawNickname} />
}

export default UserPage
