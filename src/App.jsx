import { useState, useEffect, useCallback, useRef } from "react"
import { useMetroData } from "./hooks/useMetroData"
import { useGeolocation } from "./hooks/useGeolocation"
import MetroMap from "./components/MetroMap"
import BottomPanel from "./components/BottomPanel"
import { findStation, linesAtStop } from "./data/lines"
import StationSearch from "./components/StationSearch"

const THEMES = ["dark", "light"]
const VIEWS = ["station", "times", "map"]

function track(event) {
  window.goatcounter?.count({ path: event, title: event, event: true })
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme")
    return THEMES.includes(saved) ? saved : "dark"
  })
  const [view, setView] = useState(() => {
    const saved = localStorage.getItem("view")
    return VIEWS.includes(saved) ? saved : "station"
  })
  const { data, lineStatus, loading, loaded, error, refresh } = useMetroData()
  const geo = useGeolocation()
  const [zoomToPointFn, setZoomToPointFn] = useState(null)
  const [lineFocus, setLineFocus] = useState(null)
  const [mapMode, setMapMode] = useState("nav") // "nav": station-by-station navigation, "global": SVG overview
  const [pendingZoom, setPendingZoom] = useState(null)
  // The station every view focuses on: found by location or by search
  const [selected, setSelected] = useState(null) // { station }, a new object every time a station is selected
  const navStation = useRef(null) // station currently centered in the navigation

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
    localStorage.setItem("theme", theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem("view", view)
  }, [view])

  const changeView = (next) => {
    track(`view-${next}`)
    if (next !== "map") setLineFocus(null)
    setView(next)
  }

  const showGlobal = view === "map" && mapMode === "global"

  // Global map -> station navigation, opened at that station
  const openLine = (lineId, stopId) => {
    setLineFocus({ lineId, stopId })
    setMapMode("nav")
  }

  // Switch between the station navigation and the global map (centered on the current station)
  const changeMapMode = (next) => {
    if (next === mapMode) return
    if (next === "global") {
      const current = navStation.current && findStation(navStation.current.lineId, navStation.current.stopId)
      if (current) setPendingZoom({ x: current.x, y: current.y })
    }
    setMapMode(next)
  }

  useEffect(() => {
    if (!showGlobal || !pendingZoom || !zoomToPointFn) return
    zoomToPointFn(pendingZoom.x, pendingZoom.y, 0.3)
    setPendingZoom(null)
  }, [showGlobal, pendingZoom, zoomToPointFn])

  const cycleTheme = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]
    track(`theme-${next}`)
    setTheme(next)
  }

  const handleLocate = useCallback(() => {
    track('locate')
    geo.locate()
  }, [geo.locate])

  // Two ways to pick a station, one result: the views only see that a station was selected
  const pickStation = useCallback((stopId) => {
    track('search')
    const lineId = linesAtStop(stopId)[0]
    setSelected({ station: { ...findStation(lineId, stopId), lineId } })
  }, [])

  // "Find my nearest station" finishes by selecting it
  useEffect(() => {
    if (geo.nearest) setSelected({ station: geo.nearest.station })
  }, [geo.nearest])

  const clearSelected = useCallback(() => {
    track('clear')
    setSelected(null)
    geo.clear()
  }, [geo.clear])

  // Whatever selects a station also re-centers the global map on it
  useEffect(() => {
    if (selected) setPendingZoom({ x: selected.station.x, y: selected.station.y })
  }, [selected])

  return (
    <>
      {error && (
        <div className="loading-toast status-toast">
          <span>Dados indisponíveis de momento</span>
          <button onClick={refresh} disabled={loading}>{loading ? "A tentar..." : "Tentar de novo"}</button>
        </div>
      )}
      {!loaded && !error && (
        <div className="loading-toast">
          <div className="loading-spinner" />
          <span>A carregar...</span>
        </div>
      )}
      <div className="view-bar">
        <div className="view-toggle" role="tablist">
          {[["station", "Estação"], ["times", "Linhas"], ["map", "Mapa"]].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={view === id} className={`view-toggle-btn${view === id ? " view-toggle-btn--active" : ""}`} onClick={() => changeView(id)}>{label}</button>
          ))}
        </div>
      </div>
      {view === "map" && (
        <div className="view-bar view-bar--sub">
          <div className="view-toggle view-toggle--sub" role="tablist">
            {[["nav", "Timeline"], ["global", "Global"]].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={mapMode === id} className={`view-toggle-btn${mapMode === id ? " view-toggle-btn--active" : ""}`} onClick={() => changeMapMode(id)}>{label}</button>
            ))}
          </div>
        </div>
      )}
      <StationSearch selected={selected} onPick={pickStation} onClear={clearSelected} onLocate={handleLocate} locating={geo.locating} geoError={geo.error} />
      {showGlobal && (
        <MetroMap
          metroData={data}
          selected={selected}
          setZoomToPointFn={setZoomToPointFn}
          onOpenLine={openLine}
        />
      )}
      <BottomPanel global={showGlobal} lineFocus={lineFocus} onStationChange={(lineId, stopId) => { navStation.current = { lineId, stopId } }} view={view} theme={theme} onCycleTheme={cycleTheme} data={data} lineStatus={lineStatus} loading={loading} onRefresh={refresh} selected={selected} />
    </>
  )
}
