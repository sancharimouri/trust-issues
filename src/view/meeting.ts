// Face to face: somebody wants something from you.
import type { Meet, Player } from '../rules/city.ts'
import { C, type G, glow, limb, linear, oval, poly, rect, sparkle, fill } from '../art/draw.ts'
import { officer } from '../art/officer.ts'
import { person, traveller, type Look } from '../art/people.ts'
import { label } from '../art/street.ts'
import { qr, wrapped } from './inside.ts'
import { scores, topOf } from './life.ts'

/** The goods people offer, about 90 wide around (0, 0). */
function thing(g: G, name: string) {
  if (name === 'phone') { rect(g, -24, -44, 48, 88, C.night, 9); rect(g, -20, -36, 40, 68, linear(g, 0, -36, 0, 32, C.cyan, C.magenta), 4); oval(g, 0, 38, 3, 3, '#8a7cf0') }
  else if (name === 'watch') { rect(g, -13, -48, 26, 96, '#8a4214', 8); oval(g, 0, 0, 28, 28, C.sun); oval(g, 0, 0, 22, 22, C.white); limb(g, [0, 0, 0, -14], 3, C.night); limb(g, [0, 0, 10, 5], 3, C.night) }
  else if (name === 'headset') { g.strokeStyle = C.magenta; g.lineWidth = 10; g.beginPath(); g.arc(0, 4, 32, Math.PI, 0); g.stroke(); for (const s of [-1, 1]) { rect(g, s * 32 - 10, 0, 20, 34, C.night, 8); rect(g, s * 26 - 5, 4, 10, 26, C.pink, 5) } }
  else if (name === 'camera') { rect(g, -14, -34, 28, 14, C.night, 4); rect(g, -44, -24, 88, 58, '#2a1480', 10); rect(g, -44, -8, 88, 12, C.coral); oval(g, 0, 6, 24, 24, C.white); oval(g, 0, 6, 18, 18, C.night); oval(g, -5, 0, 6, 6, C.sky); oval(g, 32, -14, 5, 5, C.sun) }
  else if (name === 'table fan') { oval(g, 0, -12, 36, 36, '#dfe4ff'); for (let k = 0; k < 3; k++) oval(g, Math.cos(k * 2.1) * 15, -12 + Math.sin(k * 2.1) * 15, 15, 9, C.cyan, k * 2.1); oval(g, 0, -12, 6, 6, C.coral); rect(g, -5, 24, 10, 16, '#8a93c4'); rect(g, -24, 38, 48, 9, C.coral, 4) }
  else if (name === 'pair of boots') for (const x of [-28, 14]) { rect(g, x - 9, -34, 24, 54, '#a8522a', 5); poly(g, [x - 9, 12, x + 15, 12, x + 32, 26, x + 32, 34, x - 9, 34], '#a8522a'); rect(g, x - 11, 32, 45, 8, C.night, 3); rect(g, x - 9, -34, 24, 9, C.sun, 3) }
  else if (name === 'ring') { g.strokeStyle = '#e8960f'; g.lineWidth = 11; g.beginPath(); g.arc(0, 10, 26, 0, 7); g.stroke(); g.strokeStyle = C.sun; g.lineWidth = 6; g.beginPath(); g.arc(0, 10, 27, 0, 7); g.stroke(); poly(g, [-14, -22, 0, -40, 14, -22, 0, -8], C.cyan); sparkle(g, 20, -32, 12, C.white) }
  else if (name === 'drink') { rect(g, -17, -26, 34, 68, C.coral, 8); rect(g, -17, -6, 34, 24, C.white); label(g, 'COLA', 0, 7, 11, C.coral); rect(g, -8, -44, 16, 20, C.coral, 3); rect(g, -10, -50, 20, 9, C.sun, 3) }
  else if (name === 'sweet') { poly(g, [-50, -18, -22, 0, -50, 18], C.sun); poly(g, [50, -18, 22, 0, 50, 18], C.sun); oval(g, 0, 0, 28, 22, C.magenta); limb(g, [-14, -14, 4, 16], 6, C.white); limb(g, [2, -18, 18, 10], 6, C.white) }
  else if (name === 'box') { rect(g, -36, -20, 72, 58, C.green, 6); rect(g, -42, -30, 84, 15, '#0f8f6a', 5); rect(g, -16, -25, 32, 5, C.night, 2); g.save(); g.translate(0, 10); oval(g, -7, -4, 9, 9, C.white); oval(g, 7, -4, 9, 9, C.white); poly(g, [-16, 0, 16, 0, 0, 17], C.white); g.restore() }
  else if (name === 'screenshot') { rect(g, -30, -50, 60, 100, C.night, 10); rect(g, -25, -42, 50, 80, C.white, 4); oval(g, 0, -20, 13, 13, '#1fbf6b'); limb(g, [-6, -20, -1, -15, 7, -26], 4, C.white); label(g, 'PAID', 0, 6, 13, '#0f8048'); rect(g, -16, 18, 32, 4, '#b8c0e8', 2); rect(g, -11, 26, 22, 4, '#b8c0e8', 2) }
}
const OFFER: Partial<Record<Meet['kind'], string>> = { ring: 'ring', charity: 'box', buyer: 'screenshot', mistake: 'phone' }
export type Scene = { meet: Meet; me: Player; look: Look; patrol: boolean; awareness: number; reputation: number; time: number; talking: boolean; prize: number }
/** Drawn over the darkened street or room. The camera on the phone frames the right half. */
export function meeting(g: G, s: Scene) {
  const { meet: m, time: t } = s, angry = m.stage === 'dispute', deciding = m.stage === 'guess', offer = m.kind === 'snack' ? (m.amount ? 'drink' : 'sweet') : m.kind === 'seller' ? m.item?.name : OFFER[m.kind]
  fill(g, 'rgba(13,3,48,.66)'); glow(g, 800, 380, 460, angry ? '255,80,110' : '255,220,150', 0.3); oval(g, 640, 606, 520, 26, 'rgba(255,255,255,.07)')
  g.save(); g.translate(452, 602); g.scale(2.25, 2.25); traveller(g, { face: 1, stride: 0, moving: false, time: t, mood: angry ? 'worried' : 'calm' }); g.restore()
  g.save(); g.translate(836, 602); g.scale(2.45, 2.45); if (s.patrol) officer(g, { face: -1, stride: 0, moving: false, time: t, act: 'write' }); else person(g, { ...s.look, prop: undefined, face: -1, time: t, talking: s.talking, mood: m.mood }); g.restore()
  const big = (x: number, y: number, a: number, r: number, name: string) => { g.save(); g.translate(x, y); g.scale(1.35, 1.35); scores(g, 0, 0, a, r, name); g.restore() }
  big(452, 602 - 2.25 * topOf('traveller'), s.me.awareness, s.me.reputation, 'You'); big(836, 602 - 2.45 * (s.patrol ? topOf('hound') : topOf(s.look.species)) + 26, s.awareness, s.reputation, m.name)
  if (offer) { const y = 440 + Math.sin(t * 2) * 6; glow(g, 650, y, 120, '255,240,200', 0.4); rect(g, 584, y - 66, 132, 132, '#fff', 26); rect(g, 584, y + 52, 132, 14, '#d9d2ff', [0, 0, 26, 26]); g.save(); g.translate(650, y - 2); thing(g, offer); g.restore() }
  if (m.truth.code) { const y = 430 + Math.sin(t * 1.6) * 3; rect(g, 965, y - 4, 12, 180, '#5b38ee', 4); rect(g, 912, y - 96, 118, 142, C.night, 14); rect(g, 918, y - 90, 106, 130, C.white, 10); qr(g, 931, y - 80, 80, m.n * 7919 + 12345); label(g, 'SCAN & PAY', 971, y + 14, 11.5, C.night); rect(g, 936, y + 24, 70, 5, C.magenta, 2) }
  const notes = m.tests.filter((k) => m.said[k.id]); notes.forEach((k, i) => { const y = 78 + i * 116, k0 = i % 2 ? '#fff3b8' : C.cream; rect(g, 34, y + 5, 316, 108, 'rgba(13,3,48,.4)', 8); rect(g, 30, y, 316, 108, k0, 8); rect(g, 30, y, 9, 108, C.sun, [8, 0, 0, 8]); label(g, k.ask.toUpperCase(), 54, y + 17, 11.5, '#a8500f', 'left'); wrapped(g, m.said[k.id], 54, y + 37, 280, 13.5, C.night) })
  if (deciding) { rect(g, 440, 84, 420, 62, 'rgba(13,3,48,.4)', 18); rect(g, 440, 78, 420, 62, C.sun, 18); label(g, 'Honest or scammer?', 650, 100, 23, C.night); label(g, `${m.choice === 'yes' ? 'You said yes' : 'You said no'}. A right guess pays ₹${s.prize}.`, 650, 124, 14, '#5a2a00', 'center', 750) }
  if (m.photo) { rect(g, 1068, 92, 170, 34, '#0f8048', 12); label(g, 'PHOTO TAKEN', 1153, 110, 14, C.white) }
}
