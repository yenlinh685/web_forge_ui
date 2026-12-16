'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { emmetCSS, emmetHTML, emmetJSX } from 'emmet-monaco-es'
import {
    AlertCircle,
    Check,
    Eye,
    FileCode2,
    FlaskConical,
    Globe,
    Lock,
    Pencil,
    Play,
    Plus,
    RefreshCw,
    Sparkles,
    Square,
    Trash2,
    Unlock,
    X,
} from 'lucide-react'
import type * as Monaco from 'monaco-editor'
import { toast } from 'sonner'

import Editor from '@monaco-editor/react'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Spinner } from '~/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { getFileIcon, getMonacoLanguage } from '~/helper/editor'
import { cn } from '~/lib/utils'
import { streamGenerateCodingTestCases } from '~/services/lessonService'

export interface CodingFileDraft {
    key: string
    file_name: string
    code: string
    read_only: boolean
}

export interface TestCaseDraft {
    key: string
    name: string
    assertion: string
}

interface TestRunResult {
    key: string
    passed: boolean | null
    message?: string
}

interface AdminCodingWorkspaceProps {
    lessonKey: string
    lessonTitle?: string
    lessonContent?: string
    hints: string
    onHintsChange: (hints: string) => void
    files: CodingFileDraft[]
    onFilesChange: React.Dispatch<React.SetStateAction<CodingFileDraft[]>>
    testCases: TestCaseDraft[]
    onTestCasesChange: React.Dispatch<React.SetStateAction<TestCaseDraft[]>>
}

const ASSERTION_SNIPPET = `() => {\n  const el = document.querySelector('h1');\n  assert.notEqual(el, null, 'Phải có thẻ h1');\n}`

const makeKey = () => Math.random().toString(36).slice(2, 10)

