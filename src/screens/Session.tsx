import { useMemo, useState } from 'react'
import { ExerciseRun } from '../components/ExerciseCard'
import { ReviewRun } from '../components/ReviewRun'
import { VerseStudy } from '../components/VerseStudy'
import { WordDetails } from '../components/WordCard'
import { Writing } from '../components/Writing'
import { exerciseById, lessons, meanings, wordById } from '../content'
import { dayKey } from '../lib/dates'
import { hasStep, nextStep, STEPS, type StepId } from '../lib/day'
import { cardId, remaining } from '../lib/srs'
import { go } from '../router'
import { useStore } from '../store'
import { LessonRules } from './Lesson'
import { STEP_TITLE } from './Today'

function NewWords({ onDone }: { onDone: () => void }) {
  const { cards, day, introduceWord } = useStore()
  const ids = day.plan.new.filter((w) => wordById.has(w))
  const next = ids.find((w) => !cards.has(cardId(w, 'ar-de')))
  const [busy, setBusy] = useState(false)
  if (!next) return <ReviewRun ids={remaining(ids.map((w) => cardId(w, 'ar-de')), cards, new Date())} onDone={onDone} />
  return (
    <>
      <p className="count">Neues Wort {ids.indexOf(next) + 1} von {ids.length}</p>
      <WordDetails key={next} word={wordById.get(next)!} />
      <div className="bar"><button type="button" className="primary" disabled={busy} onClick={async () => { setBusy(true); try { await introduceWord(next) } finally { setBusy(false) } window.scrollTo(0, 0) }}>Gemerkt</button></div>
    </>
  )
}

/** Übungen dieses Tages, die noch nicht richtig gelöst sind. So geht es nach einem Neustart an der richtigen Stelle weiter. */
function useOpenExercises(ids: string[], date: string) {
  const { data } = useStore()
  return useMemo(() => {
    const solved = new Set(data.exerciseResults.filter((r) => r.correct && dayKey(new Date(r.at)) === date).map((r) => r.exerciseId))
    return ids.filter((id) => exerciseById.has(id) && !solved.has(id))
    // Nur beim Start des Teils bestimmen, sonst verschwinden Übungen während des Lösens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

function Grammar({ onDone }: { onDone: () => void }) {
  const { data, day, markLessonRead } = useStore()
  const open = useOpenExercises(day.plan.grammar, day.date)
  const lesson = lessons.find((l) => l.id === day.plan.lesson)
  const [rules, setRules] = useState(() => !!lesson && !data.lessons.some((l) => l.id === lesson.id))
  const [peek, setPeek] = useState(false)
  if (lesson && (rules || peek)) return (
    <><LessonRules lesson={lesson} /><button type="button" className="primary" onClick={() => { void markLessonRead(lesson.id); setRules(false); setPeek(false); window.scrollTo(0, 0) }}>Zu den Übungen</button></>
  )
  return <>{lesson && <button type="button" className="link" onClick={() => setPeek(true)}>Regeln nachlesen</button>}<ExerciseRun ids={open} onDone={onDone} /></>
}
function Turkish({ onDone }: { onDone: () => void }) {
  const { day } = useStore()
  return <ExerciseRun ids={useOpenExercises(day.plan.turkish, day.date)} onDone={onDone} />
}

function Step({ step, onDone }: { step: StepId; onDone: () => void }) {
  const { cards, day } = useStore()
  const [reviewIds] = useState(() => remaining(day.plan.review, cards, new Date()))
  switch (step) {
    case 'review': return <ReviewRun ids={reviewIds} onDone={onDone} />
    case 'new': return <NewWords onDone={onDone} />
    case 'grammar': return <Grammar onDone={onDone} />
    case 'verse': return meanings[day.plan.verse!] ? <VerseStudy verse={day.plan.verse!} onDone={onDone} /> : <button type="button" className="primary" onClick={onDone}>Weiter</button>
    case 'turkish': return <Turkish onDone={onDone} />
    case 'writing': return <Writing taskId={day.plan.writing!} onDone={onDone} />
  }
}

export function Session() {
  const { day, finishStep } = useStore()
  const step = nextStep(day), steps = STEPS.filter((s) => hasStep(day, s))
  const isTr = step === 'turkish' || step === 'writing'
  if (!step) return (
    <div className="finish">
      <h1>Geschafft</h1>
      <p>Deine Einheit für heute ist fertig und gespeichert.</p>
      <button type="button" className="primary" onClick={() => go('heute')}>Zur Übersicht</button>
    </div>
  )
  return (
    <div className={isTr ? 'session tr' : 'session ara'}>
      <header className="session-top">
        <a href="#/heute" className="link">Pause</a>
        <h1>{STEP_TITLE[step]}</h1>
        <span className="pos">{steps.indexOf(step) + 1}/{steps.length}</span>
      </header>
      <div className="progress" aria-hidden="true">{steps.map((s) => <i key={s} className={day.done[s] ? 'full' : s === step ? 'now' : ''} />)}</div>
      <Step key={step} step={step} onDone={() => { void finishStep(step); window.scrollTo(0, 0) }} />
    </div>
  )
}
