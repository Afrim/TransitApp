import { TRANSITION_DURATION } from '../CONFIG'
import { useShuttleData } from '../hooks/useShuttleData'
import { useDisplayManager } from '../hooks/useDisplayManager'
import { InfoDisplay } from './InfoDisplay'
import { AdDisplay } from './AdDisplay'

export function DisplayManager() {
  const shuttle = useShuttleData()
  const { current, transitioning } = useDisplayManager(shuttle.status)

  const fadeStyle = (target: 'INFO' | 'AD') => ({
    position: 'absolute' as const,
    inset: 0,
    opacity: current === target ? (transitioning ? 0.3 : 1) : 0,
    pointerEvents: (current === target ? 'auto' : 'none') as React.CSSProperties['pointerEvents'],
    transition: `opacity ${TRANSITION_DURATION}ms ease-in-out`,
    zIndex: current === target ? 1 : 0,
  })

  return (
    <div className="relative w-full h-full bg-shuttle-bg overflow-hidden">
      <div style={fadeStyle('INFO')}>
        <InfoDisplay shuttle={shuttle} />
      </div>
      <div style={fadeStyle('AD')}>
        <AdDisplay />
      </div>
    </div>
  )
}
