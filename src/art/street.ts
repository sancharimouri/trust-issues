// The city from the side. Each district is painted twice: once in daylight colours, once as pure light (windows, neon, lamps) that fades in at dusk.
import { DISTRICTS, DISTRICT_W, PLACES, STOPS, crossings, widthOf, type DistrictId } from '../data/places.ts'
import { roll } from '../rules/rng.ts'
import { C, type G, clipped, glow, limb, linear, oval, poly, rect, sparkle } from './draw.ts'

export const GROUND = 566, VIEW = { w: 1280, h: 720 }
let lights = false
/** Drawn only in the light pass. */
const shine = (draw: () => void) => { if (lights) draw() }
const solid = (draw: () => void) => { if (!lights) draw() }
/** Things that stand in front: painted by day, and cut out of the lit windows behind them at night. */
let cut: G
const front = (draw: () => void) => { if (!lights) return draw(); cut.save(); cut.globalCompositeOperation = 'destination-out'; draw(); cut.restore() }
export const label = (g: G, text: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = 'center', weight = 850) => { g.font = `${weight} ${size}px "Montserrat Variable"`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(text, x, y) }

type Wall = [light: string, dark: string, trim: string]
type Theme = { walls: Wall[]; accent: string; pave: [string, string, string]; glass: string }
export const THEMES: Record<DistrictId, Theme> = {
  arrival: { walls: [['#5b46e8', '#3b27b4', '#9a86ff'], ['#c4703a', '#8f4420', '#ffb27a'], ['#4a5cf0', '#2c39b8', '#8fa4ff']], accent: C.sun, pave: ['#6a55ea', '#3b27a8', C.sun], glass: '#2b2f9c' },
  work: { walls: [['#6440f5', '#3a1cc0', '#a68cff'], ['#2e6bff', '#1a3fc9', '#86b4ff'], ['#8a3cf0', '#5a1cb4', '#cf9aff'], ['#2a9cf0', '#1766c0', '#8fdcff']], accent: C.sun, pave: ['#5b48e4', '#2f1fa0', C.cyan], glass: '#243099' },
  market: { walls: [['#12a9a0', '#0a7080', '#7df0dc'], ['#ff8a3a', '#d9541a', '#ffd0a0'], ['#1f8fb0', '#0f5f88', '#8fe4f4']], accent: C.orange, pave: ['#14808c', '#0a4f68', C.orange], glass: '#0a4f68' },
  social: { walls: [['#c42fd0', '#841aa4', '#ff9af0'], ['#7a3cf0', '#4a1cb8', '#c4a0ff'], ['#ff5fa8', '#d0307e', '#ffc0dc']], accent: C.cyan, pave: ['#8a2cc0', '#521a90', C.cyan], glass: '#4a1488' },
  road: { walls: [['#e8a45c', '#b86a30', '#ffe0b0'], ['#5aa884', '#2f7460', '#c4f0d0'], ['#d8705a', '#a03c40', '#ffc4b0']], accent: C.sun, pave: ['#d09a5c', '#94602e', '#ffe0a0'], glass: '#5a2c4a' },
  departure: { walls: [['#6a4cf0', '#4326b8', '#a994ff'], ['#1fae7a', '#0f7a62', '#8af0c4']], accent: C.green, pave: ['#5a44dc', '#2f2098', C.green], glass: '#2b1c8c' },
  homes: { walls: [['#f0a04a', '#c46a24', '#ffd9a0'], ['#a8508a', '#743064', '#eaa0d0'], ['#7fb08a', '#4f8068', '#cdeccc']], accent: '#ffd9a0', pave: ['#8a5a9c', '#5a3474', '#ffd9a0'], glass: '#5a2c60' },
  bank: { walls: [['#17966a', '#0a6650', '#8af0c0'], ['#efe3c0', '#c4ae80', '#fff8e0'], ['#0f7f78', '#075660', '#7de4d8']], accent: C.sun, pave: ['#1a7a68', '#0c4f50', C.sun], glass: '#0a4f48' },
  civic: { walls: [['#e8ecff', '#b0b8ea', '#ffffff'], ['#3a5ce0', '#2238a4', '#9ab4ff'], ['#cfe4ff', '#94b4e4', '#ffffff']], accent: C.sky, pave: ['#4660c8', '#283c90', C.white], glass: '#24389c' },
  news: { walls: [['#c42a4c', '#861436', '#ff8fa4'], ['#3a2c7c', '#221858', '#8f7ee0'], ['#e8486a', '#a82448', '#ffb0c0']], accent: C.white, pave: ['#6a2468', '#3c1448', C.coral], glass: '#380f40' },
  pier: { walls: [['#ff7ab4', '#d8488c', '#ffd0e4'], ['#2ac4e0', '#1488b4', '#b0f4ff'], ['#ffe0a0', '#e8a860', '#fff4d8']], accent: C.cyan, pave: ['#b87a4a', '#80482a', C.cream], glass: '#1a5c94' },
}
const NEON: Record<string, string> = { dream: C.sun, hands: '#7df0ae', courier: C.coral, tasktap: C.cyan, ladder: '#ff9af0', welcome: C.cyan, luggage: C.sun, sweep: '#7df0ae', police: '#5a9cff', hospital: '#ff6a80', mercy: '#7df0ae', chai: C.sun, thirst: C.coral, bank: '#7df0ae', rail: C.sun, dhaba: C.sun, lastdrop: C.cyan }

/** One 1280-wide slice of a district. */
export function streetSlice(g: G, id: DistrictId, slice: number, pass: 'day' | 'light') {
  lights = pass === 'light'; cut = g; const left = slice * VIEW.w, on = (x: number, w: number) => x + w > left - 90 && x < left + VIEW.w + 90
  const wide = widthOf(id), cuts = crossings(id), clear = (x: number, by: number) => cuts.every((c) => Math.abs(c - x) > by), stop = STOPS[id] ?? -9e9
  g.save(); g.translate(-left, 0); pavement(g, id, left); const d = { s: id.charCodeAt(0) * 971 + id.length }, t = THEMES[id], doors = PLACES.filter((p) => p.district === id)
  if (id === 'road') highway(g, left)
  // background houses fill the gaps between places, but never a side street
  let x = id === 'arrival' ? 1220 : 30, n = 0; const blocks = [...doors.map((p) => [p.x - 215, p.x + 218]), ...cuts.map((c) => [c - 132, c + 132])]
  while (id !== 'road' && x < wide - 40) { const w = 150 + roll(d) * 110, h = 210 + roll(d) * 190, kind = Math.floor(roll(d) * 4), wall = t.walls[n++ % t.walls.length], seed = Math.floor(roll(d) * 1e6), hit = blocks.find(([a, b]) => x + w > a && x < b - 3); if (hit) { const gap = hit[0] - x; if (gap > 104 && on(x, gap)) house(g, x, gap - 4, h, wall, kind, t, seed); x = hit[1]; continue } if (on(x, w) && x + w < wide) house(g, x, Math.min(w, wide - x), h, wall, kind, t, seed); x += w + 6 + (roll(d) < 0.25 ? 70 : 0) }
  for (const c of cuts) if (on(c - 200, 400)) crossing(g, c, t, id === 'road')
  if (id === 'arrival' && on(-40, 1300)) station(g)
  doors.forEach((p, i) => { if (on(p.x - 230, 460)) shopfront(g, p.id, p.name, p.x, t.walls[i % t.walls.length], t, i) })
  for (let k = 0; k < wide / 640; k++) { const px = 320 + k * 640; if (id !== 'road' && on(px - 90, 180) && clear(px, 175) && !(id === 'arrival' && k < 2) && !doors.some((p) => Math.abs(p.x - px) < 235) && Math.abs(stop - px) > 130) lamp(g, px) }
  if (id === 'arrival') { if (on(3040, 360)) taxiStand(g, 3200); } if (id === 'work') { if (on(2130, 300)) jobBoard(g, 2250); }
  if (on(stop - 110, 220)) metro(g, stop, id === 'pier' ? 'FERRY' : DISTRICTS.find((q) => q.id === id)!.row === 'upper' ? 'TRAM' : 'METRO')
  for (let k = 0; k < 9; k++) { const px = 470 + k * 545 + roll(d) * 70, what = Math.floor(roll(d) * 5); if (id !== 'road' && on(px - 90, 180) && clear(px, 200) && !doors.some((p) => Math.abs(p.x - px) < 160) && Math.abs(stop - px) > 170 && !(id === 'arrival' && (px < 1300 || Math.abs(px - 3200) < 200))) furniture(g, px, what, t) }
  g.restore(); lights = false
}

