import { useEffect, useRef, useState } from "react"
import { lines, interchanges } from "../data/lines"
import { useMapControls } from "../hooks/useMapControls"
import MetroLine from "./MetroLine"
import Station from "./Station"
import Interchange from "./Interchange"
import Trains from "./Trains"
import StationSheet from "./StationSheet"

export default function MetroMap({ metroData, nearestStation, setZoomToPointFn, onOpenLine }) {
  const [selectedStop, setSelectedStop] = useState(null)
  // Select the nearest station when a new location arrives (not when the map is just opened)
  const seenNearest = useRef(nearestStation)
  useEffect(() => {
    if (nearestStation === seenNearest.current) return
    seenNearest.current = nearestStation
    if (nearestStation) setSelectedStop(nearestStation.station.stopId)
  }, [nearestStation])
  const { viewBox, containerRef, handlers, onWheel, zoomIn, zoomOut, zoomReset, zoomToPoint, panTo } = useMapControls()
  const wheelRef = useRef(onWheel)
  wheelRef.current = onWheel

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const handler = (e) => wheelRef.current(e)
    el.addEventListener("wheel", handler, { passive: false })
    return () => el.removeEventListener("wheel", handler)
  }, [containerRef])

  useEffect(() => {
    if (setZoomToPointFn) {
      setZoomToPointFn(() => zoomToPoint)
    }
    return () => setZoomToPointFn?.(null)
  }, [setZoomToPointFn, zoomToPoint])

  const interchangeIds = new Set(interchanges.flat().map(([l, s]) => `${l}:${s}`))
  const vb = `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`

  return (
    <div className="map-wrap">
    <div
      ref={containerRef}
      className="map-container map-container--interactive"
      {...handlers}
    >
      <svg
        className="metro-map"
        viewBox={vb}
        preserveAspectRatio="xMidYMid meet"
      >
        <g>
          {Object.entries(lines).map(([lineId, line]) => (
            <g key={lineId}>
              <MetroLine lineId={lineId} line={line} />
              {line.stations.map((station, i) => (
                <Station
                  key={station.stopId}
                  station={station}
                  lineId={lineId}
                  color={line.color}
                  index={i}
                  defaultSide={line.labelSide}
                  hideLabel={interchangeIds.has(`${lineId}:${station.stopId}`)}
                  isNearest={nearestStation?.station.stopId === station.stopId}
                  isExpanded={selectedStop === station.stopId}
                  onSelect={() => {
                    const deselect = selectedStop === station.stopId
                    setSelectedStop(deselect ? null : station.stopId)
                    if (!deselect) panTo(station.x, station.y)
                  }}
                />
              ))}
            </g>
          ))}
          {interchanges.map(([[l1, s1], [l2, s2]]) => (
            <Interchange key={`${l1}:${s1}-${l2}:${s2}`} pair={[[l1, s1], [l2, s2]]} />
          ))}
          <Trains metroData={metroData} />
          {nearestStation && (
            <g className="location-marker" transform={`translate(${nearestStation.station.x},${nearestStation.station.y - 120}) scale(3)`}>
              <path d="M0-30c-11 0-20 9-20 20C-20 1 0 30 0 30S20 1 20-10C20-21 11-30 0-30z" className="location-dot" />
              <circle cx="0" cy="-10" r="8" className="location-dot-inner" />
            </g>
          )}
        </g>
      </svg>
      <div className="controls">
        <button onClick={zoomIn} title="Zoom in">+</button>
        <button onClick={zoomOut} title="Zoom out">&minus;</button>
        <button onClick={zoomReset} title="Centrar">&#8982;</button>
      </div>
    </div>
    {selectedStop && (
      <StationSheet stopId={selectedStop} data={metroData} onClose={() => setSelectedStop(null)} onOpenLine={onOpenLine} />
    )}
    </div>
  )
}
