'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Camera, Save } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import UserAvatar from '~/components/user-avatar/UserAvatar'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import { setCurrentUser } from '~/redux/slices/userSlice'
import { useAppDispatch } from '~/redux/types'
import * as meServices from '~/services/meServices'
import { uploadImageToS3, validateImageFile } from '~/services/s3Service'
import { UserModel } from '~/types/user.type'

interface EditProfileDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    user: UserModel
    currentNicknameRoute: string
}

const NICKNAME_REGEX = /^[a-zA-Z0-9._-]+$/

const EditProfileDialog: React.FC<EditProfileDialogProps> = ({ open, onOpenChange, user, currentNicknameRoute }) => {
    const router = useRouter()
    const dispatch = useAppDispatch()
    const queryClient = useQueryClient()

    const fileInputRef = useRef<HTMLInputElement | null>(null)
    const blobUrlRef = useRef<string | null>(null)

    const [firstName, setFirstName] = useState(user.first_name || '')
    const [lastName, setLastName] = useState(user.last_name || '')
    const [nickname, setNickname] = useState(user.nickname || '')
    const [pendingFile, setPendingFile] = useState<File | null>(null)
    const [avatarPreview, setAvatarPreview] = useState(user.avatar_url || '')
    const [formError, setFormError] = useState<string | null>(null)

    useEffect(() => {
        if (open) {
            setFirstName(user.first_name || '')
            setLastName(user.last_name || '')
            setNickname(user.nickname || '')
            setPendingFile(null)
            setAvatarPreview(user.avatar_url || '')
            setFormError(null)
        }
    }, [open, user])

    useEffect(() => {
        return () => {
            if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current)
            }
        }
    }, [])

    const handleSelectAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            validateImageFile(file)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Ảnh đại diện không hợp lệ')
            e.target.value = ''
            return
        }

        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current)
        }
        const localUrl = URL.createObjectURL(file)
        blobUrlRef.current = localUrl

        setPendingFile(file)
        setAvatarPreview(localUrl)
        setFormError(null)
        e.target.value = ''
    }

    const mutation = useMutation({
        mutationFn: async (payload: { first_name: string; last_name: string; nickname: string }) => {
            let uploadId: string | undefined

            if (pendingFile) {
                const uploaded = await uploadImageToS3(pendingFile, 'avatars')
                uploadId = uploaded.upload_id
            }

            return meServices.updateMe({
                ...payload,
                ...(uploadId ? { upload_id: uploadId } : {}),
            })
        },
        onSuccess: async (res) => {
            const updatedUser = res.data
            dispatch(setCurrentUser(updatedUser))

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
                queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all }),
            ])

            toast.success('Đã cập nhật hồ sơ cá nhân!')
            onOpenChange(false)

            if (updatedUser.nickname && updatedUser.nickname !== currentNicknameRoute) {
                router.replace(`/user/${encodeURIComponent(updatedUser.nickname)}`)
            }
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setFormError(null)

        const trimmedFirst = firstName.trim()
        const trimmedLast = lastName.trim()
        const trimmedNickname = nickname.trim()

        if (!trimmedLast) {
            setFormError('Vui lòng nhập Tên của bạn.')
            return
        }

        if (trimmedNickname.length < 3 || trimmedNickname.length > 40) {
            setFormError('Nickname phải có độ dài từ 3 đến 40 ký tự.')
            return
        }

        if (!NICKNAME_REGEX.test(trimmedNickname)) {
            setFormError('Nickname chỉ được chứa chữ cái không dấu, số và ký tự ., _, -.')
            return
        }

        mutation.mutate({
            first_name: trimmedFirst,
            last_name: trimmedLast,
            nickname: trimmedNickname,
        })
    }

    const previewFullName = `${firstName} ${lastName}`.trim() || user.full_name || user.nickname

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Chỉnh sửa hồ sơ cá nhân</DialogTitle>
                    <DialogDescription>
                        Cập nhật ảnh đại diện, họ tên và đường dẫn nickname hiển thị công khai trên H9N.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Avatar picker */}
                    <div className="bg-muted/30 border-border flex items-center gap-4 rounded-xl border p-3.5">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleSelectAvatar}
                            className="hidden"
                        />

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="group relative shrink-0 cursor-pointer rounded-full focus:outline-none"
                            aria-label="Chọn ảnh đại diện mới"
                        >
                            <UserAvatar
                                src={avatarPreview || undefined}
                                fullName={previewFullName}
                                className="border-border size-16 border text-lg"
                            />
                            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                <Camera className="size-5" aria-hidden="true" />
                            </span>
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-foreground text-sm font-semibold">Ảnh đại diện</p>
                            <p className="text-muted-foreground text-xs">
                                Hỗ trợ JPG, PNG, WEBP, GIF tối đa 5MB.
                                {pendingFile ? ' Ảnh sẽ được tải lên khi bấm Lưu.' : ''}
                            </p>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={mutation.isPending}
                                onClick={() => fileInputRef.current?.click()}
                                className="mt-1 h-7 text-xs"
                            >
                                Chọn ảnh mới
                            </Button>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="profile-first-name">Họ và tên đệm</Label>
                            <Input
                                id="profile-first-name"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                placeholder="VD: Nguyễn Văn"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="profile-last-name">
                                Tên <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="profile-last-name"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                placeholder="VD: An"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="profile-nickname">
                            Nickname (URL cá nhân) <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="profile-nickname"
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            placeholder="VD: nguyenvanan"
                        />
                        <p className="text-muted-foreground text-[11px]">
                            Trang cá nhân của bạn: <span className="font-mono">/user/{nickname.trim() || '...'}</span>
                        </p>
                    </div>

                    {formError && (
                        <div
                            role="alert"
                            className="border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
                        >
                            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                            <span>{formError}</span>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={mutation.isPending}
                            onClick={() => onOpenChange(false)}
                        >
                            Hủy
                        </Button>
                        <Button type="submit" disabled={mutation.isPending} className="gap-2">
                            {mutation.isPending ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Lưu thay đổi
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default EditProfileDialog