function pavement(g: G, id: DistrictId, left: number) {
  const [light, dark, line] = THEMES[id].pave, wild = id === 'road'
  solid(() => {
    rect(g, left, GROUND, VIEW.w, 44, linear(g, 0, GROUND, 0, GROUND + 44, light, dark)); rect(g, left, GROUND, VIEW.w, 4, 'rgba(255,255,255,.35)')
    if (wild) for (let x = Math.floor(left / 90) * 90; x < left + VIEW.w + 90; x += 90) { const k = (x / 90) % 5; oval(g, x + 20, GROUND + 14 + k * 4, 7, 3, 'rgba(255,255,255,.18)'); limb(g, [x + 60, GROUND + 8, x + 56, GROUND - 6], 3, '#5a9c4a'); limb(g, [x + 62, GROUND + 8, x + 66, GROUND - 9], 3, '#7cc45a') }
    else for (let x = Math.floor(left / 64) * 64; x < left + VIEW.w; x += 64) { rect(g, x + 4, GROUND + 8, 56, 11, 'rgba(255,255,255,.12)', 4); rect(g, x - 28, GROUND + 23, 56, 11, 'rgba(255,255,255,.08)', 4) }
    rect(g, left, GROUND + 38, VIEW.w, 5, line); rect(g, left, GROUND + 43, VIEW.w, 6, 'rgba(13,3,48,.55)')
    // the road: two lanes, a dashed middle line, and small things worth looking at
    rect(g, left, GROUND + 47, VIEW.w, 110, linear(g, 0, GROUND + 47, 0, GROUND + 157, wild ? '#4a3a6e' : '#3b2c92', wild ? '#33264f' : '#251a68')); rect(g, left, GROUND + 52, VIEW.w, 2.5, 'rgba(255,255,255,.28)')
    for (let x = Math.floor(left / 96) * 96; x < left + VIEW.w; x += 96) rect(g, x + 12, GROUND + 86, 52, 4.5, wild ? '#ffd97a' : 'rgba(255,255,255,.75)', 2)
    for (let x = Math.floor(left / 730) * 730 + 210; x < left + VIEW.w; x += 730) { oval(g, x, GROUND + 102, 25, 6.5, 'rgba(13,3,48,.4)'); oval(g, x, GROUND + 101, 21, 5, 'rgba(255,255,255,.12)'); for (const k of [-10, 0, 10]) rect(g, x + k - 1.5, GROUND + 98, 3, 6, 'rgba(13,3,48,.4)', 1) } for (let x = Math.floor(left / 410) * 410 + 90; x < left + VIEW.w; x += 410) rect(g, x, GROUND + 49, 34, 5, 'rgba(13,3,48,.6)', 2)
  })
}
/** A side street running away from us, with a zebra crossing on the pavement line and another over the main road. */
function crossing(g: G, x: number, t: Theme, wild: boolean) {
  const far = 454
  solid(() => {
    if (!wild) for (const s of [-1, 1]) { const [a, b, c] = t.walls[s > 0 ? 1 : 0]; poly(g, [x + s * 134, GROUND - 292, x + s * 74, GROUND - 214, x + s * 74, GROUND - 60, x + s * 134, GROUND], b); poly(g, [x + s * 74, GROUND - 196, x + s * 44, GROUND - 160, x + s * 44, far - 6, x + s * 74, GROUND - 62], a); for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const wx = 122 - k * 26, top = GROUND - 262 + r * 52 + k * 20; poly(g, [x + s * wx, top, x + s * (wx - 14), top + 12, x + s * (wx - 14), top + 36 - r * 2, x + s * wx, top + 32 - r * 3], 'rgba(190,232,255,.55)') } limb(g, [x + s * 134, GROUND - 292, x + s * 74, GROUND - 214], 5, c) }
    poly(g, [x - 27, far, x + 27, far, x + 128, GROUND + 48, x - 128, GROUND + 48], linear(g, 0, far, 0, GROUND + 48, wild ? '#6a5684' : '#5a48b8', wild ? '#4a3a6e' : '#3b2c92')); for (const s of [-1, 1]) poly(g, [x + s * 27, far, x + s * 33, far, x + s * 146, GROUND + 42, x + s * 128, GROUND + 48], t.pave[0])
    for (let k = 0; k < 4; k++) { const a = k / 4, b = a + 0.12, y = (v: number) => far + v * v * 150; poly(g, [x - 1 - a * 2, y(a), x + 1 + a * 2, y(a), x + 1.5 + b * 2, y(b), x - 1.5 - b * 2, y(b)], 'rgba(255,255,255,.8)') }
    for (let k = -4; k <= 4; k++) { const c = x + k * 24; poly(g, [c - 6.5, GROUND + 6, c + 6.5, GROUND + 6, c + 7.5 + k * 0.9, GROUND + 38, c - 7.5 + k * 0.9, GROUND + 38], C.white) }
    for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) rect(g, x + s * 152 - 19, GROUND + 57 + k * 16, 38, 8, 'rgba(255,255,255,.9)', 1.5); rect(g, x + s * 184 - 3, GROUND + 54, 6, 100, 'rgba(255,255,255,.55)') }
  })
  shine(() => { if (!wild) for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) if ((r * 3 + k + s) % 3) { const wx = 122 - k * 26, top = GROUND - 262 + r * 52 + k * 20; poly(g, [x + s * wx, top, x + s * (wx - 14), top + 12, x + s * (wx - 14), top + 36 - r * 2, x + s * wx, top + 32 - r * 3], '#ffd98a') } glow(g, x, far + 10, 90, '255,200,130', 0.35) })
  front(() => { for (const s of [-1, 1]) { const px = x + s * 138; rect(g, px - 3.5, GROUND - 130, 7, 134, '#1d0a72'); rect(g, px - 9, GROUND - 4, 18, 9, '#1d0a72', [4, 4, 0, 0]); rect(g, px - 13, GROUND - 182, 26, 66, '#1d0a72', 9); rect(g, px + 5, GROUND - 182, 8, 66, '#12064f', [0, 9, 9, 0]) } })
}
/** The open country between the city and the station: hills, palms, wires, billboards and milestones. */
function highway(g: G, left: number) {
  g.save(); g.beginPath(); g.rect(left, 0, VIEW.w, GROUND + 8); g.clip(); hills(g, left); g.restore()
}
function hills(g: G, left: number) {
  const L = Math.floor(left / 640) * 640 - 640, SIGNS = ['COLD WATER AHEAD', 'ARE YOU SURE?', 'TRUST RAIL: ALMOST THERE', 'TIRED? MERCYPLUS CARES', 'GO BACK, SAY LOCALS', 'LAST CHANCE SNACKS'], total = widthOf('road')
  solid(() => {
    for (let x = L; x < left + VIEW.w + 900; x += 640) { const k = Math.round(x / 640), h = 90 + ((k * 53) % 70); oval(g, x + 200, GROUND + 30, 460, h + 52, ['#4c9c7c', '#5aa86c', '#3f8c84'][(k + 300) % 3]); oval(g, x + 60, GROUND + 30, 340, h, ['#8cc45c', '#b8c850', '#74b860'][(k + 300) % 3]) }
    for (let x = Math.floor(left / 150) * 150 - 150; x < left + VIEW.w + 150; x += 150) { const k = Math.round(x / 150) + 700; for (let j = 0; j < 4; j++) poly(g, [x + j * 34, GROUND - 2, x + 16 + j * 34, GROUND - 15 - (k % 3) * 4, x + 30 + j * 34, GROUND - 2], k % 2 ? '#d8a840' : '#5a9c4a') }
    for (let x = Math.floor(left / 460) * 460 - 460; x < left + VIEW.w + 460; x += 460) { rect(g, x - 4, GROUND - 236, 8, 236, '#7a4a3a'); rect(g, x - 34, GROUND - 222, 68, 6, '#7a4a3a', 2); for (const o of [-28, 28]) limb(g, [x + o, GROUND - 220, x + o + 230, GROUND - 188, x + o + 460, GROUND - 220], 1.8, 'rgba(40,16,70,.6)') }
  })
  for (let x = Math.floor(left / 1280) * 1280 - 1280; x < left + VIEW.w + 700; x += 1280) { const k = Math.round(x / 1280) + 30, ok = (px: number, by: number) => px > 0 && px < total && crossings('road').every((c) => Math.abs(c - px) > by + 60) && PLACES.every((p) => p.district !== 'road' || Math.abs(p.x - px) > by + 210)
    for (const [dx, s] of [[120, 1], [1010, 0.8]] as const) if (ok(x + dx, 60)) palm(g, x + dx, s + (k % 3) * 0.12); if (ok(x + 330, 40)) front(() => { rect(g, x + 306, GROUND - 58, 48, 58, C.cream, [22, 22, 0, 0]); rect(g, x + 306, GROUND - 58, 48, 24, C.sun, [22, 22, 0, 0]); label(g, 'STATION', x + 330, GROUND - 30, 8.5, C.night); label(g, `${Math.max(1, Math.round((total - x) / 5120))} km`, x + 330, GROUND - 16, 14, C.night) })
    if (ok(x + 700, 170)) { const text = SIGNS[k % SIGNS.length]; front(() => { for (const o of [-110, 110]) rect(g, x + 700 + o - 6, GROUND - 130, 12, 130, '#4a2a5a'); rect(g, x + 540, GROUND - 246, 320, 122, '#1d0a72', 10) }); for (const f of [solid, shine]) f(() => { rect(g, x + 549, GROUND - 237, 302, 104, ['#ff5f7a', '#2446d8', '#0f8f6a'][k % 3], 6); poly(g, [x + 549, GROUND - 133, x + 640, GROUND - 237, x + 700, GROUND - 237, x + 609, GROUND - 133], 'rgba(255,255,255,.14)'); g.font = '850 30px "Montserrat Variable"'; label(g, text, x + 700, GROUND - 184, Math.min(30, (30 * 270) / g.measureText(text).width), C.white) }); shine(() => glow(g, x + 700, GROUND - 180, 230, '255,220,150', 0.3)) } }
}
function palm(g: G, x: number, k: number) { front(() => { g.save(); g.translate(x, GROUND); g.scale(k, k); oval(g, 0, 2, 40, 5, 'rgba(13,3,48,.25)'); limb(g, [0, 0, 14, -90, 4, -188], 13, '#8a5434'); limb(g, [4, 0, 18, -90, 8, -188], 4, '#b87a4a'); for (const [a, b, c] of [[-92, -170, '#1f8f5a'], [-70, -232, '#2fb46a'], [-10, -262, '#46d67a'], [58, -240, '#2fb46a'], [98, -176, '#1f8f5a'], [-46, -140, '#187a50'], [56, -146, '#187a50']] as const) limb(g, [4, -190, (a + 4) / 2, Math.min(b, -190) - 26, a, b], 13, c); for (const o of [-7, 6]) oval(g, 4 + o, -180, 7, 7, '#c4703a'); g.restore() }) }
const windowAt = (g: G, x: number, y: number, w: number, h: number, t: Theme, on: number, r = 5) => {
  solid(() => { rect(g, x - 4, y - 4, w + 8, h + 8, 'rgba(13,3,48,.38)', r + 3); rect(g, x, y, w, h, linear(g, 0, y, 0, y + h, '#8fd4ff', '#4a8cf0'), r); clipped(g, () => g.roundRect(x, y, w, h, r), () => { poly(g, [x + w * 0.1, y, x + w * 0.42, y, x + w * 0.1, y + h, x - w * 0.22, y + h], 'rgba(255,255,255,.4)'); rect(g, x, y + h * 0.72, w, h, 'rgba(20,20,90,.18)') }); rect(g, x - 6, y + h + 2, w + 12, 5, 'rgba(255,255,255,.32)', 2) })
  shine(() => { rect(g, x, y, w, h, on > 0.42 ? (on > 0.9 ? '#7fe8ff' : linear(g, 0, y, 0, y + h, '#ffe9a8', '#ffb04a')) : t.glass, r); if (on > 0.42) { clipped(g, () => g.roundRect(x, y, w, h, r), () => { const k = Math.floor(on * 100) % 5; if (k === 0) { oval(g, x + w * 0.5, y + h * 0.55, w * 0.19, w * 0.19, '#8a3c50'); rect(g, x + w * 0.22, y + h * 0.7, w * 0.56, h, '#8a3c50', 8) } else if (k === 1) { rect(g, x, y, w * 0.24, h, 'rgba(214,31,120,.45)'); rect(g, x + w * 0.76, y, w * 0.24, h, 'rgba(214,31,120,.45)') } else if (k === 2) { rect(g, x + w * 0.3, y + h * 0.72, w * 0.4, h, '#a84a2a', 2); oval(g, x + w * 0.5, y + h * 0.6, w * 0.2, h * 0.16, '#2f9c5a') } }) } })
}

