import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { dayContent } from './content'
import { dayKey } from './lib/dates'
import { buildDay, changeMinutes, isComplete, type DayRecord, type Minutes, type StepId } from './lib/day'
import { loadAll, openDatabase, replaceAll, type Data, type Db, type Settings } from './lib/db'
import { introduce, rate, type Rating, type StoredCard } from './lib/srs'

interface Store {
  data: Data
  cards: Map<string, StoredCard>
  day: DayRecord
  setMinutes(m: Minutes): Promise<void>
  finishStep(s: StepId): Promise<void>
  introduceWord(wordId: string): Promise<void>
  rateCard(id: string, rating: Rating): Promise<StoredCard>
  answer(exerciseId: string, topic: string, correct: boolean): Promise<void>
  markLessonRead(id: string): Promise<void>
  saveText(ref: string, id: string, text: string): Promise<void>
  updateSettings(s: Partial<Settings>): Promise<void>
  restore(d: Data): Promise<void>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const dbRef = useRef<Db | null>(null)
  /** Immer der neueste Stand, auch wenn mehrere Aktionen vor dem nächsten Zeichnen kommen. */
  const latest = useRef<Data | null>(null)
  const [today, setToday] = useState(() => dayKey(new Date()))

  const commit = useCallback((next: Data) => { latest.current = next; setData(next) }, [])
  const guard = useCallback(async <T,>(work: () => Promise<T>): Promise<T> => {
    try { return await work() } catch (e) {
      setError('Speichern hat nicht geklappt. Bitte prüfe den freien Speicherplatz und starte die App neu.')
      throw e
    }
  }, [])

  const ensureDay = useCallback(async () => {
    const d = latest.current, db = dbRef.current, now = new Date(), key = dayKey(now)
    if (!d || !db) return
    if (!d.days.some((x) => x.date === key)) {
      const day = buildDay(now, d.settings.minutes, dayContent, { cards: new Map(d.cards.map((c) => [c.id, c])), results: d.exerciseResults })
      await db.put('days', day)
      if (!latest.current!.days.some((x) => x.date === key)) commit({ ...latest.current!, days: [...latest.current!.days, day] })
    }
    setToday(key)
  }, [commit])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const db = await openDatabase()
        const loaded = await loadAll(db)
        if (!active) { db.close(); return }
        dbRef.current = db
        latest.current = loaded
        await ensureDay()
        setData(latest.current)
        // Bittet den Browser, den Speicher nicht automatisch zu leeren.
        void navigator.storage?.persist?.().catch(() => false)
      } catch {
        setError('Der Speicher lässt sich nicht öffnen. Im privaten Modus kann die App nichts sichern.')
      }
    })()
    return () => { active = false }
  }, [ensureDay])

  useEffect(() => {
    // Nur auf dem Startbildschirm auf den neuen Tag wechseln, nie mitten in einer Einheit.
    const check = () => { if (document.visibilityState === 'visible' && !location.hash.startsWith('#/einheit')) void ensureDay() }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('hashchange', check)
    return () => { document.removeEventListener('visibilitychange', check); window.removeEventListener('hashchange', check) }
  }, [ensureDay])

  const cards = useMemo(() => new Map((data?.cards ?? []).map((c) => [c.id, c])), [data?.cards])

  const actions = useMemo(() => {
    const cur = () => latest.current!
    const cardMap = () => new Map(cur().cards.map((c) => [c.id, c]))
    const saveDay = (day: DayRecord) => guard(async () => {
      await dbRef.current!.put('days', day)
      commit({ ...cur(), days: [...cur().days.filter((x) => x.date !== day.date), day] })
    })
    return {
      setMinutes: (key: string, minutes: Minutes) => guard(async () => {
        const settings = { ...cur().settings, minutes }
        await dbRef.current!.put('settings', settings, 'settings')
        commit({ ...cur(), settings })
        const day = cur().days.find((d) => d.date === key)!
        if (!isComplete(day)) await saveDay(changeMinutes(day, new Date(), minutes, dayContent, { cards: cardMap(), results: cur().exerciseResults }))
      }),
      finishStep: async (key: string, s: StepId) => {
        const day = cur().days.find((d) => d.date === key)!
        if (day.done[s]) return
        const now = new Date().toISOString()
        const next: DayRecord = { ...day, done: { ...day.done, [s]: now } }
        if (isComplete(next)) next.completedAt = now
        await saveDay(next)
      },
      introduceWord: (wordId: string) => guard(async () => {
        const fresh = introduce(wordId, new Date()).filter((c) => !cardMap().has(c.id))
        const tx = dbRef.current!.transaction('cards', 'readwrite')
        await Promise.all([...fresh.map((c) => tx.store.put(c)), tx.done])
        commit({ ...cur(), cards: [...cur().cards, ...fresh] })
      }),
      rateCard: (id: string, rating: Rating) => guard(async () => {
        const { card, log } = rate(cardMap().get(id)!, rating, new Date())
        const tx = dbRef.current!.transaction(['cards', 'reviews'], 'readwrite')
        await Promise.all([tx.objectStore('cards').put(card), tx.objectStore('reviews').put(log), tx.done])
        commit({ ...cur(), cards: cur().cards.map((c) => (c.id === id ? card : c)), reviews: [...cur().reviews, log] })
        return card
      }),
      answer: (exerciseId: string, topic: string, correct: boolean) => guard(async () => {
        const at = new Date().toISOString(), row = { id: `${at}|${exerciseId}`, exerciseId, topic, correct, at }
        await dbRef.current!.put('exerciseResults', row)
        commit({ ...cur(), exerciseResults: [...cur().exerciseResults, row] })
      }),
      markLessonRead: (id: string) => guard(async () => {
        if (cur().lessons.some((l) => l.id === id)) return
        const row = { id, readAt: new Date().toISOString() }
        await dbRef.current!.put('lessons', row)
        commit({ ...cur(), lessons: [...cur().lessons, row] })
      }),
      saveText: (ref: string, id: string, text: string) => guard(async () => {
        const now = new Date(), row = { id, ref, date: dayKey(now), text, updatedAt: now.toISOString() }
        await dbRef.current!.put('texts', row)
        commit({ ...cur(), texts: [...cur().texts.filter((t) => t.id !== id), row] })
      }),
      updateSettings: (s: Partial<Settings>) => guard(async () => {
        const settings = { ...cur().settings, ...s }
        await dbRef.current!.put('settings', settings, 'settings')
        commit({ ...cur(), settings })
      }),
      restore: async (d: Data) => {
        await replaceAll(dbRef.current!, d)
        latest.current = await loadAll(dbRef.current!)
        await ensureDay()
        commit(latest.current)
      },
    }
  }, [commit, ensureDay, guard])

  const day = data?.days.find((d) => d.date === today)
  const value = useMemo<Store | null>(() => data && day ? {
    ...actions, data, cards, day,
    setMinutes: (m) => actions.setMinutes(day.date, m),
    finishStep: (s) => actions.finishStep(day.date, s),
  } : null, [actions, cards, data, day])

  return (
    <>
      {error && <div className="alert" role="alert">{error}</div>}
      {value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : !error && <p className="loading">Lädt …</p>}
    </>
  )
}
