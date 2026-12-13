import AdminCourseDetailClient from './components/AdminCourseDetailClient'

const AdminCourseDetailPage = async ({ params }: { params: Promise<{ courseId: string }> }) => {
    const { courseId } = await params
    return <AdminCourseDetailClient courseId={courseId} />
}

export default AdminCourseDetailPage
