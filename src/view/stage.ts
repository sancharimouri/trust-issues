// Puts the painted city on the graphics card: depth layers, day and night, bloom and drifting dust.
import { Application, CanvasSource, Container, Particle, ParticleContainer, Sprite, Texture, TilingSprite } from 'pixi.js'
import { AdvancedBloomFilter } from 'pixi-filters'
import { DISTRICTS, DISTRICT_W, startOf, widthOf, type Row } from '../data/places.ts'
import { C, type G, limb, oval, poly, rect, view } from '../art/draw.ts'
import { GROUND, SKYLINE_W, VIEW, clouds, nightness, sky, skyline, streetSlice } from '../art/street.ts'

/** In the street the city moves up, so that the road fits above the panel. */
export const LIFT = 74
/** Where the panel at the bottom begins. */
const PANEL = 616
const canvas = (w: number, h: number, k: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d')!; g.scale(k, k); return { c, g } }
const paint = (w: number, k: number, draw: (g: G) => void) => { const { c, g } = canvas(w, VIEW.h, k); draw(g); return Texture.from(c) }
const blend = (a: number[], b: number[], k: number) => a.reduce((n, v, i) => (n << 8) + Math.round(v * (1 - k) + b[i] * k), 0)

export async function createStage(host: HTMLElement) {
  const probe = document.createElement('canvas').getContext('webgl2'), info = probe?.getExtension('WEBGL_debug_renderer_info'), gpu = probe ? String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER)) : ''
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  /** Without a graphics card, effects are switched off so that the game still runs. */
  const basic = !probe || /swiftshader|llvmpipe|software/i.test(gpu), R = basic ? 1 : 1.5
  const app = new Application(); await app.init({ width: VIEW.w, height: VIEW.h, resolution: R, background: C.night, preference: basic ? 'canvas' : 'webgl', autoStart: false, antialias: false }); host.prepend(app.canvas); app.canvas.id = 'game'
  const world = new Container(), lit = new Container(); app.stage.addChild(world); world.addChild(lit) // only the city glows: people and paper stay crisp
  const live = (c: HTMLCanvasElement) => new Texture({ source: new CanvasSource({ resource: c }) }), air = canvas(VIEW.w, VIEW.h, 1), airSprite = new Sprite(live(air.c)); lit.addChild(airSprite)
  const strips: { s: TilingSprite; k: number }[] = [], strip = (draw: (g: G) => void, k = 1, into = lit) => { const s = new TilingSprite({ texture: paint(SKYLINE_W, k, draw), width: VIEW.w * k, height: VIEW.h * k }); s.scale.set(1 / k); into.addChild(s); strips.push({ s, k }); return { s, k } }
  const cloud = strip(clouds), far = strip((g) => skyline(g, 0, 'day')), farLight = strip((g) => skyline(g, 0, 'light')), near = strip((g) => skyline(g, 1, 'day'), R), nearLight = strip((g) => skyline(g, 1, 'light'), R)
  const bridge = strip((g) => { for (let x = 120; x < SKYLINE_W; x += 512) { rect(g, x - 11, 262, 22, 320, '#5b38ee'); rect(g, x + 2, 262, 9, 320, '#3a1cc0'); poly(g, [x - 36, 262, x + 36, 262, x + 11, 288, x - 11, 288], '#4a28cc') } rect(g, 0, 246, SKYLINE_W, 11, '#8a68ff'); rect(g, 0, 256, SKYLINE_W, 8, '#4a28cc') })
  const tram = new Sprite(paint(420, R, (g) => { for (const x of [6, 208]) { rect(g, x, 192, 196, 52, C.coral, 17); rect(g, x, 222, 196, 22, '#c21a52', [0, 0, 17, 17]); rect(g, x, 217, 196, 5, C.white); for (let k = 0; k < 5; k++) rect(g, x + 14 + k * 35, 200, 27, 15, '#ffe9a8', 5) } limb(g, [200, 226, 210, 226], 7, C.night); oval(g, 402, 228, 5, 5, '#fffbe0') })); tram.scale.set(1 / R); lit.addChild(tram)
  const street = new Container(), glowing = new Container(); lit.addChild(street, glowing)
  const cast = canvas(VIEW.w, VIEW.h, R), castSprite = new Sprite(live(cast.c)); castSprite.scale.set(1 / R); world.addChild(castSprite)
  const dot = canvas(8, 8, 1); oval(dot.g, 4, 4, 4, 4, '#ffe9a8'); const dotTexture = Texture.from(dot.c), dust = new ParticleContainer({ dynamicProperties: { position: true, color: true } }); world.addChild(dust)
  const motes = Array.from({ length: basic ? 0 : 90 }, (_, i) => { const p = new Particle({ texture: dotTexture, x: (i * 397) % VIEW.w, y: 120 + ((i * 211) % 440), scaleX: 0.2 + (i % 4) * 0.09, scaleY: 0.2 + (i % 4) * 0.09, alpha: 0 }); dust.addParticle(p); return p })
  const bloom = new AdvancedBloomFilter({ threshold: 0.72, bloomScale: 0.5, brightness: 1, blur: 7, quality: 4 }); if (!basic) lit.filters = [bloom]

  const slices = new Map<string, { day?: Sprite; light?: Sprite }>(); let painted = -9, spare = 0
  /** What is on screen is painted at once. What is coming is painted one picture per frame, so the view never stutters. */
  const slice = (row: Row, n: number, now: boolean) => {
    const key = `${row}${n}`, part = DISTRICT_W / VIEW.w, d = DISTRICTS.find((q) => q.row === row && n >= q.at * part && n < (q.at + (q.wide ?? 1)) * part); if (!d) return; const s = slices.get(key) ?? {}; slices.set(key, s)
    for (const pass of ['day', 'light'] as const) if (!s[pass] && (now || spare-- > 0)) { const p = new Sprite(paint(VIEW.w, R, (g) => streetSlice(g, d.id, n - d.at * part, pass))); p.scale.set(1 / R); p.x = n * VIEW.w; (pass === 'day' ? street : glowing).addChild(p); s[pass] = p }
    return key
  }
  /** A new screen shape: the pictures that cover the screen get its width. */
  const resize = () => {
    app.renderer.resize(view.w, VIEW.h); painted = -9; for (const { s, k } of strips) s.width = view.w * k
    for (const [q, s, k] of [[air, airSprite, 1], [cast, castSprite, R]] as const) { q.c.width = view.w * k; s.texture.destroy(true); s.texture = live(q.c) }
  }
  return {
    basic, gpu, g: cast.g, app,
    /** Starts an empty picture. */
    clear() { if (cast.c.width !== view.w * R) resize(); cast.g.setTransform(1, 0, 0, 1, 0, 0); cast.g.clearRect(0, 0, cast.c.width, cast.c.height) },
    /** Sets where x = 0 is. With `whole`, a narrow screen makes the picture smaller and keeps its foot on the panel, so that nothing is cut off. */
    look(whole: boolean) { const k = whole ? Math.min(1, view.w / VIEW.w) : 1, half = view.w / 2; Object.assign(view, { k, left: 640 - half / k, right: 640 + half / k, top: PANEL - PANEL / k }); cast.g.setTransform(R * k, 0, 0, R * k, R * (half - 640 * k), R * PANEL * (1 - k)) },
    /** `indoors` covers the city, so its layers rest. `zoom` pushes the camera towards (x, y). */
    render(row: Row, camera: number, hour: number, time: number, opt: { indoors: boolean; zoom: number; x: number; y: number; calm: boolean; train: boolean; soon?: number }) {
      const edge = (view.w - VIEW.w) / 2; camera -= edge // from here on, 0 is the left edge of the screen
      const n = nightness(hour), day = [255, 255, 255], dusk = Math.max(0, 1 - Math.abs(hour - 18.4) / 1.6), tint = (night: number[]) => blend(blendList(day, [255, 196, 190], dusk * 0.5), night, n)
      dust.visible = !opt.indoors && !basic && !opt.train; const lift = opt.train ? 0 : LIFT; airSprite.y = lift; lit.y = -lift + (opt.train && !opt.calm ? Math.sin(time * 9) * 0.8 + Math.max(0, Math.sin(time * 5.2) - 0.9) * 16 : 0); if (basic) cloud.s.visible = farLight.s.visible = false
      if (!opt.indoors) {
        if (Math.abs(hour - painted) > 0.06) { painted = hour; sky(air.g, hour, view.w); airSprite.texture.source.update() }
        const slide = (l: { s: TilingSprite; k: number }, by: number) => { l.s.tilePosition.x = -((camera * by) % SKYLINE_W) * l.k }
        cloud.s.tilePosition.x = -((camera * 0.05 + (opt.calm ? 0 : time * 5)) % SKYLINE_W); cloud.s.alpha = 0.9 - n * 0.68; for (const l of [far, farLight]) slide(l, 0.15); for (const l of [near, nearLight]) slide(l, 0.35); slide(bridge, 0.5); const wild = row === 'lower' ? Math.max(0, Math.min(1, (camera + view.w / 2 - startOf('road')) / 1600, (startOf('road') + widthOf('road') - camera - view.w / 2) / 1600)) : 0; near.s.alpha = bridge.s.alpha = 1 - wild * 0.94; tram.alpha = 1 - wild; far.s.alpha = 1 - wild * 0.45
        far.s.tint = tint([128, 58, 200]); near.s.tint = tint([92, 58, 204]); bridge.s.tint = tint([150, 120, 230]); farLight.s.alpha = n * 0.8 * (1 - wild * 0.45); nearLight.s.alpha = n * (1 - wild); glowing.alpha = n
        const lap = view.w + 2120, pass = (time * 190) % lap; tram.x = pass - 500 - ((camera * 0.5) % 1); tram.visible = pass < view.w + 620 && !opt.calm
        const keep = new Set<string>(), want = (from: number, to: number, now: boolean) => { for (let k = Math.max(0, Math.floor(from / VIEW.w)); k <= Math.floor(to / VIEW.w); k++) { const key = slice(row, k, now); if (key) keep.add(key) } }
        spare = 1; want(camera, camera + view.w - 1, true); want(camera - VIEW.w * 0.4, camera + view.w + VIEW.w * 0.4, false); if (opt.soon !== undefined) want(opt.soon - edge, opt.soon - edge + view.w, false)
        for (const [key, s] of slices) { if (!keep.has(key)) { for (const p of [s.day, s.light]) p?.destroy({ texture: true, textureSource: true }); slices.delete(key) } else if (s.day) s.day.tint = tint([122, 108, 214]) }
        street.x = glowing.x = -camera; for (const p of motes) { p.y -= 0.16; p.x = (p.x + Math.sin(time + p.y * 0.02) * 0.2 + view.w) % view.w; if (p.y < 110) p.y = GROUND; p.alpha = n * 0.55 }
      }
      lit.visible = !opt.indoors; bloom.bloomScale = n * 0.42; bloom.enabled = n > 0.02; bloom.threshold = 0.74
      world.scale.set(opt.zoom); world.position.set((opt.x + edge) * (1 - opt.zoom), opt.y * (1 - opt.zoom)); castSprite.texture.source.update(); app.render()
    },
  }
}
const blendList = (a: number[], b: number[], k: number) => a.map((v, i) => v * (1 - k) + b[i] * k)
export type Stage = Awaited<ReturnType<typeof createStage>>
