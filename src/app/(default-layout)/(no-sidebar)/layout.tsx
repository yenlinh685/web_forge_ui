import Footer from '~/app/layout/footer/Footer'

const NoSidebarLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="w-full">
            <main className="w-full">{children}</main>
            <Footer />
        </div>
    )
}

export default NoSidebarLayout
