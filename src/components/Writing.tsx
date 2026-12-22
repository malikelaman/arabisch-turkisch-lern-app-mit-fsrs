import { useEffect, useRef, useState } from 'react'
import { turkish } from '../content'
import { correctionPrompt } from '../lib/prompt'
import { useStore } from '../store'

async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch {
    const t = document.createElement('textarea')
    t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'
    document.body.append(t); t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

export function Writing({ taskId, onDone }: { taskId: string; onDone?: () => void }) {
  const { data, day, saveText } = useStore()
  const task = turkish.writing.find((w) => w.id === taskId)
  const id = `${taskId}|${day.date}`
  const [text, setText] = useState(() => data.texts.find((t) => t.id === id)?.text ?? '')
  const [state, setState] = useState<'' | 'ok' | 'fehler'>('')
  const pending = useRef<string | null>(null)
  const flush = useRef(() => {})
  flush.current = () => { if (pending.current !== null) { const t = pending.current; pending.current = null; void saveText(taskId, id, t) } }

  useEffect(() => { const h = setTimeout(() => flush.current(), 500); return () => clearTimeout(h) }, [text])
  useEffect(() => {
    // iOS beendet Apps im Hintergrund ohne Vorwarnung, deshalb beim Verlassen sofort sichern.
    const save = () => flush.current()
    document.addEventListener('visibilitychange', save)
    return () => { document.removeEventListener('visibilitychange', save); save() }
  }, [])

  if (!task) return onDone ? <button type="button" className="primary" onClick={onDone}>Weiter</button> : null
  return (
    <div className="writing">
      <h2>{task.title}</h2>
      <p>{task.task}</p>
      <label className="field">Dein Text auf Türkisch
        <textarea lang="tr" rows={8} value={text} onChange={(e) => { setText(e.target.value); pending.current = e.target.value; setState('') }} />
      </label>
      <button type="button" className="secondary wide" disabled={!text.trim()} onClick={async () => setState((await copy(correctionPrompt(task.task, text))) ? 'ok' : 'fehler')}>Prompt kopieren</button>
      <p className="hint" role="status">{state === 'ok' ? 'Kopiert. Füge den Text jetzt in Claude ein.' : state === 'fehler' ? 'Kopieren hat nicht geklappt. Bitte markiere deinen Text und kopiere ihn von Hand.' : 'Kopiert deinen Text samt Korrekturauftrag für Claude.'}</p>
      {onDone && <button type="button" className="primary" onClick={() => { flush.current(); onDone() }}>{text.trim() ? 'Fertig' : 'Heute überspringen'}</button>}
    </div>
  )
}
