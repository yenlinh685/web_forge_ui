'use client'

import React from 'react'
import { CodeXml, Cpu, Globe, Layers, Map, Server, Sparkles, Terminal } from 'lucide-react'

interface RoadmapIconProps {
    iconName?: string | null
    className?: string
}

const RoadmapIcon: React.FC<RoadmapIconProps> = ({ iconName, className }) => {
    switch (iconName) {
        case 'CodeXml':
            return <CodeXml className={className} aria-hidden="true" />
        case 'Server':
            return <Server className={className} aria-hidden="true" />
        case 'Layers':
            return <Layers className={className} aria-hidden="true" />
        case 'Globe':
            return <Globe className={className} aria-hidden="true" />
        case 'Cpu':
            return <Cpu className={className} aria-hidden="true" />
        case 'Terminal':
            return <Terminal className={className} aria-hidden="true" />
        case 'Sparkles':
            return <Sparkles className={className} aria-hidden="true" />
        default:
            return <Map className={className} aria-hidden="true" />
    }
}

export default RoadmapIcon
