import { useState, useMemo, useEffect } from "react"
import { lines, linesAtStop } from "../data/lines"
import { DESTINATIONS } from "../constants"
import { formatEta as eta } from "../utils"
import { getAllStations } from "../routeFinder"
import { getStationEntry, terminalName } from "./StationTimelines"
import Autocomplete from "./Autocomplete"
import Times from "./Times"
import LineBadge from "./LineBadge"
import { DestinationField, TripRoutes } from "./TripPlanner"

const allStations = getAllStations()
const options = allStations.map(s => ({ label: s.name, value: s.stopId }))
const LAST_KEY = "last_station"

function readLastStation() {
  try { return localStorage.getItem(LAST_KEY) } catch { return null }
}

export default function StationView({ data, nearest, locating, onLocate }) {
  const [manual, setManual] = useState(null)
  const [pickedLine, setPickedLine] = useState(null)
  const [tripOpen, setTripOpen] = useState(false)
  const [trip, setTrip] = useState({ name: "", stopId: "" })

  const stopId = manual ?? nearest?.station.stopId ?? readLastStation()

  useEffect(() => {
    if (!stopId) return
    try { localStorage.setItem(LAST_KEY, stopId) } catch { /* storage unavailable */ }
  }, [stopId])

  const origin = useMemo(() => {
    const s = allStations.find(x => x.stopId === stopId)
    return s ? { station: { name: s.name, stopId } } : null
  }, [stopId])

  const linesHere = useMemo(() => linesAtStop(stopId), [stopId])

  const search = (
    <div className="st-search">
      <Autocomplete
        options={options}
        value={allStations.find(s => s.stopId === stopId)?.name ?? ""}
        placeholder="Procurar estação…"
        onChange={(_name, id) => { setManual(id); setPickedLine(null) }}
      />
      <button
        className={`about-btn${locating ? " locating" : ""}`}
        title="Estação mais próxima"
        onClick={() => { setManual(null); setPickedLine(null); onLocate() }}
      >⌖</button>
      {origin && (
        <button
          className={`about-btn st-toggle${tripOpen ? " st-toggle--open" : ""}`}
          title="Ir para…"
          aria-expanded={tripOpen}
          onClick={() => { setTripOpen(o => !o); setTrip({ name: "", stopId: "" }) }}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6l5 5 5-5" /></svg>
        </button>
      )}
    </div>
  )

  if (linesHere.length === 0) {
    return (
      <div className="station-view">
        {search}
        <p className="st-empty">Escolhe uma estação ou usa a tua localização para ver os próximos metros.</p>
      </div>
    )
  }

  const nearestLine = nearest?.station.stopId === stopId ? nearest.station.lineId : null
  const lineId = [pickedLine, nearestLine].find(id => id && linesHere.includes(id)) ?? linesHere[0]
  const line = lines[lineId]
  const idx = line.stations.findIndex(s => s.stopId === stopId)
  const station = line.stations[idx]
  const prev = line.stations[idx - 1]
  const next = line.stations[idx + 1]

  const dest = DESTINATIONS[lineId]
  const isTerminalA = station.terminal && stopId === dest.a.label
  const isTerminalB = station.terminal && stopId === dest.b.label
  const eA = isTerminalA ? null : getStationEntry(data, lineId, stopId, "a", isTerminalB)
  const eB = isTerminalB ? null : getStationEntry(data, lineId, stopId, "b", isTerminalA)

  const distance = manual == null && nearest?.station.stopId === stopId ? Math.round(nearest.distance / 10) * 10 : null

  const detail = (
    <>
        {linesHere.length > 1 && (
          <div className="st-lines">
            {linesHere.map(id => (
              <button
                key={id}
                className={`st-line-chip${id === lineId ? " st-line-chip--active" : ""}`}
                onClick={() => setPickedLine(id)}
              >
                <LineBadge lineId={id} />
                {lines[id].label}
              </button>
            ))}
          </div>
        )}

        <div className="st-head" style={{ "--line-color": line.color }}>
          <h2 className="st-name">{station.name}</h2>
          <span className="st-meta">
            {line.label}{distance != null && ` · a ${distance} m`}
          </span>
        </div>

        <div className="st-timeline" style={{ "--line-color": line.color }}>
          {prev && (
            <div className="st-end st-end--prev">
              <span className="st-neighbor">{prev.name}</span>
              <span className="st-node" />
            </div>
          )}

          <div className="st-mid">
            <div className="st-side st-side--left">
              {!isTerminalA && <Times entry={eA} arrow="▼" destName={terminalName(lineId, "a")} />}
            </div>
            <span className="st-dot" />
            <div className="st-side st-side--right">
              {!isTerminalB && <Times entry={eB} arrow="▲" destName={terminalName(lineId, "b")} />}
            </div>
          </div>

          {next && (
            <div className="st-end st-end--next">
              <span className="st-node" />
              <span className="st-neighbor">{next.name}</span>
            </div>
          )}
        </div>
    </>
  )

  const summary = (
    <div className="st-mini" style={{ "--line-color": line.color }}>
      <span className="st-mini-top">
        <LineBadge lineId={lineId} />
        <span className="st-mini-name">{station.name}</span>
      </span>
      <span className="st-mini-dirs">
        <span className="st-mini-dir">
          {!isTerminalA && <>
            <span className="st-mini-dest"><span className="st-arrow">▼</span> para {terminalName(lineId, "a")}</span>
            <span className="st-mini-eta">{eta(eA?.tempoChegada1)}</span>
          </>}
        </span>
        <span className="st-mini-dir">
          {!isTerminalB && <>
            <span className="st-mini-dest"><span className="st-arrow">▲</span> para {terminalName(lineId, "b")}</span>
            <span className="st-mini-eta">{eta(eB?.tempoChegada1)}</span>
          </>}
        </span>
      </span>
    </div>
  )

  return (
    <div className={`station-view${tripOpen ? " station-view--compact" : ""}`}>
      {search}
      {tripOpen && (
        <DestinationField origin={origin} value={trip.name} onChange={(name, stopId) => setTrip({ name, stopId })} />
      )}

      {tripOpen ? summary : detail}
      {tripOpen && <TripRoutes key={trip.stopId} origin={origin} destStopId={trip.stopId} data={data} />}
    </div>
  )
}
