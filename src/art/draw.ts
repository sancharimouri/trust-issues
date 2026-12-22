// Small drawing kit for the flat, glowing look: no outlines, hard shade bands, pill highlights, halos.
export type G = CanvasRenderingContext2D
export const C = {
  night: '#0d0330', deep: '#160540', wall: '#2f14a3', lit: '#5b38ee', blue: '#2e5bff', sky: '#38b6ff', cyan: '#3fe8ff',
  magenta: '#d61fbf', pink: '#ff5fa8', coral: '#ff3d5e', orange: '#ff7a1a', sun: '#ffc21a', cream: '#fff3d6',
  green: '#1fbf6b', leaf: '#0f8f6a', scan: '#39ff88', white: '#ffffff',
}
type Fill = string | CanvasGradient

export function rect(g: G, x: number, y: number, w: number, h: number, fill: Fill, r: number | number[] = 0) {
  g.fillStyle = fill; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill()
}
export function oval(g: G, x: number, y: number, rx: number, ry: number, fill: Fill, turn = 0) {
  g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill()
}
export function poly(g: G, points: number[], fill: Fill) {
  g.fillStyle = fill; g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); g.fill()
}
/** Round-ended stroke through the points; the third pair onwards bends the line. */
export function limb(g: G, points: number[], width: number, colour: string) {
  g.strokeStyle = colour; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(points[0], points[1])
  if (points.length === 6) g.quadraticCurveTo(points[2], points[3], points[4], points[5])
  else if (points.length === 8) g.bezierCurveTo(points[2], points[3], points[4], points[5], points[6], points[7])
  else for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.stroke()
}
export function linear(g: G, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s)); return l
}
export function radial(g: G, x: number, y: number, r: number, ...stops: string[]) {
  const l = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s)); return l
}
/** Soft light. `rgb` like '255,61,94'. */
export function glow(g: G, x: number, y: number, r: number, rgb: string, alpha: number) {
  g.save(); g.globalCompositeOperation = 'lighter'
  g.fillStyle = radial(g, x, y, r, `rgba(${rgb},${alpha})`, `rgba(${rgb},${alpha * 0.35})`, `rgba(${rgb},0)`)
  g.fillRect(x - r, y - r, r * 2, r * 2); g.restore()
}
export function clipped(g: G, path: () => void, draw: () => void) { g.save(); g.beginPath(); path(); g.clip(); draw(); g.restore() }
export function sparkle(g: G, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill; g.beginPath()
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, d = i % 2 ? r * 0.22 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
  g.closePath(); g.fill()
}

/** What is on screen, in the units of the pictures. 720 is the height and x = 640 is the middle, on every screen: a wider one shows more at both sides, a narrower one less. `k` is below 1 while a picture that must be seen whole is made smaller to fit. */
export const view = { w: 1280, k: 1, left: 0, right: 1280, top: 0 }
/** Covers everything that is visible. */
export const fill = (g: G, c: string | CanvasGradient) => rect(g, view.left, view.top, view.right - view.left, 720 / view.k, c)