function house(g: G, x: number, w: number, h: number, [light, dark, trim]: Wall, kind: number, t: Theme, seed: number) {
  const y = GROUND - h, d = { s: seed }
  front(() => {
    if (kind === 1) { poly(g, [x - 8, y + 2, x + w / 2, y - 56, x + w + 8, y + 2], trim); poly(g, [x + w / 2, y - 56, x + w + 8, y + 2, x + w / 2, y + 2], dark) }
    if (kind === 2) { oval(g, x + w / 2, y + 4, w / 2, 44, light); clipped(g, () => g.rect(x + w * 0.62, y - 60, w, 70), () => oval(g, x + w / 2, y + 4, w / 2, 44, dark)) }
    rect(g, x, y, w, h, linear(g, 0, y, 0, GROUND, light, dark), kind === 3 ? [26, 26, 0, 0] : [5, 5, 0, 0]); rect(g, x + w * 0.74, y, w * 0.26, h, 'rgba(13,3,48,.2)', kind === 3 ? [0, 26, 0, 0] : [0, 5, 0, 0]); rect(g, x + 7, y + 26, 4, h * 0.3, 'rgba(255,255,255,.28)', 2)
    if (kind === 0) { rect(g, x - 7, y - 8, w + 14, 14, trim, 5); rect(g, x + w * 0.6, y - 8, w * 0.4 + 7, 14, dark, [0, 5, 5, 0]); if (seed % 3 === 0) { rect(g, x + 24, y - 44, 38, 30, '#7a4a3a', 5); rect(g, x + 46, y - 44, 16, 30, '#54302a', [0, 5, 5, 0]); poly(g, [x + 20, y - 44, x + 66, y - 44, x + 43, y - 62], '#9a5a44'); for (const k of [28, 56]) rect(g, x + k, y - 15, 4, 8, '#54302a') } else if (seed % 3 === 1) { limb(g, [x + w - 40, y - 8, x + w - 40, y - 60], 3.5, dark); oval(g, x + w - 40, y - 44, 17, 6, trim, -0.5) } }
    rect(g, x, GROUND - 14, w, 14, 'rgba(13,3,48,.34)')
  })
  const cols = Math.floor((w - 26) / 48), gap = (w - cols * 30) / (cols + 1), rows = Math.floor((h - 104) / 58)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const wx = x + gap + c * (30 + gap), wy = y + 30 + r * 58, on = roll(d); windowAt(g, wx, wy, 30, 36, t, on, kind === 3 ? 15 : 4); if (kind === 1 && r === rows - 1) solid(() => { rect(g, wx - 8, wy + 38, 46, 10, '#8a4a2a', 3); for (let k = 0; k < 4; k++) oval(g, wx - 2 + k * 11, wy + 36, 6, 6, [C.coral, C.pink, C.sun, C.leaf][k]) }) }
  const dx = x + w / 2 - 19; solid(() => { rect(g, dx - 6, GROUND - 76, 50, 76, trim, [22, 22, 0, 0]); rect(g, dx, GROUND - 70, 38, 70, dark, [18, 18, 0, 0]); rect(g, dx + 20, GROUND - 70, 18, 70, 'rgba(13,3,48,.3)', [0, 18, 0, 0]); oval(g, dx + 30, GROUND - 32, 3, 3, C.sun) }); shine(() => glow(g, dx + 19, GROUND - 84, 46, '255,220,140', 0.7))
}

