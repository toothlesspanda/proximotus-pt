import { lines } from "../data/lines"

// A line's identity everywhere: its color plus a two-letter code (VM, VD, AM, AZ), so it never depends on color alone.
// The code is white with an outline in a darker shade of the line color, which keeps it readable on every color.
// Size comes from --badge on a parent (24px by default).
export default function LineBadge({ lineId }) {
  const line = lines[lineId]
  return (
    <span className="line-badge" style={{ "--line-color": line.color, "--line-solid": line.solid }} aria-hidden="true">
      {line.code}
    </span>
  )
}
