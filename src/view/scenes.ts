// Full-screen scenes that are not rooms: the parcel belt, the police board, the city map and the train window.
import { DISTRICTS, SPECIES, STOPS, place, type DistrictId } from '../data/places.ts'
import type { FacetData, FacetId } from '../rules/lies.ts'
import type { Meeting } from '../rules/city.ts'
import { C, type G, clipped, glow, limb, linear, oval, poly, radial, rect, sparkle, view, fill } from '../art/draw.ts'
import { person, traveller, type Look } from '../art/people.ts'
import { SKYLINE_W, THEMES, label, skyline } from '../art/street.ts'
import { sheet } from './inside.ts'

// ---------- the parcel belt ----------
const BINS = [{ key: 'A', colour: C.coral, dark: '#c21a52' }, { key: 'S', colour: C.sun, dark: '#f0960f' }, { key: 'D', colour: C.cyan, dark: '#12a9d6' }]
export type Belt = { t: number; next: number; items: { kind: number; x: number; bin: number; fly: number; ok: boolean }[]; right: number; total: number; streak: number; flash: number }
export const SHIFT = 28
export const newBelt = (): Belt => ({ t: 0, next: 0.5, items: [], right: 0, total: 0, streak: 0, flash: 0 })
/** Returns 'right', 'wrong' or null for a key press. */
export function sort(b: Belt, bin: number) { const it = b.items.filter((i) => i.fly === 0 && i.x > 470 && i.x < 850).sort((p, q) => q.x - p.x)[0]; if (!it) return null; it.fly = 0.001; it.bin = bin; it.ok = it.kind === bin; b.streak = it.ok ? b.streak + 1 : 0; if (it.ok) { b.right++; b.flash = 1 } return it.ok ? 'right' : 'wrong' }
export function moveBelt(b: Belt, dt: number, random: () => number) {
  b.t += dt; b.next -= dt; b.flash = Math.max(0, b.flash - dt * 4); const speed = 230 + b.t * 9
  if (b.next <= 0 && b.t < SHIFT - 3) { b.items.push({ kind: Math.floor(random() * 3), x: view.left - 60, bin: -1, fly: 0, ok: false }); b.total++; b.next = Math.max(0.55, 1.25 - b.t * 0.024) }
  for (const i of b.items) if (i.fly > 0) i.fly += dt * 2.4; else i.x += speed * dt; if (b.items.some((i) => i.fly === 0 && i.x > 900)) b.streak = 0; b.items = b.items.filter((i) => i.fly < 1 && i.x < view.right + 60); return b.t >= SHIFT
}
export function belt(g: G, b: Belt, job: string) {
  const { left, right, top } = view, across = right - left; fill(g, radial(g, 640, 200, 900, '#4a5cf0', '#2a2aa8', '#120640')); for (let k = Math.floor((left - 190) / 214); 40 + k * 214 < right; k++) { rect(g, 40 + k * 214, 60, 150, 92, '#1d1a78', 10); rect(g, 48 + k * 214, 68, 134, 76, '#2f3cc0', 6); poly(g, [60 + k * 214, 144, 100 + k * 214, 68, 124 + k * 214, 68, 84 + k * 214, 144], 'rgba(255,255,255,.1)') }
  for (let x = 640 - 320 * Math.floor((640 - left) / 320); x < right; x += 320) { limb(g, [x, top, x, 172], 4, C.night); poly(g, [x - 44, 200, x + 44, 200, x + 20, 170, x - 20, 170], C.sun); oval(g, x, 201, 42, 7, '#fffbe0'); glow(g, x, 210, 200, '255,226,150', 0.34) }
  g.save(); g.translate(1130, 440); g.scale(1.7, 1.7); person(g, { species: 'owl', coat: 0, outfit: 'apron', prop: 'clipboard', time: b.t, face: -1, mood: b.streak > 4 ? 'happy' : 'calm' }); g.restore(); rect(g, left, 438, across, 400, '#1a1470')
  rect(g, left, 330, across, 34, '#120640'); for (let x = Math.floor(left / 60) * 60 - 60 + ((b.t * 230) % 60); x < right + 20; x += 60) rect(g, x, 334, 34, 9, '#4a3ad0', 4); rect(g, left, 358, across, 14, '#6a55f0'); for (let x = 30 + Math.floor(left / 74) * 74; x < right + 20; x += 74) { oval(g, x, 388, 15, 15, '#0d0330'); oval(g, x, 388, 7, 7, '#6a55f0') } rect(g, 470, 322, 380, 8, `rgba(255,255,255,${0.35 + b.flash * 0.6})`, 4)
  BINS.forEach((bin, i) => { const x = 400 + i * 240; poly(g, [x - 86, 462, x + 86, 462, x + 68, 604, x - 68, 604], bin.colour); poly(g, [x + 30, 462, x + 86, 462, x + 68, 604, x + 26, 604], bin.dark); rect(g, x - 94, 452, 188, 18, C.white, 8); mark(g, i, x, 520, 25, C.white); rect(g, x - 20, 562, 40, 36, C.white, 10); label(g, bin.key, x, 580, 21, C.night) })
  for (const it of b.items) { let x = it.x, y = 292, turn = 0, k = 1; if (it.fly > 0) { const f = Math.min(1, it.fly), bx = 400 + it.bin * 240; x += (bx - x) * f; y += (470 - y) * f - Math.sin(f * Math.PI) * 120; turn = f * 5; k = 1 - f * 0.4 } g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); rect(g, -40, -36, 80, 74, '#d99a5a', 5); rect(g, 14, -36, 26, 74, '#b8743a', [0, 5, 5, 0]); rect(g, -40, -8, 80, 11, 'rgba(255,255,255,.3)'); oval(g, -4, 2, 25, 25, C.white); mark(g, it.kind, -4, 2, 16, BINS[it.kind].colour); g.restore(); if (it.fly > 0.55) { const bx = 400 + it.bin * 240; if (it.ok) { sparkle(g, bx - 50, 430, 14 * (1 - it.fly) * 3, C.sun); sparkle(g, bx + 46, 416, 11 * (1 - it.fly) * 3, C.white) } else { limb(g, [bx - 14, 416, bx + 14, 440], 7, C.coral); limb(g, [bx + 14, 416, bx - 14, 440], 7, C.coral) } } }
  rect(g, 400, 22, 480, 46, C.night, 14); label(g, job, 424, 46, 17, C.white, 'left'); rect(g, 640, 39, 216, 12, '#2f1799', 6); rect(g, 640, 39, 216 * Math.max(0, 1 - b.t / SHIFT), 12, C.sun, 6); if (b.streak > 2) label(g, `${b.streak} in a row!`, 640, 102, 23, C.sun)
}
function mark(g: G, kind: number, x: number, y: number, r: number, c: string) { if (kind === 0) oval(g, x, y, r, r, c); else if (kind === 1) poly(g, [x, y - r * 1.1, x + r * 1.1, y + r * 0.85, x - r * 1.1, y + r * 0.85], c); else rect(g, x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, c, 4) }

