import LoginForm from './LoginForm'

interface SearchParams {
    redirect_to?: string
}

const LoginPage = async ({ searchParams }: { searchParams: Promise<SearchParams> }) => {
    const params = await searchParams

    return <LoginForm searchParams={params} />
}

export default LoginPage
