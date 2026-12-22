/** Small seeded random source (mulberry32). Its state is one number, so a city can be saved and resumed exactly. */
export type Dice = { s: number }
export const roll = (d: Dice): number => { d.s = (d.s + 0x6d2b79f5) | 0; let t = Math.imul(d.s ^ (d.s >>> 15), 1 | d.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const int = (d: Dice, lo: number, hi: number) => lo + Math.floor(roll(d) * (hi - lo + 1))
export const pick = <T>(d: Dice, list: readonly T[]): T => list[Math.floor(roll(d) * list.length)]
export const shuffle = <T>(d: Dice, list: readonly T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll(d) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
