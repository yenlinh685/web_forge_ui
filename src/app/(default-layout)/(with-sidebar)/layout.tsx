import Sidebar from '~/app/layout/sidebar/Sidebar'

const DefaultLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <>
            <Sidebar />
            <main className="w-full">{children}</main>
        </>
    )
}

export default DefaultLayout
