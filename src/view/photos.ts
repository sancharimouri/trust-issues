// The camera roll: pictures of the game canvas and screenshots of the whole screen, kept in this browser only.
import { view } from '../art/draw.ts'
export type Photo = { id: number; src: string; text: string; proof?: number; wide: boolean }
/** Browsers give a page about 5 MB here, and the saved city needs a little of it. */
const MOST = 36, ROOM = 3_200_000
let roll: Photo[] = []; try { const r = JSON.parse(localStorage.getItem('photos') ?? '[]'); if (Array.isArray(r)) roll = r } catch { /* a broken roll starts empty */ }
export const photos = () => roll as readonly Photo[]
function store() { while (roll.length > MOST || roll.reduce((n, p) => n + p.src.length, 0) > ROOM) roll.pop(); for (;;) try { localStorage.setItem('photos', JSON.stringify(roll)); return } catch { if (!roll.pop()) return } }
export function keep(src: string, text: string, wide: boolean, proof?: number) { const p = { id: Date.now() + Math.random(), src, text, wide, proof }; roll.unshift(p); store(); return p }
export function remove(id: number) { roll = roll.filter((p) => p.id !== id); store() }
export function download(p: Photo) { const a = document.createElement('a'); a.href = p.src; a.download = `trust-issues-${Math.floor(p.id)}.jpg`; a.click() }

/** Part of the game canvas, in the units of the pictures. Only works in the same moment the frame was drawn. */
export function crop(from: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }, width: number) { const c = document.createElement('canvas'), k = (from.height / 720) * view.k; c.width = width; c.height = Math.round((width * r.h) / r.w); c.getContext('2d')!.drawImage(from, (r.x - view.left) * k, (r.y - view.top) * k, r.w * k, r.h * k, 0, 0, c.width, c.height); return c }

let css = ''
/** All styles as text, with the font inside, because a picture of a page may not load anything. */
async function styles() {
  if (css) return css; let all = ''; for (const s of document.styleSheets) for (const r of s.cssRules) { if (r instanceof CSSFontFaceRule) { if (!/U\+0+-0*FF|U\+20A0|U\+20B9|U\+20A/i.test(r.style.getPropertyValue('unicode-range'))) continue; let text = r.cssText; for (const [whole, url] of text.matchAll(/url\("?([^")]+)"?\)/g)) { if (url.startsWith('data:')) continue; const b = await (await fetch(new URL(url, s.href ?? location.href))).blob(); text = text.replace(whole, `url(${await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(b) })})`) } all += text } else all += r.cssText + '\n' } return (css = all)
}
/** The game canvas with everything that lies on top of it. `game` is a copy of the canvas taken right after drawing. */
export async function screenshot(stage: HTMLElement, game: HTMLCanvasElement): Promise<string> {
  const copy = stage.cloneNode(true) as HTMLElement, live = stage.querySelectorAll('canvas'); const width = view.w, small = Math.round(view.w * 0.75); copy.style.position = 'relative'; copy.style.left = copy.style.top = '0'; copy.style.transform = 'none'
  copy.querySelectorAll('canvas').forEach((c, i) => { if (c.id === 'game') { c.remove(); return } const m = document.createElement('img'); m.src = live[i].toDataURL('image/jpeg', 0.8); m.className = c.className; m.id = c.id; c.replaceWith(m) }); copy.querySelectorAll('[hidden], #flash').forEach((e) => e.remove()); copy.querySelectorAll<HTMLElement>('*').forEach((e) => { e.style.animation = 'none'; e.style.transition = 'none' })
  const out = document.createElement('canvas'); out.width = small; out.height = 540; const g = out.getContext('2d')!; g.drawImage(game, 0, 0, small, 540)
  const body = new XMLSerializer().serializeToString(copy), style = (await styles()).replace(/&/g, '&amp;').replace(/</g, '&lt;'), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="720"><foreignObject width="${width}" height="720"><div xmlns="http://www.w3.org/1999/xhtml" style="font:650 16px/1.35 'Montserrat Variable',sans-serif;color:#fff"><style>${style}</style>${body}</div></foreignObject></svg>`
  try { const m = new Image(); m.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await m.decode(); g.drawImage(m, 0, 0, small, 540); return out.toDataURL('image/jpeg', 0.84) } catch { const c = document.createElement('canvas'); c.width = small; c.height = 540; c.getContext('2d')!.drawImage(game, 0, 0, small, 540); return c.toDataURL('image/jpeg', 0.84) } // browsers that refuse pages inside pictures get the scene without the panels
}
