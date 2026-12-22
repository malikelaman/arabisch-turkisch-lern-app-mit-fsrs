import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { createBackup, parseBackup } from '../src/lib/backup'
import { DEFAULT_SETTINGS, loadAll, openDatabase, replaceAll, type Data } from '../src/lib/db'
import { introduce, rate } from '../src/lib/srs'

const now = new Date('2026-03-10T08:00:00')
function sample(): Data {
  const [a, b] = introduce('rabb', now), r = rate(a, 3, now)
  return {
    cards: [r.card, b], reviews: [r.log],
    exerciseResults: [{ id: 'x', exerciseId: 'artikel-1', topic: 'artikel', correct: true, at: now.toISOString() }],
    lessons: [{ id: 'artikel', readAt: now.toISOString() }],
    days: [{ date: '2026-03-10', minutes: 20, plan: { review: [], new: ['rabb'], lesson: 'artikel', grammar: ['artikel-1'], verse: '1:1', turkish: [], writing: null }, done: { new: now.toISOString() } }],
    texts: [{ id: 'verse:1:1', ref: 'verse:1:1', date: '2026-03-10', text: 'Im Namen …', updatedAt: now.toISOString() }],
    settings: { minutes: 20, arabicScale: 1.2, theme: 'dunkel' },
  }
}
const sorted = (d: Data) => ({ ...d, cards: [...d.cards].sort((a, b) => (a.id < b.id ? -1 : 1)) })

describe('Speicherung', () => {
  it('startet leer mit Standardeinstellungen', async () => {
    const db = await openDatabase('leer')
    const d = await loadAll(db)
    expect(d.cards).toEqual([])
    expect(d.settings).toEqual(DEFAULT_SETTINGS)
  })
  it('behält alles nach Schließen und erneutem Öffnen', async () => {
    const db = await openDatabase('neustart')
    await replaceAll(db, sample())
    db.close()
    expect(sorted(await loadAll(await openDatabase('neustart')))).toEqual(sorted(sample()))
  })
})

describe('Backup', () => {
  it('stellt nach Export und Import denselben Stand her', async () => {
    const { data } = parseBackup(createBackup(sample(), now))
    expect(data).toEqual(sample())
    const db = await openDatabase('import')
    await db.put('lessons', { id: 'alt', readAt: now.toISOString() })
    await replaceAll(db, data)
    expect((await loadAll(db)).lessons.map((l) => l.id)).toEqual(['artikel'])
  })
  it('lehnt fremde, beschädigte und zu neue Dateien ab', () => {
    const good = JSON.parse(createBackup(sample(), now))
    expect(() => parseBackup('kein json')).toThrow('kein gültiges JSON')
    expect(() => parseBackup('{"app":"andere"}')).toThrow('keine Backup-Datei')
    expect(() => parseBackup(JSON.stringify({ ...good, version: 99 }))).toThrow('neueren Version')
    good.data.cards[0].due = 'morgen'
    expect(() => parseBackup(JSON.stringify(good))).toThrow('beschädigt (data.cards.0.due)')
  })
  it('lässt den alten Stand unberührt, wenn das Schreiben scheitert', async () => {
    const db = await openDatabase('abbruch')
    await replaceAll(db, sample())
    const broken = { ...sample(), lessons: [], texts: [{} as never] }
    await expect(replaceAll(db, broken)).rejects.toThrow()
    expect((await loadAll(db)).lessons.length).toBe(1)
  })
})
