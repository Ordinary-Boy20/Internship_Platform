import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // lets a Cloudflare quick tunnel (a new *.trycloudflare.com address each run) open the dev server
    allowedHosts: ['.trycloudflare.com'],
    // the browser calls /api on the same address, so it also works from another device
    proxy: { '/api': 'http://localhost:3000' },
  },
})
