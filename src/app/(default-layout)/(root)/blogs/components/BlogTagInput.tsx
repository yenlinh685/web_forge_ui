'use client'

import React, { useState } from 'react'
import { Hash, Plus, X } from 'lucide-react'
import { useDebounce } from 'use-debounce'

import { useQuery } from '@tanstack/react-query'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { queryKeys } from '~/lib/queryKey'
import * as blogService from '~/services/blogService'

const MAX_TAGS = 5

interface BlogTagInputProps {
    value: string[]
    onChange: (tags: string[]) => void
    disabled?: boolean
    enabled?: boolean
}

const BlogTagInput: React.FC<BlogTagInputProps> = ({ value, onChange, disabled = false, enabled = true }) => {
    const [inputValue, setInputValue] = useState('')
    const [debouncedQuery] = useDebounce(inputValue.trim(), 250)

    const { data: tagsResponse } = useQuery({
        queryKey: queryKeys.blogs.tags({ q: debouncedQuery || undefined, limit: 10 }),
        queryFn: () => blogService.getBlogTags({ q: debouncedQuery || undefined, limit: 10 }),
        enabled,
        staleTime: 60 * 1000,
    })

    const normalizeTagKey = (name: string) => name.trim().toLowerCase()
    const selectedKeys = new Set(value.map(normalizeTagKey))

    const addTag = (rawName: string) => {
        const trimmed = rawName.trim().replace(/\s+/g, ' ').slice(0, 50)
        if (!trimmed || value.length >= MAX_TAGS) return

        if (selectedKeys.has(normalizeTagKey(trimmed))) {
            setInputValue('')
            return
        }

        onChange([...value, trimmed])
        setInputValue('')
    }

    const removeTag = (indexToRemove: number) => {
        onChange(value.filter((_, index) => index !== indexToRemove))
    }

    const suggestedTags = (tagsResponse?.data ?? []).filter((tag) => !selectedKeys.has(normalizeTagKey(tag.name)))
    const trimmedInput = inputValue.trim().replace(/\s+/g, ' ')
    const canCreateCustom =
        Boolean(trimmedInput) &&
        value.length < MAX_TAGS &&
        !selectedKeys.has(normalizeTagKey(trimmedInput)) &&
        !suggestedTags.some((tag) => normalizeTagKey(tag.name) === normalizeTagKey(trimmedInput))

    return (
        <div className="space-y-2.5">
            {/* Danh sách tag đã chọn */}
            {value.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {value.map((tagName, index) => (
                        <span
                            key={`${tagName}-${index}`}
                            className="bg-chart-4/10 text-chart-4 border-chart-4/25 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
                        >
                            <Hash className="size-3" />
                            <span>{tagName}</span>
                            <button
                                type="button"
                                disabled={disabled}
                                aria-label={`Bỏ tag ${tagName}`}
                                onClick={() => removeTag(index)}
                                className="hover:text-foreground ml-0.5 rounded-full p-0.5 transition-colors"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Ô nhập tìm hoặc tạo tag mới */}
            <div className="flex items-center gap-2">
                <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault()
                            if (trimmedInput) {
                                addTag(trimmedInput)
                            }
                        }
                    }}
                    placeholder={
                        value.length >= MAX_TAGS
                            ? `Đã đạt tối đa ${MAX_TAGS} tag`
                            : 'Nhập tên tag (ví dụ: ReactJS, TypeScript) rồi nhấn Enter...'
                    }
                    maxLength={50}
                    disabled={disabled || value.length >= MAX_TAGS}
                />
                {canCreateCustom && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled}
                        onClick={() => addTag(trimmedInput)}
                        className="shrink-0 gap-1"
                    >
                        <Plus className="size-3.5" />
                        <span>Thêm</span>
                    </Button>
                )}
            </div>

            {/* Gợi ý tag có sẵn */}
            {value.length < MAX_TAGS && (suggestedTags.length > 0 || canCreateCustom) && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted-foreground text-xs">Gợi ý:</span>
                    {canCreateCustom && (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => addTag(trimmedInput)}
                            className="border-chart-4/40 bg-chart-4/5 text-chart-4 hover:bg-chart-4/15 inline-flex items-center gap-1 rounded-full border border-dashed px-2.5 py-0.5 text-xs font-medium transition-colors"
                        >
                            <Plus className="size-3" />
                            <span>Tạo &ldquo;{trimmedInput}&rdquo;</span>
                        </button>
                    )}
                    {suggestedTags.map((tag) => (
                        <button
                            key={tag.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => addTag(tag.name)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
                        >
                            <Hash className="size-3 text-slate-400" />
                            <span>{tag.name}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

export default BlogTagInput
