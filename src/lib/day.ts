import { dayKey, dayNumber } from './dates'
import { cardId, dueCards, type StoredCard } from './srs'

export type Minutes = 10 | 20 | 30
export const STEPS = ['review', 'new', 'grammar', 'verse', 'turkish', 'writing'] as const
export type StepId = (typeof STEPS)[number]

export interface ExerciseResult { id: string; exerciseId: string; topic: string; correct: boolean; at: string }
export interface DayPlan {
  review: string[]
  new: string[]
  lesson: string | null
  grammar: string[]
  verse: string | null
  turkish: string[]
  writing: string | null
}
export interface DayRecord { date: string; minutes: Minutes; plan: DayPlan; done: Partial<Record<StepId, string>>; completedAt?: string }

export interface DayContent {
  words: string[]
  lessons: { id: string; exercises: string[] }[]
  verses: string[]
  turkish: { id: string; topic: string }[]
  writing: string[]
}
export interface Progress { cards: Map<string, StoredCard>; results: ExerciseResult[] }

/** Umfang je Dauer. Rund zwei Drittel der Zeit gehen an Arabisch, ein Drittel an Türkisch. */
export const BUDGET: Record<Minutes, { review: number; new: number; grammar: number; turkish: number }> = {
  10: { review: 12, new: 2, grammar: 3, turkish: 4 },
  20: { review: 25, new: 3, grammar: 5, turkish: 6 },
  30: { review: 40, new: 5, grammar: 8, turkish: 10 },
}

export const verseExerciseId = (ref: string) => `verse:${ref}`

function latest(results: ExerciseResult[]): Map<string, ExerciseResult> {
  const m = new Map<string, ExerciseResult>()
  for (const r of results) if (!m.has(r.exerciseId) || m.get(r.exerciseId)!.at <= r.at) m.set(r.exerciseId, r)
  return m
}

/** Reihenfolge: zuletzt falsch, noch nie gemacht, am längsten her. */
export function pickExercises(ids: string[], results: ExerciseResult[], count: number): string[] {
  const last = latest(results)
  const group = (id: string) => { const r = last.get(id); return !r ? 1 : r.correct ? 2 : 0 }
  return ids
    .map((id, i) => ({ id, i, g: group(id), at: last.get(id)?.at ?? '' }))
    .sort((a, b) => a.g - b.g || (a.at < b.at ? -1 : a.at > b.at ? 1 : a.i - b.i))
    .slice(0, count)
    .map((x) => x.id)
}

/** Themen abwechseln, damit nicht zehnmal dieselbe Regel kommt. */
export function interleave(items: { id: string; topic: string }[]): string[] {
  const groups = new Map<string, string[]>()
  for (const x of items) groups.set(x.topic, [...(groups.get(x.topic) ?? []), x.id])
  const lists = [...groups.values()], out: string[] = []
  for (let i = 0; out.length < items.length; i++) for (const l of lists) if (l[i]) out.push(l[i]!)
  return out
}

export const solvedIds = (results: ExerciseResult[]) => new Set(results.filter((r) => r.correct).map((r) => r.exerciseId))
export const currentLesson = (lessons: DayContent['lessons'], solved: Set<string>) =>
  lessons.find((l) => l.exercises.some((e) => !solved.has(e))) ?? null

export function buildDay(now: Date, minutes: Minutes, content: DayContent, p: Progress): DayRecord {
  const b = BUDGET[minutes], date = dayKey(now)
  const known = new Set(content.words)
  const due = dueCards(p.cards.values(), now).filter((c) => known.has(c.wordId))
  const newCount = due.length > b.review * 1.5 ? 0 : due.length > b.review ? Math.ceil(b.new / 2) : b.new

  const solved = solvedIds(p.results)
  const lesson = currentLesson(content.lessons, solved)
  const grammar = lesson
    ? lesson.exercises.filter((e) => !solved.has(e)).slice(0, b.grammar)
    : pickExercises(content.lessons.flatMap((l) => l.exercises), p.results, b.grammar)

  const verse = pickExercises(content.verses.map(verseExerciseId), p.results, 1)[0]
  return {
    date, minutes, done: {},
    plan: {
      review: due.slice(0, b.review).map((c) => c.id),
      new: content.words.filter((w) => !p.cards.has(cardId(w, 'ar-de'))).slice(0, newCount),
      lesson: lesson?.id ?? null,
      grammar,
      verse: verse ? verse.slice('verse:'.length) : null,
      turkish: pickExercises(interleave(content.turkish), p.results, b.turkish),
      writing: content.writing.length ? content.writing[dayNumber(date) % content.writing.length]! : null,
    },
  }
}

/** Andere Dauer gewählt: Erledigtes bleibt, der Rest wird neu geplant. */
export function changeMinutes(day: DayRecord, now: Date, minutes: Minutes, content: DayContent, p: Progress): DayRecord {
  const fresh = buildDay(now, minutes, content, p)
  const introduced = day.plan.new.filter((w) => p.cards.has(cardId(w, 'ar-de')))
  const plan = { ...fresh.plan }
  // Heute schon eingeführte Wörter zählen weiter als "neu" und nicht als Wiederholung.
  plan.new = [...introduced, ...fresh.plan.new.slice(0, Math.max(0, fresh.plan.new.length - introduced.length))]
  plan.review = fresh.plan.review.filter((id) => !introduced.some((w) => id === cardId(w, 'ar-de')))
  for (const s of STEPS) if (day.done[s]) Object.assign(plan, { [s]: day.plan[s], ...(s === 'grammar' ? { lesson: day.plan.lesson } : {}) })
  return { ...day, minutes, plan }
}

export const hasStep = (d: DayRecord, s: StepId) => { const x = d.plan[s]; return Array.isArray(x) ? x.length > 0 : x !== null }
export const nextStep = (d: DayRecord): StepId | null => STEPS.find((s) => hasStep(d, s) && !d.done[s]) ?? null
export const isComplete = (d: DayRecord) => nextStep(d) === null
