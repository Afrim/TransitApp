import { useEffect } from 'react'
import { KIOSK_MODE } from '../CONFIG'

/**
 * Activates kiosk mode when KIOSK_MODE is true:
 *  - Requests fullscreen and re-requests if the user exits it
 *  - Hides the cursor and disables text selection
 *  - Blocks common browser navigation shortcuts (F5, Ctrl+R, F11, F12,
 *    Ctrl+W, Backspace, Ctrl+Shift+I/J, Alt+F4)
 *  - Suppresses the right-click context menu
 *
 * Is a no-op when KIOSK_MODE is false (e.g. during development).
 * Toggle via VITE_KIOSK env var — see .env.development / .env.production.
 */
export function useKiosk(): void {
  useEffect(() => {
    if (!KIOSK_MODE) return

    // ── Fullscreen ────────────────────────────────────────────────────────────
    const requestFS = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
          // Fullscreen may be denied in some embedded contexts — fail silently
        })
      }
    }
    requestFS()
    document.addEventListener('fullscreenchange', requestFS)

    // ── Cursor & selection ────────────────────────────────────────────────────
    document.body.style.cursor = 'none'
    document.body.style.userSelect = 'none'

    // ── Block navigation shortcuts ────────────────────────────────────────────
    const onKeyDown = (e: KeyboardEvent) => {
      const shouldBlock =
        e.key === 'F5' ||
        e.key === 'F11' ||
        e.key === 'F12' ||
        e.key === 'Backspace' ||
        (e.ctrlKey && (e.key === 'r' || e.key === 'R')) ||
        (e.ctrlKey && (e.key === 'w' || e.key === 'W')) ||
        (e.ctrlKey && (e.key === 'l' || e.key === 'L')) || // address bar focus
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) || // devtools
        (e.altKey && e.key === 'F4') ||
        (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) // back/forward

      if (shouldBlock) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    // ── Context menu ──────────────────────────────────────────────────────────
    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    window.addEventListener('keydown', onKeyDown, { capture: true })
    window.addEventListener('contextmenu', onContextMenu)

    return () => {
      document.removeEventListener('fullscreenchange', requestFS)
      window.removeEventListener('keydown', onKeyDown, { capture: true })
      window.removeEventListener('contextmenu', onContextMenu)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [])
}
