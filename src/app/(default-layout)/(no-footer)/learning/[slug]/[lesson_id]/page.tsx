'use client'

import { useParams } from 'next/navigation'
import { ChevronsLeft, Menu } from 'lucide-react'

import LessonCoding from './components/LessonCoding'
import LessonVideo from './components/LessonVideo'
import { useQuery } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '~/components/ui/drawer'
import {
    Sidebar,
    SidebarHeader,
    SidebarMenuItem,
    SidebarProvider,
    SidebarTrigger,
    useSidebar,
} from '~/components/ui/sidebar'
import { Skeleton } from '~/components/ui/skeleton'
import { queryKeys } from '~/lib/queryKey'
import { cn } from '~/lib/utils'
import * as lessonServices from '~/services/lessonService'

const RightSidebarTrigger = () => {
    const { open, openMobile, setOpen, isMobile } = useSidebar()

    const isOpen = isMobile ? openMobile : open
    const handleOpen = () => {
        setOpen(true)
    }

    if (isOpen) return null

    return (
        <Button
            onClick={handleOpen}
            className={cn(
                'fixed top-[calc(var(--header-height)+20px)] right-0 z-50 -translate-y-1/2 rounded-r-none border-y border-l shadow-md active:translate-y-[calc(-50%+3px)]!',
                {
                    hidden: isMobile,
                },
            )}
            size="icon"
            variant="secondary"
        >
            <ChevronsLeft className="size-4" />
        </Button>
    )
}

const LessonPage = () => {
    const { lesson_id } = useParams()

    const { data: lesson } = useQuery({
        queryKey: queryKeys.lessons.detail(lesson_id as string),
        queryFn: () => lessonServices.getLessonDetail(lesson_id as string),
        enabled: !!lesson_id,
    })

    if (!lesson) {
        return (
            <div className="mx-auto grid max-w-400 grid-cols-1 gap-x-8 p-6 px-0 md:px-6 lg:grid-cols-12">
                <div className="col-span-1 lg:col-span-8">
                    <Skeleton className="h-10 w-2/3 rounded-lg" />
                    <Skeleton className="mt-4 aspect-video w-full rounded-2xl" />
                </div>
                <div className="hidden lg:col-span-4 lg:block">
                    <Skeleton className="h-6 w-1/3 rounded-md" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                    <Skeleton className="mt-4 h-40 w-full rounded-xl" />
                </div>
            </div>
        )
    }

    return (
        <SidebarProvider>
            <RightSidebarTrigger />

            <div className="w-full pb-18">
                {(() => {
                    switch (lesson?.data.type) {
                        case 'VIDEO':
                            return <LessonVideo lesson={lesson} />
                        case 'CODING':
                            return <LessonCoding lesson={lesson} />
                        // case 'QUIZ':
                        //     return <LessonQuiz lesson={lesson} />
                        default:
                            return null
                    }
                })()}
            </div>

            <Sidebar
                className="pt-(--header-height)"
                side="right"
                collapsible="offcanvas"
                variant="sidebar"
                style={
                    {
                        '--sidebar-width': '17.5rem',
                        '--sidebar-width-mobile': '0rem',
                    } as React.CSSProperties
                }
            >
                <SidebarTrigger />
                <SidebarHeader className="w-fit">
                    <SidebarMenuItem className="list-none text-base font-medium">Ghi chú</SidebarMenuItem>
                </SidebarHeader>
            </Sidebar>

            <footer className="rounded-0 border-border fixed right-0 bottom-0 left-0 z-50 flex justify-center gap-4 border-t bg-white p-2">
                <Button variant="outline" size="lg" className="rounded-0">
                    Bài học trước đó
                </Button>

                <Button
                    variant="default"
                    size="lg"
                    className="rounded-0"
                    disabled={!lesson.data.progress || lesson.data.progress.status !== 'COMPLETED'}
                >
                    Bài học tiếp theo
                </Button>

                <Drawer direction="right">
                    <DrawerTrigger asChild>
                        <Button
                            className="absolute top-1/2 right-4 -translate-y-1/2 active:translate-y-[calc(-50%+3px)]!"
                            size={'icon'}
                            variant={'secondary'}
                        >
                            <Menu />
                        </Button>
                    </DrawerTrigger>
                    <DrawerContent>
                        <DrawerHeader>
                            <DrawerTitle>Bài học, phòng học ...</DrawerTitle>
                        </DrawerHeader>
                    </DrawerContent>
                </Drawer>
            </footer>
        </SidebarProvider>
    )
}

export default LessonPage
