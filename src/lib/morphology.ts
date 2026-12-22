/** Einlesen der Datei quran-morphology.txt (Quranic Arabic Corpus, bearbeitet von mustafa0x). */

export interface RawSegment { surah: number; verse: number; word: number; form: string; pos: string; feats: string[] }

export function parseMorphology(text: string): RawSegment[] {
  const out: RawSegment[] = []
  for (const [i, line] of text.split('\n').entries()) {
    if (!line.trim() || line.startsWith('#')) continue
    const m = /^(\d+):(\d+):(\d+):(\d+)\t([^\t]*)\t([NVP])\t(\S+)\s*$/.exec(line)
    if (!m) throw new Error(`Zeile ${i + 1} ist nicht lesbar: ${line}`)
    out.push({ surah: +m[1]!, verse: +m[2]!, word: +m[3]!, form: m[5]!, pos: m[6]!, feats: m[7]!.split('|') })
  }
  return out
}

export const feature = (s: RawSegment, name: string) => s.feats.find((f) => f.startsWith(name + ':'))?.slice(name.length + 1)

/**
 * Schlüssel der Grundform, unter dem ein Bestandteil gelernt wird.
 * undefined: kein eigener Lerngegenstand (Pronomen-Endungen kommen über die Grammatik,
 * die Bauteile von هٰذا und ذٰلك gehören zum Zeigewort selbst).
 */
export function lexemeKey(s: RawSegment): string | undefined {
  if (['ATT', 'DIST', 'ADDR'].some((t) => s.feats.includes(t))) return undefined
  const lemma = feature(s, 'LEM')
  if (!lemma) return undefined
  // Die Quelle führt zwei verschiedene Wörter unter "ل": li- (für, damit) und la- (wahrlich).
  if (lemma === 'ل' && s.pos === 'P') return s.feats.includes('EMPH') ? 'لَ|P|' : 'لِ|P|'
  return `${lemma}|${s.pos}|${feature(s, 'ROOT') ?? ''}`
}

export function countLexemes(segments: RawSegment[]): { key: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const s of segments) {
    const k = lexemeKey(s)
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || (a.key < b.key ? -1 : 1))
}

const LETTER = /[\u0621-\u063A\u0641-\u064A\u0671]/

/** Zerlegt ein Verswort in die Bestandteile, ohne ein Zeichen zu ändern. null, wenn die Buchstabenzahl nicht passt. */
export function splitWord(word: string, forms: string[]): string[] | null {
  const letters = (s: string) => [...s].filter((c) => LETTER.test(c)).length
  const sizes = forms.map(letters)
  if (sizes.some((n) => n === 0) || sizes.reduce((a, b) => a + b, 0) !== letters(word)) return null
  const parts: string[] = []
  let part = '', need = sizes[0]!, seen = 0
  for (const c of word) {
    if (LETTER.test(c)) {
      if (seen === need) { parts.push(part); part = ''; seen = 0; need = sizes[parts.length]! }
      seen++
    }
    part += c
  }
  return [...parts, part]
}

const PERSON: Record<string, string> = { '1': '1. Person', '2': '2. Person', '3': '3. Person' }
const GENDER: Record<string, string> = { M: 'maskulin', F: 'feminin' }
const NUMBER: Record<string, string> = { S: 'Singular', D: 'Dual', P: 'Plural' }
const CASE: Record<string, string> = { NOM: 'Nominativ', GEN: 'Genitiv', ACC: 'Akkusativ' }
const MOOD: Record<string, string> = { IND: 'Indikativ', SUBJ: 'Konjunktiv', JUS: 'Jussiv' }
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const PARTICLE: [string, string][] = [
  ['DET', 'Artikel'], ['CONJ', 'Bindewort'], ['NEG', 'Verneinung'], ['PRO', 'Verbot (tu nicht!)'], ['EMPH', 'Verstärkung'],
  ['PRP', 'Zweck (damit)'], ['IMPV', 'Aufforderung'], ['VOC', 'Anrede'], ['CERT', 'Bekräftigung'], ['ACC', 'Partikel mit Akkusativ'],
  ['RES', 'Einschränkung (nur)'], ['EXP', 'Ausnahme'], ['COND', 'Bedingung'], ['SUB', 'Nebensatz-Partikel'], ['FUT', 'Zukunft'],
  ['REM', 'Satzanschluss'], ['CIRC', 'Umstand (während)'], ['RSLT', 'Folge (dann)'], ['CAUS', 'Ursache'], ['INT', 'Erläuterung'],
  ['PREV', 'hebt die Wirkung von إنّ auf'], ['INTG', 'Fragepartikel'], ['AVR', 'Zurückweisung'], ['RET', 'Richtigstellung'],
  ['INC', 'Einleitung'], ['ATT', 'Hinweis-Partikel'], ['DIST', 'Teil des Zeigeworts (Ferne)'], ['ADDR', 'Teil des Zeigeworts'],
  ['P', 'Präposition'],
]

function personGenderNumber(feats: string[]): string[] {
  const tag = feats.find((f) => /^[123]?[MF]?[SDP]?$/.test(f) && f !== 'P' && f !== '')
  if (!tag) return []
  const m = /^([123])?([MF])?([SDP])?$/.exec(tag)!
  return [m[1] && PERSON[m[1]], m[2] && GENDER[m[2]], m[3] && NUMBER[m[3]]].filter((x): x is string => !!x)
}

/** Kurze deutsche Grammatikangabe zu einem Bestandteil. */
export function grammarLabel(s: RawSegment): string {
  const has = (f: string) => s.feats.includes(f)
  const parts: string[] = []
  if (s.pos === 'P') return PARTICLE.find(([t]) => has(t))?.[1] ?? 'Partikel'
  const form = feature(s, 'VF')
  const stem = form && form !== '1' ? `Stamm ${ROMAN[+form]}` : undefined
  if (s.pos === 'V') {
    parts.push(has('PERF') ? 'Verb, Vergangenheit' : has('IMPV') ? 'Verb, Befehlsform' : 'Verb, Gegenwart')
    if (has('PASS')) parts.push('Passiv')
    parts.push(...personGenderNumber(s.feats))
    if (stem) parts.push(stem)
    const mood = feature(s, 'MOOD')
    if (mood && mood !== 'IND') parts.push(MOOD[mood]!)
    return parts.join(', ')
  }
  if (has('PRON')) parts.push(has('SUFF') ? 'Pronomen-Endung' : 'Pronomen')
  else if (has('REL')) parts.push('Relativpronomen')
  else if (has('DEM')) parts.push('Zeigewort')
  else if (has('INTG')) parts.push('Fragewort')
  else if (has('COND')) parts.push('Bedingungswort')
  else if (has('T')) parts.push('Zeitangabe')
  else if (has('PN')) parts.push('Eigenname')
  else if (has('ACT_PCPL')) parts.push(has('ADJ') ? 'Adjektiv (Partizip Aktiv)' : 'Partizip Aktiv')
  else if (has('PASS_PCPL')) parts.push(has('ADJ') ? 'Adjektiv (Partizip Passiv)' : 'Partizip Passiv')
  else if (has('VN')) parts.push('Verbalnomen')
  else parts.push(has('ADJ') ? 'Adjektiv' : 'Nomen')
  parts.push(...personGenderNumber(s.feats))
  for (const c of ['NOM', 'GEN', 'ACC']) if (has(c)) parts.push(CASE[c]!)
  if (has('INDEF')) parts.push('unbestimmt')
  if (stem) parts.push(stem)
  return parts.join(', ')
}
