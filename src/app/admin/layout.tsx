import type { Metadata } from 'next'

import AdminShell from './components/AdminShell'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
    title: 'Quản trị hệ thống | H9N Admin',
    description: 'Không gian quản trị dành riêng cho quản trị viên H9N.',
}

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
    return <AdminShell>{children}</AdminShell>
}

export default AdminLayout
