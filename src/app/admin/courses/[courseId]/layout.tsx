import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Chi tiết khóa học | Admin H9N',
    description: 'Quản lý chương trình học, chương và bài học dạng cây cho khóa học.',
}

const AdminCourseDetailLayout = ({ children }: { children: React.ReactNode }) => {
    return children
}

export default AdminCourseDetailLayout
