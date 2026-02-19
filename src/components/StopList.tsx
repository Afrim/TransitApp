import type { UpcomingStop } from '../hooks/useShuttleData'
import { UPCOMING_STOPS_COUNT } from '../CONFIG'

interface Props {
  stops: UpcomingStop[]
  nextStopId: string
}

function formatEta(seconds: number): string {
  if (seconds < 60) return `< 1 min`
  const mins = Math.round(seconds / 60)
  return `~${mins} min`
}

export function StopList({ stops, nextStopId }: Props) {
  const visible = stops.slice(0, UPCOMING_STOPS_COUNT)

  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold uppercase tracking-widest text-shuttle-muted mb-1">
        Upcoming Stops
      </p>
      {visible.map((stop, i) => {
        const isNext = stop.id === nextStopId
        return (
          <div
            key={stop.id}
            className={`flex items-center justify-between px-3 py-2 rounded-lg transition-all ${
              isNext
                ? 'border border-shuttle-amber bg-shuttle-amber/10'
                : 'border border-transparent bg-shuttle-panel'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  isNext ? 'bg-shuttle-amber' : 'bg-shuttle-border'
                }`}
              />
              <span
                className={`font-medium ${
                  isNext ? 'text-shuttle-amber text-lg' : 'text-shuttle-text text-base'
                } ${i === 0 && !isNext ? 'text-shuttle-muted' : ''}`}
              >
                {stop.name}
              </span>
            </div>
            <span
              className={`text-sm font-mono tabular-nums ${
                isNext ? 'text-shuttle-amber' : 'text-shuttle-muted'
              }`}
            >
              {formatEta(stop.etaSeconds)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