/** A place you can enter: 400 wide, taller than its neighbours, with a sign you can read from far away. */
function shopfront(g: G, id: string, name: string, x: number, [light, dark, trim]: Wall, t: Theme, i: number) {
  const w = 400, l = x - w / 2, h = 392 + (i % 3) * 26, y = GROUND - h, neon = NEON[id] ?? t.accent, r: number | number[] = i % 3 === 1 ? [70, 70, 0, 0] : i % 3 === 2 ? [10, 10, 0, 0] : [22, 22, 0, 0]
  front(() => {
    if (i % 3 === 2) { rect(g, l + 70, y - 42, w - 140, 60, dark, [14, 14, 0, 0]); rect(g, l + 60, y - 48, w - 120, 13, trim, 5) }
    rect(g, l, y, w, h, linear(g, 0, y, 0, GROUND, light, dark), r); clipped(g, () => g.roundRect(l, y, w, h, r), () => { rect(g, l + w - 78, y, 78, h, 'rgba(13,3,48,.22)'); rect(g, l + 12, y + 44, 5, 130, 'rgba(255,255,255,.3)', 3); rect(g, l + 12, y + 184, 5, 20, 'rgba(255,255,255,.3)', 3) }); if (i % 3 !== 1) { rect(g, l - 12, y - 6, w + 24, 18, trim, 7); rect(g, x + 60, y - 6, w / 2 - 48, 18, dark, [0, 7, 7, 0]) }
    rect(g, l, GROUND - 18, w, 18, 'rgba(13,3,48,.35)')
  })
  const wy = y + (i % 3 === 1 ? 46 : 34); for (let k = 0; k < 4; k++) windowAt(g, l + 38 + k * 88, wy, 58, 50, t, ((k * 37 + i * 23) % 100) / 100 + 0.2, i % 3 === 1 ? 25 : 7)
  // sign
  const sy = GROUND - 294; g.font = '850 30px "Montserrat Variable"'; const size = Math.min(30, (30 * (w - 70)) / g.measureText(name.toUpperCase()).width)
  solid(() => { rect(g, l + 14, sy + 6, w - 28, 62, 'rgba(13,3,48,.35)', 15); rect(g, l + 14, sy, w - 28, 60, C.night, 15); rect(g, l + 14, sy + 53, w - 28, 7, neon, [0, 0, 15, 15]); label(g, name.toUpperCase(), x, sy + 28, size, C.white) })
  shine(() => { rect(g, l + 14, sy, w - 28, 60, C.night, 15); rect(g, l + 14, sy + 53, w - 28, 7, neon, [0, 0, 15, 15]); g.save(); g.shadowColor = neon; g.shadowBlur = 26; label(g, name.toUpperCase(), x, sy + 28, size, '#fffdf2'); g.restore() })
  // display window and door
  const vx = l + 28, vy = GROUND - 212, vw = 206, vh = 150
  solid(() => { rect(g, vx - 8, vy - 8, vw + 16, vh + 16, trim, 12); rect(g, vx + vw - 30, vy - 8, 38, vh + 16, dark, [0, 12, 12, 0]) })
  const inside = () => { rect(g, vx, vy, vw, vh, linear(g, 0, vy, 0, vy + vh, '#ffeeb8', '#ffb35c'), 6); clipped(g, () => g.roundRect(vx, vy, vw, vh, 6), () => { display(g, id, vx, vy, vw, vh); poly(g, [vx + 14, vy, vx + 62, vy, vx + 18, vy + vh, vx - 30, vy + vh], 'rgba(255,255,255,.24)') }) }; inside()
  const dx = l + 266
  solid(() => { rect(g, dx - 9, GROUND - 176, 110, 176, trim, [54, 54, 0, 0]); rect(g, dx + 48, GROUND - 176, 53, 176, dark, [0, 54, 0, 0]); rect(g, dx, GROUND - 167, 92, 167, light, [46, 46, 0, 0]); rect(g, dx + 46, GROUND - 167, 46, 167, dark, [0, 46, 0, 0]); rect(g, dx - 16, GROUND - 7, 124, 7, C.cream, 2); rect(g, dx + 74, GROUND - 84, 6, 26, C.sun, 3) }); for (const f of [solid, shine]) f(() => { oval(g, dx + 46, GROUND - 124, 22, 22, C.night); oval(g, dx + 46, GROUND - 124, 17, 17, '#ffe9a8') })
  solid(() => { for (let k = 0; k < 9; k++) rect(g, vx - 14 + k * 26, vy - 26, 26, 34, k % 2 ? C.white : neon, [0, 0, 12, 12]); rect(g, vx - 18, vy - 32, 242, 11, trim, 5); rect(g, vx - 14, vy - 21, 234, 6, 'rgba(13,3,48,.14)') })
  shine(() => { for (let k = 0; k < 9; k++) { g.globalAlpha = 0.55; rect(g, vx - 14 + k * 26, vy - 26, 26, 34, k % 2 ? '#ffd9b0' : neon, [0, 0, 12, 12]); g.globalAlpha = 1 } glow(g, vx + vw / 2, GROUND - 20, 210, '255,200,110', 0.42); glow(g, x, sy + 30, 230, rgb(neon), 0.2) })
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')

/** What stands in the window. Hints at the business, never at its honesty. */
function display(g: G, id: string, x: number, y: number, w: number, h: number) {
  const b = y + h, desk = (c: string, d: string) => { rect(g, x + 22, b - 46, w - 70, 46, d, [6, 6, 0, 0]); rect(g, x + 14, b - 52, w - 54, 11, c, 4) }, screen = (sx: number, c: string) => { rect(g, sx, b - 88, 48, 32, C.night, 4); rect(g, sx + 3, b - 85, 42, 26, c, 2); rect(g, sx + 20, b - 56, 8, 6, C.night) }
  if (id === 'dream') { for (let k = 0; k < 3; k++) { rect(g, x + 22 + k * 46, y + 14, 38, 28, C.white, 3); rect(g, x + 28 + k * 46, y + 20, 26, 3, '#8fa0e8'); rect(g, x + 28 + k * 46, y + 26, 18, 3, '#8fa0e8'); oval(g, x + 52 + k * 46, y + 34, 4.5, 4.5, C.coral) } desk(C.coral, '#c21a52'); screen(x + 40, C.sky); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 5 + i * j) % 3) rect(g, x + 134 + i * 5, b - 86 + j * 5, 4.4, 4.4, C.night) }
  else if (id === 'hands' || id === 'courier' || id === 'luggage') { const cs = ['#d08a4a', '#e8a860', '#c4703a', C.coral, C.blue, '#1fbf6b']; for (let k = 0; k < 9; k++) { const bw = 38 + ((k * 13) % 18), bx = x + 8 + (k % 4) * 50 + (k > 3 ? 16 : 0), row = Math.floor(k / 4), by = b - 34 - row * 34, c = cs[(k * (id === 'luggage' ? 5 : 1)) % (id === 'luggage' ? 6 : 3)]; rect(g, bx, by, bw, 34, c, id === 'luggage' ? 7 : 2); rect(g, bx + bw * 0.7, by, bw * 0.3, 34, 'rgba(13,3,48,.18)'); rect(g, bx + bw / 2 - 4, by, 8, id === 'luggage' ? 34 : 14, id === 'luggage' ? 'rgba(255,255,255,.5)' : C.cream) } }
  else if (id === 'tasktap') { desk(C.cyan, '#0a8aa0'); screen(x + 30, C.magenta); screen(x + 90, C.green); for (let k = 0; k < 5; k++) { rect(g, x + 16 + k * 38, y + 16, 26, 40, C.night, 5); rect(g, x + 18 + k * 38, y + 19, 22, 33, [C.coral, C.sky, C.sun, C.pink, C.green][k], 3) } }
  else if (id === 'ladder') { for (let k = 0; k < 4; k++) { rect(g, x + 18, y + 26 + k * 32, 116, 5, '#a8622a'); for (let j = 0; j < 9; j++) { const bh = 18 + ((j * 7 + k * 5) % 9); rect(g, x + 22 + j * 12, y + 26 + k * 32 - bh, 10, bh, [C.coral, C.blue, C.green, C.magenta, C.orange][(j + k) % 5], 1) } } limb(g, [x + 156, b, x + 170, y + 18], 6, '#8a4214'); limb(g, [x + 190, b, x + 180, y + 18], 6, '#8a4214'); for (let k = 0; k < 5; k++) limb(g, [x + 160 + k * 2, b - 18 - k * 25, x + 187 - k * 2, b - 18 - k * 25], 5, '#c4703a') }
  else if (id === 'welcome') { desk(C.blue, '#1a35c9'); rect(g, x + 24, y + 14, 118, 66, C.white, 5); poly(g, [x + 32, y + 62, x + 64, y + 28, x + 92, y + 50, x + 132, y + 22, x + 134, y + 72, x + 32, y + 72], '#7df0ae'); limb(g, [x + 36, y + 66, x + 76, y + 44, x + 126, y + 58], 4, C.coral); oval(g, x + 126, y + 56, 6, 6, C.sun); oval(g, x + 168, b - 66, 15, 15, C.sky); rect(g, x + 164, b - 52, 8, 10, C.night) }
  else if (id === 'sweep') { for (let k = 0; k < 4; k++) { const bx = x + 28 + k * 28; limb(g, [bx, y + 16, bx + 4, b - 34], 5, '#a8622a'); poly(g, [bx - 8, b - 36, bx + 14, b - 36, bx + 20, b - 6, bx - 14, b - 6], [C.sun, C.coral, C.cyan, C.green][k]) } rect(g, x + 144, b - 42, 44, 42, C.sky, [4, 4, 10, 10]); for (let k = 0; k < 5; k++) oval(g, x + 150 + k * 9, b - 44 - (k % 2) * 6, 7, 7, C.white) }
  else if (id === 'chai' || id === 'dhaba' || id === 'lastdrop' || id === 'kitchen') { rect(g, x, y + 58, w, 7, '#a8622a'); for (let k = 0; k < 6; k++) { rect(g, x + 12 + k * 32, y + 24, 22, 34, 'rgba(255,255,255,.75)', 5); rect(g, x + 12 + k * 32, y + 36, 22, 22, [C.coral, C.sun, C.leaf, C.orange, C.pink, '#8a4214'][k], 4); rect(g, x + 10 + k * 32, y + 19, 26, 7, '#8a4214', 3) } desk('#e8a860', '#a8552a'); rect(g, x + 40, b - 84, 46, 32, '#d9d2ff', [6, 6, 12, 12]); limb(g, [x + 86, b - 72, x + 100, b - 76, x + 104, b - 84], 6, '#d9d2ff'); limb(g, [x + 58, b - 90, x + 52, b - 100, x + 62, b - 112], 3, 'rgba(255,255,255,.8)'); for (let k = 0; k < 3; k++) rect(g, x + 120 + k * 20, b - 68, 14, 16, C.white, [2, 2, 6, 6]) }
  else if (id === 'thirst') { for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const c = [C.coral, C.sun, C.green, C.magenta, C.orange][(k + r * 2) % 5]; rect(g, x + 10 + k * 28, y + 14 + r * 44, 23, 34, c, 4); oval(g, x + 21 + k * 28, y + 31 + r * 44, 7, 7, C.white) } }
  else if (id === 'hospital' || id === 'mercy') { desk('#9fe4ff', '#2a8cc0'); for (let k = 0; k < 4; k++) { rect(g, x + 96 + k * 26, b - 84, 18, 32, [C.coral, C.sky, C.green, C.sun][k], 5); rect(g, x + 99 + k * 26, b - 90, 12, 8, C.white, 2) } oval(g, x + 52, y + 48, 32, 32, C.white); rect(g, x + 44, y + 26, 16, 44, C.coral, 3); rect(g, x + 30, y + 40, 44, 16, C.coral, 3) }
  else if (id === 'police' || id === 'jail') { for (let k = 0; k < 3; k++) { rect(g, x + 16 + k * 60, y + 16, 46, 58, C.cream, 3); oval(g, x + 39 + k * 60, y + 42, 13, 13, ['#ff9a4a', '#8f9bd8', '#5fdc7a'][k]); label(g, 'WANTED', x + 39 + k * 60, y + 24, 8.5, '#8a1f4a'); rect(g, x + 24 + k * 60, y + 62, 30, 4, '#c4a070') } desk('#5a8cff', '#2238a4'); oval(g, x + 78, b - 66, 17, 17, C.sun); sparkle(g, x + 78, b - 66, 13, C.white) }
  else if (id === 'bank' || id === 'loans' || id === 'moonrise' || id === 'insure') { for (let k = 0; k < 5; k++) for (let j = 0; j <= k; j++) { rect(g, x + 24 + k * 33, b - 14 - j * 12, 27, 10, '#f0960f', 5); rect(g, x + 24 + k * 33, b - 17 - j * 12, 27, 9, C.sun, 5) } limb(g, [x + 24, y + 78, x + 70, y + 58, x + 110, y + 66, x + 168, y + 22], 6, C.green); poly(g, [x + 160, y + 14, x + 182, y + 12, x + 176, y + 34], C.green) }
  else if (id === 'records' || id === 'court') { for (let r = 0; r < 3; r++) { rect(g, x + 8, y + 46 + r * 48, w - 16, 6, '#8a4214'); for (let k = 0; k < 12; k++) rect(g, x + 14 + k * 15, y + 12 + r * 48 + (k % 3) * 3, 12, 34 - (k % 3) * 3, [C.blue, C.coral, C.leaf, C.sun, '#8a5cff'][(k + r * 2) % 5], 2) } }
  else if (id === 'hostel' || id === 'rentals') { rect(g, x + 18, b - 42, 150, 28, C.white, 6); rect(g, x + 62, b - 46, 108, 32, '#5a8cff', 8); rect(g, x + 24, b - 56, 40, 20, C.cream, 8); rect(g, x + 10, b - 76, 10, 76, '#8a4214', 3); rect(g, x + 170, b - 56, 10, 56, '#8a4214', 3); oval(g, x + 150, y + 36, 22, 22, C.sun); oval(g, x + 141, y + 31, 19, 19, '#ffcf8a') }
  else if (id === 'resale') { rect(g, x, y + 66, w, 7, '#8a4214'); for (let k = 0; k < 4; k++) { rect(g, x + 14 + k * 46, y + 24, 28, 42, C.night, 5); rect(g, x + 17 + k * 46, y + 28, 22, 32, [C.cyan, C.pink, C.green, C.sun][k], 2) } desk('#c4a0ff', '#6a3cc0'); oval(g, x + 56, b - 68, 16, 16, C.night); oval(g, x + 56, b - 68, 10, 10, C.sky); rect(g, x + 98, b - 84, 48, 32, '#a8622a', 4); oval(g, x + 122, b - 68, 11, 11, C.cream) }
  else if (id === 'pixel' || id === 'channel' || id === 'rumour') { for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { rect(g, x + 14 + k * 62, y + 12 + r * 50, 54, 40, C.night, 4); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) rect(g, x + 18 + k * 62 + i * 9.4, y + 16 + r * 50 + j * 11, 9, 10.5, [C.coral, C.sky, C.sun, C.green, C.magenta, C.white][(i * 3 + j * 5 + k + r) % 6]) } desk('#ff8fa4', '#861436') }
  else if (id === 'rail') { rect(g, x + 14, y + 12, 178, 62, C.night, 6); for (let k = 0; k < 3; k++) { label(g, ['QUIETVILLE', 'PORT MAYBE', 'GOLDMOUTH'][k], x + 24, y + 26 + k * 18, 11.5, C.sun, 'left'); label(g, ['08:10', '12:40', '21:05'][k], x + 182, y + 26 + k * 18, 11.5, C.white, 'right') } desk(C.sun, '#c46a10'); rect(g, x + 50, b - 72, 60, 20, C.white, 4); rect(g, x + 50, b - 72, 60, 7, C.coral, [4, 4, 0, 0]) }
  else { desk(C.coral, '#c21a52'); screen(x + 40, C.sky) }
}

