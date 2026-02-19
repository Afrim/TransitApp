import { DisplayManager } from './components/DisplayManager'
import { KioskOverlay } from './components/KioskOverlay'
import { useKiosk } from './hooks/useKiosk'
import './index.css'

export function App() {
  const { needsActivation, activate } = useKiosk()

  return (
    <div className="w-screen h-screen overflow-hidden bg-shuttle-bg">
      <DisplayManager />
      {needsActivation && <KioskOverlay onActivate={activate} />}
    </div>
  )
}
