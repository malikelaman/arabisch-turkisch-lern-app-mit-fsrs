/** Inhalte für die App. Geprüft werden sie beim Bauen (npm run check:content), deshalb hier nur noch typisiert. */
import generatedJson from '../../content/generated/quran.json'
import grammarJson from '../../content/grammar.json'
import turkishJson from '../../content/turkish.json'
import meaningsJson from '../../content/verse-meanings.json'
import wordsJson from '../../content/words.json'
import type { DayContent } from '../lib/day'
import type { Exercise, Generated, Lesson, TurkishContent, VerseMeaning, Word } from './schema'

export const words = wordsJson as unknown as Word[]
export const lessons = grammarJson as unknown as Lesson[]
export const turkish = turkishJson as unknown as TurkishContent
export const meanings = meaningsJson as unknown as Record<string, VerseMeaning>
export const quran = generatedJson as unknown as Generated

export const wordById = new Map(words.map((w) => [w.id, w]))
export const exerciseById = new Map<string, Exercise>([...lessons.flatMap((l) => l.exercises), ...turkish.exercises].map((e) => [e.id, e]))
export const FATIHA = Object.keys(meanings).filter((r) => r.startsWith('1:'))

export const dayContent: DayContent = {
  words: words.map((w) => w.id),
  lessons: lessons.map((l) => ({ id: l.id, exercises: l.exercises.map((e) => e.id) })),
  verses: FATIHA,
  turkish: turkish.exercises.map((e) => ({ id: e.id, topic: e.topic })),
  writing: turkish.writing.map((w) => w.id),
}

/** Nummern der Wörter in einem Vers, die eine Grundform enthalten. */
export const wordPositions = (ref: string, key: string): number[] =>
  quran.verses[ref]!.words.flatMap((segs, i) => (segs.some((s) => s.key === key) ? [i + 1] : []))
export const refLabel = (ref: string) => { const [s, v] = ref.split(':'); return `${quran.surahs[s!]!.name}, ${s}:${v}` }
