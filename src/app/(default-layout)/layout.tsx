import Header from '../layout/header/Header'

const DefaultLayout = async ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="min-h-dvh w-full bg-[#F7F9FB]">
            <Header />

            <div className="flex min-h-dvh pt-(--header-height)">{children}</div>
        </div>
    )
}

export default DefaultLayout
