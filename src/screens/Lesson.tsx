import { useState } from 'react'
import { Ar, Meaning, Mixed, Translit, VerseText } from '../components/Arabic'
import { ExerciseRun } from '../components/ExerciseCard'
import { lessons, meanings, refLabel } from '../content'
import type { Lesson as LessonT } from '../content/schema'
import { go } from '../router'
import { useStore } from '../store'

export function LessonRules({ lesson }: { lesson: LessonT }) {
  return (
    <article className="lesson">
      <h2 className="lesson-title">{lesson.title}</h2>
      <p><Mixed text={lesson.intro} /></p>
      {lesson.rules.map((r) => (
        <section key={r.title}>
          <h3><Mixed text={r.title} /></h3>
          <p><Mixed text={r.text} /></p>
          <div className="example">
            <h4>Koran <small>{refLabel(r.quran.verse)}</small></h4>
            <VerseText verse={r.quran.verse} highlight={r.quran.highlight} />
            <Meaning text={meanings[r.quran.verse]!.de} />
            <p className="note"><Mixed text={r.quran.note} /></p>
          </div>
          <div className="example">
            <h4>Alltag</h4>
            <p className="sentence"><Ar>{r.msa.ar}</Ar></p>
            <p>{r.msa.de}</p>
            <Translit text={r.msa.translit} />
          </div>
        </section>
      ))}
    </article>
  )
}

export function LessonScreen({ id }: { id: string }) {
  const { markLessonRead } = useStore()
  const [practice, setPractice] = useState(false)
  const lesson = lessons.find((l) => l.id === id)
  if (!lesson) return <p>Diese Lektion gibt es nicht. <a href="#/arabisch">Zurück</a></p>
  return (
    <div className="ara">
      <a href="#/arabisch" className="link">Zurück</a>
      {practice
        ? <ExerciseRun ids={lesson.exercises.map((e) => e.id)} onDone={() => go('arabisch')} />
        : <><LessonRules lesson={lesson} /><button type="button" className="primary" onClick={() => { void markLessonRead(id); setPractice(true); window.scrollTo(0, 0) }}>Üben ({lesson.exercises.length})</button></>}
    </div>
  )
}
