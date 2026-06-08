'use client'

import { Search as SearchIcon } from 'lucide-react'

import { Input } from '~/components/ui/input'
import { cn } from '~/lib/utils'

interface SearchProps {
    className?: string
}

const Search = ({ className = '' }: SearchProps) => {
    return (
        <div className={cn('relative w-full max-w-100', className)}>
            <SearchIcon size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-600" />
            <Input placeholder="Tìm kiếm khóa học ..." className="w-full rounded-full py-5 pl-9" />
        </div>
    )
}

export default Search
