import { createEmptyCard, fsrs, State, type Card, type Grade } from 'ts-fsrs'
import { startOfDay } from './dates'

export type Direction = 'ar-de' | 'de-ar'
export type Rating = 1 | 2 | 3 | 4
export type CardState = 'new' | 'learning' | 'review' | 'relearning'

/** Gespeicherte Karte: reine JSON-Daten, unabhängig von der internen Form von ts-fsrs. */
export interface StoredCard {
  id: string
  wordId: string
  direction: Direction
  state: CardState
  due: string
  lastReview?: string
  stability: number
  difficulty: number
  scheduledDays: number
  learningSteps: number
  reps: number
  lapses: number
}
export interface ReviewEntry { id: string; cardId: string; rating: Rating; at: string; stateBefore: CardState }

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: true })
const STATES: CardState[] = ['new', 'learning', 'review', 'relearning']

const toFsrs = (c: StoredCard): Card => ({
  due: new Date(c.due),
  stability: c.stability,
  difficulty: c.difficulty,
  elapsed_days: 0,
  scheduled_days: c.scheduledDays,
  learning_steps: c.learningSteps,
  reps: c.reps,
  lapses: c.lapses,
  state: STATES.indexOf(c.state) as State,
  ...(c.lastReview ? { last_review: new Date(c.lastReview) } : {}),
})
const fromFsrs = (base: Pick<StoredCard, 'id' | 'wordId' | 'direction'>, c: Card): StoredCard => ({
  id: base.id, wordId: base.wordId, direction: base.direction,
  state: STATES[c.state]!,
  due: c.due.toISOString(),
  ...(c.last_review ? { lastReview: c.last_review.toISOString() } : {}),
  stability: c.stability, difficulty: c.difficulty, scheduledDays: c.scheduled_days,
  learningSteps: c.learning_steps, reps: c.reps, lapses: c.lapses,
})

export const cardId = (wordId: string, d: Direction) => `${wordId}:${d}`

/** Neues Wort: Arabisch → Deutsch sofort, Deutsch → Arabisch ab morgen. */
export function introduce(wordId: string, now: Date): [StoredCard, StoredCard] {
  const make = (direction: Direction, due: Date) => fromFsrs({ id: cardId(wordId, direction), wordId, direction }, createEmptyCard(due))
  return [make('ar-de', now), make('de-ar', startOfDay(now, 1))]
}

export function rate(card: StoredCard, rating: Rating, now: Date): { card: StoredCard; log: ReviewEntry } {
  const next = scheduler.next(toFsrs(card), now, rating as Grade).card
  return {
    card: fromFsrs(card, next),
    log: { id: `${now.toISOString()}|${card.id}`, cardId: card.id, rating, at: now.toISOString(), stateBefore: card.state },
  }
}

export function preview(card: StoredCard, now: Date): Record<Rating, Date> {
  const r = (g: Rating) => scheduler.next(toFsrs(card), now, g as Grade).card.due
  return { 1: r(1), 2: r(2), 3: r(3), 4: r(4) }
}

export function intervalLabel(due: Date, now: Date): string {
  const min = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60_000))
  if (min < 60) return `${min} Min.`
  if (min < 60 * 24) return `${Math.round(min / 60)} Std.`
  const days = Math.round(min / (60 * 24))
  if (days < 30) return days === 1 ? '1 Tag' : `${days} Tage`
  if (days < 365) { const m = Math.round(days / 30.4); return m === 1 ? '1 Monat' : `${m} Monate` }
  return `${(days / 365).toFixed(1).replace('.', ',')} J.`
}

/** Was heute noch fällig wird, gehört schon zur heutigen Einheit, egal zu welcher Uhrzeit. */
export const isDue = (c: StoredCard, now: Date) => new Date(c.due) < startOfDay(now, 1)
export const dueCards = (cards: Iterable<StoredCard>, now: Date) =>
  [...cards].filter((c) => isDue(c, now)).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id < b.id ? -1 : 1))

const inLearning = (c: StoredCard) => c.state !== 'review'

/** Nächster Stand der Warteschlange, nachdem die vorderste Karte bewertet wurde. */
export function advance(queue: string[], rated: StoredCard): string[] {
  const rest = queue.filter((id) => id !== rated.id)
  if (!inLearning(rated)) return rest
  return [...rest.slice(0, 3), rated.id, ...rest.slice(3)]
}

/** Noch offene Karten einer begonnenen Einheit, z. B. nach einem Neustart der App. */
export const remaining = (ids: string[], cards: Map<string, StoredCard>, now: Date) =>
  ids.filter((id) => { const c = cards.get(id); return !!c && isDue(c, now) })

export const isWordLearned = (wordId: string, cards: Map<string, StoredCard>) =>
  (['ar-de', 'de-ar'] as const).every((d) => cards.get(cardId(wordId, d))?.state === 'review')
