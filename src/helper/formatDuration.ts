const formatDuration = (seconds: number) => {
    const units = [
        { label: 'ngày', value: 86400 },
        { label: 'giờ', value: 3600 },
        { label: 'phút', value: 60 },
        { label: 'giây', value: 1 },
    ]

    const parts = []

    for (const { label, value } of units) {
        const amount = Math.floor(seconds / value)
        if (amount > 0) {
            parts.push(`${amount} ${label}`)
            seconds -= amount * value
        }
    }

    return parts.length ? parts.join(' ') : '0 giây'
}

export const formatTimestamp = (seconds: number): string => {
    const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
    const hours = Math.floor(safeSeconds / 3600)
    const minutes = Math.floor((safeSeconds % 3600) / 60)
    const secs = safeSeconds % 60

    const pad = (value: number) => String(value).padStart(2, '0')

    if (hours > 0) {
        return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`
    }

    return `${pad(minutes)}:${pad(secs)}`
}

export default formatDuration
