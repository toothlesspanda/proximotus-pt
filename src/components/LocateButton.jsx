import { useState, useEffect } from "react"
import GeoHelp from "./GeoHelp"

// Finds the nearest station. The result is handed over like any other selection, so nothing else
// needs to know it came from the location.
export default function LocateButton({ onLocate, locating, error }) {
  const [help, setHelp] = useState(false)

  useEffect(() => { if (error) setHelp(true) }, [error])

  return (
    <>
      <button
        className={`about-btn${error ? " about-btn--error" : ""}${locating ? " locating" : ""}`}
        onClick={() => error ? setHelp(true) : onLocate()}
        title="Encontrar a estação mais próxima"
        aria-label="Encontrar a estação mais próxima"
      >
        {locating ? "..." : error ? "!" : <svg viewBox="-24 -34 48 68" width="16" height="16"><path d="M0-30c-11 0-20 9-20 20C-20 1 0 30 0 30S20 1 20-10C20-21 11-30 0-30z" fill="currentColor" /><circle cx="0" cy="-10" r="8" fill="var(--color-surface)" /></svg>}
      </button>
      {help && <GeoHelp error={error} onRetry={() => { setHelp(false); onLocate() }} onClose={() => setHelp(false)} />}
    </>
  )
}
