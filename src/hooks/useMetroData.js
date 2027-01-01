import { useState, useEffect } from "react"
import { getToken, fetchWaitTimes, fetchLineStatus } from "../services/metroApi"

const LINE_NAMES = {
  vermelha: "Vermelha",
  verde: "Verde",
  amarela: "Amarela",
  azul: "Azul",
}

// Keep only the most recent entry per stop_id + destino (by timestamp)
function dedup(entries) {
  const best = {}
  for (const e of entries) {
    const key = `${e.stop_id}:${e.destino}`
    if (!best[key] || e.hora > best[key].hora) {
      best[key] = e
    }
  }
  return Object.values(best)
}

const LINE_IDS = Object.keys(LINE_NAMES)

// Local-only: serve src/data/dummy/waitTimes.json instead of the API (dev server only)
const USE_DUMMY = import.meta.env.DEV &&
  (import.meta.env.VITE_USE_DUMMY === "true" || new URLSearchParams(location.search).has("demo"))

export function useMetroData() {
  const [data, setData] = useState({})
  const [lineStatus, setLineStatus] = useState(null)
  const [refreshing, setRefreshing] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  async function loadAll(cancelled) {
    setRefreshing(true)

    if (USE_DUMMY) {
      const { default: dummy } = await import("../data/dummy/waitTimes.json")
      if (cancelled.current) return
      setLineStatus(dummy.lineStatus)
      setData(Object.fromEntries(Object.entries(dummy.waitTimes).map(([id, list]) => [id, dedup(list)])))
      setError(false)
      setRefreshing(false)
      setLoaded(true)
      return
    }

    try { await getToken() } catch (e) {
      console.error("Error getting token:", e)
      if (!cancelled.current) { setError(true); setRefreshing(false); setLoaded(true) }
      return
    }
    if (cancelled.current) return

    try {
      const res = await fetchLineStatus()
      if (!cancelled.current) setLineStatus(res.resposta || null)
    } catch (e) { console.error("Error line status:", e) }

    let succeeded = 0
    await Promise.all(LINE_IDS.map(async (lineId) => {
      try {
        const res = await fetchWaitTimes(LINE_NAMES[lineId])
        succeeded++
        if (!cancelled.current) setData(prev => ({ ...prev, [lineId]: dedup(res.resposta || []) }))
      } catch (e) { console.error(`Error ${lineId}:`, e) }
    }))
    if (cancelled.current) return

    setError(succeeded === 0)
    setRefreshing(false)
    setLoaded(true)
  }

  useEffect(() => {
    const cancelled = { current: false }
    let timer
    async function loop() {
      await loadAll(cancelled)
      if (!cancelled.current) timer = setTimeout(loop, 15000)
    }
    loop()
    return () => { cancelled.current = true; clearTimeout(timer) }
  }, [])

  const refresh = () => {
    const cancelled = { current: false }
    loadAll(cancelled)
  }

  return { data, lineStatus, loading: refreshing, loaded, error, refresh }
}
