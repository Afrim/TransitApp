import { useEffect, useRef, useState } from 'react'
import { INFO_DURATION, AD_DURATION, TRANSITION_DURATION } from '../CONFIG'
import type { ShuttleStatus } from './useShuttleData'

export type DisplayMode = 'INFO' | 'AD'

export interface DisplayManagerState {
  current: DisplayMode
  transitioning: boolean
}

const STOP_STATUSES: ShuttleStatus[] = ['APPROACHING', 'AT_STOP', 'DOOR_OPEN']

export function useDisplayManager(status: ShuttleStatus): DisplayManagerState {
  const [current, setCurrent] = useState<DisplayMode>('INFO')
  const [transitioning, setTransitioning] = useState(false)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const transitionRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentRef = useRef<DisplayMode>('INFO')
  const lockedRef = useRef(false)

  // Keep currentRef in sync
  currentRef.current = current

  function clearTimers() {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (transitionRef.current) clearTimeout(transitionRef.current)
  }

  function switchTo(next: DisplayMode) {
    if (currentRef.current === next) return
    setTransitioning(true)
    transitionRef.current = setTimeout(() => {
      setCurrent(next)
      setTransitioning(false)
    }, TRANSITION_DURATION)
  }

  function scheduleNext(mode: DisplayMode) {
    clearTimers()
    const duration = mode === 'INFO' ? INFO_DURATION : AD_DURATION
    timerRef.current = setTimeout(() => {
      if (lockedRef.current) return // still locked — don't switch
      const next: DisplayMode = mode === 'INFO' ? 'AD' : 'INFO'
      switchTo(next)
      scheduleNext(next)
    }, duration)
  }

  // React to shuttle status
  useEffect(() => {
    const isStopEvent = STOP_STATUSES.includes(status)

    if (isStopEvent) {
      // Lock on INFO display
      lockedRef.current = true
      clearTimers()
      if (currentRef.current !== 'INFO') {
        switchTo('INFO')
      }
    } else {
      if (lockedRef.current) {
        // Just unlocked — restart cycle from INFO
        lockedRef.current = false
        if (currentRef.current !== 'INFO') {
          switchTo('INFO')
        }
        scheduleNext('INFO')
      }
    }
  }, [status])

  // Start the rotation once on mount
  useEffect(() => {
    scheduleNext('INFO')
    return () => clearTimers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { current, transitioning }
}
