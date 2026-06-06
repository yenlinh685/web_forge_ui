'use client'

import { useRouter } from 'next/navigation'
import { LogOut, Settings, User } from 'lucide-react'

import { Button } from '../ui/button'
import UserAvatar from '../user-avatar/UserAvatar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import handleApiError from '~/helper/handleApiError'
import { selectCurrentUser } from '~/redux/selector'
import { useAppSelector } from '~/redux/types'
import * as authServices from '~/services/authService'

interface InteractionProps {
    accessToken?: string
}

const Interaction = ({ accessToken }: InteractionProps) => {
    const router = useRouter()

    const currentUser = useAppSelector(selectCurrentUser)

    const handleLogOut = async () => {
        try {
            await authServices.logOut()

            window.location.reload()
        } catch (error) {
            handleApiError(error)
        }
    }

    return (
        <div>
            {currentUser || accessToken ? (
                <div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <div>
                                <UserAvatar src={currentUser?.avatar_url} fullName={currentUser?.full_name} />
                            </div>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-45">
                            <DropdownMenuGroup>
                                <DropdownMenuItem>
                                    <User />
                                    Hồ sơ của tôi
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                    <Settings />
                                    Cài đặt tài khoản
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={handleLogOut}>
                                <LogOut />
                                Đăng xuất
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            ) : (
                <div className="flex items-center gap-2">
                    <Button
                        variant={'ghost'}
                        className="w-27.5"
                        onClick={() => router.push(`/auth/login?redirect_to=${window.location.pathname}`)}
                    >
                        Đăng nhập
                    </Button>
                    <Button
                        variant={'default'}
                        className="w-27.5"
                        onClick={() => router.push(`/auth/register?redirect_to=${window.location.pathname}`)}
                    >
                        Đăng ký
                    </Button>
                </div>
            )}
        </div>
    )
}

export default Interaction
