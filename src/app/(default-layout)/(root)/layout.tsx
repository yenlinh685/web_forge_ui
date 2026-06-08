import Footer from '~/app/layout/footer/Footer'
import Sidebar from '~/app/layout/sidebar/Sidebar'

const RootLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <>
            <Sidebar />
            <div className="w-full">
                <main className="min-h-dvh w-full pb-10">{children}</main>
                <Footer />
            </div>
        </>
    )
}

export default RootLayout
