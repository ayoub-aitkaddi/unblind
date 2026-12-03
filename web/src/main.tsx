import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Installable web app: register the offline worker when the page is served on its own (not inside a sandboxed frame).
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window.self) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* not allowed here: the app still works online */ })
}
