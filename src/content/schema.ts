import { z } from 'zod'

const verseRef = z.string().regex(/^\d{1,3}:\d{1,3}$/)
const id = z.string().regex(/^[a-z0-9-]+$/)

/* ---------- Von Hand geschriebene Inhalte (content/*.json) ---------- */

export const turkishLinkSchema = z.object({
  word: z.string().min(1),
  kind: z.enum(['verwandt', 'falscher-freund']),
  note: z.string().min(1),
}).strict()

export const wordSchema = z.object({
  id,
  /** Schlüssel in der Morphologie: Grundform|Wortart|Wurzel */
  key: z.string().regex(/^[^|]+\|[NVP]\|[^|]*$/),
  ar: z.string().min(1),
  translit: z.string().min(1),
  de: z.string().min(1),
  note: z.string().optional(),
  example: verseRef,
  turkish: z.array(turkishLinkSchema).optional(),
}).strict()

export const verseMeaningSchema = z.object({
  de: z.string().min(1),
  words: z.array(z.object({ de: z.string().min(1), translit: z.string().min(1) }).strict()).optional(),
}).strict()

/** Verweis auf Koranwörter: nie der Text selbst, immer nur die Stelle. */
const quranRef = z.object({ verse: verseRef, highlight: z.array(z.number().int().positive()) }).strict()

const exerciseBase = {
  id,
  topic: z.string().min(1),
  prompt: z.string().min(1),
  quran: quranRef.optional(),
  explanation: z.string().min(1).max(400),
}

export const exerciseSchema = z.discriminatedUnion('kind', [
  z.object({
    ...exerciseBase,
    kind: z.literal('choice'),
    lang: z.enum(['ar', 'tr', 'de']),
    /** Genau eine richtige Lösung, dazu die falschen Antworten. */
    answer: z.string().min(1),
    wrong: z.array(z.string().min(1)).min(2).max(3),
  }).strict(),
  z.object({ ...exerciseBase, kind: z.literal('input'), lang: z.literal('tr'), answer: z.string().min(1) }).strict(),
]).superRefine((e, ctx) => {
  if (e.kind !== 'choice') return
  const all = [e.answer, ...e.wrong].map((s) => s.normalize('NFC').trim())
  if (new Set(all).size !== all.length) ctx.addIssue({ code: 'custom', message: `${e.id}: Antworten sind nicht eindeutig` })
})

export const lessonSchema = z.object({
  id,
  title: z.string().min(1),
  intro: z.string().min(1),
  rules: z.array(z.object({
    title: z.string().min(1),
    text: z.string().min(1),
    quran: quranRef.extend({ note: z.string().min(1) }),
    msa: z.object({ ar: z.string().min(1), translit: z.string().min(1), de: z.string().min(1) }).strict(),
  }).strict()).min(1),
  exercises: z.array(exerciseSchema).min(5).max(8),
}).strict()

export const turkishSchema = z.object({
  topics: z.array(z.object({ id, title: z.string().min(1), rule: z.string().min(1) }).strict()),
  exercises: z.array(exerciseSchema),
  writing: z.array(z.object({ id, title: z.string().min(1), task: z.string().min(1) }).strict()).min(1),
}).strict()

/* ---------- Automatisch erzeugte Daten (content/generated/*.json) ---------- */

export const segmentSchema = z.object({
  /** Exakter Ausschnitt aus dem Verswort; fehlt, wenn die Zerlegung nicht eindeutig ist. */
  text: z.string().optional(),
  label: z.string().min(1),
  lemma: z.string().optional(),
  root: z.string().optional(),
  key: z.string().optional(),
}).strict()

export const verseSchema = z.object({
  /** Verstext in Stücken; aneinandergehängt ergibt er exakt den Text aus quran-json. w = Wortnummer. */
  tokens: z.array(z.object({ t: z.string(), w: z.number().int().positive().optional() }).strict()),
  words: z.array(z.array(segmentSchema).min(1)),
}).strict()

export const generatedSchema = z.object({
  verses: z.record(verseRef, verseSchema),
  surahs: z.record(z.string(), z.object({ ar: z.string(), name: z.string() }).strict()),
  words: z.record(z.string(), z.object({ rank: z.number().int().positive(), count: z.number().int().positive() }).strict()),
}).strict()

export type Word = z.infer<typeof wordSchema>
export type VerseMeaning = z.infer<typeof verseMeaningSchema>
export type Exercise = z.infer<typeof exerciseSchema>
export type Lesson = z.infer<typeof lessonSchema>
export type TurkishContent = z.infer<typeof turkishSchema>
export type Segment = z.infer<typeof segmentSchema>
export type Verse = z.infer<typeof verseSchema>
export type Generated = z.infer<typeof generatedSchema>
