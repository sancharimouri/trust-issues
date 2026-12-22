// The phone in your hand. It is ordinary page content on top of the game, so it works in the street, in buildings and in the middle of a conversation.
import qrcode from 'qrcode-generator'
import { DISTRICTS, PLACES, STOPS, place, type DistrictId } from '../data/places.ts'
import { HALLS } from '../data/halls.ts'
import { DAY, company, day, fareTo, type Action, type City, type News, type Player } from '../rules/city.ts'
import type { FacetData } from '../rules/lies.ts'
import { rs } from '../rules/meet.ts'
import { crop, download, photos, remove, type Photo } from './photos.ts'

export type Box = { x: number; y: number; w: number; h: number }
export type Api = { city: () => City; me: () => Player; send: (a: Action) => News[]; /** The agency whose counter you are standing at. */ agency: () => string; aim: (selfie: boolean) => Box; shoot: (selfie: boolean) => void; screenshot: () => void; map: () => void; cab: () => void; mute: () => boolean; muted: () => boolean; click: () => void; beep: () => void; blocked: () => string }
type App = 'home' | 'pay' | 'scan' | 'code' | 'camera' | 'photos' | 'cab' | 'places' | 'me' | 'bag'
const VIEW = { w: 270, h: 360 }
const el = (tag: string, cls = '', ...kids: (Node | string)[]) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e }
const button = (cls: string, run: () => void, ...kids: (Node | string)[]) => { const b = el('button', cls, ...kids) as HTMLButtonElement; b.type = 'button'; b.onclick = run; return b }
const svg = (inner: string, box = 24) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${box} ${box}`); s.innerHTML = inner; return s }
const GLYPH: Record<string, string> = {
  pay: '<path d="M6 4h12M6 9h12M7 4c8 0 8 9 0 9h-.5L15 21"/>', scan: '<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10"/>', code: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M18 18v2h2M14 20h1"/>', camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/>',
  photos: '<path d="M4 5h16v14H4z"/><path d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1.4"/>', map: '<path d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.500C5 14.600 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.400"/>', cab: '<path d="M4 17v-4l2-6h12l2 6v4zM10 7V4h4v3M4 13h16"/><circle cx="7.500" cy="17.500" r="1.700"/><circle cx="16.500" cy="17.500" r="1.700"/>',
  places: '<path d="M4 21V9l8-5 8 5v12M4 21h16M9 21v-6h6v6M9 11h.01M15 11h.01"/>', me: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20.500c1-5 14-5 15 0"/>', bag: '<path d="M5 8h14l1 13H4zM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/>', sound: '<path d="M4 10v4h3l5 4V6L7 10zM16 9c1.600 2 1.600 4 0 6M18.500 6.500c3.200 3.400 3.200 7.600 0 11"/>', silent: '<path d="M4 10v4h3l5 4V6L7 10zM16 10l5 5M21 10l-5 5"/>', back: '<path d="m15 5-7 7 7 7"/>', flip: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
}
const glyph = (name: string) => svg(`<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${GLYPH[name]}</g>`)
const APPS: [App | 'map' | 'sound', string][] = [['photos', 'Photos'], ['cab', 'Cab'], ['map', 'Map'], ['places', 'Places'], ['me', 'Profile'], ['bag', 'Bag'], ['code', 'My QR'], ['sound', 'Sound']], DOCK: [App, string][] = [['pay', 'Pay'], ['scan', 'Scan'], ['camera', 'Camera']]
/** Your own code. The text inside means nothing outside the game, so scanning it with a real phone can never pay anybody. */
export function myCode() { const q = qrcode(0, 'M'); q.addData('trustcity:pay?to=you@trust'); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; const s = svg(`<path d="${d}" fill="#1c0a55"/>`, n); s.setAttribute('shape-rendering', 'crispEdges'); return s }

export function createPhone(host: HTMLElement, api: Api) {
  let app: App = 'home', open: Photo | null = null, selfie = false, live: HTMLCanvasElement | null = null, focus = 0, found = false, drawn = '', scanned: number | undefined
  const screen = el('div', 'screen'), body = el('div', 'body'), clock = el('b'), battery = el('i', 'battery'), status = el('div', 'status', clock, el('span', '', '5G', el('i', 'bars'), battery)), home = button('homebar', () => (app === 'home' ? hide() : show('home'))); home.setAttribute('aria-label', 'Home')
  const side = button('side', () => api.screenshot()); side.title = 'Screenshot (X)'; side.setAttribute('aria-label', 'Take a screenshot'); screen.append(status, el('div', 'island', el('i')), body, home); host.append(el('div', 'side two'), side, screen)
  const hide = () => { host.hidden = true; live = null; api.click() }
  function show(to: App) { app = to; open = null; focus = 0; found = false; host.hidden = false; api.click(); render(); body.animate?.([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'cubic-bezier(.2,1.3,.4,1)' }) }
  const page = (title: string, ...kids: (Node | string)[]) => { const back = button('back', () => (open ? ((open = null), render()) : show('home')), glyph('back')); back.setAttribute('aria-label', 'Back'); return [el('header', '', back, el('h3', '', title)), el('div', 'page', ...kids)] }
  const view = () => { live = document.createElement('canvas'); live.width = VIEW.w * 1.5; live.height = VIEW.h * 1.5; live.className = 'live'; return live }
  const row = (a: string, b: string, note = '', cls = '') => el('li', cls, el('div', '', el('strong', '', a), el('small', '', note)), el('b', '', b))
  const answer = (test: string) => { if (api.me().meet?.tests.some((t) => t.id === test)) api.send({ do: 'ask', test }) }
  const settle = (move: 'yes' | 'no') => { hide(); api.send({ do: move }) }

  const PAGES: Record<App, () => Node[]> = {
    home() {
      const me = api.me(), icon = ([id, name]: [string, string], cls = '') => button(`app ${cls}`, () => { if (id === 'map') { hide(); api.map() } else if (id === 'sound') { api.mute(); render() } else show(id as App) }, el('i', `icon ${id}`, glyph(id === 'sound' && api.muted() ? 'silent' : id)), el('span', '', name)); const last = photos()[0]
      const widget = button('widget', () => show('pay'), el('small', '', 'TrustPay balance'), el('strong', '', rs(me.wallet)), el('span', '', me.meet?.kind === 'mistake' ? '1 request waiting' : me.safe ? `${rs(me.safe)} in the bank` : 'you@trust')), pic = button('widget pic', () => show('photos'), el('small', '', last ? '' : 'No photos yet')); if (last) pic.style.backgroundImage = `url(${last.src})`; pic.setAttribute('aria-label', 'Photos')
      return [el('div', 'hello', el('strong', '', time()), el('span', '', `Day ${day(api.city())} in Trust City`)), el('div', 'widgets', widget, pic), el('div', 'apps', ...APPS.map((a) => icon(a))), el('div', 'dock', ...DOCK.map((a) => icon(a, 'bare')))]
    },
    pay() {
      const me = api.me(), m = me.meet, kids: Node[] = [el('div', 'card', el('small', '', 'Balance'), el('strong', '', rs(me.wallet)), el('span', '', me.safe ? `you@trust · ${rs(me.safe)} in the bank` : 'you@trust')), el('div', 'pair', button('soft', () => show('scan'), glyph('scan'), 'Scan'), button('soft', () => show('code'), glyph('code'), 'My QR'))]
      if (m?.kind === 'mistake' && m.stage === 'offer') { const read = m.said.request; kids.push(el('div', 'ask', el('strong', '', `Request from ${m.name}`), el('p', '', read ?? `${rs(m.amount)}. There is a note.`), el('div', 'pair', ...(read ? [] : [button('soft', () => { answer('request'); render() }, 'Read note')]), button('go', () => settle('yes'), 'Approve'), button('stop', () => settle('no'), 'Refuse')))) }
      answer('book'); if (m?.said.book) kids.push(el('p', 'tip', m.said.book)); kids.push(el('h4', '', 'Payments'), el('ol', 'rows', ...(me.book.length ? me.book.map((e) => row(e.note, `${e.amount > 0 ? '+' : '−'}${rs(Math.abs(e.amount))}`, `Day ${e.day}`, e.amount > 0 ? 'in' : 'out')) : [el('li', '', 'Nothing yet.')]))); return page('Pay', ...kids)
    },
    scan() {
      const me = api.me(), m = me.meet, code = m?.stage === 'offer' ? m.truth.code : undefined, at = api.agency(), frame = el('div', `finder ${found ? 'done' : ''}`, view(), el('i', 'line'))
      if (!found) return page('Scan QR', frame, el('p', 'tip', code || at ? 'Reading the code...' : 'Point the camera at a payment code.'))
      if (code && m) { answer('code'); return page('Scan QR', el('div', 'payee', el('small', '', 'You are about to pay'), el('strong', '', code.payee), el('span', '', code.account === 'business' ? 'Business account' : 'Personal account'), el('b', '', rs(m.amount))), el('p', 'tip', `${m.name} is asking for this money. Is that the name on the code?`), el('div', 'pair', button('go', () => settle('yes'), 'Pay'), button('stop', hide, 'Do not pay'))) }
      if (at) { const n = api.send({ do: 'inspect', at, facet: 'qr' }).find((q) => q.is === 'evidence'), d = n?.is === 'evidence' ? (n.data as FacetData['qr']) : null; if (d) return page('Scan QR', el('div', 'payee', el('small', '', `Code of ${place(at).name}`), el('strong', '', d.payee), el('span', '', d.account), el('b', '', 'Deposit')), el('p', 'tip', 'Saved to your evidence. Pay the deposit at the desk, if you trust them.'), button('soft', hide, 'Put the phone away')) }
      return page('Scan QR', frame, el('p', 'tip', 'No code here. Sellers, collectors and job offices have one.'))
    },
    code() { const m = api.me().meet, buying = m?.kind === 'buyer'; if (buying) answer('book'); return page('My QR', el('div', 'mine', el('strong', '', 'You'), el('div', 'qr', myCode()), el('span', '', 'you@trust')), el('p', 'tip', buying && m?.said.book ? m.said.book : 'People scan this to pay you. You never have to approve anything, or give a PIN, to receive money.'), el('small', 'fine', 'Game money. This code does nothing outside Trust City.')) },
    camera() { const last = photos()[0], thumb = button('thumb', () => show('photos')); thumb.setAttribute('aria-label', 'Photos'); if (last) thumb.style.backgroundImage = `url(${last.src})`; const shutter = button('shutter', shoot), flip = button('flip', () => { selfie = !selfie; api.click() }, glyph('flip')); shutter.setAttribute('aria-label', 'Take the photo'); flip.setAttribute('aria-label', 'Turn the camera'); return [el('div', 'cam', view(), el('p', '', api.blocked() || (api.me().meet ? 'Get the face and the code in one picture.' : 'Say cheese.')), el('div', 'controls', thumb, shutter, flip))] },
    photos() {
      if (open) { const p = open; return page(p.wide ? 'Screenshot' : 'Photo', Object.assign(el('img', p.wide ? 'full wide' : 'full') as HTMLImageElement, { src: p.src, alt: p.text }), el('p', 'tip', p.text), el('div', 'pair', button('soft', () => download(p), 'Download'), button('stop', () => { remove(p.id); open = null; render() }, 'Delete'))) }
      const all = photos(); return page('Photos', all.length ? el('div', 'roll', ...all.map((p) => { const b = button(p.proof ? 'proof' : '', () => { open = p; render() }); b.style.backgroundImage = `url(${p.src})`; b.setAttribute('aria-label', p.text); return b })) : el('p', 'tip', 'Nothing here yet. Press C for the camera, or X for a screenshot.'))
    },
    cab() { const c = api.city(), why = api.blocked(); return page('Cab', button('go wide', () => { hide(); api.cab() }, why && api.me().at ? 'Go outside first' : 'Hail a cab here'), el('p', 'tip', 'Look at the driver and the meter before you get in. Everybody wants to leave, so rides near the station are very expensive.'), el('ol', 'rows', ...DISTRICTS.filter((d) => STOPS[d.id] !== undefined).map((d) => row(d.name, rs(fareTo(c, d.id as DistrictId, true)), '', fareTo(c, d.id, true) > 1000 ? 'out' : '')))) },
    places() { const c = api.city(); return page('Places', el('ol', 'rows', ...DISTRICTS.flatMap((d) => PLACES.filter((p) => p.district === d.id).map((p) => { const shut = company(c, p.id).closed; return row(p.name, d.short, shut ? 'Closed by the police.' : HALLS[p.id] ? p.what : 'Opening soon.', shut || !HALLS[p.id] ? 'shut' : '') })))) },
    me() { const me = api.me(), labels = Object.entries(me.labels), bar = (name: string, v: number, cls: string) => { const i = el('i', cls); i.style.setProperty('--v', `${v}%`); return el('div', 'bar', el('span', '', name), el('b', '', String(Math.round(v))), i) }; return page('Profile', el('div', 'card me', el('strong', '', 'You'), el('span', '', 'Every business can read your scam list.')), bar('Awareness', me.awareness, 'aware'), bar('Reputation', me.reputation, 'repute'), el('h4', '', 'Scam labels'), el('div', 'chips', ...(labels.length ? labels.map(([l, n]) => el('i', '', `Fell for: ${l}${n! > 1 ? ` ×${n}` : ''}`)) : [el('i', 'ok', 'None. Keep it that way.')])), el('p', 'tip', 'Awareness rises when you catch a scammer, without a limit. Reputation rises when you treat people well. You cannot see what others fell for: only those who run a business can.')) },
    bag() { const me = api.me(), proof = me.shots.filter((s) => !s.used); return page('Bag', el('h4', '', 'Things'), el('ol', 'rows', ...(me.items.length ? me.items.map((i) => row(i.name, '', 'Second Chance Resale buys it.')) : [el('li', '', 'Empty.')])), el('h4', '', 'Photo evidence'), el('ol', 'rows', ...(proof.length ? proof.map((s) => row(s.name, '', 'Take it to the police.')) : [el('li', '', 'None.')]))) },
  }
  const time = () => { const h = ((api.city().time / DAY) * 24) % 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}` }
  function render() { live = null; body.className = `body ${app}`; body.replaceChildren(...PAGES[app]()); drawn = stamp() }
  const stamp = () => { const me = api.me(); return `${app}${me.wallet}${me.meet?.n}${me.meet?.stage}${photos().length}${api.blocked()}` }
  function shoot() { api.shoot(selfie) }
  return {
    get open() { return !host.hidden }, get app() { return app }, hide, show, shoot,
    toggle() { host.hidden ? show('home') : hide() }, back() { if (open) { open = null; render() } else app === 'home' ? hide() : show('home') },
    /** Call right after the game has drawn, or the picture is already gone. */
    frame(game: HTMLCanvasElement, dt: number) {
      if (host.hidden) return; clock.textContent = time(); battery.style.setProperty('--v', `${100 - ((api.city().time % DAY) / DAY) * 70}%`); if (stamp() !== drawn && app !== 'scan') render()
      if (live) { const a = api.aim(app === 'camera' && selfie), g = live.getContext('2d')!; g.drawImage(crop(game, a, live.width), 0, 0, live.width, live.height) }
      if (app === 'scan' && found && scanned !== api.me().meet?.n) { hide(); return }
      if (app === 'scan' && !found) { focus += dt; const code = api.me().meet?.stage === 'offer' && api.me().meet?.truth.code; if (focus > (code || api.agency() ? 0.8 : 2.4)) { found = true; scanned = api.me().meet?.n; if (code || api.agency()) api.beep(); render() } }
    },
  }
}
export type Phone = ReturnType<typeof createPhone>
