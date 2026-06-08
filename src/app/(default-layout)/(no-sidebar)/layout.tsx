import Footer from '~/app/layout/footer/Footer'

const NoSidebarLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="w-full">
            <main className="min-h-dvh w-full pb-10">{children}</main>
            <Footer />
        </div>
    )
}

export default NoSidebarLayout
