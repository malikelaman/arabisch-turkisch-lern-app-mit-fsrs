import { useState } from 'react'
import { Ar, VerseText } from '../components/Arabic'
import { VerseStudy } from '../components/VerseStudy'
import { WordDetails } from '../components/WordCard'
import { FATIHA, lessons, refLabel, wordById, words } from '../content'
import { solvedIds } from '../lib/day'
import { cardId, isWordLearned } from '../lib/srs'
import { go } from '../router'
import { useStore } from '../store'

export function Arabic({ tab }: { tab: string | undefined }) {
  const { cards, data } = useStore()
  const [q, setQ] = useState('')
  const active = tab === 'grammatik' || tab === 'verse' ? tab : 'woerter', solved = solvedIds(data.exerciseResults)
  const find = q.trim().toLocaleLowerCase('de')
  return (
    <div className="ara">
      <h1>Arabisch</h1>
      <nav className="segmented" aria-label="Bereich">
        {[['woerter', 'Wörter'], ['grammatik', 'Grammatik'], ['verse', 'Verse']].map(([k, t]) => <a key={k} href={`#/arabisch/${k}`} aria-current={active === k ? 'page' : undefined}>{t}</a>)}
      </nav>
      {active === 'woerter' && (
        <>
          <label className="field">Suchen (Deutsch oder Türkisch)<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <ul className="list">
            {words.filter((w) => !find || w.de.toLocaleLowerCase('de').includes(find) || w.turkish?.some((t) => t.word.toLocaleLowerCase('tr').includes(find))).map((w) => (
              <li key={w.id}><a href={`#/wort/${w.id}`}>
                <span className="grow">{w.de}<small>{isWordLearned(w.id, cards) ? 'gelernt' : cards.has(cardId(w.id, 'ar-de')) ? 'in Arbeit' : 'neu'}</small></span>
                <Ar>{w.ar}</Ar>
              </a></li>
            ))}
          </ul>
        </>
      )}
      {active === 'grammatik' && (
        <ul className="list">
          {lessons.map((l, i) => {
            const ok = l.exercises.filter((e) => solved.has(e.id)).length
            return <li key={l.id}><a href={`#/grammatik/${l.id}`}><span className="grow">{i + 1}. {l.title}<small>{ok} von {l.exercises.length} Übungen gelöst</small></span></a></li>
          })}
        </ul>
      )}
      {active === 'verse' && (
        <ul className="list verses">{FATIHA.map((r) => <li key={r}><a href={`#/vers/${r}`}><small>{refLabel(r)}{solved.has(`verse:${r}`) ? ', verstanden' : ''}</small><VerseText verse={r} /></a></li>)}</ul>
      )}
    </div>
  )
}

export function WordScreen({ id }: { id: string }) {
  const w = wordById.get(id)
  return <div className="ara"><a href="#/arabisch/woerter" className="link">Zurück</a>{w ? <WordDetails word={w} /> : <p>Dieses Wort gibt es nicht.</p>}</div>
}
export function VerseScreen({ id }: { id: string }) {
  return <div className="ara"><a href="#/arabisch/verse" className="link">Zurück</a>{FATIHA.includes(id) ? <VerseStudy key={id} verse={id} onDone={() => go('arabisch/verse')} /> : <p>Diesen Vers gibt es hier noch nicht.</p>}</div>
}
