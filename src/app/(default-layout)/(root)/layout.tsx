import Footer from '~/app/layout/footer/Footer'
import Sidebar from '~/app/layout/sidebar/Sidebar'

const RootLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="w-full">
            <Sidebar />
            <main className="w-full">{children}</main>
            <Footer />
        </div>
    )
}

export default RootLayout
