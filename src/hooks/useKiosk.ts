import { useCallback, useEffect, useState } from 'react'
import { KIOSK_MODE } from '../CONFIG'

export interface KioskState {
  /** True while in kiosk mode AND fullscreen is not yet active */
  needsActivation: boolean
  /** Call this from a user-gesture handler (click/touch) to enter fullscreen */
  activate: () => void
}

/**
 * Manages kiosk-mode side-effects. No-op when KIOSK_MODE is false.
 *
 * Fullscreen API requires a user gesture — browsers block automatic
 * fullscreen on page load. This hook returns `needsActivation` (true until
 * the user has clicked once) and `activate` (to be called from that click).
 *
 * Other effects (cursor, keyboard, context menu) apply immediately.
 */
export function useKiosk(): KioskState {
  const [isFullscreen, setIsFullscreen] = useState(false)

  // ── Non-fullscreen effects (apply immediately) ────────────────────────────
  useEffect(() => {
    if (!KIOSK_MODE) return

    document.body.style.cursor = 'none'
    document.body.style.userSelect = 'none'

    const onKeyDown = (e: KeyboardEvent) => {
      const shouldBlock =
        e.key === 'F5' ||
        e.key === 'F11' ||
        e.key === 'F12' ||
        e.key === 'Backspace' ||
        (e.ctrlKey && (e.key === 'r' || e.key === 'R')) ||
        (e.ctrlKey && (e.key === 'w' || e.key === 'W')) ||
        (e.ctrlKey && (e.key === 'l' || e.key === 'L')) ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) ||
        (e.altKey && e.key === 'F4') ||
        (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))

      if (shouldBlock) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    window.addEventListener('keydown', onKeyDown, { capture: true })
    window.addEventListener('contextmenu', onContextMenu)

    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true })
      window.removeEventListener('contextmenu', onContextMenu)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [])

  // ── Track fullscreen state ────────────────────────────────────────────────
  useEffect(() => {
    if (!KIOSK_MODE) return

    const onFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', onFSChange)

    return () => {
      document.removeEventListener('fullscreenchange', onFSChange)
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [])

  // ── Screen Wake Lock — prevent OS from dimming the display ───────────────
  useEffect(() => {
    if (!('wakeLock' in navigator)) return // not supported in this browser

    let wakeLock: WakeLockSentinel | null = null

    const acquire = async () => {
      try {
        wakeLock = await navigator.wakeLock.request('screen')
      } catch {
        // Denied or not supported — fail silently
      }
    }

    // Re-acquire after the page regains visibility
    // (the OS automatically releases the lock when the page is hidden)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquire()
      }
    }

    acquire()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      wakeLock?.release().catch(() => {})
    }
  }, [])

  // ── activate: called on user gesture ─────────────────────────────────────
  const activate = useCallback(() => {
    if (!KIOSK_MODE || document.fullscreenElement) return
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .catch(() => {
        // Denied (e.g. embedded iframe) — mark as activated anyway
        setIsFullscreen(true)
      })
  }, [])

  return {
    needsActivation: KIOSK_MODE && !isFullscreen,
    activate,
  }
}
