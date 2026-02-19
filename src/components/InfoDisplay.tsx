import { useClock } from '../hooks/useClock'
import type { ShuttleState } from '../hooks/useShuttleData'
import { ROUTE } from '../CONFIG'
import { StatusBar } from './StatusBar'
import { StopList } from './StopList'
import { ShuttleMap } from './ShuttleMap'

interface Props {
  shuttle: ShuttleState
}

export function InfoDisplay({ shuttle }: Props) {
  const clock = useClock()

  const currentStop =
    shuttle.currentStopIndex != null
      ? ROUTE.stops[shuttle.currentStopIndex]
      : null

  const nextStop = ROUTE.stops[shuttle.nextStopIndex]

  return (
    <div className="flex w-full h-full bg-shuttle-bg">
      {/* ── Left Panel (40%) ─────────────────────────────────────────────────── */}
      <div className="flex flex-col w-2/5 h-full px-8 py-7 border-r border-shuttle-border gap-6">
        {/* Route badge */}
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-md bg-shuttle-cyan text-black text-sm font-bold tracking-wide">
            {ROUTE.lineNumber}
          </span>
          <span className="text-shuttle-muted text-sm font-medium tracking-wide uppercase">
            {ROUTE.name}
          </span>
        </div>

        {/* Current / Next stop */}
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-shuttle-muted">
            {currentStop ? 'Current Stop' : 'Next Stop'}
          </p>
          <p className="text-4xl font-bold text-shuttle-amber leading-tight">
            {currentStop ? currentStop.name : nextStop?.name ?? '—'}
          </p>
        </div>

        {/* Divider */}
        <div className="border-t border-shuttle-border" />

        {/* Upcoming stops */}
        <div className="flex-1 overflow-hidden">
          <StopList
            stops={shuttle.upcomingStops}
            nextStopId={nextStop?.id ?? ''}
          />
        </div>

        {/* Divider */}
        <div className="border-t border-shuttle-border" />

        {/* Bottom: clock + status */}
        <div className="flex items-center justify-between">
          <StatusBar status={shuttle.status} />
          <span className="font-mono text-2xl font-bold text-shuttle-text tabular-nums">
            {clock}
          </span>
        </div>
      </div>

      {/* ── Right Panel (60%) — Map ───────────────────────────────────────────── */}
      <div className="flex-1 h-full relative">
        <ShuttleMap shuttle={shuttle} />
      </div>
    </div>
  )
}
