import { describe, expect, it } from 'vitest'
import { buildDay, isComplete, nextStep, pickExercises, type DayContent, type Progress, type StepId } from '../src/lib/day'
import { streak } from '../src/lib/dates'
import { introduce, rate } from '../src/lib/srs'
import { loadAuthored } from '../src/content/load'

const a = loadAuthored()
const content: DayContent = {
  words: a.words.map((w) => w.id),
  lessons: a.lessons.map((l) => ({ id: l.id, exercises: l.exercises.map((e) => e.id) })),
  verses: ['1:1', '1:2', '1:3'],
  turkish: a.turkish.exercises.map((e) => ({ id: e.id, topic: e.topic })),
  writing: a.turkish.writing.map((w) => w.id),
}
const empty = (): Progress => ({ cards: new Map(), results: [] })
const now = new Date('2026-03-10T08:00:00')

describe('Tageseinheit', () => {
  it('enthält am ersten Tag alles außer Wiederholungen', () => {
    const d = buildDay(now, 30, content, empty())
    expect(d.plan.review).toEqual([])
    expect(d.plan.new).toEqual(content.words.slice(0, 5))
    expect(d.plan.grammar).toEqual(content.lessons[0]!.exercises)
    expect(d.plan.verse).toBe('1:1')
    expect(d.plan.turkish.length).toBe(10)
    expect(nextStep(d)).toBe('new')
  })

  it('wird mit kürzerer Dauer kürzer, lässt aber keinen Teil weg', () => {
    const [d10, d20, d30] = ([10, 20, 30] as const).map((m) => buildDay(now, m, content, empty()))
    for (const k of ['new', 'grammar', 'turkish'] as const) {
      expect(d10!.plan[k].length).toBeGreaterThan(0)
      expect(d10!.plan[k].length).toBeLessThan(d20!.plan[k].length)
      expect(d20!.plan[k].length).toBeLessThan(d30!.plan[k].length)
    }
  })

  it('bringt weniger neue Wörter, wenn viel fällig ist, und begrenzt die Wiederholungen', () => {
    const p = empty()
    const past = new Date('2026-03-01T08:00:00')
    for (const w of content.words.slice(0, 40)) for (const c of introduce(w, past)) p.cards.set(c.id, rate(c, 4, past).card)
    const far = new Date('2026-06-01T08:00:00')
    const d = buildDay(far, 10, content, p)
    expect(d.plan.review.length).toBe(12)
    expect(d.plan.new).toEqual([])
  })

  it('zeigt neue Wörter nie ein zweites Mal als neu', () => {
    const p = empty()
    for (const c of introduce(content.words[0]!, now)) p.cards.set(c.id, c)
    expect(buildDay(now, 30, content, p).plan.new).not.toContain(content.words[0])
  })

  it('ist erst fertig, wenn jeder nicht leere Teil erledigt ist', () => {
    const d = buildDay(now, 20, content, empty())
    const steps: StepId[] = []
    for (let s = nextStep(d); s; s = nextStep(d)) { expect(isComplete(d)).toBe(false); steps.push(s); d.done[s] = now.toISOString() }
    expect(steps).toEqual(['new', 'grammar', 'verse', 'turkish', 'writing'])
    expect(isComplete(d)).toBe(true)
  })

  it('wiederholt zuerst Falsches, dann Neues, dann das am längsten Zurückliegende', () => {
    const r = (exerciseId: string, correct: boolean, at: string) => ({ id: exerciseId + at, exerciseId, topic: 't', correct, at })
    const results = [r('alt', true, '2026-01-01'), r('neuer', true, '2026-02-01'), r('falsch', false, '2026-02-02')]
    expect(pickExercises(['neuer', 'alt', 'neu', 'falsch'], results, 4)).toEqual(['falsch', 'neu', 'alt', 'neuer'])
  })

  it('geht zur nächsten Lektion, sobald jede Übung einmal richtig war', () => {
    const p = empty()
    p.results = content.lessons[0]!.exercises.map((e, i) => ({ id: String(i), exerciseId: e, topic: 'artikel', correct: true, at: '2026-03-09T08:00:00Z' }))
    const d = buildDay(now, 20, content, p)
    expect(d.plan.lesson).toBe(content.lessons[1]!.id)
    expect(d.plan.grammar.every((e) => content.lessons[1]!.exercises.includes(e))).toBe(true)
  })

  it('hat auch nach dem Ende aller Lektionen noch Grammatik-Übungen', () => {
    const p = empty()
    p.results = content.lessons.flatMap((l) => l.exercises).map((e, i) => ({ id: String(i), exerciseId: e, topic: 'x', correct: true, at: '2026-03-09T08:00:00Z' }))
    const d = buildDay(now, 20, content, p)
    expect(d.plan.lesson).toBeNull()
    expect(d.plan.grammar.length).toBe(5)
  })
})

describe('Lernserie', () => {
  it('zählt aufeinanderfolgende Tage, auch über Monatsgrenzen und Zeitumstellung', () => {
    expect(streak(new Set(['2026-02-27', '2026-02-28', '2026-03-01']), '2026-03-01')).toBe(3)
    expect(streak(new Set(['2026-03-28', '2026-03-29', '2026-03-30']), '2026-03-31')).toBe(3)
    expect(streak(new Set(['2026-03-28', '2026-03-30']), '2026-03-30')).toBe(1)
    expect(streak(new Set(['2026-03-28']), '2026-03-30')).toBe(0)
  })
})
