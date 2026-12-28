import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // the chore API (server/index.ts) runs alongside: `npm run dev:api`
    proxy: { '/api': 'http://localhost:8787' },
  },
})
