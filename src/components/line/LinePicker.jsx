import { lines } from "../../data/lines"
import LineBadge from "../LineBadge"

// The line menu, identical in the station navigation (one line selected) and the global map (lines shown).
// Just the badges: the selected ones are full and a little larger, the others faded. The name is for screen readers.
export default function LinePicker({ selected, onToggle }) {
  return (
    <div className="ln-picker" role="group" aria-label="Linhas">
      {Object.entries(lines).map(([id, line]) => (
        <button
          key={id}
          aria-pressed={selected.has(id)}
          aria-label={line.label}
          title={line.label}
          className={`ln-pill${selected.has(id) ? " ln-pill--active" : ""}`}
          onClick={() => onToggle(id)}
        >
          <LineBadge lineId={id} />
        </button>
      ))}
    </div>
  )
}
