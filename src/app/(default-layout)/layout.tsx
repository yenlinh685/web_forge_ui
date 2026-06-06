import { cookies } from 'next/headers'
import Image from 'next/image'
import Link from 'next/link'
import { Menu } from 'lucide-react'

import Interaction from '~/components/interaction/Interaction'
import { Button } from '~/components/ui/button'

const DefaultLayout = async ({ children }: { children: React.ReactNode }) => {
    const cookieStore = await cookies()

    return (
        <div className="min-h-dvh bg-[#F7F9FB]">
            <header className="fixed top-0 right-0 left-0 z-50 flex h-[--header-height] items-center justify-between border border-b bg-white px-4 py-4 sm:px-10">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-3">
                        <Button variant={'ghost'} size={'icon'} className="sm:hidden">
                            <Menu />
                        </Button>

                        <Link href="/">
                            <Image
                                src="/static/logo.png"
                                alt="logo"
                                className="min-w-9 shrink-0 cursor-pointer"
                                width={36}
                                height={36}
                                sizes="200px"
                                quality={100}
                                priority
                            />
                        </Link>
                        <h2 className="hidden text-sm font-bold uppercase sm:block">Learn - Build - Together</h2>
                    </div>
                </div>

                <Interaction accessToken={cookieStore.get('access_token')?.value} />
            </header>

            <div className="flex min-h-dvh flex-1 pt-(--header-height)">{children}</div>
        </div>
    )
}

export default DefaultLayout
