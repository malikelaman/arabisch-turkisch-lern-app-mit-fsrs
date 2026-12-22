import { useMemo, useState } from 'react'
import { exerciseById } from '../content'
import type { Exercise } from '../content/schema'
import { isSameAnswer, shuffled } from '../lib/answer'
import { useStore } from '../store'
import { Ar, Mixed, VerseText } from './Arabic'
import { reveal } from './reveal'

function ExerciseCard({ exercise: e, onNext, last }: { exercise: Exercise; onNext: (correct: boolean) => void; last: boolean }) {
  const { answer } = useStore()
  const [given, setGiven] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [seed] = useState(() => `${e.id}${Math.random()}`)
  const options = useMemo(() => (e.kind === 'choice' ? shuffled([e.answer, ...e.wrong], seed) : []), [e, seed])
  const correct = given !== null && (e.kind === 'choice' ? given === e.answer : isSameAnswer(given, e.answer))

  const submit = (value: string) => {
    if (given !== null) return
    setGiven(value)
    void answer(e.id, e.topic, e.kind === 'choice' ? value === e.answer : isSameAnswer(value, e.answer))
  }
  const show = (s: string) => (e.lang === 'ar' ? <Ar>{s}</Ar> : <span lang={e.lang}><Mixed text={s} /></span>)

  return (
    <div className="exercise" data-exercise={e.id}>
      {e.quran && <VerseText verse={e.quran.verse} highlight={e.quran.highlight} />}
      <h2 className="prompt"><Mixed text={e.prompt} /></h2>
      {e.kind === 'choice' ? (
        <div className="options">
          {options.map((o) => (
            <button key={o} type="button" disabled={given !== null} onClick={() => submit(o)}
              className={`option ${given === null ? '' : o === e.answer ? 'right' : o === given ? 'wrong' : 'faded'}`}>{show(o)}</button>
          ))}
        </div>
      ) : (
        <form onSubmit={(ev) => { ev.preventDefault(); if (typed.trim()) submit(typed) }}>
          <label className="field">Deine Antwort
            <input lang="tr" value={typed} onChange={(ev) => setTyped(ev.target.value)} readOnly={given !== null}
              autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
          </label>
          {given === null && <button className="primary" disabled={!typed.trim()}>Prüfen</button>}
        </form>
      )}
      {given !== null && (
        <div ref={reveal} className={`feedback ${correct ? 'ok' : 'no'}`} role="status">
          <strong>{correct ? 'Richtig' : 'Nicht richtig'}</strong>
          {!correct && <p>Lösung: {show(e.answer)}</p>}
          <p><Mixed text={e.explanation} /></p>
          <button type="button" className="primary" onClick={() => onNext(correct)}>{last && correct ? 'Fertig' : 'Weiter'}</button>
        </div>
      )}
    </div>
  )
}

/** Übungen nacheinander; falsch Gelöstes kommt am Ende noch einmal. */
export function ExerciseRun({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const [queue, setQueue] = useState(() => ids.filter((id) => exerciseById.has(id)))
  const [round, setRound] = useState(0)
  const id = queue[0]
  if (!id) return <button type="button" className="primary" onClick={onDone}>Weiter</button>
  return (
    <>
      <p className="count">Noch {queue.length} {queue.length === 1 ? 'Übung' : 'Übungen'}</p>
      <ExerciseCard key={round} exercise={exerciseById.get(id)!} last={queue.length === 1} onNext={(ok) => {
        const next = ok ? queue.slice(1) : [...queue.slice(1), id]
        if (next.length) { setQueue(next); setRound((r) => r + 1); window.scrollTo(0, 0) } else onDone()
      }} />
    </>
  )
}
