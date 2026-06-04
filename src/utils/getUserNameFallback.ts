const getUserNameFallback = (fullName: string) => {
    const words = fullName.trim().split(/\s+/)
    return words[0][0].toUpperCase() + words[1][0].toUpperCase()
}

export default getUserNameFallback
