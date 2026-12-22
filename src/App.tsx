import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useRoute } from './router'
import { Arabic, VerseScreen, WordScreen } from './screens/Arabic'
import { LessonScreen } from './screens/Lesson'
import { Session } from './screens/Session'
import { Settings } from './screens/Settings'
import { Sources } from './screens/Sources'
import { Today } from './screens/Today'
import { Turkish } from './screens/Turkish'
import { useStore } from './store'

function Screen({ route: [name, id] }: { route: string[] }) {
  switch (name) {
    case 'einheit': return <Session />
    case 'arabisch': return <Arabic tab={id} />
    case 'wort': return <WordScreen id={id ?? ''} />
    case 'grammatik': return <LessonScreen key={id} id={id ?? ''} />
    case 'vers': return <VerseScreen id={id ?? ''} />
    case 'tuerkisch': return <Turkish id={id} />
    case 'einstellungen': return <Settings />
    case 'quellen': return <Sources />
    default: return <Today />
  }
}

const TABS = [['heute', 'Heute', 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4'], ['arabisch', 'Arabisch', 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14'], ['tuerkisch', 'Türkisch', 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3']] as const

export function App() {
  const route = useRoute(), { data } = useStore()
  const inSession = route[0] === 'einheit'
  const tab = ['wort', 'grammatik', 'vers'].includes(route[0] ?? '') ? 'arabisch' : route[0] === 'tuerkisch' || route[0] === 'arabisch' ? route[0] : 'heute'
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    // Installierte Apps bleiben oft tagelang offen, deshalb beim Zurückkehren nach Updates sehen.
    onRegisteredSW: (_, r) => { if (r) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) void r.update().catch(() => undefined) }) },
  })
  useEffect(() => {
    const el = document.documentElement, { theme, arabicScale } = data.settings
    if (theme === 'auto') delete el.dataset.theme; else el.dataset.theme = theme
    el.style.setProperty('--ar-scale', String(arabicScale))
  }, [data.settings])
  const path = route.join('/')
  useEffect(() => { window.scrollTo(0, 0) }, [path])

  return (
    <>
      <main className={inSession ? 'no-tabs' : ''}><Screen route={route} /></main>
      {!inSession && needRefresh && <div className="update"><span>Eine neue Version ist da. Dein Fortschritt bleibt erhalten.</span><button type="button" onClick={() => void updateServiceWorker(true)}>Aktualisieren</button></div>}
      {!inSession && (
        <nav className="tabs" aria-label="Hauptbereiche">
          {TABS.map(([k, t, d]) => <a key={k} href={`#/${k}`} aria-current={tab === k ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{t}</a>)}
        </nav>
      )}
    </>
  )
}
