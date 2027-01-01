import { isAtStation, formatEta as eta } from "../utils"

// Next two trains towards one destination: "para X", big wait time, "depois Y"
export default function Times({ entry, arrow, destName }) {
  const first = entry?.tempoChegada1
  const second = entry?.tempoChegada2
  return (
    <div className="st-times">
      <span className="st-dir"><span className="st-arrow">{arrow}</span> para {destName}</span>
      <span className={`st-eta${isAtStation(first) ? " st-eta--here" : ""}${/^\d/.test(eta(first)) ? "" : " st-eta--text"}`}>{eta(first)}</span>
      {second != null && <span className="st-next">depois {eta(second)}</span>}
    </div>
  )
}
