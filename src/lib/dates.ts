/** Kalendertag in der Ortszeit des Geräts, z. B. 2026-03-10. */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const startOfDay = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset)
export const previousDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return dayKey(new Date(y, m - 1, d - 1))
}
export const dayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** Aufeinanderfolgende abgeschlossene Tage. Der heutige Tag zählt mit, unterbricht aber noch nicht. */
export function streak(completed: Set<string>, today: string): number {
  let day = completed.has(today) ? today : previousDay(today), n = 0
  while (completed.has(day)) { n++; day = previousDay(day) }
  return n
}
