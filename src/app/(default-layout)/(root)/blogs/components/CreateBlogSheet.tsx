'use client'

import React, { useState } from 'react'
import { toast } from 'sonner'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '~/components/ui/sheet'
import { Spinner } from '~/components/ui/spinner'
import handleApiError from '~/helper/handleApiError'
import { queryKeys } from '~/lib/queryKey'
import * as blogService from '~/services/blogService'

interface CreateBlogSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreated?: () => void
}

const CreateBlogSheet: React.FC<CreateBlogSheetProps> = ({ open, onOpenChange, onCreated }) => {
    const queryClient = useQueryClient()

    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const createBlogMutation = useMutation({
        mutationFn: blogService.createBlog,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all })
            toast.success('Đăng bài viết thành công!')
            setTitle('')
            setContent('')
            setErrorMessage(null)
            onOpenChange(false)
            onCreated?.()
        },
        onError: (error) => {
            handleApiError(error)
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        const trimmedTitle = title.trim()
        const trimmedContent = content.trim()

        if (!trimmedTitle) {
            setErrorMessage('Vui lòng nhập tiêu đề bài viết')
            return
        }

        if (!trimmedContent) {
            setErrorMessage('Vui lòng nhập nội dung bài viết')
            return
        }

        setErrorMessage(null)
        createBlogMutation.mutate({
            title: trimmedTitle,
            content: trimmedContent,
        })
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
                <SheetHeader className="border-b px-6 py-4">
                    <SheetTitle className="text-lg font-bold">Tạo bài viết mới</SheetTitle>
                    <SheetDescription>Chia sẻ kiến thức, kinh nghiệm hoặc câu chuyện học tập của bạn.</SheetDescription>
                </SheetHeader>

                <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        <div className="space-y-2">
                            <Label htmlFor="blog-title" className="text-sm font-medium">
                                Tiêu đề bài viết
                            </Label>
                            <Input
                                id="blog-title"
                                value={title}
                                onChange={(e) => {
                                    setTitle(e.target.value)
                                    if (errorMessage) setErrorMessage(null)
                                }}
                                placeholder="Nhập tiêu đề hấp dẫn cho bài viết..."
                                maxLength={255}
                                disabled={createBlogMutation.isPending}
                                autoFocus
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Nội dung</Label>
                            <TiptapMarkdownEditor
                                value={content}
                                onChange={(markdown) => {
                                    setContent(markdown)
                                    if (errorMessage) setErrorMessage(null)
                                }}
                                placeholder="Viết nội dung bài viết của bạn (hỗ trợ Markdown, dán hoặc kéo thả ảnh)..."
                                editorClassName="min-h-64 max-h-[50vh]"
                                imageUploadFolder="blogs"
                            />
                        </div>

                        {errorMessage && <p className="text-destructive text-sm font-medium">{errorMessage}</p>}
                    </div>

                    <SheetFooter className="flex-row items-center justify-end gap-2 border-t px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={createBlogMutation.isPending}
                        >
                            Hủy
                        </Button>
                        <Button type="submit" disabled={createBlogMutation.isPending} className="gap-2">
                            {createBlogMutation.isPending && <Spinner className="size-4" />}
                            <span>Đăng bài viết</span>
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    )
}

export default CreateBlogSheet
