interface AppEvents {
    'toc:section-change': { hash: string }
    'toc:pause-observer': { duration: number }
    'sidebar:toggle-mobile-sidebar': null
}

export type { AppEvents }
