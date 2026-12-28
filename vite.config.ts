import { getRequestListener } from '@hono/node-server'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Serve the API from the Vite dev server, so `npm run dev` runs the whole app.
 * In production the same Hono app runs as a Vercel function (api/[[...route]].ts) —
 * there is no separate server to host.
 */
function api(): Plugin {
  return {
    name: 'hqhm-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api')) return next()
        try {
          const { app } = await server.ssrLoadModule('/server/app.ts')
          await getRequestListener(app.fetch)(req, res)
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // make DATABASE_URL from .env available to the API in development
  const env = loadEnv(mode, process.cwd(), '')
  process.env.DATABASE_URL ??= env.DATABASE_URL
  return {
    plugins: [react(), api()],
  }
})
