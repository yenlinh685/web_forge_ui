import { ReactNode } from 'react'
import { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Chi tiết bài viết | H9N',
    description: 'Đọc bài viết và chia sẻ kiến thức lập trình tại H9N Learning.',
}

const BlogDetailLayout = ({ children }: { children: ReactNode }) => {
    return <>{children}</>
}

export default BlogDetailLayout
