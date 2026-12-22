// The cast. Feet at (0, 0), about 120 tall, drawn facing right. Everything is vector, so the same person works on the street and in a close-up.
import type { Mood, Species } from '../data/places.ts'
import { C, type G, clipped, limb, oval, poly, rect, sparkle } from './draw.ts'

export type { Mood }
export type Outfit = 'coat' | 'suit' | 'apron' | 'hoodie' | 'dress' | 'uniform' | 'rags'
export type Look = { species: Species; coat: number; outfit?: Outfit; mood?: Mood; face?: number; stride?: number; moving?: boolean; time: number; talking?: boolean; prop?: 'flyer' | 'cup' | 'bag' | 'phone' | 'broom' | 'clipboard' | 'case'; look?: number; shadow?: boolean }
/** Light, dark, belly, inner ear. */
const FUR: Record<Species, [string, string, string, string]> = {
  fox: ['#ff9a4a', '#e06a1a', '#ffffff', '#5a1f3c'], rabbit: ['#d8d0ff', '#a498f2', '#ffffff', '#ffb3d6'], bear: ['#b5713a', '#87481a', '#ffd9a8', '#ffb27a'], cat: ['#8f9bd8', '#5f6bb8', '#ffffff', '#ffb3d6'],
  frog: ['#5fdc7a', '#22a862', '#e8ffd0', '#22a862'], owl: ['#a8764a', '#7a4a26', '#ffe9c4', '#7a4a26'], pig: ['#ffb0c8', '#f07fa6', '#ffd6e4', '#f07fa6'], panda: ['#ffffff', '#c9c4ee', '#ffffff', '#1c0a45'],
  mouse: ['#b9bfd6', '#8a90b4', '#ffffff', '#ffb3c8'], tiger: ['#ffb42e', '#ef7f12', '#fff3d6', '#5a1f3c'], penguin: ['#2c3a8c', '#1a2464', '#ffffff', '#1a2464'], dog: ['#f2c48a', '#cf9350', '#fff3e0', '#a8622a'],
}
export const COATS: [string, string][] = [['#2e5bff', '#1a35c9'], ['#1fbf6b', '#0f8f6a'], ['#d61fbf', '#8a0f9e'], ['#ffc21a', '#f0960f'], ['#ff3d5e', '#c21a52'], ['#12c4c0', '#0a8aa0'], ['#8a5cff', '#5b38ee'], ['#ff7a1a', '#d94a10']]
const INK = '#1c0a45'

