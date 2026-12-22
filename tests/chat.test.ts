import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { answer, clean, forget, prompt, read, type Ask } from '../server/chat.ts'
import { MOODS } from '../src/data/places.ts'
import { TOPICS, TURNS } from '../src/data/talks.ts'

const ask = (more: Partial<Ask> = {}): Ask => ({ place: 'Work Street', about: 'The rent', people: [{ name: 'Asha', species: 'fox', mood: 'sad', honest: true, rumour: 'r' }, { name: 'Ravi', species: 'owl', mood: 'calm', honest: false, rumour: 'q' }], lines: [{ who: 0, text: 'Hello' }, { who: -1, text: 'What happened?' }], turn: 1, ...more })
const says = (content: string, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status })
beforeEach(() => { forget(); console.warn = () => {} })

test('without a key nothing is called, and the page is told so', async () => { const r = await answer(ask(), {}, () => { throw new Error('called') }); assert.deepEqual(r, { status: 200, body: { error: 'no key' } }) })
test('one request per answer, the key only in the header, and the next service takes over when one is used up', async () => {
  const seen: { url: string; model: string; auth: string; body: string }[] = [], fake = (async (url: string, o: RequestInit) => { const body = String(o.body), model = JSON.parse(body).model; seen.push({ url, model, auth: (o.headers as Record<string, string>).authorization, body }); return model.startsWith('openai/') ? says('', 429) : says('{"lines":[{"who":1,"mood":"angry","text":"No."}]}') }) as typeof fetch
  const env = { GROQ_API_KEY: 'gk', MISTRAL_API_KEY: 'mk' }, r = await answer(ask(), env, fake); assert.deepEqual(r.body, { lines: [{ who: 1, mood: 'angry', text: 'No.' }] }); assert.equal(seen.length, 3); assert.equal(seen[2].auth, 'Bearer mk'); assert.ok(seen.every((s) => !s.body.includes('gk') && !s.body.includes('mk')))
  await answer(ask(), env, fake); assert.equal(seen.length, 4, 'a service that is used up is left alone for a while')
})
test('broken scenes are refused, long ones are cut, and there is no eleventh reply', () => {
  for (const bad of [null, 5, {}, ask({ people: [] }), ask({ turn: TURNS + 1 }), ask({ turn: 0 }), ask({ lines: [] }), ask({ lines: [{ who: 0, text: 'x' }] })]) assert.equal(clean(bad), null)
  const long = clean(ask({ lines: [{ who: -1, text: 'x'.repeat(5000) }] }))!; assert.equal(long.lines[0].text.length, 200); assert.match(prompt(clean(ask({ turn: TURNS }))!), /say goodbye/); assert.doesNotMatch(prompt(clean(ask())!), /say goodbye/)
})
test('whatever the model writes, only short clean lines by people of the group arrive', () => {
  assert.deepEqual(read('no json', 2), []); assert.deepEqual(read('{"lines":"x"}', 2), []); const out = read('```json\n{"lines":[{"who":7,"text":"a"},{"who":0,"mood":"evil","text":"See https://x.y/z now"},{"who":0,"text":"twice"},{"who":1,"mood":"sad","text":"' + 'b'.repeat(900) + '"}]}\n```', 2)
  assert.deepEqual(out[0], { who: 0, mood: 'calm', text: 'See now' }); assert.equal(out.length, 2); assert.equal(out[1].text.length, 220)
})
test('every topic has people with different faces, and fits into one conversation', () => { for (const t of TOPICS) { assert.ok(t.lines.length <= TURNS && new Set(t.lines.map((l) => l[1])).size >= 3, t.title); assert.ok(t.lines.every((l) => (MOODS as readonly string[]).includes(l[1]) && l[2].length < 110)) } for (const k of ['chat', 'laugh', 'fight', 'busk']) assert.ok(TOPICS.some((t) => t.kind === k)) })