function lamp(g: G, x: number) {
  front(() => { rect(g, x - 5, GROUND - 236, 10, 236, '#1d0a72'); rect(g, x, GROUND - 236, 5, 236, '#12064f'); rect(g, x - 11, GROUND - 14, 22, 14, '#1d0a72', [6, 6, 0, 0]); limb(g, [x, GROUND - 230, x + 6, GROUND - 252, x + 30, GROUND - 252], 7, '#1d0a72'); rect(g, x + 14, GROUND - 256, 46, 13, '#1d0a72', [9, 9, 2, 2]); oval(g, x + 37, GROUND - 242, 17, 6, C.cream); rect(g, x - 24, GROUND - 190, 19, 46, C.coral, [0, 0, 3, 9]) })
  shine(() => { oval(g, x + 37, GROUND - 242, 17, 6, '#fffbe0'); glow(g, x + 37, GROUND - 238, 104, '255,230,150', 0.75); g.save(); g.globalCompositeOperation = 'lighter'; poly(g, [x + 22, GROUND - 240, x + 52, GROUND - 240, x + 134, GROUND + 6, x - 60, GROUND + 6], linear(g, 0, GROUND - 240, 0, GROUND, 'rgba(255,230,150,.26)', 'rgba(255,230,150,.04)')); g.restore(); oval(g, x + 37, GROUND + 12, 100, 11, 'rgba(255,230,150,.2)') })
}
export function tree(g: G, x: number, k = 1) { g.save(); g.translate(x, GROUND); g.scale(k, k); limb(g, [0, 0, 3, -60, 0, -96], 11, '#6a3a5a'); limb(g, [1, -56, 22, -82], 7, '#6a3a5a'); for (const [dx, dy, r, c] of [[-26, -112, 32, '#0c7f73'], [28, -108, 30, '#0a6a6a'], [0, -140, 38, '#16a86b'], [-14, -148, 24, '#46d66b'], [24, -128, 20, '#1fae63']] as const) oval(g, dx, dy, r, r * 0.92, c); oval(g, -20, -156, 7, 4, 'rgba(255,255,255,.4)', -0.5); g.restore() }
function furniture(g: G, x: number, what: number, t: Theme) {
  front(() => {
    if (what === 0) { oval(g, x, GROUND + 2, 52, 6, 'rgba(13,3,48,.3)'); tree(g, x, 1) }
    else if (what === 1) { for (const s of [-1, 1]) rect(g, x + s * 44 - 4, GROUND - 26, 8, 26, '#22107a', 2); rect(g, x - 60, GROUND - 60, 120, 12, '#c4703a', 5); rect(g, x - 60, GROUND - 44, 120, 8, '#a8552a', 4); rect(g, x - 62, GROUND - 32, 124, 11, '#e08a4a', 5); rect(g, x - 62, GROUND - 25, 124, 4, '#a8552a', 2) }
    else if (what === 2) { rect(g, x - 16, GROUND - 48, 32, 48, '#1fae7a', [5, 5, 3, 3]); rect(g, x + 5, GROUND - 48, 11, 48, '#0f7a62', [0, 5, 3, 0]); rect(g, x - 20, GROUND - 54, 40, 10, '#46d66b', 5); rect(g, x - 9, GROUND - 38, 18, 5, C.night, 2) }
    else if (what === 3) { for (let k = 0; k < 3; k++) { rect(g, x - 58 + k * 42, GROUND - 30, 34, 30, '#8a4214', [3, 3, 8, 8]); rect(g, x - 36 + k * 42, GROUND - 30, 12, 30, '#6a2c0c', [0, 3, 8, 0]); for (let j = 0; j < 4; j++) oval(g, x - 53 + k * 42 + j * 8, GROUND - 36 - (j % 2) * 7, 8, 8, [C.leaf, C.coral, C.green, C.pink, C.sun][(j + k) % 5]) } }
    else { rect(g, x - 24, GROUND - 126, 48, 116, '#1d0a72', 8); rect(g, x - 19, GROUND - 121, 38, 88, t.accent, 4); label(g, '?!', x, GROUND - 84, 25, C.night); rect(g, x - 13, GROUND - 60, 26, 4, C.night, 2); rect(g, x - 13, GROUND - 52, 18, 4, C.night, 2); rect(g, x - 4, GROUND - 14, 8, 14, '#1d0a72') }
  })
}
function metro(g: G, x: number, name: string) {
  front(() => { rect(g, x - 88, GROUND - 86, 176, 86, '#1d0a72', [18, 18, 0, 0]); rect(g, x - 76, GROUND - 74, 152, 74, C.night, [12, 12, 0, 0]); for (let k = 0; k < 5; k++) rect(g, x - 68 + k * 6, GROUND - 56 + k * 12, 136 - k * 12, 5, '#8a68ff', 2); rect(g, x - 98, GROUND - 122, 196, 40, C.cyan, 11); rect(g, x - 98, GROUND - 90, 196, 8, '#12a9d6', [0, 0, 11, 11]); label(g, name, x + 14, GROUND - 105, 21, C.night); oval(g, x - 58, GROUND - 105, 13, 13, C.night); label(g, name[0], x - 58, GROUND - 104, 15, C.cyan) })
  shine(() => { rect(g, x - 98, GROUND - 122, 196, 32, C.cyan, [11, 11, 0, 0]); label(g, name, x + 14, GROUND - 105, 21, C.night); glow(g, x, GROUND - 100, 170, '63,232,255', 0.36); glow(g, x, GROUND - 10, 120, '150,120,255', 0.4) })
}
function taxiStand(g: G, x: number) {
  front(() => { oval(g, x, GROUND + 5, 82, 7, 'rgba(13,3,48,.4)'); rect(g, x - 74, GROUND - 58, 138, 46, C.green, [14, 26, 8, 8]); rect(g, x - 74, GROUND - 30, 138, 18, '#0f8f6a', [0, 0, 8, 8]); limb(g, [x - 66, GROUND - 58, x - 58, GROUND - 104, x + 30, GROUND - 104, x + 48, GROUND - 58], 9, C.sun); poly(g, [x - 64, GROUND - 104, x + 34, GROUND - 104, x + 22, GROUND - 116, x - 52, GROUND - 116], C.sun); poly(g, [x + 30, GROUND - 98, x + 46, GROUND - 58, x + 14, GROUND - 58, x + 14, GROUND - 98], '#9fe4ff'); rect(g, x - 50, GROUND - 74, 46, 22, '#a3125c', 6); for (const k of [-46, 42]) { oval(g, x + k, GROUND - 9, 14, 14, C.night); oval(g, x + k, GROUND - 9, 6, 6, '#c9c4ee') } oval(g, x + 64, GROUND - 38, 6, 7, C.cream); rect(g, x + 104, GROUND - 130, 7, 130, '#1d0a72'); rect(g, x + 84, GROUND - 154, 48, 42, C.sun, 8); label(g, 'RICK', x + 108, GROUND - 140, 13, C.night); label(g, 'SHAW', x + 108, GROUND - 126, 13, C.night) })
  shine(() => { oval(g, x + 64, GROUND - 38, 6, 7, '#fffbe0'); glow(g, x + 82, GROUND - 38, 70, '255,240,170', 0.7); rect(g, x + 84, GROUND - 154, 48, 42, C.sun, 8); label(g, 'RICK', x + 108, GROUND - 140, 13, C.night); label(g, 'SHAW', x + 108, GROUND - 126, 13, C.night) })
}
function jobBoard(g: G, x: number) {
  const y = GROUND - 262; front(() => { for (const s of [-1, 1]) rect(g, x + s * 78 - 6, y + 100, 12, 162, '#1d0a72'); rect(g, x - 124, y, 248, 138, '#1d0a72', 14) })
  for (const f of [solid, shine]) f(() => { rect(g, x - 116, y + 8, 232, 122, '#0a0230', 9); label(g, 'JOBS TODAY', x, y + 28, 17, C.sun); for (const [k, [a, b, c]] of [['Office helper', '₹440', C.white], ['Couriers', '₹380', C.white], ['Do nothing', '₹5,000', '#ff7d92']].entries()) { label(g, a as string, x - 100, y + 56 + k * 24, 14.5, c as string, 'left', 750); label(g, b as string, x + 100, y + 56 + k * 24, 14.5, c as string, 'right', 850) } }); shine(() => glow(g, x, y + 70, 190, '255,194,26', 0.22))
}

