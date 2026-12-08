import { BaseModel, ResponsePagination } from './apiResponse.type'
import { UserModel } from './user.type'

/**
 * Mô hình dữ liệu bài viết blog trả về từ API
 */
export interface BlogModel extends BaseModel {
    user_id: string
    title: string
    content: string
    author?: UserModel | null
    is_saved: boolean
    comments_count: number
}

/**
 * Tham số truy vấn danh sách blog phân trang theo page
 */
export interface GetBlogsParams {
    page?: number
    per_page?: number
    q?: string
    user_id?: string
    saved?: boolean
}

export type BlogsResponse = ResponsePagination<BlogModel[]>

/**
 * Payload tạo mới bài viết blog
 */
export interface CreateBlogPayload {
    title: string
    content: string
}

/**
 * Payload cập nhật bài viết blog
 */
export interface UpdateBlogPayload {
    blogId: string
    title?: string
    content?: string
}

/**
 * Kết quả trả về khi toggle lưu/bỏ lưu blog
 */
export interface ToggleSaveBlogResponse {
    blog_id: string
    is_saved: boolean
}
