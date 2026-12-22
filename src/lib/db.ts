import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { DayRecord, ExerciseResult, Minutes } from './day'
import type { ReviewEntry, StoredCard } from './srs'

export interface Settings {
  minutes: Minutes
  /** Faktor für die arabische Schrift, 1 = normal */
  arabicScale: number
  theme: 'auto' | 'hell' | 'dunkel'
}
export const DEFAULT_SETTINGS: Settings = { minutes: 30, arabicScale: 1, theme: 'auto' }

export interface LessonRecord { id: string; readAt: string }
/** Eigene Texte: Schreibaufgaben (schreiben-…) und Versübersetzungen (verse:…). */
export interface TextRecord { id: string; ref: string; date: string; text: string; updatedAt: string }

export interface Data {
  cards: StoredCard[]
  reviews: ReviewEntry[]
  exerciseResults: ExerciseResult[]
  lessons: LessonRecord[]
  days: DayRecord[]
  texts: TextRecord[]
  settings: Settings
}

interface Schema extends DBSchema {
  cards: { key: string; value: StoredCard }
  reviews: { key: string; value: ReviewEntry }
  exerciseResults: { key: string; value: ExerciseResult }
  lessons: { key: string; value: LessonRecord }
  days: { key: string; value: DayRecord }
  texts: { key: string; value: TextRecord }
  settings: { key: string; value: Settings }
}
export const LISTS = ['cards', 'reviews', 'exerciseResults', 'lessons', 'days', 'texts'] as const
export type ListName = (typeof LISTS)[number]
export type Db = IDBPDatabase<Schema>

/**
 * Bei jeder Änderung am Aufbau: DB_VERSION erhöhen und unten einen neuen Schritt ANHÄNGEN.
 * Bestehende Schritte nie ändern, sonst geht der Fortschritt vorhandener Installationen verloren.
 */
export const DB_VERSION = 1
export const openDatabase = (name = 'wurzel'): Promise<Db> =>
  openDB<Schema>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        for (const s of LISTS) db.createObjectStore(s, { keyPath: s === 'days' ? 'date' : 'id' })
        db.createObjectStore('settings')
      }
    },
  })

export async function loadAll(db: Db): Promise<Data> {
  const [cards, reviews, exerciseResults, lessons, days, texts, settings] = await Promise.all([
    db.getAll('cards'), db.getAll('reviews'), db.getAll('exerciseResults'), db.getAll('lessons'), db.getAll('days'), db.getAll('texts'),
    db.get('settings', 'settings'),
  ])
  return { cards, reviews, exerciseResults, lessons, days, texts, settings: { ...DEFAULT_SETTINGS, ...settings } }
}

/** Ersetzt den gesamten Fortschritt. Alles in einer Transaktion: Schlägt etwas fehl, bleibt der alte Stand. */
export async function replaceAll(db: Db, data: Data): Promise<void> {
  const tx = db.transaction([...LISTS, 'settings'] as (ListName | 'settings')[], 'readwrite')
  const work: Promise<unknown>[] = []
  try {
    for (const s of LISTS) {
      const store = tx.objectStore(s)
      work.push(store.clear())
      for (const row of data[s]) work.push(store.put(row as never))
    }
    work.push(tx.objectStore('settings').put(data.settings, 'settings'))
    await Promise.all([...work, tx.done])
  } catch (e) {
    // Ohne ausdrücklichen Abbruch würde der Browser die schon erfolgten Löschungen speichern.
    void Promise.allSettled([...work, tx.done])
    try { tx.abort() } catch { /* bereits abgebrochen */ }
    throw e
  }
}