/** Where every journey begins: a glass hall, a giant clock and the train you came on. */
function station(g: G) {
  const l = -20, w = 1200, y = 236, cx = l + w / 2, arch = (d: number) => { g.moveTo(l + 20 - d, GROUND); g.lineTo(l + 20 - d, y + 100); g.bezierCurveTo(l + 40 - d, y - 122 - d, l + w - 40 + d, y - 122 - d, l + w - 20 + d, y + 100); g.lineTo(l + w - 20 + d, GROUND); g.closePath() }
  solid(() => {
    g.fillStyle = '#8f7cff'; g.beginPath(); arch(18); g.fill(); g.fillStyle = '#5b46e8'; g.beginPath(); arch(8); g.fill()
    clipped(g, () => arch(0), () => { rect(g, l, 60, w, 520, linear(g, 0, 90, 0, GROUND, '#a4dcff', '#7f9cff', '#5b4ae0')); for (let k = 0; k < 7; k++) poly(g, [l + 60 + k * 190, 60, l + 120 + k * 190, 60, l - 60 + k * 190, GROUND, l - 120 + k * 190, GROUND], 'rgba(255,255,255,.1)'); for (let k = 1; k < 12; k++) rect(g, l + k * 100 - 4, 60, 8, 520, '#6f5cf0'); for (const h of [220, 310]) rect(g, l, h, w, 8, '#6f5cf0') })
  })
  shine(() => clipped(g, () => arch(0), () => { rect(g, l, 60, w, 520, linear(g, 0, 90, 0, GROUND, '#3a2bb0', '#7a4ad8', '#ffb86a')); for (let k = 1; k < 12; k++) rect(g, l + k * 100 - 4, 60, 8, 520, '#2f1f98'); for (const h of [220, 310]) rect(g, l, h, w, 8, '#2f1f98') }))
  // the train
  const ty = GROUND - 142; solid(() => { rect(g, -60, ty, 560, 124, '#f4f1ff', [10, 62, 14, 10]); clipped(g, () => g.roundRect(-60, ty, 560, 124, [10, 62, 14, 10]), () => { rect(g, -60, ty + 78, 560, 50, C.coral); rect(g, -60, ty + 72, 560, 8, C.sun); rect(g, -60, ty + 108, 560, 20, '#c21a52'); rect(g, -60, ty, 560, 10, '#c9c0ff') }); for (let k = 0; k < 6; k++) rect(g, -30 + k * 72, ty + 24, 54, 38, '#2b2f9c', 8); poly(g, [414, ty + 20, 452, ty + 20, 482, ty + 58, 414, ty + 58], '#2b2f9c'); rect(g, 372, ty + 18, 30, 104, '#dcd5ff', 5); rect(g, -60, GROUND - 20, 556, 20, '#1d0a72') }); shine(() => { for (let k = 0; k < 6; k++) rect(g, -30 + k * 72, ty + 24, 54, 38, k % 2 ? '#ffe9a8' : '#ffd27a', 8); poly(g, [414, ty + 20, 452, ty + 20, 482, ty + 58, 414, ty + 58], '#bff4ff'); oval(g, 484, ty + 84, 7, 9, '#fffbe0'); glow(g, 492, ty + 84, 100, '255,240,170', 0.8) })
  // clock and banner
  for (const f of [solid, shine]) f(() => { rect(g, cx - 6, 104, 12, 60, '#3b27b4'); oval(g, cx, 214, 66, 66, C.sun); oval(g, cx + 5, 217, 60, 60, '#e58a10'); oval(g, cx, 214, 54, 54, '#fffdf2'); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; oval(g, cx + Math.cos(a) * 44, 214 + Math.sin(a) * 44, k % 3 ? 2 : 4, k % 3 ? 2 : 4, C.night) } }); shine(() => glow(g, cx, 214, 170, '255,220,130', 0.45))
  for (const f of [solid, shine]) f(() => { rect(g, 700, 330, 392, 64, C.night, 14); rect(g, 700, 387, 392, 7, C.sun, [0, 0, 14, 14]); label(g, 'WELCOME TO TRUST CITY', 896, 359, 23, C.white) }); solid(() => { for (const x of [740, 1052]) rect(g, x, 316, 6, 16, '#3b27b4'); sparkle(g, 1076, 346, 6, C.sun) })
}

