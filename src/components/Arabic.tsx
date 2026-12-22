import { Fragment, useState, type ReactNode } from 'react'
import { quran } from '../content'

/** Arabischer Text: immer von rechts nach links, mit Koranschrift. */
export const Ar = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span dir="rtl" lang="ar" className={`ar ${className}`}>{children}</span>
)

const ARABIC_RUN = /([\u0600-\u06FF\u200d]+(?:[ ،]+[\u0600-\u06FF\u200d]+)*)/
/** Deutscher oder türkischer Text, in dem einzelne arabische Wörter stehen dürfen. */
export const Mixed = ({ text }: { text: string }) => (
  <>{text.split(ARABIC_RUN).map((part, i) => (i % 2 ? <Ar key={i} className="inline">{part}</Ar> : <Fragment key={i}>{part}</Fragment>))}</>
)

/** Vers aus den erzeugten Daten. Der angezeigte Text ist Zeichen für Zeichen der aus quran-json. */
export function VerseText({ verse, highlight = [], onWord, selected }: { verse: string; highlight?: number[]; onWord?: (n: number) => void; selected?: number | null }) {
  return (
    <p dir="rtl" lang="ar" className="ar verse" data-verse={verse}>
      {quran.verses[verse]!.tokens.map((t, i) => {
        if (!t.w) return <Fragment key={i}>{t.t}</Fragment>
        const n = t.w, cls = highlight.includes(n) ? 'hl' : selected === n ? 'sel' : undefined
        return onWord
          ? <span key={i} role="button" tabIndex={0} className={`tap ${cls ?? ''}`} onClick={() => onWord(n)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onWord(n) } }}>{t.t}</span>
          : cls ? <mark key={i} className={cls}>{t.t}</mark> : <Fragment key={i}>{t.t}</Fragment>
      })}
    </p>
  )
}

/** Umschrift ist nie Standard, sondern erscheint erst nach Antippen. */
export function Translit({ text }: { text: string }) {
  const [shown, setShown] = useState(false)
  return shown ? <span className="translit">{text}</span> : <button type="button" className="link" onClick={() => setShown(true)}>Umschrift zeigen</button>
}

export const Meaning = ({ text }: { text: string }) => <p className="meaning">{text} <span className="tag">sinngemäß</span></p>
