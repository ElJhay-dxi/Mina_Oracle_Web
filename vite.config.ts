import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    port: 5173,
    // Calls to /api go to the .NET API, so the browser sees one address (no CORS issues in development)
    proxy: {
      '/api': 'http://localhost:5260',
    },
  },
})
