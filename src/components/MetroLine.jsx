import { offsetPoints } from "../utils"

function roundedPath(points, radius = 700) {
  if (points.length < 2) return ""
  if (points.length === 2)
    return `M${points[0].x},${points[0].y} L${points[1].x},${points[1].y}`

  let pathData = `M${points[0].x},${points[0].y}`

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    const dx1 = curr.x - prev.x
    const dy1 = curr.y - prev.y
    const dx2 = next.x - curr.x
    const dy2 = next.y - curr.y

    const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1)
    const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2)

    const cross = dx1 * dy2 - dy1 * dx2
    if (Math.abs(cross) < 0.01) {
      pathData += ` L${curr.x},${curr.y}`
      continue
    }

    const cornerR = Math.min(curr.r ?? radius, len1 / 2, len2 / 2)

    const startX = curr.x - (dx1 / len1) * cornerR
    const startY = curr.y - (dy1 / len1) * cornerR
    const endX = curr.x + (dx2 / len2) * cornerR
    const endY = curr.y + (dy2 / len2) * cornerR

    const sweep = cross > 0 ? 1 : 0
    pathData += ` L${startX},${startY} A${cornerR},${cornerR} 0 0 ${sweep} ${endX},${endY}`
  }

  const last = points[points.length - 1]
  pathData += ` L${last.x},${last.y}`
  return pathData
}

function pathLength(points) {
  let len = 0
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x
    const dy = points[i].y - points[i - 1].y
    len += Math.sqrt(dx * dx + dy * dy)
  }
  return len
}

// Distance from the line to the row of direction chevrons on each side
const CHEVRON_OFFSET = 305

export default function MetroLine({ lineId, line }) {
  const forwardPoints = offsetPoints(line.path, CHEVRON_OFFSET)
  const reversePoints = offsetPoints([...line.path].reverse(), CHEVRON_OFFSET)

  const idFwd = `lane-${lineId}-fwd`
  const idRev = `lane-${lineId}-rev`
  const count = Math.max(1, Math.floor(pathLength(line.path) / 800))

  const chevrons = (laneId, prefix) => Array.from({ length: count }, (_, i) => (
    <text key={`${prefix}-${i}`} className="line-chevron" style={{ color: line.color }}>
      <textPath href={`#${laneId}`} startOffset={`${((i + 0.5) / count) * 100}%`}>›</textPath>
    </text>
  ))

  return (
    <g data-line={lineId}>
      <path d={roundedPath(line.path)} stroke={line.color} className="line-path line-stroke" />
      <path id={idFwd} d={roundedPath(forwardPoints)} fill="none" stroke="none" />
      <path id={idRev} d={roundedPath(reversePoints)} fill="none" stroke="none" />
      {chevrons(idFwd, "fwd")}
      {chevrons(idRev, "rev")}
    </g>
  )
}
