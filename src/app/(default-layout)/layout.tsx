import Header from '../layout/header/Header'

const DefaultLayout = async ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="min-h-dvh bg-[#F7F9FB]">
            <Header />

            <div className="flex min-h-dvh flex-1 pt-(--header-height)">{children}</div>
        </div>
    )
}

export default DefaultLayout
