import { app } from '../server/app'

/** Vercel serverless entry: every /api/* request goes to the Hono app (Web-standard fetch handler). */
export const GET = (req: Request) => app.fetch(req)
export const POST = (req: Request) => app.fetch(req)
