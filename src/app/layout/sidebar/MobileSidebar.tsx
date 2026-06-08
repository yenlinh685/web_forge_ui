import { Menu, Plus, X } from 'lucide-react'

import { SIDEBAR_ITEMS } from './Sidebar'
import LogoutButton from '~/app/layout/sidebar/components/logout-button/LogOutButton'
import NavLink from '~/components/nav-link/NavLink'
import { Button } from '~/components/ui/button'
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '~/components/ui/drawer'

const MobileSidebar = () => {
    return (
        <Drawer direction="left">
            <DrawerTrigger asChild>
                <Button variant={'ghost'} size={'icon'} className="sm:hidden">
                    <Menu />
                </Button>
            </DrawerTrigger>

            <DrawerContent className="w-full! max-w-70!">
                <DrawerClose autoFocus asChild>
                    <Button variant={'ghost'} size={'icon'} className="absolute top-4 right-4">
                        <X size={28} className="size-5" />
                    </Button>
                </DrawerClose>
                <DrawerHeader>
                    <DrawerTitle className="font-bold">H9N</DrawerTitle>
                    <DrawerDescription>Learn - Build - Together</DrawerDescription>
                </DrawerHeader>

                <div className="mt-6 flex flex-col px-4 pt-0 pb-4">
                    <Button className="py-5">
                        <Plus />
                        Tạo dự án
                    </Button>

                    <div className="mt-8">
                        {SIDEBAR_ITEMS.map((item, index) => {
                            return (
                                <DrawerClose autoFocus asChild key={index}>
                                    <NavLink
                                        href={item.href}
                                        className="hover:bg-muted flex w-full items-center justify-start gap-2 rounded-md px-2 py-4 text-sm font-semibold"
                                        activeClassName="text-chart-5 bg-muted"
                                    >
                                        <item.icon className="size-5 font-bold" />
                                        {item.label}
                                    </NavLink>
                                </DrawerClose>
                            )
                        })}
                    </div>
                </div>

                <DrawerFooter>
                    <LogoutButton />
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

export default MobileSidebar
