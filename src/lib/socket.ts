import { io, Socket } from 'socket.io-client'

import { CommentModel } from '~/types/comment.type'
import { NotificationResponse } from '~/types/notification.type'

export interface SocketAck {
    success: boolean
    error?: string | null
}

export interface CommentRealtimePayload {
    lesson_id?: string
    blog_id?: string
    comment: CommentModel
}

export interface CommentDeletedPayload {
    lesson_id?: string
    blog_id?: string
    comment_id: string
    parent_id: string | null
}

export interface ServerToClientEvents {
    'comment:created': (payload: CommentRealtimePayload) => void
    'comment:updated': (payload: CommentRealtimePayload) => void
    'comment:deleted': (payload: CommentDeletedPayload) => void
    'notification:new': (payload: NotificationResponse['data'][0]) => void
}

export interface ClientToServerEvents {
    'comment:join': (payload: { lesson_id?: string; blog_id?: string }, callback?: (ack: SocketAck) => void) => void
    'comment:leave': (payload: { lesson_id?: string; blog_id?: string }) => void
}

let socketInstance: Socket<ServerToClientEvents, ClientToServerEvents> | null = null

const resolveSocketUrl = () => {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || ''

    try {
        return new URL(baseUrl).origin
    } catch {
        return baseUrl.replace(/\/api\/?$/, '')
    }
}

export const getSocket = (): Socket<ServerToClientEvents, ClientToServerEvents> => {
    if (!socketInstance) {
        socketInstance = io(resolveSocketUrl(), {
            withCredentials: true,
            autoConnect: false,
            transports: ['websocket', 'polling'],
        })
    }

    return socketInstance
}
