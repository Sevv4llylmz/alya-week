import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'
import './app.css'
import './games.css'
import './day.css'
import './week.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// an old copy of the page from the browser cache? load the newest one (once)
if (import.meta.env.PROD) {
  fetch(import.meta.env.BASE_URL + 'version.txt', { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : ''))
    .then((v) => {
      const k = 'town-reloaded-for'
      if (v && v.trim() !== __BUILD__ && sessionStorage.getItem(k) !== v.trim()) {
        sessionStorage.setItem(k, v.trim())
        location.reload()
      }
    })
    .catch(() => {})
}
