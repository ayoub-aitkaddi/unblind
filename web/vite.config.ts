import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the build works from any folder (GitHub Pages, artifact hosting, file server)
export default defineConfig({
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
})
