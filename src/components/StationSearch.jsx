import { getAllStations } from "../routeFinder"
import Autocomplete from "./Autocomplete"
import LocateButton from "./LocateButton"

const options = getAllStations().map(s => ({ label: s.name, value: s.stopId }))

// One way to choose the station every view focuses on: type it, or find the nearest one. The x clears it.
export default function StationSearch({ selected, onPick, onClear, onLocate, locating, geoError }) {
  return (
    <div className="search-bar">
      <Autocomplete
        options={options}
        value={selected?.station.name ?? ""}
        placeholder="Procurar estação…"
        onChange={(_name, stopId) => onPick(stopId)}
      />
      <LocateButton onLocate={onLocate} locating={locating} error={geoError} />
      {selected && <button className="search-clear" onClick={onClear} aria-label="Limpar a estação" title="Limpar">×</button>}
    </div>
  )
}
