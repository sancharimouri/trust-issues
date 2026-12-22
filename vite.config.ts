import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { answer } from './server/chat.ts'

/** POST /api/chat for the development and preview servers. Keys come from `.env.local` and stay here: only names that start with VITE_ ever reach the page. */
function chat(): Plugin {
  const use = (mode: string, dir: string) => async (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, body: unknown) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)) }, site = req.headers['sec-fetch-site']
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json') || (site && site !== 'same-origin')) return send(403, { error: 'bad request' }) // other websites must not spend your credits
    let text = ''; for await (const part of req) { text += part; if (text.length > 12000) return send(413, { error: 'bad request' }) }
    let body: unknown = null; try { body = JSON.parse(text) } catch { /* answered as a bad request */ } const r = await answer(body, loadEnv(mode, dir, '')); send(r.status, r.body)
  }
  return { name: 'trust-chat', configureServer: (s) => { s.middlewares.use('/api/chat', use(s.config.mode, s.config.root)) }, configurePreviewServer: (s) => { s.middlewares.use('/api/chat', use(s.config.mode, s.config.root)) } }
}
export default defineConfig({ plugins: [chat()] })
