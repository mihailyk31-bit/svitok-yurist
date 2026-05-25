import { useState, useCallback } from 'react'

const STORAGE_KEY = 'svitok_history'
const MAX_ENTRIES = 3

export interface HistoryEntry {
  docId: string
  title: string
  docType: string
  viewedAt: string
  riskCounts: { high: number; attention: number; ok: number }
}

function read(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : []
  } catch {
    return []
  }
}

function write(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // quota exceeded — silently ignore
  }
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(read)

  const push = useCallback((entry: Omit<HistoryEntry, 'viewedAt'>) => {
    setEntries(prev => {
      const deduped = prev.filter(e => e.docId !== entry.docId)
      const next = [
        { ...entry, viewedAt: new Date().toISOString() },
        ...deduped,
      ].slice(0, MAX_ENTRIES)
      write(next)
      return next
    })
  }, [])

  const clear = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setEntries([])
  }, [])

  return { entries, push, clear }
}
