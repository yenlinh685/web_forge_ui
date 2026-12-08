'use client'

import React, { useEffect, useState } from 'react'
import { toast } from 'sonner'

import BlogTagInput from './BlogTagInput'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import TiptapMarkdownEditor from '~/components/markdown-editor/TiptapMarkdownEditor'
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
import { queryKeys } from '~/lib/queryKey'
import * as blogService from '~/services/blogService'
import { BlogModel } from '~/types/blog.type'

interface BlogFormModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    blog?: BlogModel | null
    onSuccess?: (savedBlog: BlogModel) => void
}

const BlogFormModal: React.FC<BlogFormModalProps> = ({ open, onOpenChange, blog, onSuccess }) => {
    const queryClient = useQueryClient()
    const isEditMode = Boolean(blog)

    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [tags, setTags] = useState<string[]>([])
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    useEffect(() => {
        if (!open) return

        setTitle(blog?.title ?? '')
        setContent(blog?.content ?? '')
        setTags(blog?.tags?.map((tag) => tag.name) ?? [])
        setErrorMessage(null)
    }, [open, blog])

    const saveBlogMutation = useMutation({
        mutationFn: async (values: { title: string; content: string; tags: string[] }) => {
            if (blog) {
                return blogService.updateBlog({
                    blogId: blog.id,
                    title: values.title,
                    content: values.content,
                    tags: values.tags,
                })
            }

            return blogService.createBlog(values)
        },
        onSuccess: async (res) => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.all })
            if (blog) {
                await queryClient.invalidateQueries({ queryKey: queryKeys.blogs.detail(blog.slug) })
            }

            toast.success(isEditMode ? 'Cập nhật bài viết thành công!' : 'Đăng bài viết thành công!')
            setErrorMessage(null)
            onOpenChange(false)
            onSuccess?.(res.data)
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
        saveBlogMutation.mutate({
            title: trimmedTitle,
            content: trimmedContent,
            tags,
        })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
                <DialogHeader className="border-b px-6 py-4 pr-12">
                    <DialogTitle className="text-lg font-bold">
                        {isEditMode ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditMode
                            ? 'Cập nhật tiêu đề hoặc nội dung bài viết của bạn.'
                            : 'Chia sẻ kiến thức, kinh nghiệm hoặc câu chuyện học tập của bạn.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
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
                                disabled={saveBlogMutation.isPending}
                                autoFocus
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Thẻ bài viết (tối đa 5 tag)</Label>
                            <BlogTagInput
                                value={tags}
                                onChange={setTags}
                                disabled={saveBlogMutation.isPending}
                                enabled={open}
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
                                editorClassName="min-h-64 max-h-[45vh]"
                                imageUploadFolder="blogs"
                            />
                        </div>

                        {errorMessage && <p className="text-destructive text-sm font-medium">{errorMessage}</p>}
                    </div>

                    <DialogFooter className="border-t px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={saveBlogMutation.isPending}
                        >
                            Hủy
                        </Button>
                        <Button type="submit" disabled={saveBlogMutation.isPending} className="gap-2">
                            {saveBlogMutation.isPending && <Spinner className="size-4" />}
                            <span>{isEditMode ? 'Lưu thay đổi' : 'Đăng bài viết'}</span>
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default BlogFormModal
