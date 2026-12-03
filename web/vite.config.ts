import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Content-Security-Policy for the production build: everything comes from this site,
// nothing is fetched from or sent to a third party. Added at build time only, because
// the dev server relies on inline scripts for hot reload.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

const securityHeaders = (): Plugin => ({
  name: 'unblind-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="referrer" content="no-referrer" />`,
    ),
})

// base './' so the build works from any folder (GitHub Pages, artifact hosting, file server)
export default defineConfig({
  base: './',
  plugins: [react(), securityHeaders()],
  worker: { format: 'es' },
})
