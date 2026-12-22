import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { checkContent } from '../src/content/check'
import { loadAuthored, loadGenerated } from '../src/content/load'
import { exerciseSchema } from '../src/content/schema'
import { isSameAnswer, normalizeAnswer, shuffled } from '../src/lib/answer'
import { importVerse } from '../src/lib/importVerse'
import { countLexemes, lexemeKey, parseMorphology, splitWord } from '../src/lib/morphology'

const quran = createRequire(import.meta.url)('quran-json/dist/quran.json') as { verses: { text: string }[] }[]
const a = loadAuthored(), g = loadGenerated()
const exercises = [...a.lessons.flatMap((l) => l.exercises), ...a.turkish.exercises]

describe('Verstext', () => {
  it.each(Object.keys(g.verses))('%s entspricht exakt quran-json', (ref) => {
    const [s, v] = ref.split(':').map(Number) as [number, number]
    expect(g.verses[ref]!.tokens.map((t) => t.t).join('')).toBe(quran[s - 1]!.verses[v - 1]!.text)
  })
  it('zerlegte Wörter ergeben zusammengesetzt wieder das Original', () => {
    for (const v of Object.values(g.verses)) v.words.forEach((segs, i) => {
      if (segs.every((s) => s.text !== undefined)) expect(segs.map((s) => s.text).join('')).toBe(v.tokens.find((t) => t.w === i + 1)!.t)
    })
  })
})

describe('Inhalte', () => {
  it('erfüllen Schema und Verweise', () => expect(checkContent()).toEqual([]))
  it('haben den Umfang von Phase 1', () => {
    expect(a.words.length).toBe(50)
    expect(a.lessons.length).toBe(3)
    expect(a.turkish.exercises.length).toBe(20)
    expect(Object.keys(a.meanings).filter((r) => r.startsWith('1:') && a.meanings[r]!.words).length).toBe(7)
  })
  it('sind die 50 häufigsten Grundformen in der richtigen Reihenfolge', () =>
    expect(a.words.map((w) => g.words[w.key]!.rank)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1)))
  it.each(exercises.map((e) => [e.id, e] as const))('%s hat genau eine Lösung und eine Erklärung', (_, e) => {
    expect(e.explanation.length).toBeGreaterThan(20)
    if (e.kind === 'choice') {
      const options = [e.answer, ...e.wrong]
      expect(options.filter((o) => o.normalize('NFC').trim() === e.answer.normalize('NFC').trim()).length).toBe(1)
    } else expect(normalizeAnswer(e.answer)).not.toBe('')
  })
  it('lehnt eine Übung mit doppelter Lösung ab', () => {
    const bad = { id: 'x', topic: 't', kind: 'choice', lang: 'tr', prompt: 'p', answer: 'evde', wrong: ['evde ', 'ev de'], explanation: 'e' }
    expect(exerciseSchema.safeParse(bad).success).toBe(false)
  })
})

describe('Datenimport', () => {
  const lines = '1:1:1:1\tبِ\tP\tP|PREF|LEM:ب\n1:1:1:2\tسْمِ\tN\tROOT:سمو|LEM:اسْم|M|GEN\n'
  it('liest Zeilen und meldet unlesbare mit Zeilennummer', () => {
    expect(parseMorphology(lines).length).toBe(2)
    expect(() => parseMorphology(lines + 'kaputt')).toThrow('Zeile 3')
  })
  it('unterscheidet li- und la- und zählt Bauteile von Zeigewörtern nicht mit', () => {
    const seg = (feats: string) => ({ surah: 1, verse: 1, word: 1, form: 'x', pos: 'P', feats: feats.split('|') })
    expect(lexemeKey(seg('EMPH|PREF|LEM:ل'))).toBe('لَ|P|')
    expect(lexemeKey(seg('P|PREF|LEM:ل'))).toBe('لِ|P|')
    expect(lexemeKey(seg('DIST|SUFF|LEM:ل'))).toBeUndefined()
    expect(countLexemes([seg('P|LEM:ل'), seg('P|LEM:ل'), seg('EMPH|LEM:ل')])[0]).toEqual({ key: 'لِ|P|', count: 2 })
  })
  it('zerlegt Wörter ohne Zeichenverlust oder gar nicht', () => {
    const word = g.verses['1:1']!.tokens[0]!.t
    expect(splitWord(word, ['بِ', 'سْمِ'])!.join('')).toBe(word)
    expect(splitWord(word, ['بِ', 'سْ'])).toBeNull()
  })
  it('bricht ab, wenn Text und Analyse nicht zusammenpassen', () => {
    const text = quran[0]!.verses[0]!.text
    expect(() => importVerse('1:1', text, parseMorphology(lines))).toThrow('4 Wörter im Text, 1 in der Analyse')
  })
})

describe('Antworten', () => {
  it('vergleicht nach türkischen Regeln', () => {
    expect(isSameAnswer(' Okudun  mu? ', 'okudun mu')).toBe(true)
    expect(isSameAnswer('IŞIK', 'ışık')).toBe(true)
    expect(isSameAnswer('herşey', 'her şey')).toBe(false)
  })
  it('mischt stabil und ohne Verlust', () => {
    expect(shuffled([1, 2, 3, 4], 'a')).toEqual(shuffled([1, 2, 3, 4], 'a'))
    expect(shuffled([1, 2, 3, 4], 'b').sort()).toEqual([1, 2, 3, 4])
    const first = Array.from({ length: 300 }, (_, i) => shuffled([0, 1, 2], `ü-${i}`)[0])
    for (const n of [0, 1, 2]) expect(first.filter((x) => x === n).length).toBeGreaterThan(60)
  })
})
