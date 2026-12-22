/** Vergleich getippter türkischer Antworten: Groß-/Kleinschreibung, Apostroph-Form und Satzzeichen am Ende zählen nicht. */
export const normalizeAnswer = (s: string) =>
  s.normalize('NFC').replace(/[’‘ʼ`]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim().toLocaleLowerCase('tr')
export const isSameAnswer = (a: string, b: string) => normalizeAnswer(a) === normalizeAnswer(b)

/** Feste Mischung je Schlüssel, damit die Antworten beim Neuzeichnen nicht springen. */
export function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)
    const j = (h >>> 0) % (i + 1)
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
