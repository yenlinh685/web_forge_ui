import type { Metadata } from 'next'
import { Geist, Geist_Mono, Inter } from 'next/font/google'

import './globals.css'
import 'moment/locale/vi'
import ReduxProvider from '~/components/redux-provider/ReduxProvider'
import { Toaster } from '~/components/ui/sonner'
import { TooltipProvider } from '~/components/ui/tooltip'
import { cn } from '~/lib/utils'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

const geistSans = Geist({
    variable: '--font-geist-sans',
    subsets: ['latin'],
})

const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
})

export const metadata: Metadata = {
    title: 'Home | H9N',
    description: 'Home | H9N',
}

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html
            lang="en"
            data-scroll-behavior="smooth"
            className={cn('h-full', 'antialiased', geistSans.variable, geistMono.variable, 'font-sans', inter.variable)}
        >
            <body className="flex min-h-full flex-col">
                <>
                    <ReduxProvider>
                        <TooltipProvider>{children}</TooltipProvider>
                        <Toaster />
                    </ReduxProvider>
                </>
            </body>
        </html>
    )
}
