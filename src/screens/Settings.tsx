import { useRef, useState } from 'react'
import { VerseText } from '../components/Arabic'
import { createBackup, parseBackup } from '../lib/backup'
import { dayKey } from '../lib/dates'
import type { Data, Settings as SettingsT } from '../lib/db'
import { useStore } from '../store'

export function Settings() {
  const { data, updateSettings, restore } = useStore()
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState<{ data: Data; exportedAt: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const save = async () => {
    const now = new Date(), name = `wurzel-backup-${dayKey(now)}.json`, blob = new File([createBackup(data, now)], name, { type: 'application/json' })
    // Auf dem iPhone öffnet das Teilen-Menü "In Dateien sichern", am Mac wird heruntergeladen.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [blob] })) {
      try { await navigator.share({ files: [blob] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = name; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    setMessage(`Gesichert als ${name}.`)
  }
  const read = async (f: File | undefined) => {
    if (!f) return
    setMessage(null)
    try { setPending(parseBackup(await f.text())) } catch (e) { setPending(null); setMessage((e as Error).message) }
    if (file.current) file.current.value = ''
  }
  return (
    <>
      <a href="#/heute" className="link">Zurück</a>
      <h1>Einstellungen</h1>
      <section>
        <h2>Arabische Schrift</h2>
        <VerseText verse="1:1" />
        <label className="field">Größe: {Math.round(data.settings.arabicScale * 100)} %
          <input type="range" min={0.8} max={1.8} step={0.1} value={data.settings.arabicScale} onChange={(e) => void updateSettings({ arabicScale: Number(e.target.value) })} />
        </label>
      </section>
      <section>
        <h2>Darstellung</h2>
        <div className="segmented" role="group" aria-label="Darstellung">
          {([['auto', 'Automatisch'], ['hell', 'Hell'], ['dunkel', 'Dunkel']] as [SettingsT['theme'], string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={data.settings.theme === k} onClick={() => void updateSettings({ theme: k })}>{t}</button>)}
        </div>
      </section>
      <section>
        <h2>Backup</h2>
        <p>Dein Fortschritt liegt nur auf diesem Gerät. Sichere ihn ab und zu als Datei, zum Beispiel in iCloud Drive. Mit derselben Datei überträgst du ihn auf ein anderes Gerät.</p>
        <button type="button" className="secondary wide" onClick={() => void save()}>Fortschritt exportieren</button>
        <button type="button" className="secondary wide" onClick={() => file.current?.click()}>Backup importieren</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => void read(e.target.files?.[0])} />
        {pending && (
          <div className="feedback no">
            <strong>Fortschritt ersetzen?</strong>
            <p>Das Backup vom {new Date(pending.exportedAt).toLocaleDateString('de-DE')} enthält {pending.data.cards.length} Karten und {pending.data.days.length} Lerntage. Der Fortschritt auf diesem Gerät wird dadurch überschrieben.</p>
            <div className="row">
              <button type="button" className="secondary" onClick={() => setPending(null)}>Abbrechen</button>
              <button type="button" className="primary" onClick={async () => {
                try { await restore(pending.data); setMessage('Backup importiert.') } catch { setMessage('Import fehlgeschlagen. Dein bisheriger Fortschritt ist unverändert.') }
                setPending(null)
              }}>Ersetzen</button>
            </div>
          </div>
        )}
        {message && <p role="status" className="hint">{message}</p>}
      </section>
      <section><h2>Über die App</h2><p><a href="#/quellen">Quellen und Lizenzen</a></p></section>
    </>
  )
}