// ---------- the police board ----------
export type Pinned = { facet: FacetId; data: FacetData[FacetId]; on: boolean }
const SLOT = [[60, 112], [452, 82], [844, 112], [236, 366], [664, 366]]
export const boardSlot = (i: number) => ({ x: SLOT[i][0], y: SLOT[i][1], w: 640 * 0.5625, h: 400 * 0.5625 })
export function board(g: G, at: string, cards: Pinned[], hot: number, time: number, stamp: number) {
  const x0 = view.left + 16, y0 = view.top + 14, w = view.right - view.left - 32, h = 614 - y0; fill(g, '#5a2a18'); rect(g, x0, y0, w, h, '#c98a4e', 10); for (let i = 0; i < w / 2.4; i++) oval(g, x0 + 4 + ((i * 197) % (w - 8)), y0 + 4 + ((i * 131) % (h - 8)), 1.6, 1.2, i % 2 ? '#b8743a' : '#dca468')
  g.fillStyle = radial(g, 640, 260, 760, 'rgba(255,226,150,.30)', 'rgba(255,190,90,.05)', 'rgba(40,10,30,.62)'); g.fillRect(x0, y0, w, h)
  rect(g, 380, 26, 520, 44, C.white, 4); rect(g, 380, 26, 520, 8, C.coral); label(g, `Case: ${place(at).name}`, 640, 53, 20, C.night)
  cards.forEach((c, i) => { const s = boardSlot(i); g.save(); g.translate(s.x + s.w / 2, s.y); g.rotate(Math.sin(i * 2.4) * 0.035 + (hot === i ? Math.sin(time * 9) * 0.008 : 0)); g.translate(-s.w / 2, 0); g.scale(0.5625, 0.5625); if (hot === i) rect(g, -10, -10, 660, 420, C.white, 20); sheet(g, c.facet, c.data, at, (cards.find((k) => k.facet === 'certificate')?.data as FacetData['certificate'] | undefined)?.number); if (!c.on) rect(g, 0, 0, 640, 400, 'rgba(60,24,20,.6)', 14); g.restore() })
  const pins = cards.flatMap((c, i) => (c.on ? [boardSlot(i)] : [])).map((s) => [s.x + s.w / 2, s.y + 10]); g.strokeStyle = '#e0203c'; g.lineWidth = 3.4; for (let i = 1; i < pins.length; i++) { const [a, b] = pins[i - 1], [c, e] = pins[i]; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + Math.sin(time * 1.3 + i) * 5, (b + e) / 2 + 46, c, e); g.stroke() }
  for (const [x, y] of pins) { oval(g, x + 4, y + 7, 9, 5, 'rgba(0,0,0,.3)'); oval(g, x, y, 11, 11, C.coral); oval(g, x - 3, y - 3, 4, 4, '#ffb0bc') }
  if (stamp > 0) { const k = 1 + (1 - Math.min(1, stamp * 5)) * 1.6; g.save(); g.translate(640, 320); g.rotate(-0.16); g.scale(k, k); g.globalAlpha = Math.min(1, stamp * 6); g.strokeStyle = '#d3214a'; g.lineWidth = 12; g.beginPath(); g.roundRect(-230, -62, 460, 124, 18); g.stroke(); label(g, 'REPORT FILED', 0, 4, 52, '#d3214a'); g.restore() }
}

