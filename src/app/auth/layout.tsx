import { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Authentication | H9N',
    description: 'Authentication page | H9N',
}

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
    return <>{children}</>
}

export default AuthLayout
