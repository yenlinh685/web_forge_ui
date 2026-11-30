import Sidebar from '~/app/layout/sidebar/AppSidebar'

const NoFooterLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <>
            <Sidebar />
            <main className="min-w-0 flex-1">{children}</main>
        </>
    )
}

export default NoFooterLayout