export function person(g: G, p: Look) {
  const mood = p.mood ?? 'calm', t = p.time + p.coat * 1.7, moving = !!p.moving, stride = p.stride ?? 0, swing = moving ? Math.sin(stride) : 0
  const shiver = mood === 'afraid' || mood === 'nervous' ? Math.sin(t * 34) * (mood === 'afraid' ? 1.1 : 0.45) : 0, breath = Math.sin(t * 2.2)
  const bob = moving ? Math.abs(Math.cos(stride)) * 4 : breath * 1.1, slump = mood === 'sad' ? 5 : mood === 'tired' ? 4 : 0, lean = mood === 'pushy' ? 0.07 : mood === 'afraid' ? -0.07 : mood === 'angry' ? 0.04 : 0
  const [fur, dark, belly, inner] = FUR[p.species], [coat, shade] = COATS[p.coat % COATS.length], outfit = p.outfit ?? 'coat', big = p.species === 'bear' || p.species === 'panda' ? 1.1 : p.species === 'mouse' ? 0.9 : 1
  if (p.shadow !== false) oval(g, 0, 3, 28 * big, 6, 'rgba(13,3,48,.42)')
  g.save(); g.scale((p.face ?? 1) * big, big); g.translate(shiver, 0); g.rotate(lean)
  const top = -71 - bob + slump, head = -95 - bob + slump * 1.6
  tail(g, p.species, fur, dark, belly, Math.sin(t * 3) * 6)
  // legs
  const trouser = outfit === 'suit' ? ['#1c1470', '#2a2092'] : outfit === 'rags' ? ['#4a3a6a', '#5c4a80'] : ['#22107a', '#3320a8']
  for (const s of [-1, 1]) { const fx = s * 9 + swing * s * 16, fy = -4 - Math.max(0, swing * s) * 8; if (outfit === 'dress') limb(g, [s * 8, -24, fx, fy], 8, s < 0 ? dark : fur); else limb(g, [s * 8, -26, fx, fy], 11, trouser[s < 0 ? 0 : 1]); oval(g, fx + 4, fy + 1, 11.5, 6, s < 0 ? '#120640' : C.night); if (s > 0) oval(g, fx + 1, fy - 1.5, 4, 1.6, 'rgba(255,255,255,.35)') }
  // far arm
  const up = mood === 'afraid' || mood === 'happy', wave = Math.sin(t * (mood === 'afraid' ? 18 : 9)) * 4
  const hipL: number[] = mood === 'angry' ? [-17, top + 12, -34, top + 24, -20, top + 38] : up ? [-16, top + 12, -33, top + 2, -31, top - 18 + wave] : [-17, top + 12, -27 - swing * 5, top + 25, -23 - swing * 13, top + 39]
  limb(g, hipL, 10.5, outfit === 'suit' ? '#211c7c' : outfit === 'rags' ? '#6b5a90' : outfit === 'uniform' ? '#c9c4ee' : shade); oval(g, hipL[4], hipL[5], 6.2, 6.2, dark)
  // body
  const hem = outfit === 'dress' ? -14 : -20, wide = outfit === 'dress' ? 33 : 26
  const body = () => { g.moveTo(-13, top); g.quadraticCurveTo(-24, top + 3, -24, top + 18); g.lineTo(-wide, hem - 6); g.quadraticCurveTo(-wide, hem, -wide + 7, hem); g.lineTo(wide - 7, hem); g.quadraticCurveTo(wide, hem, wide, hem - 6); g.lineTo(24, top + 18); g.quadraticCurveTo(24, top + 3, 13, top); g.closePath() }
  const main = outfit === 'suit' ? '#2f2aa0' : outfit === 'rags' ? '#8d7bb0' : outfit === 'uniform' ? C.white : coat, side = outfit === 'suit' ? '#211c7c' : outfit === 'rags' ? '#6b5a90' : outfit === 'uniform' ? '#c9c4ee' : shade
  g.fillStyle = main; g.beginPath(); body(); g.fill()
  clipped(g, body, () => {
    poly(g, [9, top - 4, 50, top - 4, 50, 0, 15, 0], side); limb(g, [-17, top + 11, -19, top + 24], 4, 'rgba(255,255,255,.4)')
    if (outfit === 'suit') { poly(g, [-3, top - 2, 19, top - 2, 9, top + 27], C.white); poly(g, [9, top + 3, 13, top + 8, 11, top + 26, 9, top + 30, 6, top + 26, 5, top + 8], coat); poly(g, [-3, top - 2, 8, top + 27, -2, top + 18], '#403ac0'); rect(g, -16, top + 21, 9, 3, coat, 1) }
    if (outfit === 'coat') { limb(g, [6, top + 6, 7, hem], 2.4, side); for (const y of [16, 28, 40]) oval(g, 2, top + y, 2.3, 2.3, C.white); rect(g, -19, top + 33, 12, 3, side, 1.5) }
    if (outfit === 'apron') { rect(g, -12, top + 13, 30, 60, C.white, 5); rect(g, 9, top + 13, 9, 60, '#d9d2ff'); rect(g, -6, top + 32, 17, 10, '#e6e0ff', 3); limb(g, [-10, top + 14, -7, top], 3, C.white); limb(g, [16, top + 14, 13, top], 3, C.white) }
    if (outfit === 'hoodie') { limb(g, [-10, top + 1, 4, top + 10, 17, top + 1], 7, side); limb(g, [1, top + 8, 0, top + 20], 2, C.white); limb(g, [8, top + 8, 9, top + 18], 2, C.white); rect(g, -10, top + 32, 26, 14, side, 6) }
    if (outfit === 'dress') { for (let i = 0; i < 9; i++) oval(g, -22 + ((i * 17) % 48), top + 14 + ((i * 23) % 40), 2.5, 2.5, 'rgba(255,255,255,.6)'); rect(g, -34, top + 24, 70, 5, C.sun) }
    if (outfit === 'uniform') { rect(g, -34, top + 26, 70, 6, coat); rect(g, -15, top + 11, 10, 7, coat, 2) }
    if (outfit === 'rags') { rect(g, -14, top + 20, 11, 11, '#b08ad0', 2); rect(g, 4, top + 34, 10, 10, '#5a8ad0', 2); limb(g, [-15, top + 25, -2, top + 25], 1.4, INK) }
  })
  // near arm and what it holds
  const talk = p.talking ? Math.sin(t * 7) * 5 : 0
  const arm: number[] = p.prop === 'phone' ? [15, top + 12, 30, top + 20, 27, top + 4] : p.prop && p.prop !== 'bag' && p.prop !== 'case' ? [15, top + 12, 27, top + 24, 36, top + 14 + talk * 0.4] : mood === 'pushy' || p.talking ? [15, top + 12, 30, top + 20, 40, top + 7 + talk] : mood === 'angry' ? [15, top + 12, 34, top + 2, 38, top - 14 + talk] : up ? [15, top + 12, 33, top + 2, 32, top - 18 - wave] : mood === 'nervous' ? [15, top + 12, 25, top + 24, 8, top + 27] : [15, top + 12, 25 + swing * 5, top + 25, 21 + swing * 13, top + 39]
  if (p.prop === 'broom') { limb(g, [38, top - 24, 32, 0], 4, '#a8622a'); poly(g, [24, -14, 41, -14, 46, 3, 17, 3], C.sun); poly(g, [34, -14, 41, -14, 46, 3, 35, 3], '#f0960f') }
  limb(g, arm, 10.5, main); limb(g, [arm[0], arm[1], (arm[0] + arm[2]) / 2 + 1, (arm[1] + arm[3]) / 2], 10.5, main); const [hx, hy] = [arm[4], arm[5]]
  if (p.prop === 'flyer') { g.save(); g.translate(hx + 8, hy - 8); g.rotate(0.1 + talk * 0.015); rect(g, -10, -19, 27, 35, C.white, 3); rect(g, 10, -19, 7, 35, '#d9d2ff', [0, 3, 3, 0]); rect(g, -6, -14, 16, 6, C.coral, 1); for (const k of [0, 1, 2]) rect(g, -6, -4 + k * 5, 14 - k * 3, 2, '#8fa0e8'); g.restore() }
  if (p.prop === 'cup') { rect(g, hx - 1, hy - 17, 14, 18, C.white, [2, 2, 5, 5]); rect(g, hx + 7, hy - 17, 6, 18, '#d9d2ff', [0, 2, 5, 0]); limb(g, [hx + 6, hy - 22, hx + 2 + breath * 2, hy - 29, hx + 8, hy - 36], 2.2, 'rgba(255,255,255,.55)') }
  if (p.prop === 'clipboard') { rect(g, hx - 6, hy - 25, 26, 33, '#a8622a', 3); rect(g, hx - 3, hy - 20, 20, 25, C.white, 1); for (const k of [0, 1, 2, 3]) rect(g, hx, hy - 16 + k * 5, 14 - (k % 2) * 4, 2, '#8fa0e8'); rect(g, hx + 2, hy - 28, 10, 6, '#c9c4ee', 2) }
  if (p.prop === 'phone') { rect(g, hx - 1, hy - 14, 11, 19, INK, 3); rect(g, hx + 1, hy - 12, 7, 14, C.cyan, 1.5) }
  if (p.prop === 'bag') { limb(g, [hx - 4, hy + 2, hx, hy - 4, hx + 6, hy + 2], 2.5, side); rect(g, hx - 10, hy + 3, 22, 20, COATS[(p.coat + 3) % 8][0], 3); rect(g, hx + 4, hy + 3, 8, 20, COATS[(p.coat + 3) % 8][1], [0, 3, 3, 0]) }
  if (p.prop === 'case') { limb(g, [hx - 6, hy + 4, hx, hy - 1, hx + 6, hy + 4], 3, '#5a2a10'); rect(g, hx - 15, hy + 4, 31, 22, '#b5642a', 4); rect(g, hx + 5, hy + 4, 11, 22, '#8a4214', [0, 4, 4, 0]); rect(g, hx - 15, hy + 12, 31, 3, C.sun) }
  oval(g, hx, hy, 6.4, 6.4, p.species === 'panda' ? INK : fur)
  if (outfit === 'coat' && p.coat % 3 === 0) { limb(g, [-12, top + 1, 3, top + 7, 15, top], 8, COATS[(p.coat + 4) % 8][0]) }
  face(g, p, head, mood, t, fur, dark, belly, inner); g.restore()
}

