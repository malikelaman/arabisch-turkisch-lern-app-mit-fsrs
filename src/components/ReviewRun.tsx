import { useState } from 'react'
import { wordById } from '../content'
import { advance, intervalLabel, preview, type Rating } from '../lib/srs'
import { useStore } from '../store'
import { Ar } from './Arabic'
import { WordDetails } from './WordCard'

const LABELS: [Rating, string][] = [[1, 'Nochmal'], [2, 'Schwer'], [3, 'Gut'], [4, 'Leicht']]

export function ReviewRun({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const { cards, rateCard } = useStore()
  const [queue, setQueue] = useState(ids)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const card = cards.get(queue[0] ?? ''), word = card && wordById.get(card.wordId)
  if (!card || !word) return <button type="button" className="primary" onClick={onDone}>Weiter</button>

  const toGerman = card.direction === 'ar-de', now = new Date(), next = open ? preview(card, now) : null
  const grade = async (r: Rating) => {
    if (busy) return
    setBusy(true)
    try {
      const q = advance(queue, await rateCard(card.id, r))
      if (q.length === 0) return onDone()
      setOpen(false); setQueue(q); window.scrollTo(0, 0)
    } finally { setBusy(false) }
  }
  return (
    <div className="review" data-card={card.id}>
      <p className="count">Noch {queue.length} {queue.length === 1 ? 'Karte' : 'Karten'}</p>
      <p className="ask">{toGerman ? 'Was bedeutet das?' : 'Wie heißt das auf Arabisch?'}</p>
      <p className="question">{toGerman ? <Ar>{word.ar}</Ar> : word.de}</p>
      {open ? (
        <>
          <div className="answer"><WordDetails word={word} showAr={!toGerman} showDe={toGerman} /></div>
          <div className="grades bar">
            {LABELS.map(([r, label]) => (
              <button key={r} type="button" className={`grade g${r}`} disabled={busy} onClick={() => void grade(r)}>{label}<small>{intervalLabel(next![r], now)}</small></button>
            ))}
          </div>
        </>
      ) : <div className="bar"><button type="button" className="primary" onClick={() => setOpen(true)}>Antwort zeigen</button></div>}
    </div>
  )
}
