/**
 * Erzeugt content/generated/quran.json aus quran-json und quran-morphology.txt.
 * Aufruf: npm run content (nur nötig, wenn sich content/*.json ändert).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { loadAuthored, referencedVerses } from '../src/content/load'
import { generatedSchema, type Generated } from '../src/content/schema'
import { importVerse } from '../src/lib/importVerse'
import { countLexemes, parseMorphology } from '../src/lib/morphology'

const COMMIT = '8f38b39016824284f9ed16ae15069ff9102c4acf'
const SHA256 = '742bfac59941b2cb09736d5b7aae694af50792261fb8450cbf6afafcc340645f'
const cache = new URL('../.cache/quran-morphology.txt', import.meta.url)

if (!existsSync(cache)) {
  const res = await fetch(`https://raw.githubusercontent.com/mustafa0x/quran-morphology/${COMMIT}/quran-morphology.txt`)
  if (!res.ok) throw new Error(`Download fehlgeschlagen: ${res.status}`)
  mkdirSync(new URL('.', cache), { recursive: true })
  writeFileSync(cache, Buffer.from(await res.arrayBuffer()))
}
const raw = readFileSync(cache)
if (createHash('sha256').update(raw).digest('hex') !== SHA256) throw new Error('quran-morphology.txt hat eine unerwartete Prüfsumme')

interface Surah { id: number; name: string; transliteration: string; verses: { id: number; text: string }[] }
const quran = createRequire(import.meta.url)('quran-json/dist/quran.json') as Surah[]
const segments = parseMorphology(raw.toString('utf8'))
const authored = loadAuthored()

const out: Generated = { verses: {}, surahs: {}, words: {} }
for (const ref of referencedVerses(authored)) {
  const [s, v] = ref.split(':').map(Number) as [number, number]
  const surah = quran[s - 1], verse = surah?.verses[v - 1]
  if (!surah || !verse || surah.id !== s || verse.id !== v) throw new Error(`Vers ${ref} gibt es nicht`)
  out.verses[ref] = importVerse(ref, verse.text, segments.filter((x) => x.surah === s && x.verse === v))
  out.surahs[s] = { ar: surah.name, name: surah.transliteration }
}
countLexemes(segments).slice(0, 300).forEach(({ key, count }, i) => { out.words[key] = { rank: i + 1, count } })

mkdirSync(new URL('../content/generated/', import.meta.url), { recursive: true })
writeFileSync(new URL('../content/generated/quran.json', import.meta.url), JSON.stringify(generatedSchema.parse(out), null, 1) + '\n')
console.log(`${Object.keys(out.verses).length} Verse, ${Object.keys(out.words).length} Grundformen geschrieben`)
