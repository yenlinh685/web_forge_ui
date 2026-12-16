'use client'

import React, { useEffect, useState } from 'react'
import { AlertCircle, Eye, EyeOff, KeyRound } from 'lucide-react'
import { toast } from 'sonner'

import { useMutation } from '@tanstack/react-query'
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
import handleApiError from '~/helper/handleApiError'
import * as meServices from '~/services/meServices'

interface ChangePasswordDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

const ChangePasswordDialog: React.FC<ChangePasswordDialogProps> = ({ open, onOpenChange }) => {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPasswords, setShowPasswords] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)

    useEffect(() => {
        if (open) {
            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setShowPasswords(false)
            setFormError(null)
        }
    }, [open])

    const mutation = useMutation({
        mutationFn: () =>
            meServices.changeMyPassword({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword,
            }),
        onSuccess: (res) => {
            toast.success(res.data?.message || 'Đổi mật khẩu thành công!')
            onOpenChange(false)
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setFormError(null)

        if (!currentPassword) {
            setFormError('Vui lòng nhập mật khẩu hiện tại.')
            return
        }

        if (newPassword.length < 6) {
            setFormError('Mật khẩu mới phải có ít nhất 6 ký tự.')
            return
        }

        if (newPassword !== confirmPassword) {
            setFormError('Mật khẩu xác nhận không khớp.')
            return
        }

        mutation.mutate()
    }

    const inputType = showPasswords ? 'text' : 'password'

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Đổi mật khẩu</DialogTitle>
                    <DialogDescription>
                        Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự) để bảo vệ tài khoản của bạn.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="current-password">
                            Mật khẩu hiện tại <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="current-password"
                                type={inputType}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Nhập mật khẩu hiện tại"
                                className="pr-9"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPasswords((v) => !v)}
                                aria-label={showPasswords ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer"
                            >
                                {showPasswords ? (
                                    <EyeOff className="size-4" aria-hidden="true" />
                                ) : (
                                    <Eye className="size-4" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="new-password">
                            Mật khẩu mới <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="new-password"
                            type={inputType}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Tối thiểu 6 ký tự"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="confirm-password">
                            Xác nhận mật khẩu mới <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="confirm-password"
                            type={inputType}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Nhập lại mật khẩu mới"
                        />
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
                                <KeyRound className="size-4" aria-hidden="true" />
                            )}
                            Cập nhật mật khẩu
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default ChangePasswordDialog
