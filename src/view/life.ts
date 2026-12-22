// People in the street: what they are doing, and the two numbers above every head.
import { topicFor, type Topic } from '../data/talks.ts'
import type { Mood } from '../data/places.ts'
import type { Person } from '../rules/city.ts'
import { C, type G, glow, limb, oval, poly, rect, sparkle } from '../art/draw.ts'
import { officer } from '../art/officer.ts'
import { person, type Look } from '../art/people.ts'
import { label } from '../art/street.ts'

export const bulb = (g: G, x: number, y: number, k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); oval(g, 0, -1.6, 4.6, 4.6, '#7df0ff'); rect(g, -2.2, 2.2, 4.4, 3.6, '#b9f7ff', 1); rect(g, -2.2, 4, 4.4, 1, '#1a7a9c'); g.restore() }
export const star = (g: G, x: number, y: number, r = 5.6) => { g.fillStyle = C.sun; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) } g.closePath(); g.fill() }
const shade = (v: number) => (v >= 65 ? '#8df5b8' : v >= 42 ? '#ffe08a' : '#ff9aac')
/** Awareness (bulb) and reputation (star). `y` is the bottom of the pill. */
export function scores(g: G, x: number, y: number, awareness: number, reputation: number, name = '', extra = '') {
  const w = awareness >= 99.5 ? 74 : 64, o = (w - 64) / 2; g.save(); g.lineWidth = 1; g.textBaseline = 'middle'; rect(g, x - w / 2, y - 19, w, 19, 'rgba(13,3,48,.88)', 9.5); bulb(g, x - 23.5 - o, y - 9.6, 0.92); label(g, String(Math.round(awareness)), x - 9.5 - o * 0.3, y - 8.8, 11.5, shade(awareness)); star(g, x + 8 + o, y - 9.6); label(g, String(Math.round(reputation)), x + 21.5 + o, y - 8.8, 11.5, shade(reputation))
  if (name) { g.font = '800 13px "Montserrat Variable"'; const n = g.measureText(name).width + 20; rect(g, x - n / 2, y - 44, n, 22, C.night, 8); label(g, name, x, y - 32.5, 13, C.white, 'center', 800) } if (extra) { g.font = '750 11px "Montserrat Variable"'; const n = g.measureText(extra).width + 16; rect(g, x - n / 2, y - 67, n, 19, C.coral, 7); label(g, extra, x, y - 57, 11, C.white, 'center', 750) } g.restore()
}
type Tag = { x: number; y: number; a: number; r: number; name?: string; extra?: string }
/** Many heads close together: a pill that would cover another one moves up. The first in the list keeps its place. */
export function allScores(g: G, tags: Tag[]) {
  const placed: { x: number; top: number; bottom: number; half: number }[] = []
  for (const t of tags) { const tall = t.extra ? 67 : t.name ? 44 : 19, half = t.name ? 46 : 33; let y = t.y; for (let k = 0; k < 6; k++) { const hit = placed.find((p) => Math.abs(p.x - t.x) < p.half + half && y > p.top && y - tall < p.bottom); if (!hit) break; y = hit.top - 2 } placed.push({ x: t.x, top: y - tall, bottom: y, half }); scores(g, t.x, y, t.a, t.r, t.name, t.extra) }
}
/** How high the pill sits above the feet, so that it clears the ears. */
export const topOf = (s: Look['species'] | 'traveller' | 'hound') => (s === 'rabbit' ? 162 : s === 'traveller' ? 138 : s === 'hound' ? 142 : s === 'fox' ? 140 : 132)

export const lookOf = (p: Person, time: number): Look => ({ species: p.species, coat: p.coat, outfit: p.plea ? 'rags' : p.doing === 'commute' ? (p.coat % 2 ? 'suit' : 'coat') : (['coat', 'suit', 'dress', 'hoodie', 'apron'] as const)[p.name.charCodeAt(1) % 5], prop: p.plea || p.doing === 'fight' || p.doing === 'laugh' || p.doing === 'busk' ? undefined : p.doing === 'commute' ? (['case', 'phone', 'cup'] as const)[p.coat % 3] : ([undefined, 'bag', 'phone', 'cup', undefined, 'case'] as const)[p.name.charCodeAt(0) % 6], time })

/** The group somebody belongs to, and what it talks about. */
export const groupOf = (all: Person[], p: Person) => (p.group && ['chat', 'laugh', 'fight', 'busk'].includes(p.doing) ? all.filter((q) => q.group === p.group && !q.gone && ['chat', 'laugh', 'fight', 'busk'].includes(q.doing)) : [])
export const topicOf = (group: Person[]): Topic => topicFor((['busk', 'fight', 'laugh'] as const).find((k) => group.some((q) => q.doing === k)) ?? 'chat', group[0].group)
/** The face of somebody in the street. It follows their day, not their honesty. */
export function moodOf(all: Person[], p: Person, time: number): Mood {
  if (p.plea && !p.plea.done) return p.plea.mood; const group = groupOf(all, p), hash = [...p.name].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) >>> 0
  if (group.length > 1) { const topic = topicOf(group), mine = topic.lines.filter((l) => l[0] === group.indexOf(p)); return mine.length ? mine[Math.floor(time / 6 + hash) % mine.length][1] : 'calm' }
  if (Object.keys(p.labels).length) return hash % 2 ? 'sad' : 'nervous'; if (p.doing === 'commute') return (['tired', 'stern', 'nervous', 'calm'] as const)[hash % 4]; return (['calm', 'glad', 'tired', 'calm', 'stern', 'sad', 'glad', 'nervous'] as const)[hash % 8]
}

