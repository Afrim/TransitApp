import { useEffect, useState } from 'react'
import { KIOSK_MODE, ROUTE } from '../CONFIG'

interface Props {
  onActivate: () => void
}

/**
 * Shown when KIOSK_MODE is on and fullscreen hasn't been granted yet.
 * The browser requires a user gesture before requestFullscreen() is allowed,
 * so we display a full-screen prompt and trigger fullscreen on the first click.
 *
 * The overlay fades out after activation and unmounts itself.
 */
export function KioskOverlay({ onActivate }: Props) {
  const [visible, setVisible] = useState(true)

  // If kiosk mode is off this component should never render, but guard anyway
  if (!KIOSK_MODE) return null

  const handleClick = () => {
    onActivate()
    setVisible(false)
  }

  return (
    <div
      onClick={handleClick}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-shuttle-bg"
      style={{
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.6s ease',
        cursor: 'default',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      {/* Route badge */}
      <div className="flex items-center gap-3">
        <span className="px-4 py-2 rounded-lg bg-shuttle-cyan text-black text-xl font-bold tracking-wide">
          {ROUTE.lineNumber}
        </span>
        <span className="text-shuttle-muted text-lg font-medium tracking-widest uppercase">
          {ROUTE.name}
        </span>
      </div>

      {/* Pulse icon */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-24 h-24 rounded-full bg-shuttle-cyan/10 animate-ping" />
        <div className="absolute w-16 h-16 rounded-full bg-shuttle-cyan/20 animate-pulse" />
        <div className="w-10 h-10 rounded-full bg-shuttle-cyan border-2 border-white shadow-[0_0_24px_rgba(34,211,238,0.8)]" />
      </div>

      {/* Prompt */}
      <p className="text-shuttle-text text-2xl font-light tracking-widest uppercase">
        Touch to activate display
      </p>
      <p className="text-shuttle-muted text-sm tracking-wide">
        Autonomous Shuttle · Passenger Information System
      </p>
    </div>
  )
}
