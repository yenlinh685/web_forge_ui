import { ApiResponse } from '~/types/apiResponse.type'
import {
    BlogModel,
    BlogsResponse,
    BlogTagModel,
    CreateBlogPayload,
    GetBlogsParams,
    GetBlogTagsParams,
    ToggleSaveBlogResponse,
    UpdateBlogPayload,
} from '~/types/blog.type'
import axiosClient from '~/utils/axiosClient'

/**
 * Lấy danh sách bài viết blog có phân trang theo page
 */
export const getBlogs = async ({
    page = 1,
    per_page = 10,
    q,
    user_id,
    tag,
    saved,
}: GetBlogsParams = {}): Promise<BlogsResponse> => {
    const { data } = await axiosClient.get<BlogsResponse>('/blogs', {
        params: {
            page,
            per_page,
            q: q || undefined,
            user_id: user_id || undefined,
            tag: tag || undefined,
            saved: saved !== undefined ? String(saved) : undefined,
        },
    })

    return data
}

/**
 * Lấy danh sách tag phổ biến hoặc tìm kiếm tag có sẵn
 */
export const getBlogTags = async ({ q, limit = 10 }: GetBlogTagsParams = {}): Promise<ApiResponse<BlogTagModel[]>> => {
    const { data } = await axiosClient.get<ApiResponse<BlogTagModel[]>>('/blogs/tags', {
        params: {
            q: q || undefined,
            limit,
        },
    })

    return data
}

/**
 * Lấy danh sách bài viết đã lưu của người dùng hiện tại
 */
export const getSavedBlogs = async ({
    page = 1,
    per_page = 10,
    q,
}: Omit<GetBlogsParams, 'user_id' | 'saved'> = {}): Promise<BlogsResponse> => {
    const { data } = await axiosClient.get<BlogsResponse>('/blogs/saved', {
        params: {
            page,
            per_page,
            q: q || undefined,
        },
    })

    return data
}

/**
 * Lấy chi tiết bài viết blog theo slug
 */
export const getBlogBySlug = async (slug: string): Promise<ApiResponse<BlogModel>> => {
    const { data } = await axiosClient.get<ApiResponse<BlogModel>>(`/blogs/${slug}`)

    return data
}

/**
 * Tạo bài viết blog mới
 */
export const createBlog = async (payload: CreateBlogPayload): Promise<ApiResponse<BlogModel>> => {
    const { data } = await axiosClient.post<ApiResponse<BlogModel>>('/blogs', payload)

    return data
}

/**
 * Cập nhật bài viết blog
 */
export const updateBlog = async ({
    blogId,
    title,
    content,
    tags,
}: UpdateBlogPayload): Promise<ApiResponse<BlogModel>> => {
    const { data } = await axiosClient.patch<ApiResponse<BlogModel>>(`/blogs/${blogId}`, {
        title,
        content,
        tags,
    })

    return data
}

/**
 * Xóa bài viết blog
 */
export const deleteBlog = async (blogId: string): Promise<void> => {
    await axiosClient.delete(`/blogs/${blogId}`)
}

/**
 * Bật/tắt trạng thái lưu blog
 */
export const toggleSaveBlog = async (blogId: string): Promise<ApiResponse<ToggleSaveBlogResponse>> => {
    const { data } = await axiosClient.post<ApiResponse<ToggleSaveBlogResponse>>(`/blogs/${blogId}/toggle-save`)

    return data
}
