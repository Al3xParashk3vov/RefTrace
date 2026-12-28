/// <reference types="vite/client" />
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Explorer } from './ui/Explorer'
import { RecoveryMap } from './ui/RecoveryMap'
import { Icon } from './ui/Icon'
import './ui/style.css'

function App() {
  const [exploring, setExploring] = useState(true)
  return <>
    <header>
      <div className="container bar">
        <div className="brand"><span><Icon name="branch" /></span>RefTrace</div>
        <nav aria-label="Views">
          <button aria-pressed={exploring} onClick={() => setExploring(true)}>
            <Icon name="graph" />Graph Explorer
          </button>
          <button aria-pressed={!exploring} onClick={() => setExploring(false)}>
            <Icon name="map" />Recovery Map
          </button>
        </nav>
      </div>
    </header>
    <main className="container">
      <div hidden={!exploring}><Explorer active={exploring} /></div>
      <div hidden={exploring}><RecoveryMap /></div>
    </main>
  </>
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')
createRoot(root).render(<App />)
