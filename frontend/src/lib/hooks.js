import { useEffect, useRef, useState } from 'react'

/** Seconds left until `iso`. Only ticks while `enabled`. */
export function useCountdown(iso, enabled = true) {
  const target = iso ? new Date(iso).getTime() : 0
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!enabled) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [enabled])
  return Math.max(0, Math.round((target - now) / 1000))
}

/** Calls fn every `ms` while enabled AND the browser tab is visible. */
export function usePolling(fn, ms, enabled = true) {
  const saved = useRef(fn)
  useEffect(() => { saved.current = fn })
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => { if (document.visibilityState === 'visible') saved.current() }, ms)
    return () => clearInterval(id)
  }, [ms, enabled])
}