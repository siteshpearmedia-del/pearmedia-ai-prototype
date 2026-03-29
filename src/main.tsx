/**
 * @module main
 * @description Application entry point. Mounts the root React component
 * into the DOM element with id "root", wrapped in StrictMode for
 * development-time checks.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
