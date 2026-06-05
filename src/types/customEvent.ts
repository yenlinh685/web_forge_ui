interface AppEvents {
    'toc:section-change': { hash: string }
    'toc:pause-observer': { duration: number }
}

export type { AppEvents }