function tail(g: G, s: Species, fur: string, dark: string, belly: string, wag: number) {
  if (s === 'fox') { limb(g, [-14, -32, -44, -26, -52, -46, -42, -68 + wag], 19, dark); limb(g, [-14, -33, -42, -28, -49, -47, -41, -64 + wag], 14, fur); oval(g, -42, -69 + wag, 8, 10, belly, 0.3) }
  else if (s === 'cat') limb(g, [-16, -30, -42, -24, -34, -56, -46, -70 + wag], 7, dark)
  else if (s === 'tiger') { limb(g, [-16, -30, -42, -22, -36, -50, -48, -64 + wag], 9, fur); oval(g, -48, -65 + wag, 5, 6, INK) }
  else if (s === 'mouse') limb(g, [-16, -26, -40, -14, -36, -36, -54, -34 + wag], 4, '#ffb3c8')
  else if (s === 'dog') limb(g, [-18, -38, -32, -44, -36, -60 + wag * 1.6], 9, dark)
  else if (s === 'rabbit') oval(g, -26, -30, 9, 9, belly); else if (s === 'pig') limb(g, [-20, -34, -34, -40, -26, -48, -36, -50 + wag * 0.5], 4, dark)
}

function face(g: G, p: Look, y: number, mood: Mood, t: number, fur: string, dark: string, belly: string, inner: string) {
  const s = p.species, rx = s === 'mouse' ? 26 : s === 'pig' || s === 'panda' || s === 'bear' ? 31 : 29, ry = s === 'frog' ? 21 : 24, flop = mood === 'sad' || mood === 'afraid' ? 0.35 : 0, tw = Math.max(0, Math.sin(t * 1.3) - 0.96) * 5
  // ears behind the head
  if (s === 'fox' || s === 'cat' || s === 'tiger') for (const k of [-1, 1]) { g.save(); g.translate(k * 17, y - 15); g.rotate(k * (0.12 + flop + tw)); if (s === 'tiger') { oval(g, 0, -8, 10, 11, k < 0 ? fur : dark); oval(g, 0, -7, 5, 6, inner) } else { const h = s === 'fox' ? 30 : 22; poly(g, [-12, 4, 12, 4, k * 3, -h], k < 0 ? fur : dark); poly(g, [-6, 2, 6, 2, k * 2, -h + 10], inner) } g.restore() }
  if (s === 'rabbit') for (const k of [-1, 1]) { g.save(); g.translate(k * 10, y - 18); g.rotate(k * (0.12 + flop * 2) + tw); oval(g, 0, -23, 8.5, 26, k < 0 ? fur : dark); oval(g, 0, -21, 4, 18, inner); g.restore() }
  if (s === 'bear' || s === 'panda') for (const k of [-1, 1]) { oval(g, k * 22, y - 18, 10.5, 10.5, s === 'panda' ? INK : k < 0 ? fur : dark); if (s === 'bear') oval(g, k * 22, y - 17, 5.5, 5.5, inner) }
  if (s === 'mouse') for (const k of [-1, 1]) { oval(g, k * 23, y - 17, 15.5, 15.5, k < 0 ? fur : dark); oval(g, k * 23, y - 16, 10, 10, inner) }
  if (s === 'pig') for (const k of [-1, 1]) poly(g, [k * 10, y - 20, k * 27, y - 14, k * 24, y - 32], k < 0 ? fur : dark)
  if (s === 'owl') for (const k of [-1, 1]) poly(g, [k * 8, y - 18, k * 25, y - 10, k * 25, y - 33], k < 0 ? fur : dark)
  // head
  oval(g, 0, y, rx, ry, fur)
  clipped(g, () => g.ellipse(0, y, rx, ry, 0, 0, 7), () => {
    oval(g, rx - 2, y + 6, 14, ry + 6, dark)
    if (s === 'penguin') { oval(g, 1, y + 6, 15, 18, belly); oval(g, 18, y + 5, 14, 18, belly) } else if (s === 'owl') { oval(g, -2, y - 1, 15, 16, belly); oval(g, 20, y - 1, 14, 16, belly) } else if (s === 'frog') rect(g, -40, y + 7, 90, 30, belly); else if (s !== 'pig') oval(g, 12, y + 15, s === 'fox' ? 23 : 18, 12, belly)
    if (s === 'panda') { oval(g, -4, y - 1, 11, 12, INK, 0.4); oval(g, 21, y - 1, 10, 12, INK, -0.4) }
    if (s === 'tiger') { for (const k of [-10, 6, 22]) limb(g, [k, y - 26, k - 1, y - 15], 4.5, INK); limb(g, [-32, y + 2, -20, y + 4], 4.5, INK); limb(g, [-31, y + 11, -21, y + 11], 4.5, INK) }
    if (s === 'dog') oval(g, -7, y - 4, 13, 14, inner); if (s === 'cat') limb(g, [4, y - 26, 8, y - 14], 5, belly)
  })
  if (s === 'dog') for (const k of [-1, 1]) limb(g, [k * 22, y - 14, k * 33, y - 4, k * (30 - flop * 6), y + 14], 13, k < 0 ? inner : '#7d4419')
  if (s === 'frog') for (const ex of [-9, 17]) oval(g, ex, y - 18, 12.5, 12.5, ex < 0 ? fur : dark)
  // eyes
  const eyeY = s === 'frog' ? y - 19 : y - 3, r = s === 'owl' ? 1.35 : 1, [e1, e2] = s === 'frog' ? [-9, 17] : s === 'owl' ? [-2, 20] : [-3, 20], blink = (t % 4.1) > 3.98 || (mood === 'nervous' && t % 1.3 > 1.22)
  const dart = mood === 'nervous' ? Math.sign(Math.sin(t * 2.7)) * 3 : 0, gaze = (p.look ?? 1) * 2 + dart, wide = mood === 'afraid' || mood === 'shocked' ? 1.24 : mood === 'pushy' ? 1.1 : 1
  for (const [i, ex] of [e1, e2].entries()) {
    if (blink) { limb(g, [ex - 5, eyeY, ex + 5, eyeY], 2.8, s === 'panda' ? C.white : INK); continue }
    if (mood === 'happy') { limb(g, [ex - 6, eyeY + 2, ex, eyeY - 6, ex + 6, eyeY + 2], 3.4, s === 'panda' ? C.white : INK); continue }
    oval(g, ex, eyeY, 7 * r * wide, 7.8 * r * wide, C.white); oval(g, ex + gaze, eyeY + (mood === 'sad' ? 2 : 0.6), (mood === 'afraid' || mood === 'shocked' ? 2.6 : 3.9) * r, (mood === 'afraid' || mood === 'shocked' ? 2.8 : 4.4) * r, C.night); oval(g, ex + gaze + 1.3, eyeY - 1.6, 1.5, 1.5, C.white)
    if (mood === 'tired') { g.fillStyle = s === 'panda' ? '#3a2470' : dark; g.beginPath(); g.ellipse(ex, eyeY - 0.4, 7.8 * r, 8.6 * r, 0, Math.PI, 0); g.fill(); limb(g, [ex - 7 * r, eyeY, ex + 7 * r, eyeY], 2.2, INK); limb(g, [ex - 5, eyeY + 11 * r, ex + 4, eyeY + 11.5 * r], 1.6, 'rgba(28,10,69,.35)') }
    if (mood === 'stern') limb(g, [ex - 8, eyeY - 7.5 * r, ex + 8, eyeY - 7.5 * r], 3.8, s === 'panda' ? C.white : INK); if (mood === 'shocked') limb(g, [ex - 5, eyeY - 14 * r, ex, eyeY - 16 * r, ex + 5, eyeY - 14 * r], 2.6, INK)
    if (mood === 'angry' || mood === 'pushy') { const k = i ? -1 : 1; limb(g, [ex - 7, eyeY - (k > 0 ? 11 : 6) * (mood === 'angry' ? 0.95 : 1.15), ex + 7, eyeY - (k > 0 ? 6 : 11) * (mood === 'angry' ? 0.95 : 1.15)], 3.4, INK) }
    if (mood === 'sad' || mood === 'nervous') { const k = i ? 1 : -1; limb(g, [ex - 6, eyeY - 10 - k * 2.5, ex + 6, eyeY - 10 + k * 2.5], 3, INK) }
  }
  // nose, beak and mouth
  const mx = 13, my = y + 15, open = p.talking ? 2.2 + Math.abs(Math.sin(t * 9)) * 4.5 : mood === 'afraid' ? 5 : mood === 'shocked' ? 6 : 0
  if (s === 'penguin' || s === 'owl') { const w = s === 'owl' ? 6 : 9; if (open) poly(g, [10 - w * 0.6, y + 9, 10 + w * 0.8, y + 9, 12, y + 13 + open], '#c25a00'); poly(g, [10 - w, y + 4, 10 + w, y + 4, 13, y + (s === 'owl' ? 16 : 13)], C.sun); poly(g, [11, y + 4, 10 + w, y + 4, 13, y + (s === 'owl' ? 16 : 13)], '#f0960f'); if (mood === 'sad') limb(g, [28, y + 4, 29, y + 12], 4, C.sky); return }
  if (s === 'pig') { oval(g, 13, y + 9, 11, 8, dark); oval(g, 9.5, y + 9, 2, 3, '#a03a64'); oval(g, 16.5, y + 9, 2, 3, '#a03a64') } else if (s === 'frog') { oval(g, 5, y - 2, 1.4, 1.4, '#0f7f4a'); oval(g, 11, y - 2, 1.4, 1.4, '#0f7f4a') } else { oval(g, 13, y + 7, s === 'dog' || s === 'bear' ? 6 : 4.4, s === 'dog' || s === 'bear' ? 4.4 : 3.2, s === 'mouse' || s === 'rabbit' || s === 'cat' ? '#ff6f9f' : INK); oval(g, 11.5, y + 5.8, 1.5, 0.9, 'rgba(255,255,255,.7)') }
  const m = s === 'pig' ? my + 5 : s === 'frog' ? my - 5 : my, w = s === 'frog' ? 15 : 7.5
  if (open) { oval(g, mx, m + 1, w * 0.72, open, '#7a0f3c'); oval(g, mx, m + 1 + open * 0.45, w * 0.45, open * 0.45, C.coral) } else limb(g, mood === 'sad' || mood === 'angry' ? [mx - w, m + 3, mx, m - 3, mx + w, m + 3] : mood === 'nervous' ? [mx - w, m, mx - 2, m + 3, mx + 3, m - 3, mx + w, m] : mood === 'happy' || mood === 'glad' || mood === 'pushy' ? [mx - w, m - 1, mx, m + (mood === 'happy' ? 7 : 4.5), mx + w, m - 2] : mood === 'tired' ? [mx - w * 0.8, m + 2, mx, m + 0.4, mx + w * 0.8, m + 2.4] : [mx - w * 0.75, m + 1, mx, m + 1.4, mx + w * 0.75, m + 0.8], 2.5, INK)
  if (s === 'mouse' || s === 'cat' || s === 'tiger') for (const k of [-3, 2]) limb(g, [26, y + 9 + k, 38, y + 8 + k * 2], 1.5, 'rgba(28,10,69,.45)')
  if (mood === 'sad') limb(g, [27, y + 5, 28, y + 12 + Math.sin(t * 2) * 2], 4.5, C.sky); if (mood === 'nervous' || mood === 'afraid') { const f = (t * 0.7) % 1; g.save(); g.globalAlpha = 1 - f; oval(g, -20, y - 14 + f * 20, 3, 4.6, C.cyan); g.restore() }
  if (mood === 'happy' || s === 'pig') { oval(g, -9, y + 8, 5, 3, 'rgba(255,80,120,.4)'); oval(g, 25, y + 8, 4, 3, 'rgba(255,80,120,.4)') } if (mood === 'angry') for (const k of [0, 1]) limb(g, [-20 + k * 6, y - 30 - k * 3, -22 + k * 7, y - 37 - k * 3], 3, C.coral)
}

