import { getAllStations } from "../routeFinder"
import Autocomplete from "./Autocomplete"

const options = getAllStations().map(s => ({ label: s.name, value: s.stopId }))

// One search for every view: type a station, or use the location button; the x clears the selection
export default function StationSearch({ selected, onPick, onClear }) {
  return (
    <div className="search-bar">
      <Autocomplete
        options={options}
        value={selected?.station.name ?? ""}
        placeholder="Procurar estação…"
        onChange={(_name, stopId) => onPick(stopId)}
      />
      {selected && <button className="search-clear" onClick={onClear} aria-label="Limpar a estação" title="Limpar">×</button>}
    </div>
  )
}
