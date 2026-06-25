import { useEffect, useRef, useState } from 'react'
import { emmetCSS, emmetHTML, emmetJSX } from 'emmet-monaco-es'
import type * as Monaco from 'monaco-editor'
import { editor } from 'monaco-editor'

import Editor from '@monaco-editor/react'
import EditorTab from '~/components/editor-tab/EditorTab'
import Markdown from '~/components/markdown/Markdown'
import { Spinner } from '~/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { getMonacoLanguage } from '~/helper/editor'
import { LessonDetailResponse } from '~/services/lessonService'
import { ApiResponse } from '~/types/apiResponse.type'
import { CodingFileModel } from '~/types/lesson.type'

interface LessonCodingProps {
    lesson: NoInfer<ApiResponse<LessonDetailResponse, never>>
}

const LessonCoding = ({ lesson }: LessonCodingProps) => {
    const editorRef = useRef<editor.IStandaloneCodeEditor>(null)

    const [files, setFiles] = useState<CodingFileModel[]>(() => {
        return lesson.data.coding?.files ?? []
    })

    const [activeFileId, setActiveFileId] = useState<string | number | null>(() => {
        const filesList = lesson.data.coding?.files || []
        return filesList[0]?.id ?? null
    })

    const [previewHtml, setPreviewHtml] = useState<string | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    const [dirtyFileIds, setDirtyFileIds] = useState<Set<string | number>>(new Set())

    const savedVersionsRef = useRef<Map<string | number, number>>(new Map())

    const activeFileIdRef = useRef<string | number | null>(activeFileId)

    // Luôn luôn đồng bộ activeFileId mới nhất vào Ref để tránh stale closure
    useEffect(() => {
        activeFileIdRef.current = activeFileId
    }, [activeFileId])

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
        const htmlFile = files.find((f) => f.file_name.endsWith('.html'))
        const cssFile = files.find((f) => f.file_name.endsWith('.css'))
        const jsFile = files.find((f) => f.file_name.endsWith('.js'))

        if (!htmlFile) {
            return null
        }

        let html = htmlFile.code
        if (cssFile) {
            html = html.replace('</head>', `<style>${cssFile.code}</style></head>`)
        }
        if (jsFile) {
            html = html.replace('</body>', `<script>${jsFile.code}</script></body>`)
        }

        return html
    }

    useEffect(() => {
        setPreviewHtml(buildHtmlPreview(files))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (!previewHtml) return

        const blob = new Blob([previewHtml], { type: 'text/html' })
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
        if (activeFileId === null || value === undefined) {
            return
        }

        setFiles((prevFiles) =>
            prevFiles.map((file) => {
                return file.id === activeFileId
                    ? {
                          ...file,
                          code: value,
                      }
                    : file
            }),
        )

        // Monaco track version internally
        const model = editorRef.current?.getModel()
        if (!model) {
            return
        }

        const savedVersion = savedVersionsRef.current.get(activeFileId) ?? 1
        const isDirty = model.getAlternativeVersionId() !== savedVersion

        setDirtyFileIds((prev) => {
            const next = new Set(prev)
            if (isDirty) {
                next.add(activeFileId)
            } else {
                next.delete(activeFileId)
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
        fetch('https://cdn.jsdelivr.net/npm/@types/react@16.9.41/index.d.ts')
            .then((res) => res.text())
            .then((text) => {
                monaco.typescript.typescriptDefaults.addExtraLib(text, `file:///node_modules/@types/react/index.d.ts`)
            })
            .catch((err) => console.error('Failed to load React types:', err))
    }

    return (
        <div className="grid flex-1 grid-cols-12">
            <div className="col-span-12 lg:col-span-7">
                {/* editor height = 100dvh - (header height + footer height) */}
                <div className="flex h-[calc(100dvh-(var(--header-height)+var(--footer-height)))] flex-col overflow-hidden">
                    <div className="flex w-full items-center border-b border-zinc-700 bg-(--editor-tab-bg)/90 select-none">
                        {files.map((file: CodingFileModel, index: number) => (
                            <EditorTab
                                key={file.id}
                                file={file}
                                index={index}
                                activeFileId={activeFileId}
                                setActiveFileId={setActiveFileId}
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
                            value={currentTab?.code || ''}
                            onChange={handleEditorChange}
                            theme="vs-dark"
                            loading={<Spinner />}
                            beforeMount={handleEditorWillMount}
                            options={{
                                minimap: {
                                    enabled: false,
                                },
                                tabSize: 4,
                            }}
                        />
                    </div>
                </div>
            </div>
            <div className="col-span-12 lg:col-span-5">
                <Tabs defaultValue="content">
                    <TabsList variant="line" className="w-full gap-0">
                        <TabsTrigger value="content">Nội dung</TabsTrigger>
                        <TabsTrigger value="browser">Trình duyệt</TabsTrigger>
                    </TabsList>
                    <TabsContent value="content">
                        <Markdown>{lesson.data.content}</Markdown>
                    </TabsContent>
                    <TabsContent value="browser">
                        {previewUrl ? (
                            <iframe src={previewUrl ?? undefined} className="h-full w-full border-0" title="preview" />
                        ) : (
                            <h1>Nội dung sẽ được hiển thị tại đây nếu có file HTML</h1>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    )
}

export default LessonCoding
