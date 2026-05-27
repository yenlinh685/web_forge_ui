import { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Đăng nhập | H9N',
    description: 'Đăng nhập vào tài khoản của bạn',
}

const LoginLayout = ({ children }: { children: React.ReactNode }) => {
    return <>{children}</>
}

export default LoginLayout
