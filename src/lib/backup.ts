import { z } from 'zod'
import type { Data } from './db'

export const BACKUP_VERSION = 1

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'kein gültiges Datum')
const text = z.string().min(1)
const num = z.number().nonnegative()
const strings = z.array(z.string())
const cardState = z.enum(['new', 'learning', 'review', 'relearning'])
const minutes = z.union([z.literal(10), z.literal(20), z.literal(30)])
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const dataSchema = z.object({
  cards: z.array(z.object({
    id: text, wordId: text, direction: z.enum(['ar-de', 'de-ar']), state: cardState, due: iso, lastReview: iso.optional(),
    stability: num, difficulty: num, scheduledDays: num, learningSteps: num, reps: num, lapses: num,
  })),
  reviews: z.array(z.object({ id: text, cardId: text, rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), at: iso, stateBefore: cardState })),
  exerciseResults: z.array(z.object({ id: text, exerciseId: text, topic: text, correct: z.boolean(), at: iso })),
  lessons: z.array(z.object({ id: text, readAt: iso })),
  days: z.array(z.object({
    date: day, minutes,
    plan: z.object({
      review: strings, new: strings, lesson: z.string().nullable(), grammar: strings,
      verse: z.string().nullable(), turkish: strings, writing: z.string().nullable(),
    }),
    done: z.partialRecord(z.enum(['review', 'new', 'grammar', 'verse', 'turkish', 'writing']), iso),
    completedAt: iso.optional(),
  })),
  texts: z.array(z.object({ id: text, ref: text, date: day, text: z.string(), updatedAt: iso })),
  settings: z.object({ minutes, arabicScale: z.number().min(0.7).max(2), theme: z.enum(['auto', 'hell', 'dunkel']) }),
})
const backupSchema = z.object({ app: z.literal('wurzel'), version: z.number().int(), exportedAt: iso, data: dataSchema })

export const createBackup = (data: Data, now: Date) =>
  JSON.stringify({ app: 'wurzel', version: BACKUP_VERSION, exportedAt: now.toISOString(), data } satisfies z.input<typeof backupSchema>, null, 1)

/** Liest eine Backup-Datei. Wirft einen verständlichen Fehler, bevor irgendetwas überschrieben wird. */
export function parseBackup(raw: string): { data: Data; exportedAt: string } {
  let json: unknown
  try { json = JSON.parse(raw) } catch { throw new Error('Die Datei ist kein gültiges JSON.') }
  if (typeof json !== 'object' || !json || (json as { app?: unknown }).app !== 'wurzel') throw new Error('Das ist keine Backup-Datei dieser App.')
  if (Number((json as { version?: unknown }).version) > BACKUP_VERSION) throw new Error('Das Backup stammt aus einer neueren Version. Bitte zuerst die App aktualisieren.')
  const r = backupSchema.safeParse(json)
  if (!r.success) throw new Error(`Das Backup ist beschädigt (${r.error.issues[0]!.path.join('.')}).`)
  return { data: r.data.data as Data, exportedAt: r.data.exportedAt }
}