const bubble = (g: G, x: number, y: number, side: number, draw: (x: number, y: number) => void) => { rect(g, x - 19, y - 15, 38, 28, C.white, 12); poly(g, [x - side * 4, y + 10, x - side * 15, y + 21, x - side * 13, y + 7], C.white); draw(x, y - 1) }
const TOPICS: ((g: G, x: number, y: number) => void)[] = [
  (g, x, y) => { for (const k of [-8, 0, 8]) oval(g, x + k, y, 2.8, 2.8, C.night) }, (g, x, y) => label(g, '₹', x, y + 1, 17, '#0f8048'), (g, x, y) => { oval(g, x - 3.6, y - 2, 4.6, 4.6, C.coral); oval(g, x + 3.6, y - 2, 4.6, 4.6, C.coral); poly(g, [x - 8, y, x + 8, y, x, y + 9], C.coral) }, (g, x, y) => label(g, '?!', x, y + 1, 15, C.magenta), (g, x, y) => { rect(g, x - 8, y - 5, 12, 11, '#c4703a', [2, 2, 5, 5]); limb(g, [x + 4, y - 3, x + 9, y, x + 4, y + 3], 2, '#c4703a') }, (g, x, y) => { oval(g, x - 3, y + 4, 4, 3, C.night); limb(g, [x + 1, y + 4, x + 1, y - 8, x + 7, y - 5], 2, C.night) },
]
/** One person where they stand, with everything that belongs to what they are doing. */
export function passer(g: G, p: Person, x: number, y: number, o: { time: number; face: number; moving: boolean; mood?: Look['mood']; calm: boolean; talking?: boolean; k?: number }) {
  const t = o.time, k = o.k ?? 0.9, seed = p.home % 7
  if (p.doing === 'patrol') { g.save(); g.translate(x, y); g.scale(k, k); officer(g, { face: o.face, stride: t * (p.pace / 9) + p.home, moving: o.moving && !o.calm, time: t, act: o.moving ? 'walk' : 'look' }); g.restore(); return }
  const still = !o.moving, laugh = p.doing === 'laugh' && still, fight = p.doing === 'fight' && still, busk = p.doing === 'busk' && still, chat = p.doing === 'chat' && still, turn = chat && Math.floor(t / 2.6 + (p.face > 0 ? 0 : 1)) % 2 === 0
  const shake = o.calm ? 0 : laugh ? Math.abs(Math.sin(t * 9 + seed)) * 4 : fight ? Math.sin(t * 15 + seed) * 5 : 0, lunge = fight && !o.calm ? Math.max(0, Math.sin(t * 3.4 + (p.face > 0 ? 0 : 3))) * 13 * p.face : 0
  g.save(); g.translate(x + lunge, y - (laugh ? shake : 0)); g.scale(k, k); if (laugh) g.rotate(-0.06 * o.face)
  person(g, { ...lookOf(p, t), face: o.face, moving: o.moving && !o.calm, stride: t * (p.pace / 8.2) + p.home, mood: o.mood ?? 'calm', talking: o.talking ?? (turn || fight || busk) })
  if (busk) { const s = Math.sin(t * 10) * 3; g.scale(o.face, 1); g.rotate(-0.24); limb(g, [6, -40, 50, -58], 6, '#6a2c0c'); oval(g, 2, -36, 16, 13, '#e08a3a'); oval(g, -13, -31, 12, 10, '#e08a3a'); oval(g, 3, -36, 5.5, 5.5, '#5a2a10'); limb(g, [18, -48 + s, 6, -36 + s], 7, '#ff9a4a') } g.restore()
  if (busk) { oval(g, x + 52, y + 4, 21, 7, C.night); oval(g, x + 52, y + 2, 14, 4, '#2a1480'); for (const c of [-6, 1, 7]) oval(g, x + 52 + c, y + 1, 4, 2.6, C.sun); for (let i = 0; i < 3; i++) { const f = (t * 0.45 + i / 3) % 1; g.globalAlpha = 1 - f; TOPICS[5](g, x + 30 + Math.sin(f * 7 + i) * 15 + i * 8, y - 92 - f * 62); g.globalAlpha = 1 } }
  if (laugh && seed < 3.5) { const f = (t * 0.6 + seed) % 1; g.globalAlpha = 1 - f * f; label(g, 'HA HA!', x + o.face * 14, y - 158 - f * 22, 15 + f * 3, C.sun); g.globalAlpha = 1 }
  if (chat && turn) bubble(g, x + p.face * 22, y - 156, p.face, (a, b) => TOPICS[Math.floor(t / 2.6 + seed) % 5](g, a, b))
  if (fight && p.face > 0) { const m = x + 41; for (let i = 0; i < 5; i++) { const f = (t * 1.6 + i / 5) % 1; oval(g, m + Math.cos(i * 2.4) * f * 34, y - 6 - f * 14, 9 * (1 - f) + 3, 7 * (1 - f) + 2, 'rgba(255,240,220,.5)') } const f = (t * 2.3) % 1; sparkle(g, m, y - 66 - Math.sin(t * 5) * 9, 15 * (1 - f) + 3, C.sun); sparkle(g, m + 13, y - 52, 9 * f + 2, C.coral); label(g, ['#!?', '!!', '@#!'][Math.floor(t * 0.9) % 3], m, y - 158, 19, '#ff7d92') }
}
/** The yellow dots of somebody who wants something. */
export function asking(g: G, x: number, y: number, time: number, colour: string = C.sun) { const b = y + Math.sin(time * 4 + x * 0.01) * 3; poly(g, [x - 7, b + 12, x + 7, b + 12, x, b + 23], colour); oval(g, x, b, 17, 16, colour); for (const k of [-7, 0, 7]) oval(g, x + k, b, 2.8, 2.8, C.night) }
export const halo = (g: G, x: number, y: number) => glow(g, x, y, 90, '255,230,150', 0.4)
