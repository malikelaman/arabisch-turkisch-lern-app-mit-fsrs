import { describe, expect, it } from 'vitest'
import { advance, dueCards, introduce, isWordLearned, preview, rate, remaining } from '../src/lib/srs'

const now = new Date('2026-03-10T08:00:00')
const later = (min: number) => new Date(now.getTime() + min * 60_000)

describe('Wiederholung mit FSRS', () => {
  it('legt pro Wort zwei Karten an: verstehen heute, bilden erst morgen', () => {
    const [ar, de] = introduce('rabb', now)
    expect([ar.id, de.id]).toEqual(['rabb:ar-de', 'rabb:de-ar'])
    expect(dueCards([ar, de], now).map((c) => c.id)).toEqual(['rabb:ar-de'])
    expect(dueCards([ar, de], new Date('2026-03-11T00:00:01')).length).toBe(2)
  })

  it('ordnet die vier Bewertungen nach wachsendem Abstand', () => {
    let c = introduce('rabb', now)[0]
    c = rate(c, 3, now).card
    c = rate(c, 3, later(10)).card
    expect(c.state).toBe('review')
    const at = new Date(c.due), p = preview(c, at)
    const t = ([1, 2, 3, 4] as const).map((g) => p[g].getTime())
    expect([...t].sort((a, b) => a - b)).toEqual(t)
    expect(new Set(t).size).toBe(4)
  })

  it('"Nochmal" bringt eine gelernte Karte in derselben Einheit zurück', () => {
    let c = introduce('rabb', now)[0]
    c = rate(c, 4, now).card
    expect(c.state).toBe('review')
    c = rate(c, 1, new Date(c.due)).card
    expect(c.state).toBe('relearning')
    expect(c.lapses).toBe(1)
  })

  it('bleibt nach Speichern als JSON unverändert nutzbar', () => {
    const c = rate(introduce('rabb', now)[0], 3, now).card
    const copy = JSON.parse(JSON.stringify(c))
    expect(rate(copy, 3, later(10)).card).toEqual(rate(c, 3, later(10)).card)
  })

  it('behält Karten in der Warteschlange, bis sie die Lernphase verlassen', () => {
    const a = introduce('a', now)[0], b = introduce('b', now)[0]
    const again = rate(a, 1, now).card
    expect(advance([a.id, b.id, 'c', 'd', 'e'], again)).toEqual([b.id, 'c', 'd', a.id, 'e'])
    expect(advance([a.id], again)).toEqual([a.id])
    expect(advance([a.id, b.id], rate(a, 4, now).card)).toEqual([b.id])
  })

  it('setzt eine unterbrochene Einheit an der richtigen Stelle fort', () => {
    const a = introduce('a', now)[0], b = introduce('b', now)[0]
    const done = rate(a, 4, now).card
    const cards = new Map([[done.id, done], [b.id, b]])
    expect(remaining([a.id, b.id, 'unbekannt'], cards, now)).toEqual([b.id])
  })

  it('zählt ein Wort erst als gelernt, wenn beide Richtungen sitzen', () => {
    const [ar, de] = introduce('rabb', now)
    const arOk = rate(ar, 4, now).card
    const cards = new Map([[arOk.id, arOk], [de.id, de]])
    expect(isWordLearned('rabb', cards)).toBe(false)
    cards.set(de.id, rate(de, 4, now).card)
    expect(isWordLearned('rabb', cards)).toBe(true)
  })

  it('vergibt auch nach vielen Wiederholungen gültige Termine in der Zukunft', () => {
    let c = introduce('rabb', now)[0]
    for (let i = 0; i < 40; i++) {
      const at = new Date(c.due)
      c = rate(c, ([3, 4, 2, 1] as const)[i % 4]!, at).card
      expect(new Date(c.due).getTime()).toBeGreaterThan(at.getTime())
    }
  })
})
