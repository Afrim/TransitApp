import { TRANSITION_DURATION } from '../CONFIG'
import { useShuttleData } from '../hooks/useShuttleData'
import { useDisplayManager } from '../hooks/useDisplayManager'
import { InfoDisplay } from './InfoDisplay'
import { AdDisplay } from './AdDisplay'

export function DisplayManager() {
  const shuttle = useShuttleData()
  const current = useDisplayManager(shuttle.status)

  // CSS transition handles the cross-fade automatically when `current` changes.
  // No React transitioning state needed — that was causing the opacity-stuck bug.
  const panelStyle = (target: 'INFO' | 'AD') => ({
    position: 'absolute' as const,
    inset: 0,
    opacity: current === target ? 1 : 0,
    pointerEvents: (current === target ? 'auto' : 'none') as React.CSSProperties['pointerEvents'],
    transition: `opacity ${TRANSITION_DURATION}ms ease-in-out`,
    zIndex: current === target ? 1 : 0,
  })

  return (
    <div className="relative w-full h-full bg-shuttle-bg overflow-hidden">
      <div style={panelStyle('INFO')}>
        <InfoDisplay shuttle={shuttle} />
      </div>
      <div style={panelStyle('AD')}>
        <AdDisplay />
      </div>
    </div>
  )
}
