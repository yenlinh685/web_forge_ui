import { BaseModel, ResponsePagination } from './apiResponse.type'
import { UserModel } from './user.type'

/**
 * Mô hình dữ liệu thẻ tag của blog
 */
export interface BlogTagModel {
    id: string
    name: string
    slug: string
    blog_count?: number
}

/**
 * Mô hình dữ liệu bài viết blog trả về từ API
 */
export interface BlogModel extends BaseModel {
    user_id: string
    title: string
    slug: string
    content: string
    author?: UserModel | null
    tags?: BlogTagModel[]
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
    tag?: string
    saved?: boolean
}

export type BlogsResponse = ResponsePagination<BlogModel[]>

/**
 * Tham số truy vấn danh sách tag phổ biến / tìm kiếm tag
 */
export interface GetBlogTagsParams {
    q?: string
    limit?: number
}

/**
 * Payload tạo mới bài viết blog
 */
export interface CreateBlogPayload {
    title: string
    content: string
    tags?: string[]
}

/**
 * Payload cập nhật bài viết blog
 */
export interface UpdateBlogPayload {
    blogId: string
    title?: string
    content?: string
    tags?: string[]
}

/**
 * Kết quả trả về khi toggle lưu/bỏ lưu blog
 */
export interface ToggleSaveBlogResponse {
    blog_id: string
    is_saved: boolean
}
