const DefaultLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <>
            <main className="pt-[--header-height]">{children}</main>
        </>
    )
}

export default DefaultLayout
