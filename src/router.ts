import { useSyncExternalStore } from 'react'

const subscribe = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
/** Einfache Adressen hinter dem #, damit die App in jedem Unterordner ohne Serverregeln läuft. */
export const useRoute = () => useSyncExternalStore(subscribe, () => location.hash).replace(/^#\//, '').split('/').filter(Boolean).map(decodeURIComponent)
export const go = (path: string) => { location.hash = `#/${path}` }
