/** Prüfungen, die über das reine Schema hinausgehen: Verweise, eindeutige IDs, keine abgetippten Verse. */
import { loadAuthored, loadGenerated, referencedVerses } from './load'

/** Zeichen, die nur die Koranschreibung des Pakets verwendet. In content/*.json dürfen sie nicht vorkommen. */
const QURANIC = /[\u0671\u06E1\u06D6-\u06DC\u06E5\u06E6\u0656\u0657\u065E]/

export function checkContent(): string[] {
  const errors: string[] = []
  const a = loadAuthored(), g = loadGenerated()
  const unique = (kind: string, ids: string[]) => ids.forEach((x, i) => ids.indexOf(x) !== i && errors.push(`${kind}: ID ${x} doppelt`))

  for (const ref of referencedVerses(a)) {
    if (!g.verses[ref]) errors.push(`Vers ${ref} fehlt in generated/quran.json (npm run content ausführen)`)
    if (!a.meanings[ref]) errors.push(`Vers ${ref} hat keine deutsche Bedeutung`)
  }
  for (const [ref, m] of Object.entries(a.meanings))
    if (m.words && m.words.length !== g.verses[ref]?.words.length) errors.push(`Vers ${ref}: ${m.words.length} Wortbedeutungen für ${g.verses[ref]?.words.length} Wörter`)

  unique('Wort', a.words.map((w) => w.id))
  unique('Grundform', a.words.map((w) => w.key))
  for (const w of a.words) {
    if (!g.words[w.key]) errors.push(`Wort ${w.id}: Grundform ${w.key} ist nicht unter den häufigsten 300`)
    if (!g.verses[w.example]?.words.some((segs) => segs.some((s) => s.key === w.key))) errors.push(`Wort ${w.id} kommt in ${w.example} nicht vor`)
  }

  const exercises = [...a.lessons.flatMap((l) => l.exercises), ...a.turkish.exercises]
  unique('Übung', exercises.map((e) => e.id))
  unique('Lektion', a.lessons.map((l) => l.id))
  unique('Schreibaufgabe', a.turkish.writing.map((x) => x.id))
  for (const l of a.lessons) for (const e of l.exercises) if (e.topic !== l.id) errors.push(`Übung ${e.id}: falsches Thema`)
  for (const e of a.turkish.exercises) if (!a.turkish.topics.some((t) => t.id === e.topic)) errors.push(`Übung ${e.id}: unbekanntes Thema`)
  const refs = [...exercises.flatMap((e) => (e.quran ? [{ id: e.id, ...e.quran }] : [])), ...a.lessons.flatMap((l) => l.rules.map((r) => ({ id: l.id, ...r.quran })))]
  for (const r of refs) for (const n of r.highlight) if (n > (g.verses[r.verse]?.words.length ?? 0)) errors.push(`${r.id}: Wort ${n} gibt es in ${r.verse} nicht`)

  const walk = (x: unknown, path: string): void => {
    if (typeof x === 'string') { if (QURANIC.test(x)) errors.push(`${path}: Koranschreibung im Text. Bitte auf den Vers verweisen.`) }
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`)
  }
  walk(a, 'content')
  return errors
}
