import { DESTINATIONS } from "../../constants"
import { getStationEntry, terminalName } from "../StationTimelines"
import Times from "../Times"

const REACH = 5 // stations rendered on each side of the camera
const NEAR_GAP = 96 // distance from the centered station to its neighbors
const GAP = 78 // distance between the other stations

// Vertical position for a station at distance k (fractional while moving) from the camera
const offsetY = (k) => {
  const a = Math.abs(k)
  return Math.sign(k) * (a <= 1 ? a * NEAR_GAP : NEAR_GAP + (a - 1) * GAP)
}

// The camera position is continuous: stations slide past a fixed center, and the one
// closest to it grows into the active station. Everything is plain DOM driven by `pos`.
export default function LineStage({ stageRef, lineId, stations, pos, data, onSelect }) {
  const index = Math.min(stations.length - 1, Math.max(0, Math.round(pos)))
  const active = stations[index]
  const dest = DESTINATIONS[lineId]
  const isTerminalA = active.terminal && active.stopId === dest.a.label
  const isTerminalB = active.terminal && active.stopId === dest.b.label
  const eA = isTerminalA ? null : getStationEntry(data, lineId, active.stopId, "a", isTerminalB)
  const eB = isTerminalB ? null : getStationEntry(data, lineId, active.stopId, "b", isTerminalA)

  const visible = []
  for (let i = Math.max(0, index - REACH); i <= Math.min(stations.length - 1, index + REACH); i++) visible.push(i)

  return (
    <div className="nav-stage" ref={stageRef}>
      {visible.map((i) => {
        const k = i - pos
        const y = offsetY(k)
        const t = Math.max(0, 1 - Math.abs(k)) // 1 when centered, 0 one station away
        const fade = Math.abs(k) <= 1 ? 0.8 : Math.max(0.2, 0.8 - (Math.abs(k) - 1) * 0.25)
        const segment = i < stations.length - 1 ? offsetY(k + 1) - y : 0
        const isActive = i === index
        return (
          <div key={stations[i].stopId}>
            {segment > 0 && <span className="nav-seg" style={{ transform: `translateY(${y}px)`, height: segment }} />}
            <div
              className="nav-item"
              style={{ "--t": t, transform: `translateY(calc(-50% + ${y}px))`, opacity: Math.max(t, fade) }}
              onClick={() => onSelect(i)}
            >
              <div className="st-side st-side--left" style={{ opacity: t * t }}>
                {isActive && !isTerminalA && <Times entry={eA} arrow="▼" destName={terminalName(lineId, "a")} />}
              </div>
              <span className="nav-node" />
              <div className="st-side st-side--right">
                {isActive && !isTerminalB && <div style={{ opacity: t * t }}><Times entry={eB} arrow="▲" destName={terminalName(lineId, "b")} /></div>}
                {!isActive && <span className="nav-name" style={{ opacity: 1 - t }}>{stations[i].name}</span>}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
