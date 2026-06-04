import Sidebar from '~/app/layout/sidebar/Sidebar'

const DefaultLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <>
            <Sidebar />
            <main className="pt-[--header-height]">{children}</main>
        </>
    )
}

export default DefaultLayout
