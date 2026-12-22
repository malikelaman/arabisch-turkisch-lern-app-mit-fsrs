import { useState } from 'react'
import { meanings, quran, refLabel } from '../content'
import { verseExerciseId } from '../lib/day'
import { useStore } from '../store'
import { Ar, Meaning, Translit, VerseText } from './Arabic'
import { reveal } from './reveal'

function WordSheet({ verse, n }: { verse: string; n: number }) {
  const gloss = meanings[verse]!.words?.[n - 1], segs = quran.verses[verse]!.words[n - 1]!
  const main = segs.find((s) => s.root)
  return (
    <div className="sheet" role="status" key={n}>
      <p className="headword small"><Ar>{quran.verses[verse]!.tokens.find((t) => t.w === n)!.t}</Ar></p>
      {gloss && <><p className="gloss">{gloss.de}</p><Translit key={n} text={gloss.translit} /></>}
      <dl>
        <div><dt>Wurzel</dt><dd>{main?.root ? <Ar>{[...main.root].join(' ')}</Ar> : 'keine'}</dd></div>
        {segs.map((s, i) => <div key={i}><dt>{s.text ? <Ar>{s.text}</Ar> : `Teil ${i + 1}`}</dt><dd>{s.label}</dd></div>)}
      </dl>
    </div>
  )
}

export function VerseStudy({ verse, onDone }: { verse: string; onDone: () => void }) {
  const { data, answer, saveText } = useStore()
  const id = verseExerciseId(verse), saved = data.texts.find((t) => t.id === id)?.text ?? ''
  const [sel, setSel] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const finish = async (ok: boolean) => { await answer(id, 'verse', ok); onDone() }
  return (
    <div className="verse-study">
      <p className="count">{refLabel(verse)}</p>
      <VerseText verse={verse} onWord={setSel} selected={sel} />
      {sel ? <WordSheet verse={verse} n={sel} /> : <p className="hint">Tippe auf ein Wort, um Bedeutung, Wurzel und Grammatik zu sehen.</p>}
      <label className="field">Deine Übersetzung
        <textarea rows={3} value={text} readOnly={open} onChange={(e) => setText(e.target.value)} />
      </label>
      {!open ? (
        <button type="button" className="primary" disabled={!text.trim()} onClick={() => { setOpen(true); void saveText(id, id, text.trim()) }}>Vergleichen</button>
      ) : (
        <div ref={reveal} className="feedback" role="status">
          <Meaning text={meanings[verse]!.de} />
          <p>Hast du den Sinn getroffen?</p>
          <div className="row">
            <button type="button" className="secondary" onClick={() => void finish(false)}>Noch nicht</button>
            <button type="button" className="primary" onClick={() => void finish(true)}>Ja</button>
          </div>
        </div>
      )}
      {!open && saved && <p className="hint">Beim letzten Mal: „{saved}“</p>}
    </div>
  )
}
