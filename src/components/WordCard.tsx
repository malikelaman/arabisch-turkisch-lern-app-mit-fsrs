import { meanings, quran, refLabel, wordPositions } from '../content'
import type { Word } from '../content/schema'
import { Ar, Meaning, Mixed, Translit, VerseText } from './Arabic'

/** Alles zu einem Wort: Bedeutung, Wurzel, Beispielvers und türkische Verwandte. */
export function WordDetails({ word, showAr = true, showDe = true }: { word: Word; showAr?: boolean; showDe?: boolean }) {
  const root = word.key.split('|')[2], info = quran.words[word.key]!
  return (
    <div className="word">
      {showAr && <p className="headword"><Ar>{word.ar}</Ar></p>}
      {showDe && <p className="gloss">{word.de}</p>}
      <Translit text={word.translit} />
      {word.note && <p className="note"><Mixed text={word.note} /></p>}
      <dl>
        <div><dt>Wurzel</dt><dd>{root ? <Ar>{[...root].join(' ')}</Ar> : 'keine (Partikel oder Funktionswort)'}</dd></div>
        <div><dt>Häufigkeit</dt><dd>Platz {info.rank}, {info.count.toLocaleString('de-DE')}-mal im Koran</dd></div>
      </dl>
      <section>
        <h3>Beispiel <small>{refLabel(word.example)}</small></h3>
        <VerseText verse={word.example} highlight={wordPositions(word.example, word.key)} />
        <Meaning text={meanings[word.example]!.de} />
      </section>
      {word.turkish && (
        <section>
          <h3>Türkisch</h3>
          {word.turkish.map((t) => (
            <p key={t.word} className="turkish-link">
              <strong lang="tr">{t.word}</strong> <span className={`tag ${t.kind === 'verwandt' ? 'kin' : 'false'}`}>{t.kind === 'verwandt' ? 'verwandt' : 'falscher Freund'}</span>
              <br />{t.note}
            </p>
          ))}
        </section>
      )}
    </div>
  )
}
