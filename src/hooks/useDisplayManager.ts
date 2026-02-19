import { useEffect, useRef, useState } from 'react'
import { INFO_DURATION, AD_DURATION } from '../CONFIG'
import type { ShuttleStatus } from './useShuttleData'

export type DisplayMode = 'INFO' | 'AD'

const STOP_STATUSES: ShuttleStatus[] = ['APPROACHING', 'AT_STOP', 'DOOR_OPEN']

/**
 * Returns which display is currently active ('INFO' or 'AD').
 * CSS transition on the parent handles the visual fade — no React
 * transitioning state needed, which was the source of the opacity-0.3 bug.
 *
 * Stop events (APPROACHING / AT_STOP / DOOR_OPEN) pause the cycle timer
 * and force INFO. When the status returns to IN_TRANSIT the timer resumes
 * from where it left off so the AD is guaranteed to eventually appear.
 */
export function useDisplayManager(status: ShuttleStatus): DisplayMode {
  const [current, setCurrent] = useState<DisplayMode>('INFO')

  const timerRef      = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentRef    = useRef<DisplayMode>('INFO')
  const lockedRef     = useRef(false)

  // Pause / resume bookkeeping
  const timerModeRef     = useRef<DisplayMode>('INFO')
  const timerStartRef    = useRef<number>(Date.now())
  const timerDurationRef = useRef<number>(INFO_DURATION)
  const remainingRef     = useRef<number>(INFO_DURATION)

  currentRef.current = current

  function clearMainTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function scheduleNext(mode: DisplayMode, durationMs?: number) {
    // Only cancel the main rotation timer — never the CSS transition
    clearMainTimer()

    const duration = durationMs ?? (mode === 'INFO' ? INFO_DURATION : AD_DURATION)
    timerModeRef.current     = mode
    timerDurationRef.current = duration
    timerStartRef.current    = Date.now()

    timerRef.current = setTimeout(() => {
      if (lockedRef.current) return  // a stop event arrived late — will resume on unlock

      const next: DisplayMode = mode === 'INFO' ? 'AD' : 'INFO'
      setCurrent(next)       // CSS transition on the parent handles the visual fade
      scheduleNext(next)
    }, duration)
  }

  // React to shuttle status changes
  useEffect(() => {
    const isStopEvent = STOP_STATUSES.includes(status)

    if (isStopEvent) {
      if (!lockedRef.current) {
        // Pause: save how much of the current phase remains
        const elapsed = Date.now() - timerStartRef.current
        remainingRef.current = Math.max(1_000, timerDurationRef.current - elapsed)
        lockedRef.current = true
        clearMainTimer()

        // Snap to INFO immediately — the CSS transition makes it smooth
        if (currentRef.current !== 'INFO') setCurrent('INFO')
      }
    } else {
      if (lockedRef.current) {
        // Resume from where we paused
        lockedRef.current = false
        scheduleNext(timerModeRef.current, remainingRef.current)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  // Start the cycle on mount
  useEffect(() => {
    scheduleNext('INFO')
    return clearMainTimer
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return current
}
