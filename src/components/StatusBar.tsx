import type { ShuttleStatus } from '../hooks/useShuttleData'

interface Props {
  status: ShuttleStatus
}

const STATUS_CONFIG: Record<
  ShuttleStatus,
  { label: string; dot: string; text: string; animate?: boolean }
> = {
  IN_TRANSIT:  { label: 'In Transit',       dot: 'bg-shuttle-blue',   text: 'text-shuttle-blue' },
  APPROACHING: { label: 'Approaching Stop', dot: 'bg-shuttle-amber',  text: 'text-shuttle-amber' },
  AT_STOP:     { label: 'At Stop',          dot: 'bg-shuttle-green',  text: 'text-shuttle-green' },
  DOOR_OPEN:   { label: 'Door Open',        dot: 'bg-shuttle-green',  text: 'text-shuttle-green', animate: true },
}

export function StatusBar({ status }: Props) {
  const cfg = STATUS_CONFIG[status]

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-shuttle-border bg-shuttle-panel">
      <span
        className={`w-2.5 h-2.5 rounded-full ${cfg.dot} ${cfg.animate ? 'animate-blink' : ''}`}
      />
      <span className={`text-sm font-semibold tracking-wide uppercase ${cfg.text}`}>
        {cfg.label}
      </span>
    </div>
  )
}
