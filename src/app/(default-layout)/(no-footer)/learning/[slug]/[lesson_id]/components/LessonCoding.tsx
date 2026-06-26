'use client'

import { useEffect, useRef, useState } from 'react'
import { emmetCSS, emmetHTML, emmetJSX } from 'emmet-monaco-es'
import type * as Monaco from 'monaco-editor'
import { editor } from 'monaco-editor'

import LessonCodingSubmit from './LessonCodingSubmit'
import Editor from '@monaco-editor/react'
import EditorTab from '~/components/editor-tab/EditorTab'
import Markdown from '~/components/markdown/Markdown'
import { Spinner } from '~/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { getMonacoLanguage } from '~/helper/editor'
import { cn } from '~/lib/utils'
import { LessonDetailResponse } from '~/services/lessonService'
import { ApiResponse } from '~/types/apiResponse.type'
import { CodingFileModel } from '~/types/lesson.type'

interface LessonCodingProps {
    lesson: NoInfer<ApiResponse<LessonDetailResponse, never>>
}

const LessonCoding = ({ lesson }: LessonCodingProps) => {
    const editorRef = useRef<editor.IStandaloneCodeEditor>(null)

    const savedVersionsRef = useRef<Map<string | number, number>>(new Map())

    const [activeFileId, setActiveFileId] = useState<string | number | null>(() => {
        const filesList = lesson.data.coding?.files || []
        return filesList[0]?.id ?? null
    })

    const activeFileIdRef = useRef<string | number | null>(activeFileId)

    const [files, setFiles] = useState<CodingFileModel[]>(() => {
        return lesson.data.coding?.files ?? []
    })

    const [previewHtml, setPreviewHtml] = useState<string | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    const [dirtyFileIds, setDirtyFileIds] = useState<Set<string | number>>(new Set())

    const [activeTab, setActiveTab] = useState<'code' | 'content' | 'browser'>('content')

    const filesRef = useRef(files)
    useEffect(() => {
        filesRef.current = files
    }, [files])

    const currentTab = files.find((file) => file.id === activeFileId) || null

    /**
     * Handle set new files when lesson change.
     */
    useEffect(() => {
        const newFiles = lesson.data.coding?.files || []
        setFiles(newFiles)
        setActiveFileId(newFiles[0]?.id ?? null)
    }, [lesson])

    useEffect(() => {
        editorRef.current?.focus()
    }, [activeFileId])

    const buildHtmlPreview = (files: CodingFileModel[]) => {
        const htmlFile = files.find((file) => file.file_name.endsWith('.html'))
        const cssFile = files.find((file) => file.file_name.endsWith('.css'))
        const jsFile = files.find((file) => file.file_name.endsWith('.js'))

        if (!htmlFile) {
            return null
        }

        const cssTag = cssFile ? `<style>${cssFile.code}</style>` : ''
        const jsTag = jsFile ? `<script>${jsFile.code}</script>` : ''

        const html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title></title>
            </head>
            ${cssTag}
            <body>
                ${htmlFile.code}
                ${jsTag}
            </body>
            </html>        
        `

        return html
    }

    useEffect(() => {
        setPreviewHtml(buildHtmlPreview(files))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (!previewHtml) return

        const blob = new Blob([previewHtml], {
            type: 'text/html',
        })

        const url = URL.createObjectURL(blob)
        setPreviewUrl(url)

        return () => URL.revokeObjectURL(url)
    }, [previewHtml])

    const handleSave = (editor: editor.IStandaloneCodeEditor) => {
        editor.onKeyDown((e) => {
            if (e.ctrlKey && e.code === 'KeyS') {
                e.preventDefault()

                const model = editor.getModel()
                const currentActiveId = activeFileIdRef.current
                if (currentActiveId) {
                    if (model) {
                        savedVersionsRef.current.set(currentActiveId, model.getAlternativeVersionId())
                    }

                    setDirtyFileIds((prev) => {
                        const next = new Set(prev)
                        next.delete(currentActiveId)
                        return next
                    })
                }

                setPreviewHtml(buildHtmlPreview(filesRef.current))
            }
        })
    }

    const handleEditorChange = (value: string | undefined) => {
        const currentActiveId = activeFileIdRef.current

        if (currentActiveId === null || value === undefined) {
            return
        }

        /**
         * Avoid triggering onChange when switching tabs/mounting if the value hasn't changed.
         */
        const currentActiveFile = files.find((file) => file.id === currentActiveId)
        if (currentActiveFile && currentActiveFile.code === value) {
            return
        }

        setFiles((prevFiles) =>
            prevFiles.map((file) => {
                if (file.id === currentActiveId) {
                    return {
                        ...file,
                        code: value,
                    }
                }

                return file
            }),
        )

        const model = editorRef.current?.getModel()

        if (!model) {
            return
        }

        const savedVersion = savedVersionsRef.current.get(currentActiveId) ?? 1
        const isDirty = model.getAlternativeVersionId() !== savedVersion

        setDirtyFileIds((prev) => {
            const next = new Set(prev)

            if (isDirty) {
                next.add(currentActiveId)
            } else {
                next.delete(currentActiveId)
            }

            return next
        })
    }

    const handleEditorWillMount = (monaco: typeof Monaco) => {
        emmetHTML(monaco)
        emmetCSS(monaco)
        emmetJSX(monaco)

        // Support TSX, follow this issue: https://github.com/microsoft/monaco-editor/issues/264#issuecomment-654578687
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
            typeRoots: ['node_modules/@types'],
        })

        monaco.typescript.typescriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: false,
            noSyntaxValidation: false,
        })

        // Loading React data types asynchronously does not block the main thread. (Avoid blocking Emmet.)
        fetch('https://cdn.jsdelivr.net/npm/@types/react@19.2.4/index.d.ts')
            .then((res) => res.text())
            .then((text) => {
                monaco.typescript.typescriptDefaults.addExtraLib(text, `file:///node_modules/@types/react/index.d.ts`)
            })
            .catch((err) => console.error('Failed to load React types:', err))
    }

    const handleTabChange = (fileId: string) => {
        setActiveFileId(fileId)

        activeFileIdRef.current = fileId
    }

    return (
        <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
            {/* Mobile Tab Bar */}
            <div className="w-full select-none lg:hidden">
                <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)}>
                    <TabsList variant="line" className="border-border h-12 w-full gap-0 border-b">
                        <TabsTrigger value="code" className="flex-1">
                            Code
                        </TabsTrigger>
                        <TabsTrigger value="content" className="flex-1">
                            Nội dung
                        </TabsTrigger>

                        <TabsTrigger value="browser" className="flex-1">
                            Trình duyệt
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Left Column - Code Editor */}
            <div className={cn('col-span-12 lg:col-span-7', activeTab === 'code' ? 'block' : 'hidden lg:block')}>
                {/* editor height = 100dvh - (header height + footer height) */}
                <div className="flex h-[calc(100dvh-calc(var(--header-height)+var(--footer-height)+48px))] flex-col overflow-hidden lg:h-[calc(100dvh-calc(var(--header-height)+var(--footer-height)))]">
                    <div className="flex w-full items-center border-b border-zinc-700 bg-(--editor-tab-bg)/90 select-none">
                        {files.map((file: CodingFileModel, index: number) => (
                            <EditorTab
                                key={file.id}
                                file={file}
                                index={index}
                                activeFileId={activeFileId}
                                setActiveFileId={handleTabChange}
                                dirtyFileIds={dirtyFileIds}
                            />
                        ))}
                    </div>

                    <div className="flex-1">
                        <Editor
                            onMount={(editor) => {
                                editorRef.current = editor

                                handleSave(editor)
                            }}
                            path={currentTab?.file_name}
                            height={'100%'}
                            language={getMonacoLanguage(currentTab?.file_name || '')}
                            value={currentTab?.code}
                            onChange={handleEditorChange}
                            theme="vs-dark"
                            loading={<Spinner />}
                            beforeMount={handleEditorWillMount}
                            options={{
                                minimap: {
                                    enabled: false,
                                },
                                tabSize: 4,
                                smoothScrolling: true,
                                stickyScroll: {
                                    enabled: false,
                                },
                                readOnly: currentTab?.read_only ?? false,
                            }}
                        />
                    </div>

                    <LessonCodingSubmit lesson={lesson.data} buildHtmlPreview={buildHtmlPreview} files={files} />
                </div>
            </div>

            {/* Right Column - Content & Browser */}
            <div className={cn('col-span-12 lg:col-span-5', activeTab !== 'code' ? 'block' : 'hidden lg:block')}>
                <div className="flex h-[calc(100dvh-calc(var(--header-height)+var(--footer-height)+48px))] flex-col overflow-hidden lg:h-[calc(100dvh-calc(var(--header-height)+var(--footer-height)))]">
                    <Tabs
                        value={activeTab === 'code' ? 'content' : activeTab}
                        onValueChange={(val) => setActiveTab(val as any)}
                        className="flex flex-1 flex-col overflow-hidden"
                    >
                        <TabsList variant="line" className="border-border hidden h-12 w-full gap-0 border-b lg:flex">
                            <TabsTrigger value="content">Nội dung</TabsTrigger>
                            <TabsTrigger value="browser">Trình duyệt</TabsTrigger>
                        </TabsList>
                        <TabsContent value="content" className="flex-1 overflow-y-auto px-2 py-4">
                            <Markdown>{lesson.data.content}</Markdown>
                        </TabsContent>
                        <TabsContent value="browser" className="flex-1 overflow-hidden">
                            {previewUrl ? (
                                <iframe
                                    src={previewUrl ?? undefined}
                                    className="h-full w-full border-0"
                                    title="preview"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center p-4 text-zinc-400">
                                    <h1>Nội dung sẽ được hiển thị tại đây nếu có file HTML</h1>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    )
}

export default LessonCoding