// ---------- the city map ----------
const SPOT: Record<DistrictId, [number, number]> = { arrival: [172, 408], work: [384, 446], market: [612, 462], social: [806, 456], road: [958, 430], departure: [1108, 384], homes: [316, 214], bank: [530, 180], civic: [748, 186], news: [968, 214], pier: [500, 530] }
export const mapHit = (x: number, y: number) => DISTRICTS.find((d) => STOPS[d.id] !== undefined && Math.hypot(SPOT[d.id][0] - x, (SPOT[d.id][1] - 20 - y) * 1.2) < 84)?.id ?? null
export function nextOnMap(from: DistrictId, dx: number, dy: number): DistrictId { const [x, y] = SPOT[from]; let best = from, score = Infinity; for (const d of DISTRICTS) { if (STOPS[d.id] === undefined) continue; const [a, b] = SPOT[d.id], u = a - x, v = b - y, along = u * dx + v * dy, side = Math.abs(u * dy) + Math.abs(v * dx); if (along > 20 && along + side * 1.4 < score) { score = along + side * 1.4; best = d.id } } return best }
export function cityMap(g: G, here: DistrictId, chosen: DistrictId, time: number, fare: (id: DistrictId) => string) {
  fill(g, linear(g, 0, 0, 0, 640, '#1a2f9c', '#2468d0', '#20a4d8')); const across = view.right - view.left + 60; for (let i = 0; i < across / 30; i++) { const x = view.left - 30 + ((i * 173 + time * 6) % across), y = view.top + 20 + ((i * 97) % (600 - view.top)); limb(g, [x, y, x + 13, y - 5, x + 26, y], 2.6, 'rgba(255,255,255,.2)') }
  const isle = (dy: number, k: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(66, 380 + dy); g.bezierCurveTo(60, 190 - k + dy, 250, 92 - k + dy, 480, 98 - k + dy); g.bezierCurveTo(720, 72 - k + dy, 1010, 92 - k + dy, 1130, 214 - k + dy); g.bezierCurveTo(1270, 330 + dy, 1230, 500 + k + dy, 1000, 512 + k + dy); g.bezierCurveTo(800, 560 + k + dy, 420, 550 + k + dy, 240, 508 + k + dy); g.bezierCurveTo(120, 490 + k + dy, 60, 450 + dy, 66, 380 + dy); g.fill() }
  isle(10, 26, 'rgba(160,240,255,.28)'); isle(20, 6, '#c47a3a'); isle(0, 8, '#ffe0a0'); isle(-4, -6, '#2fb47a'); isle(-14, -30, '#46cc8a')
  const lines: DistrictId[][] = [['arrival', 'work', 'market', 'social'], ['social', 'road', 'departure'], ['homes', 'bank', 'civic', 'news'], ['arrival', 'homes'], ['market', 'bank'], ['market', 'civic'], ['news', 'departure'], ['market', 'pier']]
  for (const [i, l] of lines.entries()) for (let k = 1; k < l.length; k++) { const [a, b] = SPOT[l[k - 1]], [c, d] = SPOT[l[k]]; if (l[k] === 'pier') { g.setLineDash([8, 14]); limb(g, [a, b, c, d], 5, C.white); g.setLineDash([]) } else { limb(g, [a, b, c, d], 15, '#1d6e5a'); limb(g, [a, b, c, d], 8, l[0] === 'arrival' && l[1] === 'work' ? C.cyan : l[1] === 'bank' && l[0] === 'homes' ? C.sun : l[1] === 'road' ? '#e8a45c' : C.white) } const f = (time * 0.22 + k * 0.3 + i * 0.17) % 1, x = a + (c - a) * f, y = b + (d - b) * f; rect(g, x - 13, y - 9, 26, 16, C.coral, 6); rect(g, x - 8, y - 6, 16, 6, '#ffe9a8', 2) }
  for (const d of [...DISTRICTS].sort((a, b) => SPOT[a.id][1] - SPOT[b.id][1])) {
    const [x, y] = SPOT[d.id], t = THEMES[d.id], sel = d.id === chosen, lift = sel ? 8 + Math.sin(time * 5) * 3 : 0; if (sel) { oval(g, x, y + 4, 84, 32, 'rgba(255,255,255,.45)'); glow(g, x, y - 20, 130, '255,240,190', 0.35) } oval(g, x, y + 5, 70, 25, 'rgba(13,3,48,.28)'); oval(g, x, y - lift * 0.2, 66, 23, t.pave[1]); oval(g, x, y - 4 - lift * 0.2, 66, 23, t.pave[0])
    for (const [k, [dx, w, h]] of ([[-42, 26, 42], [-14, 30, 70], [18, 26, 50], [42, 18, 34]] as const).entries()) { const [a, b, c] = t.walls[k % t.walls.length], bx = x + dx - w / 2, by = y - h - lift + (k === 1 ? -3 : 3); rect(g, bx, by, w, h, a, [k === 1 ? 14 : 3, k === 1 ? 14 : 3, 0, 0]); rect(g, bx + w * 0.62, by, w * 0.38, h, b, [0, k === 1 ? 14 : 3, 0, 0]); for (let wy = by + 12; wy < y - lift - 8; wy += 11) for (const wx of [5, 13]) rect(g, bx + wx, wy, 4, 5, (wx + wy) % 3 ? '#ffe9a8' : c, 1) }
    if (d.id === 'pier') { g.strokeStyle = C.white; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 68 - lift, 30, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const a = k * 0.785 + time * 0.4; limb(g, [x, y - 68 - lift, x + Math.cos(a) * 30, y - 68 - lift + Math.sin(a) * 30], 2, C.white); oval(g, x + Math.cos(a) * 30, y - 68 - lift + Math.sin(a) * 30, 5, 5, [C.coral, C.sun, C.cyan, C.pink][k % 4]) } }
    g.font = '850 15px "Montserrat Variable"'; const w = g.measureText(d.name).width + 26; rect(g, x - w / 2, y + 18, w, 28, sel ? C.sun : C.night, 10); label(g, d.name, x, y + 33, 15, sel ? '#3a1300' : C.white); const cost = fare(d.id); if (cost) { const dear = cost.length > 4; g.font = '850 13px "Montserrat Variable"'; const f = g.measureText(cost).width + 18; rect(g, x - f / 2, y + 48, f, 21, dear ? C.coral : '#0f8048', 8); label(g, cost, x, y + 59.5, 13, C.white) } if (d.id === here) { const by = y - 108 - lift + Math.sin(time * 4) * 4; poly(g, [x - 13, by, x + 13, by, x, by + 19], C.coral); oval(g, x, by - 9, 17, 17, C.coral); oval(g, x, by - 9, 7, 7, C.white) }
  }
}

