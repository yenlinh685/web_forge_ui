'use client'

import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { prism } from 'react-syntax-highlighter/dist/esm/styles/prism'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'

import { Button } from '../ui/button'

interface MarkdownProps {
    children: string
    allowHtml?: boolean
}

interface CodeBlockProps {
    language: string
    value: string
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, value }) => {
    const [copied, setCopied] = useState(false)

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error('Failed to copy text: ', err)
        }
    }

    return (
        <div className="group relative my-2 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
            <div className="absolute top-2 right-2 z-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <Button onClick={handleCopy} variant={'secondary'} size={'icon'}>
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
            </div>
            <SyntaxHighlighter
                style={prism}
                language={language}
                PreTag="div"
                showLineNumbers={true}
                className="my-0! rounded-lg! bg-[#f2f9ff]! px-4! py-3! text-sm!"
                codeTagProps={{
                    style: {
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        display: 'block',
                    },
                }}
                customStyle={{
                    overflowX: 'auto',
                    maxWidth: '100%',
                }}
            >
                {value}
            </SyntaxHighlighter>
        </div>
    )
}

const Markdown: React.FC<MarkdownProps> = ({ children, allowHtml = true }) => {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            // Content is written by users: rehypeSanitize must run after rehypeRaw to strip unsafe HTML (XSS)
            rehypePlugins={allowHtml ? [rehypeRaw, rehypeSanitize] : []}
            components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                h1: ({ children }) => <h1 className="mb-2 text-3xl font-bold">{children}</h1>,
                h2: ({ children }) => <h2 className="mb-2 text-2xl font-bold">{children}</h2>,
                h3: ({ children }) => <h3 className="mb-1 text-lg font-bold">{children}</h3>,
                ul: ({ children }) => <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>,
                ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>,
                li: ({ children }) => <li className="mb-1 last:mb-0">{children}</li>,
                a: ({ href, children }) => {
                    if (href?.startsWith('/user/')) {
                        return (
                            <Link
                                href={{ pathname: href }}
                                className="bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center rounded px-1.5 py-0.5 font-medium no-underline transition-colors"
                            >
                                {children}
                            </Link>
                        )
                    }

                    return (
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline dark:text-blue-400"
                        >
                            {children}
                        </a>
                    )
                },
                code: ({ className, children, ...props }) => {
                    const match = /language-(\w+)/.exec(className || '')
                    const rawContent = String(children)
                    const codeString = rawContent.replace(/\n$/, '')

                    if (match) {
                        return <CodeBlock language={match[1]} value={codeString} />
                    }

                    if (rawContent.includes('\n')) {
                        return <CodeBlock language="text" value={codeString} />
                    }

                    return (
                        <code className="rounded bg-cyan-200/60 px-1 py-0.5 text-[0.9em]" {...props}>
                            {children}
                        </code>
                    )
                },
                pre: ({ children }) => <>{children}</>,
                blockquote: ({ children }) => (
                    <blockquote className="my-3 border-l-4 border-gray-300 pl-3 text-gray-600 italic dark:border-gray-600 dark:text-gray-300">
                        {children}
                    </blockquote>
                ),
                table: ({ children }) => (
                    <div className="my-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                        <table className="w-full border-collapse text-left text-sm">{children}</table>
                    </div>
                ),
                thead: ({ children }) => <thead className="bg-gray-50 dark:bg-gray-900">{children}</thead>,
                tbody: ({ children }) => (
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">{children}</tbody>
                ),
                tr: ({ children }) => (
                    <tr className="border-b border-gray-200 last:border-b-0 dark:border-gray-800">{children}</tr>
                ),
                th: ({ children }) => (
                    <th className="border-r border-gray-200 px-3 py-2 font-semibold text-gray-900 last:border-r-0 dark:border-gray-800 dark:text-gray-100">
                        {children}
                    </th>
                ),
                td: ({ children }) => (
                    <td className="border-r border-gray-200 px-3 py-2 text-gray-700 last:border-r-0 dark:border-gray-800 dark:text-gray-300">
                        {children}
                    </td>
                ),
                del: ({ children }) => <del className="text-gray-500 line-through">{children}</del>,
                input: ({ type, checked, ...props }) => {
                    if (type === 'checkbox') {
                        return (
                            <input
                                type="checkbox"
                                checked={Boolean(checked)}
                                readOnly
                                className="accent-primary mr-2 inline-block size-4 cursor-default align-middle"
                                {...props}
                            />
                        )
                    }

                    return <input type={type} {...props} />
                },
                img: ({ src, alt }) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={src}
                        alt={alt || ''}
                        loading="lazy"
                        className="my-3 max-h-125 max-w-full rounded-lg border border-gray-200 object-contain dark:border-gray-800"
                    />
                ),
                hr: () => <hr className="my-3" />,
            }}
        >
            {children}
        </ReactMarkdown>
    )
}

export default Markdown