const buildHtmlPreview = (files: CodingFileDraft[]) => {
    const htmlFile = files.find((f) => f.file_name.endsWith('.html'))
    if (!htmlFile) return null

    const cssTags = files
        .filter((f) => f.file_name.endsWith('.css'))
        .map((f) => `<style>${f.code}</style>`)
        .join('\n')
    const jsTags = files
        .filter((f) => f.file_name.endsWith('.js'))
        .map((f) => `<script>${f.code}</script>`)
        .join('\n')

    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${cssTags}
</head>
<body>
    ${htmlFile.code}
    ${jsTags}
</body>
</html>`
}

let isMonacoConfigured = false

const configureMonaco = (monaco: typeof Monaco) => {
    if (isMonacoConfigured) return
    isMonacoConfigured = true

    emmetHTML(monaco)
    emmetCSS(monaco)
    emmetJSX(monaco)

    monaco.typescript.typescriptDefaults.setCompilerOptions({
        target: monaco.typescript.ScriptTarget.Latest,
        allowNonTsExtensions: true,
        moduleResolution: monaco.typescript.ModuleResolutionKind.NodeJs,
        module: monaco.typescript.ModuleKind.CommonJS,
        noEmit: true,
        esModuleInterop: true,
        jsx: monaco.typescript.JsxEmit.React,
        reactNamespace: 'React',
        allowJs: true,
    })

    monaco.typescript.typescriptDefaults.setDiagnosticsOptions({
        noSemanticValidation: false,
        noSyntaxValidation: false,
    })

    monaco.typescript.javascriptDefaults.addExtraLib(
        `declare const assert: {
    equal: (actual: unknown, expected: unknown, message: string) => void;
    notEqual: (actual: unknown, expected: unknown, message: string) => void;
};`,
        'ts:h9n-assert.d.ts',
    )
}

const FileTabIcon: React.FC<{ fileName: string }> = ({ fileName }) => {
    const [hasError, setHasError] = useState(false)

    if (hasError) {
        return <FileCode2 className="size-3.5 shrink-0 text-sky-400" aria-hidden="true" />
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={getFileIcon(fileName)}
            alt={fileName}
            width={14}
            height={14}
            onError={() => setHasError(true)}
            className="size-3.5 shrink-0"
        />
    )
}

const AdminCodingWorkspace: React.FC<AdminCodingWorkspaceProps> = ({
    lessonKey,
    lessonTitle = '',
    lessonContent = '',
    hints,
    onHintsChange,
    files,
    onFilesChange,
    testCases,
    onTestCasesChange,
}) => {
    const iframeRunnerRef = useRef<HTMLIFrameElement | null>(null)
    const aiAbortControllerRef = useRef<AbortController | null>(null)
    const [activeFileKey, setActiveFileKey] = useState<string>(() => files[0]?.key ?? '')
    const [rightTab, setRightTab] = useState<'preview' | 'testcase'>('preview')
    const [previewRefreshNonce, setPreviewRefreshNonce] = useState(0)
    const [debouncedFiles, setDebouncedFiles] = useState<CodingFileDraft[]>(files)

    // Add / rename file inline on tab bar
    const [isAddingFile, setIsAddingFile] = useState(false)
    const [newFileName, setNewFileName] = useState('')
    const [renamingKey, setRenamingKey] = useState<string | null>(null)
    const [renamingValue, setRenamingValue] = useState('')

    // Test runner state
    const [isRunningTests, setIsRunningTests] = useState(false)
    const [testResults, setTestResults] = useState<Record<string, TestRunResult>>({})

    // AI test case streaming state
    const [isGeneratingAi, setIsGeneratingAi] = useState(false)
    const [aiMode, setAiMode] = useState<'replace' | 'append'>('replace')
    const [aiModelName, setAiModelName] = useState<string | null>(null)
    const [aiStreamedCount, setAiStreamedCount] = useState(0)
    const [aiCharCount, setAiCharCount] = useState(0)
    const [aiError, setAiError] = useState<string | null>(null)

    useEffect(() => {
        return () => {
            aiAbortControllerRef.current?.abort()
        }
    }, [])

    const resolvedActiveKey = useMemo(() => {
        if (files.some((f) => f.key === activeFileKey)) return activeFileKey
        return files[0]?.key ?? ''
    }, [files, activeFileKey])

    const activeFile = useMemo(() => files.find((f) => f.key === resolvedActiveKey) ?? null, [files, resolvedActiveKey])

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedFiles(files)
        }, 250)
        return () => clearTimeout(timer)
    }, [files])

    const previewHtml = useMemo(
        () => buildHtmlPreview(debouncedFiles),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [debouncedFiles, previewRefreshNonce],
    )

    const previewUrl = useMemo(() => {
        if (!previewHtml || typeof URL === 'undefined') return null
        const blob = new Blob([previewHtml], { type: 'text/html' })
        return URL.createObjectURL(blob)
    }, [previewHtml])

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl)
            }
        }
    }, [previewUrl])

    const handleAddFile = () => {
        const trimmed = newFileName.trim()
        if (!trimmed) return
        if (files.some((f) => f.file_name.toLowerCase() === trimmed.toLowerCase())) return

        const created: CodingFileDraft = {
            key: makeKey(),
            file_name: trimmed,
            code: '',
            read_only: false,
        }
        onFilesChange((prev) => [...prev, created])
        setActiveFileKey(created.key)
        setNewFileName('')
        setIsAddingFile(false)
    }

    const handleRenameFile = (key: string) => {
        const trimmed = renamingValue.trim()
        if (!trimmed) {
            setRenamingKey(null)
            return
        }
        onFilesChange((prev) => prev.map((f) => (f.key === key ? { ...f, file_name: trimmed } : f)))
        setRenamingKey(null)
    }

    const handleRunTestCases = async () => {
        const iframe = iframeRunnerRef.current
        if (!iframe) return

        const html = buildHtmlPreview(files)
        if (!html) {
            const missingHtml: Record<string, TestRunResult> = {}
            testCases.forEach((tc) => {
                missingHtml[tc.key] = {
                    key: tc.key,
                    passed: false,
                    message: 'Cần có ít nhất 1 file .html để chạy thử test case.',
                }
            })
            setTestResults(missingHtml)
            setRightTab('testcase')
            return
        }

        setIsRunningTests(true)
        setRightTab('testcase')

        try {
            iframe.srcdoc = html
            await new Promise<void>((resolve) => {
                iframe.onload = () => resolve()
            })

            interface IframeWindow extends Window {
                assert: {
                    equal: (actual: unknown, expected: unknown, message: string) => void
                    notEqual: (actual: unknown, expected: unknown, message: string) => void
                }
                Function: typeof Function
            }

            const iframeWindow = iframe.contentWindow as IframeWindow
            iframeWindow.assert = {
                equal: (actual, expected, message) => {
                    if (actual !== expected) {
                        throw new Error(message || `Kỳ vọng ${String(expected)} nhưng nhận được ${String(actual)}`)
                    }
                },
                notEqual: (actual, expected, message) => {
                    if (actual === expected) {
                        throw new Error(message || `Giá trị không được bằng ${String(expected)}`)
                    }
                },
            }

            const nextResults: Record<string, TestRunResult> = {}
            for (const tc of testCases) {
                try {
                    const fn = new iframeWindow.Function(`return (${tc.assertion})`)()
                    await fn.call(iframeWindow)
                    nextResults[tc.key] = { key: tc.key, passed: true }
                } catch (err) {
                    nextResults[tc.key] = {
                        key: tc.key,
                        passed: false,
                        message: err instanceof Error ? err.message : String(err),
                    }
                }
            }
            setTestResults(nextResults)
        } finally {
            setIsRunningTests(false)
        }
    }

    const handleStopAiGeneration = () => {
        aiAbortControllerRef.current?.abort()
    }

    const handleGenerateAiTestCases = async () => {
        if (isGeneratingAi) return

        const trimmedTitle = lessonTitle.trim()
        const trimmedContent = lessonContent.trim()

        if (!trimmedTitle) {
            const msg = 'Vui lòng nhập Tiêu đề bài học trước khi dùng AI sinh test case.'
            setAiError(msg)
            setRightTab('testcase')
            toast.error(msg)
            return
        }

        if (!trimmedContent) {
            const msg = 'Vui lòng nhập Đề bài & Hướng dẫn thực hành trước khi dùng AI sinh test case.'
            setAiError(msg)
            setRightTab('testcase')
            toast.error(msg)
            return
        }

        if (files.length === 0) {
            const msg = 'Cần có ít nhất 1 file code khởi tạo để AI phân tích cấu trúc.'
            setAiError(msg)
            setRightTab('testcase')
            toast.error(msg)
            return
        }

        const effectiveMode: 'replace' | 'append' = testCases.length > 0 ? aiMode : 'replace'
        const previousTestCases = testCases
        let receivedAnyFromStream = false

        const controller = new AbortController()
        aiAbortControllerRef.current = controller

        setRightTab('testcase')
        setIsGeneratingAi(true)
        setAiError(null)
        setAiModelName(null)
        setAiStreamedCount(0)
        setAiCharCount(0)
        setTestResults({})

        try {
            await streamGenerateCodingTestCases({
                payload: {
                    title: trimmedTitle,
                    content: trimmedContent,
                    hints: hints.trim() || null,
                    files: files.map((file) => ({
                        file_name: file.file_name.trim(),
                        code: file.code,
                        read_only: file.read_only,
                    })),
                    existing_test_cases:
                        effectiveMode === 'append'
                            ? testCases.map((tc) => ({
                                  name: tc.name,
                                  assertion: tc.assertion,
                              }))
                            : undefined,
                    mode: effectiveMode,
                },
                signal: controller.signal,
                onStart: ({ model, mode }) => {
                    setAiModelName(model)
                    if (mode === 'replace') {
                        onTestCasesChange([])
                    }
                },
                onChunk: ({ total_length }) => {
                    setAiCharCount(total_length)
                },
                onTestCase: ({ test_case }) => {
                    receivedAnyFromStream = true
                    setAiStreamedCount((prev) => prev + 1)
                    onTestCasesChange((prev) => [
                        ...prev,
                        {
                            key: makeKey(),
                            name: test_case.name,
                            assertion: test_case.assertion,
                        },
                    ])
                },
                onDone: ({ count }) => {
                    toast.success(`Đã sinh ${count} test case bằng Google AI Studio!`)
                },
            })
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                toast.info('Đã dừng sinh test case AI.')
                return
            }

            if (effectiveMode === 'replace' && !receivedAnyFromStream) {
                onTestCasesChange(previousTestCases)
            }

            const message = err instanceof Error ? err.message : 'Không thể sinh test case từ Google AI Studio.'
            setAiError(message)
            toast.error(message)
        } finally {
            if (aiAbortControllerRef.current === controller) {
                aiAbortControllerRef.current = null
            }
            setIsGeneratingAi(false)
        }
    }

    const passedCount = testCases.filter((tc) => testResults[tc.key]?.passed === true).length
    const hasHtmlFile = files.some((f) => f.file_name.endsWith('.html'))

    return (
        <div className="border-border bg-muted/20 space-y-4 rounded-xl border p-4">
            <iframe ref={iframeRunnerRef} title="admin-coding-test-runner" className="hidden" />

            {/* Hints */}
            <div className="space-y-1.5">
                <Label htmlFor={`coding-hints-${lessonKey}`}>Gợi ý bài tập cho học viên (Hints)</Label>
                <Input
                    id={`coding-hints-${lessonKey}`}
                    value={hints}
                    onChange={(e) => onHintsChange(e.target.value)}
                    placeholder="VD: Sử dụng thẻ <h1> và thuộc tính color trong CSS..."
                />
            </div>

            {/* Split Coding Studio: Monaco Editor + Preview & Test Runner */}
            <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label>
                        Trình soạn code khởi tạo, Preview &amp; Chạy thử <span className="text-destructive">*</span>
                    </Label>
                    <div className="flex flex-wrap items-center gap-2">
                        {isGeneratingAi ? (
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={handleStopAiGeneration}
                                className="h-8 gap-1.5 text-xs"
                            >
                                <Square className="size-3 fill-current" aria-hidden="true" />
                                Dừng AI ({aiStreamedCount})
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void handleGenerateAiTestCases()}
                                className="border-chart-5/40 bg-chart-5/10 text-chart-5 hover:bg-chart-5/15 hover:text-chart-5 h-8 gap-1.5 text-xs font-semibold"
                            >
                                <Sparkles className="size-3.5" aria-hidden="true" />
                                Sinh test case AI
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setRightTab('preview')
                                setPreviewRefreshNonce((n) => n + 1)
                            }}
                            className="h-8 gap-1.5 text-xs"
                        >
                            <Eye className="size-3.5" aria-hidden="true" />
                            Preview
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={testCases.length === 0 || isRunningTests || isGeneratingAi}
                            onClick={() => void handleRunTestCases()}
                            className="h-8 gap-1.5 text-xs"
                        >
                            {isRunningTests ? (
                                <Spinner className="size-3.5" />
                            ) : (
                                <Play className="size-3.5" aria-hidden="true" />
                            )}
                            Chạy thử ({testCases.length})
                        </Button>
                    </div>
                </div>

                <div className="border-border bg-card grid overflow-hidden rounded-xl border lg:grid-cols-12">
                    {/* Left: Monaco Editor + File Tabs */}
                    <div className="border-border flex flex-col border-b lg:col-span-7 lg:border-r lg:border-b-0">
                        {/* Tab Bar */}
                        <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-700 bg-(--editor-tab-bg) px-1.5 py-1 text-white select-none">
                            {files.map((file) => {
                                const isActive = file.key === resolvedActiveKey
                                const isRenaming = renamingKey === file.key

                                return (
                                    <div
                                        key={file.key}
                                        className={cn(
                                            'group flex items-center gap-1.5 rounded-t-md px-2.5 py-1.5 text-xs transition-colors',
                                            isActive
                                                ? 'border-chart-2 border-b-2 bg-[#1e1e1e] font-semibold text-white'
                                                : 'text-zinc-300 hover:bg-zinc-800/70',
                                        )}
                                    >
                                        {isRenaming ? (
                                            <input
                                                autoFocus
                                                value={renamingValue}
                                                onChange={(e) => setRenamingValue(e.target.value)}
                                                onBlur={() => handleRenameFile(file.key)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault()
                                                        handleRenameFile(file.key)
                                                    } else if (e.key === 'Escape') {
                                                        setRenamingKey(null)
                                                    }
                                                }}
                                                className="w-24 rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-white outline-none"
                                            />
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setActiveFileKey(file.key)}
                                                className="flex cursor-pointer items-center gap-1.5"
                                            >
                                                <FileTabIcon fileName={file.file_name} />
                                                <span className="font-mono">{file.file_name}</span>
                                                {file.read_only && (
                                                    <Lock
                                                        className="size-3 text-amber-400"
                                                        aria-label="Chỉ đọc cho học viên"
                                                    />
                                                )}
                                            </button>
                                        )}

                                        {isActive && !isRenaming && (
                                            <div className="ml-1 flex items-center gap-0.5">
                                                <button
                                                    type="button"
                                                    title="Đổi tên file"
                                                    onClick={() => {
                                                        setRenamingKey(file.key)
                                                        setRenamingValue(file.file_name)
                                                    }}
                                                    className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                                                >
                                                    <Pencil className="size-3" aria-hidden="true" />
                                                </button>
                                                <button
                                                    type="button"
                                                    title={
                                                        file.read_only
                                                            ? 'Đang chỉ đọc (bấm để cho học viên sửa)'
                                                            : 'Cho phép học viên sửa (bấm để khóa chỉ đọc)'
                                                    }
                                                    onClick={() =>
                                                        onFilesChange((prev) =>
                                                            prev.map((f) =>
                                                                f.key === file.key
                                                                    ? { ...f, read_only: !f.read_only }
                                                                    : f,
                                                            ),
                                                        )
                                                    }
                                                    className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                                                >
                                                    {file.read_only ? (
                                                        <Lock className="size-3 text-amber-400" aria-hidden="true" />
                                                    ) : (
                                                        <Unlock className="size-3" aria-hidden="true" />
                                                    )}
                                                </button>
                                                {files.length > 1 && (
                                                    <button
                                                        type="button"
                                                        title="Xóa file"
                                                        onClick={() =>
                                                            onFilesChange((prev) =>
                                                                prev.filter((f) => f.key !== file.key),
                                                            )
                                                        }
                                                        className="cursor-pointer rounded p-0.5 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                                                    >
                                                        <X className="size-3" aria-hidden="true" />
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )
                            })}

                            {isAddingFile ? (
                                <div className="flex items-center gap-1 px-1.5">
                                    <input
                                        autoFocus
                                        value={newFileName}
                                        onChange={(e) => setNewFileName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault()
                                                handleAddFile()
                                            } else if (e.key === 'Escape') {
                                                setIsAddingFile(false)
                                                setNewFileName('')
                                            }
                                        }}
                                        placeholder="style.css"
                                        className="w-24 rounded border border-zinc-600 bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-white outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddFile}
                                        className="cursor-pointer rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] text-white"
                                    >
                                        Thêm
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsAddingFile(false)
                                            setNewFileName('')
                                        }}
                                        className="cursor-pointer rounded p-0.5 text-zinc-400 hover:text-white"
                                    >
                                        <X className="size-3.5" aria-hidden="true" />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setIsAddingFile(true)}
                                    className="ml-1 flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white"
                                >
                                    <Plus className="size-3.5" aria-hidden="true" />
                                    Thêm file
                                </button>
                            )}
                        </div>

                        {/* Monaco Editor */}
                        <div className="h-[380px] bg-[#1e1e1e]">
                            {activeFile && (
                                <Editor
                                    path={`admin-${lessonKey}-${activeFile.key}`}
                                    height="100%"
                                    language={getMonacoLanguage(activeFile.file_name)}
                                    value={activeFile.code}
                                    onChange={(val) => {
                                        const nextCode = val ?? ''
                                        onFilesChange((prev) =>
                                            prev.map((f) => (f.key === activeFile.key ? { ...f, code: nextCode } : f)),
                                        )
                                    }}
                                    theme="vs-dark"
                                    loading={
                                        <div className="flex h-full items-center justify-center text-zinc-400">
                                            <Spinner className="size-5" />
                                        </div>
                                    }
                                    beforeMount={configureMonaco}
                                    options={{
                                        minimap: { enabled: false },
                                        tabSize: 4,
                                        smoothScrolling: true,
                                        stickyScroll: { enabled: false },
                                        fontSize: 13,
                                        automaticLayout: true,
                                    }}
                                />
                            )}
                        </div>
                    </div>

                    {/* Right: Preview & Test Runner */}
                    <div className="flex h-[420px] flex-col lg:col-span-5">
                        <Tabs
                            value={rightTab}
                            onValueChange={(val) => setRightTab(val as 'preview' | 'testcase')}
                            className="flex h-full flex-col"
                        >
                            <div className="border-border flex items-center justify-between border-b px-2">
                                <TabsList variant="line" className="h-10 gap-0">
                                    <TabsTrigger value="preview" className="gap-1.5 text-xs">
                                        <Globe className="size-3.5" aria-hidden="true" />
                                        Trình duyệt Preview
                                    </TabsTrigger>
                                    <TabsTrigger value="testcase" className="gap-1.5 text-xs">
                                        <FlaskConical className="size-3.5" aria-hidden="true" />
                                        Testcase ({testCases.length})
                                    </TabsTrigger>
                                </TabsList>

                                {rightTab === 'preview' && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        title="Làm mới preview"
                                        onClick={() => setPreviewRefreshNonce((n) => n + 1)}
                                    >
                                        <RefreshCw className="size-3.5" aria-hidden="true" />
                                    </Button>
                                )}
                            </div>

                            <TabsContent value="preview" className="mt-0 flex-1 overflow-hidden bg-white">
                                {hasHtmlFile ? (
                                    <iframe
                                        src={previewUrl ?? undefined}
                                        title="Admin coding preview"
                                        className="h-full w-full border-0"
                                    />
                                ) : (
                                    <div className="text-muted-foreground flex h-full flex-col items-center justify-center bg-slate-50 p-6 text-center text-xs">
                                        <Globe className="mb-2 size-7 opacity-50" aria-hidden="true" />
                                        <p className="font-medium">Chưa có tệp .html để hiển thị preview</p>
                                        <p className="mt-1">Hãy thêm tệp như index.html ở thanh tab bên trái.</p>
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent value="testcase" className="mt-0 flex flex-1 flex-col overflow-hidden p-3">
                                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-muted-foreground text-xs">
                                        {isGeneratingAi
                                            ? `Đang stream AI (${aiStreamedCount} test)...`
                                            : Object.keys(testResults).length > 0
                                              ? `Đạt ${passedCount}/${testCases.length} test`
                                              : 'Bấm Sinh AI hoặc thêm thủ công'}
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {testCases.length > 0 && !isGeneratingAi && (
                                            <div className="border-border bg-muted/40 flex items-center rounded-md border p-0.5 text-[11px]">
                                                <button
                                                    type="button"
                                                    onClick={() => setAiMode('replace')}
                                                    className={cn(
                                                        'cursor-pointer rounded px-1.5 py-0.5 font-medium transition-colors',
                                                        aiMode === 'replace'
                                                            ? 'bg-background text-foreground shadow-xs'
                                                            : 'text-muted-foreground hover:text-foreground',
                                                    )}
                                                >
                                                    Thay thế
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setAiMode('append')}
                                                    className={cn(
                                                        'cursor-pointer rounded px-1.5 py-0.5 font-medium transition-colors',
                                                        aiMode === 'append'
                                                            ? 'bg-background text-foreground shadow-xs'
                                                            : 'text-muted-foreground hover:text-foreground',
                                                    )}
                                                >
                                                    Thêm tiếp
                                                </button>
                                            </div>
                                        )}

                                        {isGeneratingAi ? (
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                onClick={handleStopAiGeneration}
                                                className="h-7 gap-1 text-xs"
                                            >
                                                <Square className="size-3 fill-current" aria-hidden="true" />
                                                Dừng
                                            </Button>
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => void handleGenerateAiTestCases()}
                                                className="border-chart-5/40 bg-chart-5/10 text-chart-5 hover:bg-chart-5/15 hover:text-chart-5 h-7 gap-1 text-xs font-medium"
                                            >
                                                <Sparkles className="size-3.5" aria-hidden="true" />
                                                Sinh AI
                                            </Button>
                                        )}

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={isGeneratingAi}
                                            onClick={() =>
                                                onTestCasesChange((prev) => [
                                                    ...prev,
                                                    {
                                                        key: makeKey(),
                                                        name: `Kiểm tra điều kiện ${prev.length + 1}`,
                                                        assertion: ASSERTION_SNIPPET,
                                                    },
                                                ])
                                            }
                                            className="h-7 gap-1 text-xs"
                                        >
                                            <Plus className="size-3.5" aria-hidden="true" />
                                            Thêm
                                        </Button>
                                    </div>
                                </div>

                                {isGeneratingAi && (
                                    <div className="border-chart-5/30 bg-chart-5/10 mb-2.5 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <Spinner className="text-chart-5 size-3.5 shrink-0" />
                                            <span className="text-foreground truncate font-medium">
                                                Google AI Studio ({aiModelName || 'Gemini'}) đang sinh test case...
                                            </span>
                                        </div>
                                        <span className="text-muted-foreground shrink-0 font-mono text-[11px]">
                                            {aiStreamedCount} test · {aiCharCount} ký tự
                                        </span>
                                    </div>
                                )}

                                {aiError && !isGeneratingAi && (
                                    <div
                                        role="alert"
                                        className="border-destructive/30 bg-destructive/10 text-destructive mb-2.5 flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs"
                                    >
                                        <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                                        <span className="flex-1">{aiError}</span>
                                        <button
                                            type="button"
                                            onClick={() => setAiError(null)}
                                            aria-label="Đóng thông báo lỗi AI"
                                            className="cursor-pointer opacity-70 hover:opacity-100"
                                        >
                                            <X className="size-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                )}

                                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                                    {testCases.length === 0 ? (
                                        <div className="border-border text-muted-foreground rounded-lg border border-dashed py-8 text-center text-xs">
                                            {isGeneratingAi
                                                ? 'AI đang phân tích đề bài và cấu trúc code của bạn...'
                                                : 'Chưa có test case nào. Nhấn "Sinh AI" hoặc "Thêm" để tạo.'}
                                        </div>
                                    ) : (
                                        testCases.map((tc, idx) => {
                                            const runRes = testResults[tc.key]
                                            return (
                                                <div
                                                    key={tc.key}
                                                    className="border-border bg-muted/20 space-y-2 rounded-lg border p-2.5"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={cn(
                                                                'flex size-5 shrink-0 items-center justify-center rounded-full border',
                                                                runRes?.passed === true &&
                                                                    'border-emerald-600 bg-emerald-600 text-white',
                                                                runRes?.passed === false &&
                                                                    'border-destructive bg-destructive text-white',
                                                                runRes === undefined && 'border-border bg-background',
                                                            )}
                                                        >
                                                            {runRes?.passed === true && (
                                                                <Check className="size-3" aria-hidden="true" />
                                                            )}
                                                            {runRes?.passed === false && (
                                                                <X className="size-3" aria-hidden="true" />
                                                            )}
                                                        </span>
                                                        <Input
                                                            value={tc.name}
                                                            onChange={(e) =>
                                                                onTestCasesChange((prev) =>
                                                                    prev.map((item) =>
                                                                        item.key === tc.key
                                                                            ? { ...item, name: e.target.value }
                                                                            : item,
                                                                    ),
                                                                )
                                                            }
                                                            placeholder={`Tên test case ${idx + 1}`}
                                                            className="h-7 flex-1 text-xs"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon-sm"
                                                            onClick={() =>
                                                                onTestCasesChange((prev) =>
                                                                    prev.filter((item) => item.key !== tc.key),
                                                                )
                                                            }
                                                            aria-label={`Xóa test case ${idx + 1}`}
                                                        >
                                                            <Trash2
                                                                className="text-destructive size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        </Button>
                                                    </div>

                                                    {runRes?.passed === false && runRes.message && (
                                                        <p className="text-destructive text-[11px] font-medium">
                                                            Lỗi: {runRes.message}
                                                        </p>
                                                    )}

                                                    <div className="h-[110px] overflow-hidden rounded-md border border-zinc-700 bg-[#1e1e1e]">
                                                        <Editor
                                                            path={`admin-tc-${lessonKey}-${tc.key}`}
                                                            height="100%"
                                                            language="javascript"
                                                            value={tc.assertion}
                                                            onChange={(val) => {
                                                                const nextAssertion = val ?? ''
                                                                onTestCasesChange((prev) =>
                                                                    prev.map((item) =>
                                                                        item.key === tc.key
                                                                            ? { ...item, assertion: nextAssertion }
                                                                            : item,
                                                                    ),
                                                                )
                                                            }}
                                                            theme="vs-dark"
                                                            beforeMount={configureMonaco}
                                                            options={{
                                                                minimap: { enabled: false },
                                                                lineNumbers: 'off',
                                                                folding: false,
                                                                tabSize: 2,
                                                                fontSize: 12,
                                                                automaticLayout: true,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}
                                </div>
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AdminCodingWorkspace
