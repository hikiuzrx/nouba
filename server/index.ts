import { serve } from '@hono/node-server'
import { app } from './app.js'

/** Local development server (`npm run dev:api`); on Vercel the same app runs from api/. */
const port = Number(process.env.API_PORT ?? 8787)
serve({ fetch: app.fetch, port }, (info) => console.log(`HQHM API on http://localhost:${info.port}/api`))