// ---------- the train window ----------
let backdrop: HTMLCanvasElement[] | undefined
/** The inside of the carriage, with a hole where the glass is. */
function carriage(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle = '#2a1191'; g.beginPath(); g.rect(view.left, view.top, view.right - view.left, 720 / view.k); g.roundRect(x, y, w, h, 60); g.fill('evenodd'); g.strokeStyle = '#8a68ff'; g.lineWidth = 14; g.beginPath(); g.roundRect(x, y, w, h, 60); g.stroke(); g.strokeStyle = '#4a28cc'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 12, y + 12, w - 24, h - 24, 50); g.stroke()
}
/** Trackside poles rush past much faster than the city behind them. About one a second, so they never flicker. */
const poles = (g: G, along: number, colour: string) => { for (const k of [0, 1]) { const x = view.right + 220 - ((along * 2.1 + k * 1900) % 3800); rect(g, x - 26, view.top, 80, 720 - view.top, 'rgba(13,3,48,.16)'); rect(g, x, view.top, 26, 720 - view.top, colour) } }

/** The title: the city seen from your seat. `along` is the distance travelled, `span` the length of the city, and a tunnel hides the jump back to its start. */
export function titleWindow(g: G, time: number, along: number, span: number, moving: boolean) {
  const { left: L, right: E } = view, across = E - L, gap = 500 + Math.max(0, -L); rect(g, L, 0, across, 420, linear(g, 0, 0, 0, 420, 'rgba(13,3,48,.5)', 'rgba(13,3,48,0)'))
  if (moving) {
    poles(g, along, '#160540'); const since = along % span, left = span - since, out = since < 1280 + gap - L, from = out ? L : Math.max(L, left - gap), to = out ? Math.min(E, 1280 + gap - since) : E
    if ((out && along > span) || left < E + gap) { rect(g, from, 0, to - from, 720, '#0a0226'); clipped(g, () => g.rect(from, 0, to - from, 720), () => { for (let k = 0; k < 3; k++) { const x = E + 120 - ((along + k * 900) % 2700); rect(g, x, 236, 150, 9, 'rgba(255,190,110,.5)', 5); glow(g, x + 75, 240, 130, '255,170,90', 0.22) } }); for (const x of [from, to]) if (x > L && x < E) rect(g, x - 17, 0, 34, 720, '#4a3a9c') }
  }
  poly(g, [250, 40, 470, 40, 270, 570, 50, 570], 'rgba(255,255,255,.06)'); poly(g, [520, 40, 570, 40, 370, 570, 320, 570], 'rgba(255,255,255,.04)')
  carriage(g, L + 56, 38, across - 112, 526); rect(g, L, 594, across, 12, '#8a68ff'); rect(g, L, 606, across, 114, '#1d0a72'); g.save(); g.translate(L, 0) // the seat stays at the left edge
  rect(g, 34, 540, 236, 190, C.coral, [44, 44, 0, 0]); rect(g, 186, 540, 84, 190, '#c21a52', [0, 44, 0, 0]); g.save(); g.translate(158, 700); g.scale(1.75, 1.75); traveller(g, { face: 1, stride: 0, moving: false, time }); g.restore(); g.restore()
}
export function trainWindow(g: G, time: number, shown: Meeting[], looks: Look[], age: number, moving: boolean) {
  backdrop ??= (['day', 'light'] as const).map((pass) => { const c = document.createElement('canvas'); c.width = SKYLINE_W; c.height = 720; skyline(c.getContext('2d')!, 1, pass); return c })
  const { left, right, top } = view, across = right - left; fill(g, linear(g, 0, 0, 0, 560, '#0b0540', '#3a1c98', '#c43fb0', '#ff9a5a')); glow(g, 940, 210, 220, '255,214,120', 0.5); oval(g, 940, 210, 58, 58, C.sun); oval(g, 932, 203, 50, 50, '#ffe28a'); const off = (time * (moving ? 460 : 70)) % SKYLINE_W; g.save(); g.translate(left, 0); g.filter = 'brightness(.62) saturate(1.3)'; for (const k of [0, 1, 2]) g.drawImage(backdrop[0], k * SKYLINE_W - off, 0); g.filter = 'none'; for (const k of [0, 1, 2]) g.drawImage(backdrop[1], k * SKYLINE_W - off, 0); g.restore(); if (moving) poles(g, time * 900, 'rgba(13,3,48,.75)')
  // carriage around the glass
  carriage(g, left + 90, 66 + top, across - 180, 400 - top); poly(g, [240, 74, 430, 74, 280, 460, 90, 460], 'rgba(255,255,255,.07)'); rect(g, left, 500, across, 12, '#8a68ff'); rect(g, left, 512, across, 400, '#1d0a72'); rect(g, 40, 470, 250, 220, C.coral, [44, 44, 0, 0]); rect(g, 200, 470, 90, 220, '#c21a52', [0, 44, 0, 0]); g.save(); g.translate(170, 604); g.scale(1.9, 1.9); traveller(g, { face: 1, stride: 0, moving: false, time }); g.restore()
  const n = shown.length, from = Math.max(0, n - 4); shown.slice(from).forEach((m, i) => { const at = from + i, fresh = at === n - 1 ? Math.min(1, age * 1.6) : 1, x = 420 + i * 226, turn = at === n - 1 ? Math.min(1, Math.max(0, age - 0.75) * 3.4) : 1; g.save(); g.globalAlpha = fresh; g.translate(x, 446 + (1 - fresh) * 60); g.save(); g.scale(1.62, 1.62); person(g, { ...looks[at], time, mood: turn < 0.5 ? 'calm' : m.honest ? (m.right ? 'happy' : 'sad') : m.right ? 'afraid' : 'pushy', face: -1 }); g.restore(); label(g, m.who, 0, -232, m.who.length > 16 ? 15 : 20, C.white); const flip = Math.abs(Math.cos(turn * Math.PI)); g.scale(1, Math.max(0.05, flip)); const truth = turn > 0.5; rect(g, -80, 20, 160, 46, truth ? (m.honest ? C.green : C.coral) : C.night, 12); label(g, truth ? (m.honest ? 'HONEST' : 'LIAR') : '?', 0, 44, 22, C.white); g.restore() }); clipped(g, () => g.rect(0, 0, 0, 0), () => {})
}
export const lookFor = (seed: number): Look => ({ species: SPECIES[seed % 12], coat: (seed >> 4) % 8, outfit: (['suit', 'hoodie', 'dress', 'coat'] as const)[(seed >> 7) % 4], time: 0 })
