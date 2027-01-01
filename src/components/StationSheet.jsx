import { lines, linesAtStop } from "../data/lines"
import { DESTINATIONS } from "../constants"
import { isAtStation, formatEta } from "../utils"
import { getStationEntry, terminalName } from "./StationTimelines"
import TrainIcon from "./TrainIcon"
import LineBadge from "./LineBadge"

function Eta({ entry }) {
  const t = entry?.tempoChegada1
  return isAtStation(t)
    ? <span className="coord-pill coord-pill--stopped"><TrainIcon /></span>
    : formatEta(t)
}

// Next trains of one line at this station, one column per direction
function LineBlock({ lineId, stopId, data, onOpenLine }) {
  const line = lines[lineId]
  const dest = DESTINATIONS[lineId]
  const station = line.stations.find(s => s.stopId === stopId)
  const isTerminalA = station.terminal && stopId === dest.a.label
  const isTerminalB = station.terminal && stopId === dest.b.label
  const eA = isTerminalA ? null : getStationEntry(data, lineId, stopId, "a", isTerminalB)
  const eB = isTerminalB ? null : getStationEntry(data, lineId, stopId, "b", isTerminalA)

  const column = (arrow, dir, entry, skip) => (
    <span className="st-mini-dir">
      {!skip && <>
        <span className="st-mini-dest"><span className="st-arrow">{arrow}</span> para {terminalName(lineId, dir)}</span>
        <span className="st-mini-eta"><Eta entry={entry} /></span>
      </>}
    </span>
  )

  return (
    <div className="sheet-line" style={{ "--line-color": line.color, "--line-solid": line.solid }}>
      <div className="sheet-line-head">
        <LineBadge lineId={lineId} />
        <strong>{line.label}</strong>
        <button className="sheet-link" onClick={() => onOpenLine(lineId, stopId)}>Ver linha ›</button>
      </div>
      <div className="st-mini-dirs">
        {column("▼", "a", eA, isTerminalA)}
        {column("▲", "b", eB, isTerminalB)}
      </div>
    </div>
  )
}

// Bottom section of the global map: succinct times for the tapped station, for every line that serves it
export default function StationSheet({ stopId, data, onClose, onOpenLine }) {
  const ids = linesAtStop(stopId)
  const name = lines[ids[0]].stations.find(s => s.stopId === stopId).name
  return (
    <div className="station-sheet">
      <div className="sheet-title">
        <h3>{name}</h3>
        <button className="sheet-close" onClick={onClose} aria-label="Fechar">×</button>
      </div>
      {ids.map(id => <LineBlock key={id} lineId={id} stopId={stopId} data={data} onOpenLine={onOpenLine} />)}
    </div>
  )
}
