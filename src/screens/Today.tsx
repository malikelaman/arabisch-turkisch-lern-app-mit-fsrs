import { lessons, refLabel, turkish } from '../content'
import { streak } from '../lib/dates'
import { hasStep, isComplete, nextStep, STEPS, type DayRecord, type Minutes, type StepId } from '../lib/day'
import { go } from '../router'
import { useStore } from '../store'

export const STEP_TITLE: Record<StepId, string> = {
  review: 'Wiederholen', new: 'Neue Wörter', grammar: 'Grammatik', verse: 'Vers', turkish: 'Türkisch', writing: 'Schreibaufgabe',
}
function detail(d: DayRecord, s: StepId): string {
  switch (s) {
    case 'review': return `${d.plan.review.length} ${d.plan.review.length === 1 ? 'Karte' : 'Karten'}`
    case 'new': return `${d.plan.new.length} ${d.plan.new.length === 1 ? 'Wort' : 'Wörter'}`
    case 'grammar': return lessons.find((l) => l.id === d.plan.lesson)?.title ?? 'Gemischte Wiederholung'
    case 'verse': return refLabel(d.plan.verse!)
    case 'turkish': return `${d.plan.turkish.length} Übungen`
    case 'writing': return turkish.writing.find((w) => w.id === d.plan.writing)?.title ?? ''
  }
}

export function Today() {
  const { data, day, setMinutes } = useStore()
  const n = streak(new Set(data.days.filter((d) => d.completedAt).map((d) => d.date)), day.date)
  const next = nextStep(day), started = Object.keys(day.done).length > 0
  return (
    <>
      <header className="top">
        <div><h1>Heute</h1><p className="sub">{n === 0 ? 'Schließe die Einheit ab, um deine Serie zu starten.' : `Lernserie: ${n} ${n === 1 ? 'Tag' : 'Tage'}`}</p></div>
        <a className="icon" href="#/einstellungen" aria-label="Einstellungen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></svg>
        </a>
      </header>
      <div className="segmented" role="group" aria-label="Dauer der Einheit">
        {([10, 20, 30] as Minutes[]).map((m) => (
          <button key={m} type="button" aria-pressed={day.minutes === m} disabled={isComplete(day)} onClick={() => void setMinutes(m)}>{m} Min.</button>
        ))}
      </div>
      <ol className="steps">
        {STEPS.filter((s) => hasStep(day, s)).map((s) => (
          <li key={s} className={`${day.done[s] ? 'done' : s === next ? 'next' : ''} ${s === 'turkish' || s === 'writing' ? 'tr' : 'ara'}`}>
            <span className="dot" aria-hidden="true">{day.done[s] ? '✓' : ''}</span>
            <span className="name">{STEP_TITLE[s]}{day.done[s] && <span className="sr"> (erledigt)</span>}</span>
            <span className="info">{detail(day, s)}</span>
          </li>
        ))}
      </ol>
      {next
        ? <button type="button" className="primary" onClick={() => go('einheit')}>{started ? 'Weiter' : 'Einheit starten'}</button>
        : <div className="feedback ok"><strong>Geschafft für heute</strong><p>Morgen warten die nächsten Karten. Wenn du magst, stöbere noch in den Wörtern oder Lektionen.</p></div>}
    </>
  )
}
