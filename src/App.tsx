import './App.css'
import { StageCanvas } from './stage/StageCanvas'

// Temporary: the stage fills the window. Task 8 builds the real layout, Task 11 the fallback.
export default function App() {
  return (
    <main className="app">
      <StageCanvas onContextLost={() => {}} />
    </main>
  )
}
