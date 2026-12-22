// The backend: one small web server around chat.ts. Node runs this file as it is, there is nothing to build.
import { createServer } from 'node:http'
import { answer, lanes } from './chat.ts'

const { PORT = '8080', ORIGINS = '' } = process.env, allowed = ORIGINS.split(',').filter(Boolean)
/** Nobody needs more than this to talk, and nobody may use up the free plans for everybody else. */
const EACH = 20, TOGETHER = 90, seen = new Map<string, number>()
setInterval(() => seen.clear(), 60_000).unref()
const more = (who: string, most: number) => { const n = (seen.get(who) ?? 0) + 1; seen.set(who, n); return n <= most }

const server = createServer(async (req, res) => {
  const send = (status: number, body: unknown) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(JSON.stringify(body)) }
  try {
    const path = req.url?.split('?')[0], hops = String(req.headers['x-forwarded-for'] ?? '').split(',').map((h) => h.trim()), who = hops.at(-2) || hops.at(-1) || '' // the last hop is the website's own server
    if (req.method === 'GET' && (path === '/' || path === '/api/health')) { const now = Date.now(), all = lanes(process.env); return send(200, { ok: true, ready: all.filter((l) => l.rest <= now).length, of: all.length, you: who }) }
    if (path !== '/api/chat') return send(404, { error: 'not found' })
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json') || !allowed.includes(req.headers.origin ?? '')) return send(403, { error: 'bad request' })
    if (!more(who, EACH) || !more('everybody', TOGETHER)) return send(429, { error: 'all busy' })
    let text = ''; for await (const part of req) { text += part; if (text.length > 12000) return send(413, { error: 'bad request' }) }
    let body: unknown = null; try { body = JSON.parse(text) } catch { /* answered as a bad request */ }
    const start = Date.now(), r = await answer(body, process.env); console.log(`chat: ${r.status} in ${Date.now() - start} ms`); send(r.status, r.body)
  } catch (e) { console.error('chat: failed', (e as Error).name); if (!res.headersSent) send(500, { error: 'failed' }); else res.end() }
})
server.listen(Number(PORT), () => console.log(`listening on ${PORT}`))
process.on('SIGTERM', () => server.close(() => process.exit(0)))
