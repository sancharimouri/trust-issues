// The hound officers of the city police.
import { C, type G, clipped, limb, oval, poly, rect, sparkle } from './draw.ts'

/** One of Inspector Basset's officers: a large, tired hound. */
export function officer(g: G, p: { face: number; stride: number; moving: boolean; time: number; act: 'walk' | 'frisk' | 'write' | 'look' | 'torch' }) {
  const swing = p.moving ? Math.sin(p.stride) : 0, bob = p.moving ? Math.abs(Math.cos(p.stride)) * 4 : Math.sin(p.time * 2) * 1.2, top = -76 - bob, head = -100 - bob, busy = p.act === 'write' || p.act === 'frisk'
  oval(g, 0, 3, 34, 7, 'rgba(13,3,48,.45)')
  g.save(); g.scale(p.face || 1, 1)
  if (p.act === 'torch') poly(g, [34, top + 26, 210, -96, 210, -4], 'rgba(255,240,170,.2)')
  for (const s of [-1, 1]) { const fx = s * 10 + swing * s * 18, fy = -5 - Math.max(0, swing * s) * 7; limb(g, [s * 9, -30, fx, fy], 13, s < 0 ? '#0d1670' : '#14218a'); oval(g, fx + 4, fy + 1, 13, 7, C.night) }
  limb(g, [-16, top + 12, -28 - swing * 6, top + 26, -24 - swing * 12, top + 42], 11, '#1a2fae')
  const body = () => g.roundRect(-27, top, 54, 56, [20, 20, 12, 12])
  g.fillStyle = '#2e5bff'; g.beginPath(); body(); g.fill()
  clipped(g, body, () => { poly(g, [8, top - 5, 40, top - 5, 40, 0, 14, 0], '#1a35c9'); rect(g, -40, top + 40, 80, 9, C.night); limb(g, [-20, top + 12, -21, top + 26], 4, '#8fb0ff') })
  rect(g, -2, top + 39, 13, 11, C.sun, 3); sparkle(g, -9, top + 20, 9, C.sun)
  // working arm
  const [hx, hy] = p.act === 'frisk' ? [36 + Math.sin(p.time * 16) * 4, top + 40] : p.act === 'write' ? [24, top + 22] : p.act === 'torch' ? [32, top + 26] : [22 + swing * 14, top + 44]
  limb(g, [18, top + 13, 30, top + 26, hx, hy], 11, '#1a35c9'); oval(g, hx, hy, 7, 7, '#ffb27a')
  if (p.act === 'write') { rect(g, 18, top + 8, 20, 16, C.white, 2); for (const i of [0, 1, 2]) rect(g, 21, top + 11 + i * 4, 9 + Math.max(0, Math.sin(p.time * 6 + i)) * 5, 1.8, '#8fa0e8') }
  if (p.act === 'torch') { rect(g, 28, top + 20, 16, 9, C.night, 3); oval(g, 45, top + 24.5, 4, 6, C.cream) }
  // head
  limb(g, [-19, head - 8, -27, head + 8, -23, head + 22], 15, '#a8500f')
  oval(g, 0, head, 27, 24, '#ffb27a'); clipped(g, () => g.ellipse(0, head, 27, 24, 0, 0, 7), () => oval(g, -20, head + 6, 17, 30, '#f0935a'))
  oval(g, 17, head + 10, 20, 13, C.cream); oval(g, 32, head + 4, 7, 5.5, C.night); oval(g, 30, head + 2.5, 2, 1.4, '#8d7eea')
  limb(g, [12, head + 18, 22, head + 21, 30, head + 16], 2.5, '#8a3c10')
  for (const ex of [2, 17]) { oval(g, ex, head - 4, 6, 6.5, C.white); oval(g, ex + (busy ? 1 : 2.2), head - (busy ? 1.5 : 4), 3.1, 3.4, '#0d0330'); rect(g, ex - 7, head - 12, 14, busy ? 9 : p.act === 'look' ? 2 : 6, '#ffb27a') }
  // cap
  rect(g, -25, head - 27, 48, 15, '#14218a', [9, 9, 2, 2]); oval(g, -2, head - 28, 30, 10, '#1a35c9'); oval(g, -9, head - 31, 15, 4, '#5a7bff'); rect(g, 8, head - 16, 30, 6, C.night, 3); sparkle(g, 7, head - 21, 7, C.sun)
  g.restore()
}
