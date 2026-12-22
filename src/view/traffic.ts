// Cars, lights and side streets. Only what is near the screen exists; none of it touches the rules.
import { DISTRICTS, ROW_W, crossings, districtAt, light, sidePhase, startOf, wait, type Row } from '../data/places.ts'
import { LENGTH, oncoming, vehicle, type Vehicle } from '../art/cars.ts'
import { C, type G, glow, oval, rect, view } from '../art/draw.ts'
import { GROUND, label } from '../art/street.ts'

export const LANES = [{ y: GROUND + 78, dir: -1 }, { y: GROUND + 118, dir: 1 }]
type Car = { lane: number; kind: Vehicle; x: number; v: number; top: number; colour: number; roll: number; goal?: number }
type Side = { at: number; t: number; colour: number }
let cars: Car[] = [], side: Side[] = [], next = [0, 0.8], row: Row | '' = ''
const all = Object.fromEntries((['lower', 'upper', 'pier'] as const).map((r) => [r, DISTRICTS.filter((d) => d.row === r).flatMap((d) => crossings(d.id).map((x) => startOf(d.id) + x))])) as Record<Row, number[]>
export const crossingsNear = (r: Row, x: number, by = 900) => all[r].filter((c) => Math.abs(c - x) < by)
const MIX: Vehicle[] = ['taxi', 'hatch', 'rick', 'scooter', 'taxi', 'van', 'hatch', 'bike', 'rick', 'bus', 'police', 'hatch'], WILD: Vehicle[] = ['truck', 'hatch', 'truck', 'taxi', 'bus', 'van', 'scooter']