/** Sky for an hour of the day, 0 to 24. */
const SKY: [number, string[]][] = [[0, ['#070226', '#170a5c', '#33188c', '#5a2aa8']], [5, ['#0e0540', '#3a1c98', '#a83ab0', '#ff9a7a']], [7, ['#3a5ce0', '#7fa4ff', '#ffc4b0', '#ffe0a8']], [11, ['#2a86f0', '#5cb8ff', '#a4e4ff', '#e4fbff']], [16, ['#3a78f0', '#7fb4ff', '#ffd9b8', '#ffe9c0']], [18.5, ['#1c0f70', '#6a24b8', '#e0419f', '#ff9a5a']], [20.5, ['#0b0540', '#2a129c', '#6a1fb8', '#b83aa8']], [24, ['#070226', '#170a5c', '#33188c', '#5a2aa8']]]
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
/** How strongly lamps and windows shine, 0 at noon and 1 at night. */
export const nightness = (hour: number) => Math.max(0, Math.min(1, hour < 12 ? (7.2 - hour) / 1.6 : (hour - 17) / 2))
export function sky(g: G, hour: number, w: number) {
  const e = (w - VIEW.w) / 2; g.save(); g.translate(e, 0)
  const i = SKY.findIndex(([h], n) => hour >= h && hour < (SKY[n + 1]?.[0] ?? 25)), [h0, a] = SKY[i], [h1, b] = SKY[i + 1] ?? SKY[i], k = h1 === h0 ? 0 : (hour - h0) / (h1 - h0), night = nightness(hour)
  rect(g, -e, 0, w, VIEW.h, linear(g, 0, 0, 0, 590, ...a.map((c, n) => mix(c, b[n], k)))); const d = { s: 5 }
  if (night > 0) { g.globalAlpha = night; for (let n = 0; n < w / 11.6; n++) { const r = 0.6 + roll(d) * 1.1; oval(g, roll(d) * w - e, roll(d) * 290, r, r, n % 5 ? C.white : '#ffd9f4') } sparkle(g, 300, 90, 11, C.white); sparkle(g, 1010, 126, 8, '#9fd8ff'); g.globalAlpha = 1 }
  const sun = (hour - 6) / 12.6, moon = ((hour + 24 - 18) % 24) / 12
  if (sun > 0 && sun < 1.02) { const x = 120 + sun * 1040, y = 330 - Math.sin(sun * Math.PI) * 240; glow(g, x, y, 230, '255,230,160', 0.6); oval(g, x, y, 44, 44, '#fff3c4'); oval(g, x, y, 37, 37, '#ffe07a') }
  if (moon < 1) { const x = 160 + moon * 960, y = 300 - Math.sin(moon * Math.PI) * 190; glow(g, x, y, 170, '255,214,120', 0.42); oval(g, x, y, 48, 48, C.sun); clipped(g, () => g.arc(x, y, 48, 0, 7), () => { oval(g, x - 13, y - 9, 47, 47, '#ffe28a'); oval(g, x - 18, y - 14, 9, 9, '#f5b52a'); oval(g, x + 10, y + 12, 6, 6, '#e8a320'); oval(g, x + 12, y - 18, 4, 4, '#f5b52a') }) }
  g.restore()
}
/** Repeating skyline, `W` wide. `depth` 0 is far and hazy, 1 is near. */
export const SKYLINE_W = 2048
export function skyline(g: G, depth: 0 | 1, pass: 'day' | 'light') {
  const d = { s: depth ? 77 : 31 }, base = GROUND + 6, body = depth ? ['#4b34c8', '#3a24a8'] : ['#8f7cf0', '#7f68e4']; let x = 0
  while (x < SKYLINE_W - 30) {
    const w = Math.min(SKYLINE_W - x, (depth ? 66 : 46) + roll(d) * 46), h = (depth ? 150 : 250) + roll(d) * (depth ? 190 : 200), y = base - h, top = roll(d), key = roll(d)
    if (pass === 'day') { const r: number[] = top > 0.7 ? [w / 2, w / 2, 0, 0] : top > 0.5 ? [w * 0.6, 4, 0, 0] : [4, 4, 0, 0]; rect(g, x, y, w, h, linear(g, 0, y, 0, base, body[0], body[1]), r); clipped(g, () => g.roundRect(x, y, w, h, r), () => rect(g, x + w * 0.66, y, w, h, 'rgba(20,6,90,.2)')); if (top < 0.2) { limb(g, [x + w / 2, y, x + w / 2, y - 34], 3, body[0]); limb(g, [x + w / 2 - 9, y - 16, x + w / 2 + 9, y - 16], 2.4, body[0]) } if (depth && key > 0.86) { limb(g, [x + 14, y, x + 14, y - 62], 5, body[1]); limb(g, [x - 24, y - 56, x + 66, y - 56], 4, body[1]); limb(g, [x + 56, y - 56, x + 56, y - 30], 1.6, body[1]) } }
    else if (top < 0.2) { oval(g, x + w / 2, y - 36, 3.4, 3.4, C.coral); glow(g, x + w / 2, y - 36, 16, '255,61,94', 0.8) }
    for (let wy = y + (top > 0.5 ? 30 : 15); wy < base - 12; wy += depth ? 19 : 15) for (let wx = x + 9; wx < x + w - 12; wx += depth ? 15 : 12) { const on = roll(d); if (pass === 'light' ? on > 0.5 : on > 0.25) rect(g, wx, wy, depth ? 7 : 4.5, depth ? 9 : 6, pass === 'light' ? (on > 0.92 ? C.cyan : on > 0.84 ? C.pink : depth ? '#ffd772' : '#ffb8d8') : 'rgba(190,225,255,.34)', 1.5) }
    x += w + (roll(d) < 0.3 ? 14 : 2)
  }
}
export function clouds(g: G) { const d = { s: 9 }; for (let i = 0; i < 9; i++) { const x = 90 + i * 225 + roll(d) * 60, y = 70 + roll(d) * 170, k = 0.6 + roll(d) * 0.8; for (const [dx, dy, r] of [[-46, 8, 24], [-16, -4, 32], [20, -8, 30], [50, 7, 22]]) oval(g, x + dx * k, y + dy * k, r * 1.5 * k, r * 0.66 * k, 'rgba(255,255,255,.5)'); rect(g, x - 74 * k, y + 8 * k, 150 * k, 14 * k, 'rgba(255,255,255,.5)', 7 * k) } }
