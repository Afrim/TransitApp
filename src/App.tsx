import { DisplayManager } from './components/DisplayManager'
import { useKiosk } from './hooks/useKiosk'
import './index.css'

export function App() {
  useKiosk()

  return (
    <div className="w-screen h-screen overflow-hidden bg-shuttle-bg">
      <DisplayManager />
    </div>
  )
}
