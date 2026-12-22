import { ExerciseRun } from '../components/ExerciseCard'
import { Writing } from '../components/Writing'
import { turkish } from '../content'
import { solvedIds } from '../lib/day'
import { go } from '../router'
import { useStore } from '../store'

export function Turkish({ id }: { id: string | undefined }) {
  const { data, day } = useStore()
  const solved = solvedIds(data.exerciseResults), topic = turkish.topics.find((t) => t.id === id)
  const of = (t: string) => turkish.exercises.filter((e) => e.topic === t)
  if (id === 'schreiben') return <div className="tr"><a href="#/tuerkisch" className="link">Zurück</a><Writing taskId={day.plan.writing ?? turkish.writing[0]!.id} /></div>
  if (topic) return (
    <div className="tr">
      <a href="#/tuerkisch" className="link">Zurück</a>
      <h1>{topic.title}</h1>
      <p className="note">{topic.rule}</p>
      <ExerciseRun key={topic.id} ids={of(topic.id).map((e) => e.id)} onDone={() => go('tuerkisch')} />
    </div>
  )
  return (
    <div className="tr">
      <h1>Türkisch</h1>
      <ul className="list">
        <li><a href="#/tuerkisch/schreiben"><span className="grow">Schreibaufgabe<small>{turkish.writing.find((w) => w.id === day.plan.writing)?.title}</small></span></a></li>
        {turkish.topics.map((t) => <li key={t.id}><a href={`#/tuerkisch/${t.id}`}><span className="grow">{t.title}<small>{of(t.id).filter((e) => solved.has(e.id)).length} von {of(t.id).length} Übungen gelöst</small></span></a></li>)}
      </ul>
    </div>
  )
}
