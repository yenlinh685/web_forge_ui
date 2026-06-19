import React from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'

interface MarkdownProps {
    children: string
}

const Markdown: React.FC<MarkdownProps> = ({ children }) => {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                h1: ({ children }) => <h1 className="mb-2 text-3xl font-bold">{children}</h1>,
                h2: ({ children }) => <h2 className="mb-2 text-2xl font-bold">{children}</h2>,
                h3: ({ children }) => <h3 className="mb-1 text-lg font-bold">{children}</h3>,
                ul: ({ children }) => <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>,
                ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>,
                li: ({ children }) => <li className="mb-1 last:mb-0">{children}</li>,
                a: ({ href, children }) => (
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:underline dark:text-blue-400"
                    >
                        {children}
                    </a>
                ),
                code: ({ children }) => (
                    <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">{children}</code>
                ),
                blockquote: ({ children }) => (
                    <blockquote className="border-l-2 border-gray-300 pl-3 italic dark:border-gray-600">
                        {children}
                    </blockquote>
                ),
            }}
        >
            {children}
        </ReactMarkdown>
    )
}

export default Markdown
