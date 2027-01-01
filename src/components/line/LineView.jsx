import { useState, useRef, useEffect } from "react"
import { lines, linesAtStop } from "../../data/lines"
import { useStationCamera } from "../../hooks/useStationCamera"
import LineBadge from "../LineBadge"
import LinePicker from "./LinePicker"
import LineStage from "./LineStage"
import "../../line.css"

const indexOfStop = (lineId, stopId) => Math.max(0, lines[lineId].stations.findIndex(s => s.stopId === stopId))

// Station-by-station navigation along one line. The active station is always centered.
export default function LineView({ data, focus, nearest, onStationChange }) {
  const [lineId, setLineId] = useState(() => focus?.lineId ?? nearest?.station.lineId ?? "vermelha")
  const stageRef = useRef(null)

  const line = lines[lineId]
  const { pos, goTo, jump } = useStationCamera(stageRef, line.stations.length, indexOfStop(lineId, focus?.stopId ?? nearest?.station.stopId))
  const station = line.stations[Math.min(line.stations.length - 1, Math.max(0, Math.round(pos)))]

  // A new location (button pressed again) moves the timeline to the nearest station; not on mount,
  // so opening the timeline from the global map keeps the station that was tapped there
  const seenNearest = useRef(nearest)
  useEffect(() => {
    if (nearest === seenNearest.current) return
    seenNearest.current = nearest
    if (!nearest) return
    const { lineId: l, stopId: s } = nearest.station
    if (l === lineId) goTo(indexOfStop(l, s))
    else { setLineId(l); jump(indexOfStop(l, s)) }
  }, [nearest])

  // The app needs to know where we are to center the global map on it
  useEffect(() => { onStationChange?.(lineId, station.stopId) }, [lineId, station.stopId])

  const pickLine = (id) => {
    setLineId(id)
    jump(indexOfStop(id, station.stopId))
  }

  return (
    <div className="nav" style={{ "--line-color": line.color }}>
      <div className="nav-head">
        <LinePicker selected={new Set([lineId])} onToggle={pickLine} />
      </div>

      <div className="nav-title">
        <h2 className="nav-station">{station.name}</h2>
        {linesAtStop(station.stopId).filter(id => id !== lineId).map(id => (
          <button
            key={id}
            className="ln-chip"
            aria-label={`Mudar para a linha ${lines[id].label}`}
            onClick={() => pickLine(id)}
          >
            <LineBadge lineId={id} />
          </button>
        ))}
        {nearest?.station.stopId === station.stopId && <span className="ln-meta">Perto de ti</span>}
      </div>

      <LineStage
        stageRef={stageRef}
        lineId={lineId}
        stations={line.stations}
        pos={pos}
        data={data}
        onSelect={goTo}
      />
    </div>
  )
}
