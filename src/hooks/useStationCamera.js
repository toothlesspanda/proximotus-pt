import { useEffect, useRef, useState, useCallback } from "react"

const WHEEL_PX = 120 // wheel movement that shifts the line by one full station
const WHEEL_IDLE_MS = 90 // safety net: release a swipe if the wheel stops without slowing down first
const DRAG_PX = 90 // drag distance per station
const EASE_SECONDS = 0.09 // time constant of the settle animation

// Continuous position along a line (in stations, fractional while moving).
// The line follows the finger / trackpad live and settles on the nearest station when released.
export function useStationCamera(ref, count, initial = 0) {
  const [pos, setPos] = useState(initial)
  const cam = useRef({ pos: initial, target: initial, live: false, raf: 0, last: 0 })
  const countRef = useRef(count)
  countRef.current = count
  const clamp = (v) => Math.min(countRef.current - 1, Math.max(0, v))

  // Animation loop: ease towards the target while nothing is holding the line
  const tick = useCallback(function frame(now) {
    const c = cam.current
    const dt = Math.min(0.05, (now - c.last) / 1000)
    c.last = now
    if (!c.live) {
      c.pos += (c.target - c.pos) * (1 - Math.exp(-dt / EASE_SECONDS))
      if (Math.abs(c.target - c.pos) < 0.001) {
        c.pos = c.target
        c.raf = 0
        setPos(c.pos)
        return
      }
    }
    setPos(c.pos)
    c.raf = requestAnimationFrame(frame)
  }, [])

  const run = useCallback(() => {
    const c = cam.current
    if (c.raf) return
    c.last = performance.now()
    c.raf = requestAnimationFrame(tick)
  }, [tick])

  const goTo = useCallback((i) => { cam.current.target = clamp(i); run() }, [run])
  const jump = useCallback((i) => { const c = cam.current; c.pos = c.target = i; setPos(i) }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const c = cam.current
    const settle = (lead) => { c.live = false; c.target = clamp(Math.round(c.pos + lead)); run() }

    // Trackpad / wheel: follows the gesture, at most one station per swipe.
    // A swipe is released as soon as it starts to slow down (the inertia tail is ignored),
    // and a new swipe can start right away: no waiting for the wheel to go quiet.
    let base = 0
    let acc = 0
    let peak = 0
    let wheelAbs = 0
    let wheelT = 0
    let wheeling = false
    let idle = 0
    const releaseWheel = () => {
      if (!wheeling) return
      wheeling = false
      const off = c.pos - base
      settle(Math.abs(off) > 0.15 ? Math.sign(off) * 0.4 : 0)
    }
    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const now = performance.now()
      const abs = Math.abs(e.deltaY)
      const fresh = now - wheelT > 60 || abs > wheelAbs * 1.5 + 4 // a pause, or the movement speeding up again
      wheelT = now
      wheelAbs = abs
      clearTimeout(idle)
      if (fresh) {
        releaseWheel()
        wheeling = true
        c.live = true
        base = c.pos
        acc = 0
        peak = 0
        run()
      }
      if (!wheeling) return // inertia of a swipe we already released
      acc += e.deltaY
      peak = Math.max(peak, abs)
      c.pos = clamp(base + Math.max(-1, Math.min(1, acc / WHEEL_PX)))
      if (abs < peak * 0.5 && Math.abs(acc) / WHEEL_PX > 0.15) releaseWheel()
      else idle = setTimeout(releaseWheel, WHEEL_IDLE_MS)
    }

    // Touch / mouse drag: follows the finger, keeps a little momentum on release
    let startY = 0
    let dragBase = 0
    let velocity = 0 // stations per second
    let lastY = 0
    let lastT = 0
    let dragged = false
    const onMove = (e) => {
      const dy = e.clientY - startY
      if (Math.abs(dy) > 6) dragged = true
      c.pos = clamp(dragBase - dy / DRAG_PX)
      const now = performance.now()
      velocity = 0.8 * velocity + 0.2 * ((lastY - e.clientY) / DRAG_PX / Math.max(1, now - lastT)) * 1000
      lastY = e.clientY
      lastT = now
    }
    const onUp = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      settle(Math.max(-3, Math.min(3, velocity)) * 0.15)
    }
    const onDown = (e) => {
      dragged = false
      velocity = 0
      startY = lastY = e.clientY
      lastT = performance.now()
      dragBase = c.pos
      c.live = true
      run()
      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
      window.addEventListener("pointercancel", onUp)
    }
    // A drag must not also count as a tap on a station
    const onClickCapture = (e) => { if (dragged) { e.stopPropagation(); dragged = false } }

    const onKey = (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
      if (e.target.closest?.("input, textarea")) return
      e.preventDefault()
      goTo(Math.round(c.target) + (e.key === "ArrowDown" ? 1 : -1))
    }

    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("pointerdown", onDown)
    el.addEventListener("click", onClickCapture, true)
    window.addEventListener("keydown", onKey)
    return () => {
      clearTimeout(idle)
      cancelAnimationFrame(c.raf)
      c.raf = 0
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("pointerdown", onDown)
      el.removeEventListener("click", onClickCapture, true)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
    }
  }, [ref, run, goTo])

  return { pos, goTo, jump }
}
