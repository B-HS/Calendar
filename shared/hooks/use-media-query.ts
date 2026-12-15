import { useSyncExternalStore } from 'react'

const getServerSnapshot = () => false

export const useMediaQuery = (query: string) => {
    const subscribe = (onChange: () => void) => {
        const mediaQueryList = window.matchMedia(query)
        mediaQueryList.addEventListener('change', onChange)
        return () => mediaQueryList.removeEventListener('change', onChange)
    }

    const getSnapshot = () => window.matchMedia(query).matches

    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
