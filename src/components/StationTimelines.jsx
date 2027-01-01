import { useState, useEffect } from "react"
import TrainIcon from "./TrainIcon"
import { lines, linesAtStop } from "../data/lines"
import { DESTINATIONS } from "../constants"
import { isAtStation, formatTime, shortName } from "../utils"

export function getStationEntry(data, lineId, stopId, dir, isTerminal) {
  const entries = data[lineId]
  const dest = DESTINATIONS[lineId]
  if (!entries || !dest) return null
  const entry = entries.find((e) => e.stop_id === stopId && String(e.destino) === String(dest[dir].id))
  if (entry) return entry
  if (isTerminal) {
    const otherDir = dir === "a" ? "b" : "a"
    return entries.find((e) => e.stop_id === stopId && String(e.destino) === String(dest[otherDir].id)) || null
  }
  return null
}

function getStoppedStations(data, lineId) {
  const entries = data[lineId]
  if (!entries || entries.length === 0) return "—"
  const line = lines[lineId]
  const stopped = []
  const seen = new Set()
  for (const e of entries) {
    if (isAtStation(e.tempoChegada1)) {
      const station = line.stations.find((s) => s.stopId === e.stop_id)
      const name = station ? station.name : e.stop_id
      if (!seen.has(name)) {
        seen.add(name)
        stopped.push(name)
      }
    }
  }
  return stopped.length > 0 ? stopped.join(", ") : "—"
}

// Stopped at the station: filled pill with a train. Arriving (<= 60s): outlined pill with the time.
function renderTimeCell(t, isPrimary, comboio) {
  const cls = `coord-num${isPrimary ? " coord-primary" : " coord-secondary"}`
  if (t == null) return <td className={cls}>—</td>
  const atStn = isAtStation(t)
  const secs = typeof t === "number" ? t : parseInt(t, 10)
  const near = isPrimary && !atStn && !isNaN(secs) && secs <= 60
  const label = comboio ? <span className="coord-train-id">{comboio}</span> : null
  if (atStn) return <td className={cls}>{label}<span className="coord-pill coord-pill--stopped"><TrainIcon /></span></td>
  const time = formatTime(t) ?? "—"
  return <td className={cls}>{label}{near ? <span className="coord-pill coord-pill--near">{time}</span> : time}</td>
}

export function terminalName(lineId, dir) {
  const label = DESTINATIONS[lineId][dir].label
  const station = lines[lineId].stations.find(s => s.stopId === label)
  return station ? station.name : label
}

function renderLineTable(data, lineId, stations, hereId) {
  return (
    <table>
      <colgroup>
        <col className="coord-col-station" />
        <col className="coord-col-next" /><col /><col className="coord-col-next" /><col />
      </colgroup>
      <thead>
        <tr>
          <th />
          <th className="coord-group-header" colSpan={2}><span className="coord-dir">▼</span> {terminalName(lineId, "a")}</th>
          <th className="coord-group-header" colSpan={2}><span className="coord-dir">▲</span> {terminalName(lineId, "b")}</th>
        </tr>
        <tr className="coord-sub-row">
          <th className="coord-sub-header">Estação</th>
          <th className="coord-sub-header">Próximo</th>
          <th className="coord-sub-header coord-secondary">Depois</th>
          <th className="coord-sub-header">Próximo</th>
          <th className="coord-sub-header coord-secondary">Depois</th>
        </tr>
      </thead>
      <tbody>
        {stations.map((s) => {
          const isTerminalA = s.terminal && s.stopId === DESTINATIONS[lineId].a.label
          const isTerminalB = s.terminal && s.stopId === DESTINATIONS[lineId].b.label
          const eA = isTerminalA ? null : getStationEntry(data, lineId, s.stopId, "a", isTerminalB)
          const eB = isTerminalB ? null : getStationEntry(data, lineId, s.stopId, "b", isTerminalA)
          return (
            <tr key={s.stopId} className={s.stopId === hereId ? "coord-row--here" : undefined}>
              <td className="coord-station" title={s.name}>{shortName(s.name)}</td>
              {renderTimeCell(isTerminalA ? undefined : eA?.tempoChegada1, true, eA?.comboio)}
              {renderTimeCell(isTerminalA ? undefined : eA?.tempoChegada2, false, eA?.comboio2)}
              {renderTimeCell(isTerminalB ? undefined : eB?.tempoChegada1, true, eB?.comboio)}
              {renderTimeCell(isTerminalB ? undefined : eB?.tempoChegada2, false, eB?.comboio2)}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const OPEN_KEY = "open_lines"

function readOpen() {
  try { return new Set(JSON.parse(localStorage.getItem(OPEN_KEY)) || []) } catch { return new Set() }
}

export default function StationTimelines({ data, lineStatus, loading, expanded, selected }) {
  const [open, setOpen] = useState(readOpen)
  const hereId = selected?.station.stopId
  const hereLines = hereId ? linesAtStop(hereId) : []

  // Open the line(s) of the selected station and bring its row into view
  useEffect(() => {
    if (!hereLines.length) return
    setOpen(prev => new Set([...prev, ...hereLines]))
    const t = setTimeout(() => document.querySelector(".coord-row--here")?.scrollIntoView({ block: "center", behavior: "smooth" }), 80)
    return () => clearTimeout(t)
  }, [selected])

  const toggle = (lineId) => {
    setOpen(prev => {
      const next = new Set(prev)
      if (!next.delete(lineId)) next.add(lineId)
      try { localStorage.setItem(OPEN_KEY, JSON.stringify([...next])) } catch { /* storage unavailable */ }
      return next
    })
  }

  if (!expanded) {
    return (
      <div className="info-summary">
        {Object.entries(lines).map(([lineId, line]) => (
          <div key={lineId} className="info-summary-item">
            <span className="info-summary-dot" style={{ background: line.color }} />
            <span className="info-summary-label">{line.label}</span>
            <span className="info-summary-value">{loading ? "..." : getStoppedStations(data, lineId)}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="coord-legend">
        <span><span className="coord-pill coord-pill--stopped"><TrainIcon /></span> parado</span>
        <span><span className="coord-pill coord-pill--near">0:45</span> a chegar</span>
      </div>
      <div className="coord-lines-stack">
        {Object.entries(lines).map(([lineId, line]) => {
          return (
            <div key={lineId} className={`coord-line${open.has(lineId) ? "" : " coord-line--collapsed"}${hereLines.includes(lineId) ? " coord-line--here" : ""}`} style={{ '--line-color': line.color, '--line-solid': line.solid }}>
              <div
                className="coord-line-header"
                role="button"
                tabIndex={0}
                aria-expanded={open.has(lineId)}
                onClick={() => toggle(lineId)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(lineId) } }}
              >
                <h3 style={{ color: line.color }}>
                  {line.label}
                  {hereLines.includes(lineId) && <span className="line-status-tag">{selected.source === "location" ? "Perto de ti" : "Selecionada"}</span>}
                  {lineStatus?.[lineId]?.trim() && lineStatus[lineId].trim() !== "Ok" && (
                    <span className="line-status-tag line-status-tag--warn">{lineStatus[lineId].trim()}</span>
                  )}
                </h3>
                <svg className="coord-line-chevron" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6l5 5 5-5" /></svg>
              </div>
              {open.has(lineId) && renderLineTable(data, lineId, line.stations, hereId)}
            </div>
          )
        })}
      </div>
    </>
  )
}
