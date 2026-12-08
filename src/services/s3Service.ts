import axios from 'axios'

import { ApiResponse } from '~/types/apiResponse.type'
import axiosClient from '~/utils/axiosClient'

export type S3Folder = 'avatars' | 'courses' | 'lessons' | 'blogs' | 'comments'

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'image/gif'] as const
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number]

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5MB

export interface PresignedUploadItem {
    presigned_url: string
    upload_id: string
    object_key: string
    public_url: string | null
}

/**
 * Kiểm tra định dạng và dung lượng tệp ảnh trước khi xin presigned URL
 */
export const validateImageFile = (file: File) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
        throw new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP hoặc GIF')
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        throw new Error('Dung lượng ảnh tối đa là 5MB')
    }
}

/**
 * Xin presigned URL từ backend và tải ảnh trực tiếp lên S3/R2
 */
export const uploadImageToS3 = async (file: File, folder: S3Folder = 'blogs') => {
    validateImageFile(file)

    const { data } = await axiosClient.post<ApiResponse<PresignedUploadItem[]>>('/s3/presigned-url/upload', [
        {
            folder,
            content_type: file.type,
        },
    ])

    const item = data.data[0]

    if (!item?.presigned_url) {
        throw new Error('Không thể khởi tạo đường dẫn tải ảnh lên')
    }

    await axios.put(item.presigned_url, file, {
        headers: {
            'Content-Type': file.type,
        },
    })

    // Dùng public_url từ R2_PUBLIC_URL nếu đã cấu hình, fallback về URL bỏ query của presigned_url
    const imageUrl = item.public_url || item.presigned_url.split('?')[0]

    return {
        url: imageUrl,
        upload_id: item.upload_id,
        object_key: item.object_key,
    }
}
