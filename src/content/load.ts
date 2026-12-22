/** Alle Inhalte lesen und gegen das Schema prüfen. Läuft beim Bauen und in den Tests, nicht in der App. */
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { generatedSchema, lessonSchema, turkishSchema, verseMeaningSchema, wordSchema } from './schema'

const root = new URL('../../content/', import.meta.url)
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, root), 'utf8'))

export const loadAuthored = () => ({
  words: z.array(wordSchema).parse(read('words.json')),
  meanings: z.record(z.string().regex(/^\d+:\d+$/), verseMeaningSchema).parse(read('verse-meanings.json')),
  lessons: z.array(lessonSchema).parse(read('grammar.json')),
  turkish: turkishSchema.parse(read('turkish.json')),
})
export type Authored = ReturnType<typeof loadAuthored>
export const loadGenerated = () => generatedSchema.parse(read('generated/quran.json'))

export function referencedVerses(a: Authored): string[] {
  const refs = new Set([...Object.keys(a.meanings), ...a.words.map((w) => w.example)])
  for (const l of a.lessons) {
    l.rules.forEach((r) => refs.add(r.quran.verse))
    l.exercises.forEach((e) => e.quran && refs.add(e.quran.verse))
  }
  const n = (r: string) => { const [s, v] = r.split(':').map(Number); return s! * 1000 + v! }
  return [...refs].sort((x, y) => n(x) - n(y))
}
