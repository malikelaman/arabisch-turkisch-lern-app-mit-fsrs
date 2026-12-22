import type { Verse } from '../content/schema'
import { feature, grammarLabel, lexemeKey, splitWord, type RawSegment } from './morphology'

/** Verbindet den unveränderten Verstext aus quran-json mit der Wortanalyse. */
export function importVerse(ref: string, text: string, segments: RawSegment[]): Verse {
  const byWord: RawSegment[][] = []
  for (const s of segments) (byWord[s.word - 1] ??= []).push(s)
  let w = 0
  const tokens = text.split(/(\s+)/).filter((t) => t !== '').map((t) => (/[\u0621-\u064A\u0671]/.test(t) ? { t, w: ++w } : { t }))
  if (w !== byWord.length || byWord.some((x) => !x)) throw new Error(`${ref}: ${w} Wörter im Text, ${byWord.length} in der Analyse`)
  return {
    tokens,
    words: byWord.map((segs, i) => {
      const parts = splitWord(tokens.find((t) => t.w === i + 1)!.t, segs.map((s) => s.form))
      return segs.map((s, j) => ({
        ...(parts ? { text: parts[j]! } : {}),
        label: grammarLabel(s),
        ...(feature(s, 'LEM') ? { lemma: feature(s, 'LEM')! } : {}),
        ...(feature(s, 'ROOT') ? { root: feature(s, 'ROOT')! } : {}),
        ...(lexemeKey(s) ? { key: lexemeKey(s)! } : {}),
      }))
    }),
  }
}
