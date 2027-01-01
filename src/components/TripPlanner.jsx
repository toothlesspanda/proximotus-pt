import { Fragment, useState, useMemo, useRef } from "react"
import { findAllRoutes, estimateTotal, getWaitTime, getAllStations } from "../routeFinder"
import Autocomplete from "./Autocomplete"

const allStations = getAllStations()

function formatMins(secs) {
  const m = Math.round(secs / 60)
  return m <= 1 ? "~1 min" : `~${m} min`
}

function Route({ route, data, best }) {
  const first = route[0]
  const waitSecs = getWaitTime(data, first.lineId, first.stops[0], first.direction)
  const totalSecs = estimateTotal(route, waitSecs)
  const transfers = route.length - 1

  const nodes = [
    { name: first.stationNames[0], color: first.color },
    ...route.map((step, i) => ({
      name: step.stationNames[step.stationNames.length - 1],
      color: i === route.length - 1 ? step.color : null,
      from: step.color,
      to: route[i + 1]?.color,
    })),
  ]

  return (
    <div className={`trip-route${best ? " trip-route--best" : ""}`}>
      <div className="trip-route-header">
        <span className="trip-route-time">{formatMins(totalSecs)}{best && <span className="trip-route-tag">mais rápido</span>}</span>
        <span className="trip-route-info">
          {transfers === 0 ? "direto" : `${transfers} transbordo${transfers > 1 ? "s" : ""}`}
        </span>
      </div>
      <div className="tp">
        {nodes.map((node, i) => {
          const step = route[i]
          const stops = step ? step.stops.length - 1 : 0
          return (
            <Fragment key={i}>
              <div className="tp-row">
                <span className="tp-name">{node.name}</span>
                <span className={`tp-node${node.color ? "" : " tp-node--transfer"}`} style={node.color ? { "--c": node.color } : { "--c1": node.from, "--c2": node.to }} title={node.color ? undefined : "Transbordo"}>
                  {!node.color && <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg>}
                </span>
                <span />
              </div>
              {step && (
                <div className="tp-row tp-row--seg" style={{ "--c": step.color }}>
                  <span />
                  <span className={`tp-seg${i > 0 ? " tp-seg--gap-top" : ""}${i < route.length - 1 ? " tp-seg--gap-bottom" : ""}`} />
                  <span className="tp-info">
                    <strong>{step.label}</strong>
                    <span>
                      {stops} {stops === 1 ? "estação" : "estações"}
                      {i === 0 && waitSecs != null && (
                        <> · {waitSecs === 0 ? "comboio na estação" : `próximo em ${formatMins(waitSecs)}`}</>
                      )}
                    </span>
                  </span>
                </div>
              )}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}

export function DestinationField({ origin, value, onChange }) {
  const originStopId = origin?.station.stopId
  const options = useMemo(() =>
    allStations
      .filter(s => s.stopId !== originStopId)
      .map(s => ({ label: s.name, value: s.stopId })),
    [originStopId]
  )

  return (
    <div className="trip-planner">
      <div className="trip-field">
        <span className="trip-label">Para</span>
        <Autocomplete options={options} value={value} placeholder="Escolher destino..." onChange={onChange} />
      </div>
    </div>
  )
}

export function TripRoutes({ origin, destStopId, data }) {
  const [active, setActive] = useState(0)
  const slidesRef = useRef(null)
  const originStopId = origin?.station.stopId

  const routes = useMemo(() => {
    if (!originStopId || !destStopId || originStopId === destStopId) return []
    return findAllRoutes(originStopId, destStopId)
  }, [originStopId, destStopId])

  if (routes.length === 0) return null

  return (
    <>
      {routes.length > 1 && (
        <div className="trip-dots">
          {routes.map((_, ri) => (
            <button
              key={ri}
              aria-label={`Opção ${ri + 1}`}
              className={`trip-dot${ri === active ? " trip-dot--active" : ""}`}
              onClick={() => slidesRef.current?.scrollTo({ left: ri * slidesRef.current.clientWidth, behavior: "smooth" })}
            />
          ))}
        </div>
      )}
      <div
        className="trip-routes"
        ref={slidesRef}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {routes.map((route, ri) => <Route key={ri} route={route} data={data} best={ri === 0} />)}
      </div>
    </>
  )
}
