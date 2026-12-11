import { ApiResponse } from '~/types/apiResponse.type'
import {
    CreateCheckpointPayload,
    CreateRoadmapPayload,
    RoadmapCheckpointModel,
    RoadmapDetailModel,
    RoadmapStatus,
    RoadmapSummaryModel,
    SyncCheckpointCourseItem,
    UpdateCheckpointPayload,
    UpdateRoadmapPayload,
} from '~/types/roadmap.type'
import axiosClient from '~/utils/axiosClient'

export interface GetRoadmapsParams {
    include_all?: boolean
    status?: RoadmapStatus
    q?: string
}

export const getRoadmaps = async (params?: GetRoadmapsParams): Promise<ApiResponse<RoadmapSummaryModel[]>> => {
    const response = await axiosClient.get('/roadmaps', {
        params: params
            ? {
                  include_all: params.include_all ? 'true' : undefined,
                  status: params.status,
                  q: params.q,
              }
            : undefined,
    })

    return response.data
}

export const getRoadmapBySlug = async (slug: string): Promise<ApiResponse<RoadmapDetailModel>> => {
    const response = await axiosClient.get(`/roadmaps/${slug}`)
    return response.data
}

export const createRoadmap = async (payload: CreateRoadmapPayload): Promise<ApiResponse<RoadmapSummaryModel>> => {
    const response = await axiosClient.post('/roadmaps', payload)
    return response.data
}

export const updateRoadmap = async ({
    roadmapId,
    data,
}: {
    roadmapId: string
    data: UpdateRoadmapPayload
}): Promise<ApiResponse<RoadmapSummaryModel>> => {
    const response = await axiosClient.patch(`/roadmaps/${roadmapId}`, data)
    return response.data
}

export const deleteRoadmap = async (roadmapId: string): Promise<ApiResponse<{ id: string }>> => {
    const response = await axiosClient.delete(`/roadmaps/${roadmapId}`)
    return response.data
}

export const createCheckpoint = async ({
    roadmapId,
    data,
}: {
    roadmapId: string
    data: CreateCheckpointPayload
}): Promise<ApiResponse<RoadmapCheckpointModel>> => {
    const response = await axiosClient.post(`/roadmaps/${roadmapId}/checkpoints`, data)
    return response.data
}

export const updateCheckpoint = async ({
    roadmapId,
    checkpointId,
    data,
}: {
    roadmapId: string
    checkpointId: string
    data: UpdateCheckpointPayload
}): Promise<ApiResponse<RoadmapCheckpointModel>> => {
    const response = await axiosClient.patch(`/roadmaps/${roadmapId}/checkpoints/${checkpointId}`, data)
    return response.data
}

export const deleteCheckpoint = async ({
    roadmapId,
    checkpointId,
}: {
    roadmapId: string
    checkpointId: string
}): Promise<ApiResponse<{ id: string }>> => {
    const response = await axiosClient.delete(`/roadmaps/${roadmapId}/checkpoints/${checkpointId}`)
    return response.data
}

export const reorderCheckpoints = async ({
    roadmapId,
    orderedIds,
}: {
    roadmapId: string
    orderedIds: string[]
}): Promise<ApiResponse<{ roadmap_id: string; ordered_ids: string[] }>> => {
    const response = await axiosClient.patch(`/roadmaps/${roadmapId}/checkpoints/reorder`, {
        ordered_ids: orderedIds,
    })
    return response.data
}

export const syncCheckpointCourses = async ({
    roadmapId,
    checkpointId,
    courses,
}: {
    roadmapId: string
    checkpointId: string
    courses: SyncCheckpointCourseItem[]
}): Promise<ApiResponse<any>> => {
    const response = await axiosClient.put(`/roadmaps/${roadmapId}/checkpoints/${checkpointId}/courses`, {
        courses,
    })
    return response.data
}
