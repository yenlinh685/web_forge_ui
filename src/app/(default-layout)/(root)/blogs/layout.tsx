import { ReactNode } from 'react'
import { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Blog | H9N',
    description: 'Chia sẻ kiến thức, kinh nghiệm lập trình và bài viết cộng đồng tại H9N Learning.',
}

const BlogsLayout = ({ children }: { children: ReactNode }) => {
    return <>{children}</>
}

export default BlogsLayout