/** `busy` are the places on the crossing where somebody walks, so side-street cars wait for them. */
export function moveTraffic(r: Row, camera: number, time: number, dt: number, busy: number[]) {
  if (row !== r || cars.some((c) => c.goal === undefined && Math.abs(c.x - camera - 640) > 4000)) { cars = []; side = []; row = r; for (const lane of [0, 1]) for (const at of [90, 640, 1190].map((q) => 640 + ((q - 640) * view.w) / 1280)) { const list = districtAt(r, camera + 640).id === 'road' ? WILD : MIX, kind = list[Math.floor(Math.random() * list.length)], x = camera + at + Math.random() * 160; if (Math.random() < 0.75) cars.push({ lane, kind, x, v: 200, top: 230, colour: Math.floor(Math.random() * 7), roll: 0 }) } } const wild = districtAt(r, camera + 640).id === 'road'
  for (const [lane, { dir }] of LANES.entries()) {
    next[lane] -= dt; if (next[lane] <= 0) { next[lane] = (wild ? 3 : 0.9) + Math.random() * (wild ? 4 : 2.1); const list = wild ? WILD : MIX, kind = list[Math.floor(Math.random() * list.length)], x = camera + 640 - dir * (view.w / 2 + 420), slow = kind === 'bike' ? 130 : kind === 'bus' || kind === 'truck' ? 210 : kind === 'rick' ? 190 : 260; if (cars.length < view.w / 70 && !cars.some((c) => c.lane === lane && Math.abs(c.x - x) < 320)) cars.push({ lane, kind, x, v: slow, top: slow * (0.9 + Math.random() * 0.25) * (wild ? 1.5 : 1), colour: Math.floor(Math.random() * 7), roll: 0 }) }
    const line = cars.filter((c) => c.lane === lane).sort((a, b) => (b.x - a.x) * dir) // first in the queue comes first
    line.forEach((c, i) => {
      let room = 9e9; const front = line[i - 1]; if (front) room = (front.x - c.x) * dir - LENGTH[front.kind] / 2 - LENGTH[c.kind] / 2 - 26
      for (const x of all[r]) if (light(x, time) !== 'go') { const gap = (x - dir * 185 - c.x) * dir - LENGTH[c.kind] / 2; if (gap > -14) room = Math.min(room, gap) }
      if (c.goal !== undefined) room = Math.min(room, (c.goal - c.x) * dir)
      const want = Math.min(c.top, Math.max(0, room * 1.7)); c.v += Math.max(-900 * dt, Math.min(240 * dt, want - c.v)); c.x += dir * Math.max(0, c.v) * dt; c.roll += (c.v * dt) / 14.5
    })
  }
  cars = cars.filter((c) => c.goal !== undefined || (Math.abs(c.x - camera - 640) < view.w / 2 + 900))
  for (const x of crossingsNear(r, camera + 640, view.w / 2 + 360)) { const p = sidePhase(x, time), mine = side.filter((s) => s.at === x); if (p > 0.3 && p < 2.5 && !mine.some((s) => s.t < 0.45) && !busy.some((b) => Math.abs(b - x) < 108)) side.push({ at: x, t: 0, colour: Math.floor(Math.random() * 9) }) }
  for (const s of side) { const wait = s.t > 0.4 && s.t < 0.46 && (light(s.at, time) !== 'stop' || busy.some((b) => Math.abs(b - s.at) < 108)); if (!wait) s.t += dt * (0.22 + s.t * 0.42) } side = side.filter((s) => s.t < 1.25)
}
const braking = (c: Car) => c.v < c.top * 0.55
/** The side-street cars that are still behind the pavement, or already in front of it. */
export function drawSide(g: G, camera: number, night: number, infront: boolean) { for (const s of [...side].sort((a, b) => a.t - b.t)) if (s.t > 0.5 === infront) { const k = 0.26 + s.t * s.t * 1.25, y = 456 + s.t * s.t * 210; if (y < 770) oncoming(g, s.at - camera - 40 * k, y, k, s.colour, night) } }
export function drawLane(g: G, lane: number, camera: number, time: number, night: number) { for (const c of cars) if (c.lane === lane && Math.abs(c.x - camera - 640) < view.w / 2 + 260) vehicle(g, c.kind, { x: c.x - camera, y: LANES[lane].y, dir: LANES[lane].dir, colour: c.colour, roll: c.roll, time, night, brake: braking(c), scale: lane ? 1.06 : 0.92 }) }
/** Lamps of the traffic lights, and the walking man, on the poles painted with the street. */
export function drawLights(g: G, r: Row, camera: number, time: number) {
  for (const x of crossingsNear(r, camera + 640, view.w / 2 + 320)) for (const s of [-1, 1]) { const l = light(x, time), px = x - camera + s * 138, y = GROUND - 168; for (const [i, [name, colour, rgb]] of ([['stop', '#ff3d5e', '255,61,94'], ['slow', C.sun, '255,194,26'], ['go', '#39ff88', '57,255,136']] as const).entries()) { const on = l === name; oval(g, px, y + i * 19, 7, 7, on ? colour : '#2c1a6e'); if (on) glow(g, px, y + i * 19, 30, rgb, 0.75) }
    const walk = l === 'stop' ? '#ff3d5e' : l === 'slow' && time % 0.5 < 0.25 ? '#0a0230' : '#39ff88', by = GROUND - 96; rect(g, px - 10, by - 12, 20, 25, '#0a0230', 4); oval(g, px, by - 6, 2.8, 2.8, walk); if (l === 'stop') rect(g, px - 2.4, by - 2, 4.8, 12, walk, 1.5); else { rect(g, px - 2, by - 2, 4, 6, walk, 1); g.strokeStyle = walk; g.lineWidth = 2; const a = Math.sin(time * 7) * 3; g.beginPath(); g.moveTo(px - a, by + 10); g.lineTo(px, by + 3); g.lineTo(px + a, by + 10); g.stroke() } }
}
/** The big sign over a crossing: how long the walking man stays. */
export function drawWait(g: G, r: Row, camera: number, time: number, x: number) { for (const c of crossingsNear(r, x, 330)) { const red = light(c, time) === 'stop', px = c - camera, y = GROUND - 214; rect(g, px - 62, y - 21, 124, 44, C.night, 13); rect(g, px - 58, y - 17, 116, 36, red ? '#d3214a' : '#0f8048', 10); label(g, `${red ? 'WAIT' : 'WALK'} ${wait(c, time)}`, px, y + 2, 19, C.white) } }
/** Sends a car to the kerb in front of you. It drives in real traffic, stops, and the others queue behind it. */
export function summon(x: number, camera: number, kind: Vehicle) { const at = Math.max(camera + 640 + view.w / 2 + 200, x + 700); cars = cars.filter((c) => c.lane !== 0 || Math.abs(c.x - at) > 340); cars.push({ lane: 0, kind, x: at, v: 330, top: 330, colour: 1, roll: 0, goal: x }) }
export const summoned = () => { const c = cars.find((q) => q.goal !== undefined); return c && { x: c.x, y: LANES[0].y, kind: c.kind, stopped: Math.abs(c.x - c.goal!) < 14 } }
/** You walked on: the car drives after you. */
export const follow = (x: number) => { for (const c of cars) if (c.goal !== undefined) c.goal = Math.min(c.goal, x) }
export const release = () => { for (const c of cars) delete c.goal }