/** You: a raccoon with a suitcase, just off the train. */
export function traveller(g: G, p: { face: number; stride: number; moving: boolean; running?: boolean; time: number; mood?: 'calm' | 'hurt' | 'happy' | 'worried' }) {
  const swing = p.moving ? Math.sin(p.stride) : 0, bob = p.moving ? Math.abs(Math.cos(p.stride)) * (p.running ? 6 : 4) : Math.sin(p.time * 2.4) * 1.3, hip = -26, chest = -54 - bob, head = -87 - bob, wag = Math.sin(p.time * 3 + p.stride) * 7
  oval(g, 0, 3, 32, 6.5, 'rgba(13,3,48,.45)'); g.save(); g.scale(p.face, 1); if (p.running) g.rotate(0.09)
  const tail = [-10, hip - 4, -44, hip + 8, -50, hip - 34 + wag, -34, hip - 52 + wag]; limb(g, tail, 19, '#a99cf5'); g.setLineDash([9, 13]); g.lineCap = 'butt'; g.strokeStyle = '#3a2391'; g.beginPath(); g.moveTo(tail[0], tail[1]); g.bezierCurveTo(tail[2], tail[3], tail[4], tail[5], tail[6], tail[7]); g.stroke(); g.setLineDash([])
  const step = (s: number, c: string) => { const fx = s * 8 + swing * s * (p.running ? 23 : 17), fy = -4 - Math.max(0, swing * s) * (p.running ? 12 : 7); limb(g, [s * 7, hip, fx - 2, (hip + fy) / 2, fx, fy], 10, c); oval(g, fx + 4, fy + 1, 10, 5.5, c) }
  step(-1, '#22107a')
  const cx = -24 - swing * 12, cy = chest + 28; limb(g, [-13, chest - 6, -26 - swing * 5, chest + 10, cx, cy], 8, '#0a8aa0'); limb(g, [cx - 6, cy + 5, cx, cy, cx + 6, cy + 5], 3, '#5a2a10'); rect(g, cx - 16, cy + 5, 33, 24, '#b5642a', 5); rect(g, cx + 6, cy + 5, 11, 24, '#8a4214', [0, 5, 5, 0]); rect(g, cx - 16, cy + 13, 33, 3.5, C.sun); rect(g, cx - 12, cy + 19, 8, 6, C.coral, 1); oval(g, cx + 1, cy + 22, 3, 3, C.cyan)
  step(1, '#3320a8')
  oval(g, 0, chest + 4, 21, 30, '#12c4c0'); clipped(g, () => g.ellipse(0, chest + 4, 21, 30, 0, 0, 7), () => { rect(g, -40, chest - 40, 30, 90, '#0a93b0'); for (let i = -2; i < 3; i++) rect(g, -40, chest + 4 + i * 13, 90, 5, '#0d4f9e') })
  limb(g, [-13, chest - 14, 14, chest + 16], 4.5, C.sun); rect(g, 5, chest + 12, 20, 15, C.orange, 4); rect(g, 5, chest + 12, 20, 6, '#ffa04a', [4, 4, 0, 0])
  const ay = chest - 8, lift = p.mood === 'happy' ? -26 : 23; limb(g, [12, ay, 23 + swing * 6, ay + lift / 2, 21 + swing * 13, ay + lift], 8, '#0fb0c0'); oval(g, 21 + swing * 13, ay + lift, 6, 6, C.white)
  limb(g, [-12, head + 25, -30, head + 24 + wag * 0.5, -42 - Math.abs(swing) * 9, head + 33 + wag], 9, '#d92a58'); limb(g, [-14, head + 24, 0, head + 31, 14, head + 23], 10, C.coral)
  oval(g, -21, head - 19, 11, 12, '#8d7eea', -0.4); oval(g, 21, head - 19, 11, 12, '#b9aeff', 0.4); oval(g, 21, head - 18, 6, 7, C.pink, 0.4); oval(g, 0, head, 34, 27, '#c9c0ff')
  clipped(g, () => g.ellipse(0, head, 34, 27, 0, 0, 7), () => { oval(g, -24, head + 4, 20, 34, '#a498f2'); oval(g, 9, head + 21, 21, 14, C.white); limb(g, [-32, head + 5, -8, head - 7, 9, head + 1, 36, head - 5], 19, '#1c0a55'); limb(g, [2, head - 26, 9, head - 12], 5, C.white) })
  const blink = p.time % 3.7 > 3.58
  for (const ex of [-4, 20]) { if (p.mood === 'hurt') { limb(g, [ex - 5, head - 5, ex + 5, head + 3], 3, C.white); limb(g, [ex + 5, head - 5, ex - 5, head + 3], 3, C.white) } else if (blink) limb(g, [ex - 5, head, ex + 5, head], 3, C.white); else if (p.mood === 'happy') limb(g, [ex - 5, head + 2, ex, head - 5, ex + 5, head + 2], 3.2, C.white); else { oval(g, ex, head - 1, 7, 7.5, C.white); oval(g, ex + 2.3, head - 0.5, 3.6, 4, '#0d0330'); oval(g, ex + 3.4, head - 3, 1.4, 1.4, C.white); if (p.mood === 'worried') limb(g, [ex - 6, head - (ex < 0 ? 9 : 13), ex + 6, head - (ex < 0 ? 13 : 9)], 3, C.white) } }
  oval(g, 12, head + 10, 5, 3.6, '#1c0a55'); oval(g, 11, head + 9, 1.6, 1, '#8d7eea'); if (p.mood === 'happy') limb(g, [6, head + 17, 12, head + 22, 18, head + 16], 2.4, '#1c0a55')
  oval(g, -7, head - 24, 26, 10, C.magenta, -0.16); oval(g, -13, head - 28, 17, 5, '#ff62d8', -0.16); limb(g, [-7, head - 33, -4, head - 39], 4, C.magenta); rect(g, -24, head - 20, 38, 4, '#8a0f9e', 2); g.restore()
}
export const starburst = sparkle
