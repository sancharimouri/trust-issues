import '@fontsource-variable/montserrat'
import './style.css'
import { DISTRICTS, DISTRICT_W, PLACES, ROW_W, STOPS, districtAt, district, light, place, wait, startOf, widthOf, type DistrictId } from './data/places.ts'
import { HALLS, STAIRS, hallWidth, type Folk } from './data/halls.ts'
import { DAY, MENU, SLEEP, act, company, day, doorX, fareTo, feeAt, healing, join, newCity, prize, tick, whereabouts, wordsFor, type Action, type City, type Meeting, type News, type Person } from './rules/city.ts'
import { FACETS, type FacetData, type FacetId } from './rules/lies.ts'
import { rs } from './rules/meet.ts'
import { clamp } from './rules/rng.ts'
import { vehicle } from './art/cars.ts'
import { C, limb, oval, poly, rect, view, fill } from './art/draw.ts'
import { officer } from './art/officer.ts'
import { person, traveller, type Look } from './art/people.ts'
import { GROUND, label } from './art/street.ts'
import { LIFT, createStage } from './view/stage.ts'
import { EVIDENCE, SHEET, hostOf, magnified, props, room } from './view/inside.ts'
import { FLOOR, folkAt, hall, resident, stairsAt } from './view/halls.ts'
import { allScores, asking, groupOf, lookOf, moodOf, passer, scores, topOf, topicOf } from './view/life.ts'
import { createTalk, newParty, party, speak, type Party } from './view/talk.ts'
import { meeting } from './view/meeting.ts'
import { createPhone } from './view/phone.ts'
import { crop, keep, screenshot } from './view/photos.ts'
import { crossingsNear, drawLane, drawLights, drawSide, drawWait, follow, moveTraffic, release, summon, summoned } from './view/traffic.ts'
import { SHIFT, belt, board, boardSlot, cityMap, mapHit, moveBelt, newBelt, nextOnMap, sort, titleWindow, trainWindow, type Belt, type Pinned } from './view/scenes.ts'
import { music, muted, sounds, toggleMute, unlock } from './sound.ts'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e }
const frame = $('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)'), query = new URLSearchParams(location.search), speed = Number(query.get('speed') ?? 1), ME = 'me'
await document.fonts.load('850 20px "Montserrat Variable"'); const stage = await createStage(frame), g = stage.g
{ // the tagline's letters as a stencil, see style.css
  const p = $('tagline'), w = p.offsetWidth, h = p.offsetHeight, c = Object.assign(document.createElement('canvas'), { width: w * 4, height: h * 4 }).getContext('2d')!
  c.scale(4, 4); c.font = '800 25px "Montserrat Variable"'; const m = c.measureText(p.textContent!); c.fillText(p.textContent!, (w - m.width) / 2, (h + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); p.style.maskImage = `url(${c.canvas.toDataURL()})`
}

type Mode = 'title' | 'street' | 'hall' | 'inside' | 'meet' | 'talk' | 'work' | 'map' | 'board' | 'train'
type Choice = { code: string; cap: string; text: string; run: () => void; main?: boolean; off?: boolean }
/** Somebody who comes up to you by themselves, on the way to you, waiting for an answer, or walking off again. */
type Comer = { who: string; name: string; at: string; x: number; face: number; moving: boolean; phase: 'coming' | 'waiting' | 'leaving'; t: number; look: Look; patrol: boolean; car: boolean; awareness: number; reputation: number }
let city: City = newCity(11), me = join(city, ME, 'You'), mode: Mode = 'title', time = 0, stride = 0, face = 1, vx = 0, camera = 0, steps = 0
let at = '', reading: { at: string; facet: FacetId; age: number } | null = null, known: Record<string, Partial<Record<FacetId, FacetData[FacetId]>>> = {}, host = { look: 1, t: 3, suspicion: 0, line: 0, talk: 0, mood: 'calm' as Look['mood'] }, bannedUntil: Record<string, number> = {}
/** Inside a building: where you stand, on which floor, and how far up the stairs you are. */
let hx = 0, floor: 0 | 1 = 0, climb: { k: number; to: 0 | 1 } | null = null, hcam = 0, greeted = new Set<string>()
let comer: Comer | null = null, chat: { who: string; text: string; until: number } | null = null, aside: { who: string; text: string; until: number } | null = null, asideAt = 6
/** The group you are talking to, and earlier talks, so that leaving and coming back does not start again at zero. */
let group: Party | null = null, talks = new Map<number, Party>()
let shift: Belt | null = null, riding: '' | 'metro' | 'cab' = '', chosen: DistrictId = 'arrival', file = '', pins = new Set<FacetId>(), cases: string[] = [], stamp = 0, train = { list: [] as Meeting[], shown: 0, age: 0, done: false }
let zoom = { k: 1, x: 640, y: 480 }, move: { t: number; length: number; mid: () => void; done: boolean; push: boolean } | null = null, frozen = false, raw = { x: 0, y: 0 }, pointer = raw, saved = 0, wanted: ((game: HTMLCanvasElement) => void)[] = []
/** The title is a train ride: distance so far, and how much city there is before the tunnel. */
let travelled = 0; const SPAN = 4 * DISTRICT_W - 2080
const keys = new Set<string>(), hour = () => ((city.time / DAY) * 24) % 24, here = () => districtAt(me.row, me.x), busy = () => frozen || !!move || phone.open, indoors = () => !!at && mode !== 'street', where = () => (at ? hx : me.x)

// ---------- saving ----------
const save = () => { if (me.state === 'city' && mode !== 'title') try { localStorage.setItem('city', JSON.stringify(city)) } catch { /* storage is full or switched off: the game goes on */ } }
type Plea = NonNullable<Person['plea']>['truth']
const stored = (): City | null => { try { const c = JSON.parse(localStorage.getItem('city') ?? 'null') as City | null; for (const p of c?.people ?? []) if (p.plea) { const t = p.plea.truth as Plea & { checks?: { about: string; text: string; real: boolean }[] }; t.answers ??= Object.fromEntries((t.checks ?? []).map((q) => [q.about, { text: q.text, real: q.real, why: '' }])) } /* games saved before 23 December */ return c?.players?.[ME]?.state === 'city' && c.companies.length === PLACES.length && typeof c.players[ME].fines === 'number' ? c : null } catch { return null } }

// ---------- messages ----------
function toast(text: string, kind = '', ms = 3800) { const d = el('div', text, kind); $('toast').append(d); while ($('toast').children.length > 3) $('toast').firstChild!.remove(); setTimeout(() => d.remove(), ms) }
function float(text: string, colour: string) { const s = el('span', text); s.style.cssText = `left:990px;top:${566 - $('floats').children.length * 30}px;color:${colour}`; $('floats').append(s); setTimeout(() => s.remove(), 1300) }
function panel(kind: string, heading: string, body: (HTMLElement | string)[], button?: string, then?: () => void) {
  if (phone.open) phone.hide(); frozen = true; keys.clear(); const box = el('div'), h = el('h2', heading); box.append(h, ...body.map((b) => (typeof b === 'string' ? el('p', b) : b))); if (button) { const b = el('button', button, 'big'); b.onclick = () => { closePanel(); then?.() }; box.append(b) } $('panel').className = kind; $('panel').replaceChildren(box); $('panel').hidden = false; box.querySelector('button')?.focus()
}
function closePanel() { frozen = false; $('panel').hidden = true; frame.classList.remove('shock'); sounds.click() }
const list = (items: string[]) => { const u = el('ul'); u.append(...items.map((i) => { const [text, why] = i.split('\n'), li = el('li', text); if (why) li.append(el('em', why)); return li })); return u }
/** A short list of things to choose from, for desks and counters. */
function choose(heading: string, text: string, options: [name: string, detail: string, run: () => void, off?: boolean][]) {
  const box = el('div', '', 'options'); for (const [name, detail, run, off] of options) { const b = el('button') as HTMLButtonElement; b.append(el('b', name), el('span', detail)); b.disabled = !!off; b.onclick = () => { closePanel(); run() }; box.append(b) } panel('desk', heading, [text, box], 'Never mind')
}

function send(a: Action) { const news = act(city, ME, a); hear(news); return news }
function hear(news: News[]) {
  for (const n of news) switch (n.is) {
    case 'money': if (!n.amount) break; float(`${n.amount > 0 ? '+' : '−'}${rs(Math.abs(n.amount))}`, n.amount > 0 ? '#7df0ae' : '#ff9aac'); n.amount > 0 ? sounds.coin() : sounds.spend(); $('wallet').classList.remove('bump'); void $('wallet').offsetWidth; $('wallet').classList.add('bump'); break
    case 'no': toast(n.why, 'bad'); sounds.no(); break
    case 'evidence': (known[n.at] ??= {})[n.facet] = n.data; if (n.fresh && (mode === 'inside' || mode === 'hall')) sounds.found(); break
    case 'approach': meetComer(n.who); break
    case 'said': sounds.paper(); break
    case 'snap': toast(n.why, n.ok ? 'good' : 'bad'); break
    case 'dispute': sounds.bad(); break
    case 'guess': $('toast').replaceChildren(); sounds.hey(); break
    case 'crossed': sounds.honk(); toast(n.seen ? 'You crossed on red, and somebody in uniform saw it.' : 'You crossed on red. Nobody stopped you. This time.', 'bad', 5000); break
    case 'verdict': verdict(n); break
    case 'cab': sounds.honk(); summon(me.x + 150, camera, 'taxi'); break
    case 'outcome': n.tone === 'bad' ? sounds.bad() : n.tone === 'good' ? sounds.good() : sounds.paper(); panel(n.tone, n.head, n.missed?.length ? [n.text, 'This is what gave them away:', list(n.missed)] : [n.text], n.tone === 'bad' ? 'Lesson learned' : 'Go on'); break
    case 'note': toast(n.text, n.tone, 5500); if (n.tone) sounds[n.tone](); break
    case 'invited': { const to = n.at; if (at !== to) enter(to); break }
    case 'ate': sounds.eat(); if (MENU[n.item].water < -20) toast('Very salty. Your mouth is dry already.', 'bad'); break
    case 'healed': sounds.good(); toast('Good as new.', 'good'); break
    case 'hired': sounds.good(); toast(`Hired! ${place(n.at).name} was real, and the deposit was for your uniform.`, 'good', 5000); if (mode === 'inside') toHall(); break
    case 'scammed': { sounds.bad(); frame.classList.add('shock'); const tip = el('small', 'In Trust City even honest offices take a deposit. In real life, treat any payment for a job as a warning sign. In India, report online fraud by calling 1930.'); panel('bad', `They took ${rs(n.lost)}`, [`${place(n.at).name} was a trap. Your profile now says “Fell for: ${n.type}”, and everybody can see it. This is what gave them away:`, list(n.missed), tip], 'Lesson learned', toHall); break }
    case 'raid': sounds.siren(); panel('good', `${place(n.at).name} is closed`, [`Your report completed the case. The police raided the office and paid you ${rs(n.reward)}.`, n.players.length > 1 ? 'Everyone who reported them shares the reward.' : 'Other victims had reported them too. Yours was the clue they needed.'], 'Good riddance', () => { if (mode === 'board') toHall() }); break
    case 'filed': stamp = 0.001; sounds.stamp(); toast('On file. It is good evidence, but not enough to close them yet. Watch your back.', '', 6000); break
    case 'wrong report': sounds.bad(); panel('bad', 'That was an honest business', ['None of your evidence proves a lie. Being untidy is not a crime. Your awareness fell by 10.'], 'Oh no'); break
    case 'weak report': sounds.no(); toast('Nothing you pinned proves a lie. The clue is somewhere else.', 'bad', 5000); break
    case 'warning': sounds.alarm(); toast(n.count === 1 ? 'Somebody is following you.' : 'They are right behind you. Run!', 'bad', 5000); break
    case 'attacked': sounds.bad(); panel('bad', 'They caught up with you', [`${rs(n.lost)} gone, and it hurt. People you report sometimes come looking for you. You can run when they do.`], 'Get up'); break
    case 'escaped': sounds.good(); toast('You lost them.', 'good'); break
    case 'collapsed': woke(n); break
    case 'died': panel('bad', 'The end of the line', ['The city got you this time.'], 'New journey', () => { localStorage.removeItem('city'); begin(newCity(seed())) }); break
    case 'midnight': sounds.midnight(); toast(n.fines ? `Midnight. Day ${n.day} begins, and your fine has grown to ${rs(n.fines)}.` : `Midnight. Day ${n.day} begins.`, n.fines ? 'bad' : '', 6000); break
    case 'arrived': sounds.ride(); camera = 1e9; vx = 0; mode = 'street'; at = ''; comer = null; release(); break
    case 'left': leaveCity(n.meetings); break
  }
}
/** The end of a meeting: were you right about them? */
function verdict(n: Extract<News, { is: 'verdict' }>) {
  n.right ? sounds.good() : sounds.bad(); const sums = el('div', '', 'sums'), add = (v: number, text: string) => { if (v) sums.append(el('i', `${v > 0 ? '+' : '−'}${text}`, v > 0 ? '' : 'down')) }
  add(n.prize, `${rs(n.prize)} for the right guess`); add(n.money, rs(Math.abs(n.money))); add(n.awareness, `${Math.abs(n.awareness)} awareness`); add(n.reputation, `${Math.abs(n.reputation)} reputation`); if (!sums.children.length) sums.append(el('i', 'Nothing changed', 'flat')); if (n.right && me.streak > 1) sums.append(el('i', `${me.streak} right in a row`, 'flat'))
  panel(n.right ? 'good' : 'bad', `${n.right ? 'Right' : 'Wrong'}! ${n.name} was ${n.honest ? 'honest' : 'lying'}`, [n.story, sums, ...(n.clues.length ? ['This could not be true:', list(n.clues)] : []), ...(n.honest && n.harmless.length ? ['This looked bad, and proved nothing:', list(n.harmless)] : [])], n.right ? 'Go on' : 'Lesson learned')
}
/** You fainted, and somebody found you. */
function woke(n: Extract<News, { is: 'collapsed' }>) {
  sounds.bad(); comer = null; group = null; chat = null; reading = null; shift = null; vx = 0; camera = 1e9; release(); const care = n.how === 'hospital' || n.how === 'mercy', fake = n.how === 'mercy' && n.bill >= 1800
  mode = 'street'; at = ''; if (care) { at = n.how; mode = 'hall'; hx = 1130; floor = 0; climb = null; hcam = 360 } me.at = at
  const story = { hospital: ['You wake up in hospital', `Too little food and water, and everything went dark. An ambulance brought you to City Hospital. The bill is ${rs(n.bill)}.`], mercy: ['You wake up at MercyPlus', fake ? `Somebody carried you to a private clinic. There were eleven tests you never asked for, and a bill of ${rs(n.bill)}. You still feel terrible.` : `A clinic on the Long Road took you in and treated you fairly. The bill is ${rs(n.bill)}.`], stranger: ['A stranger saved you', `${n.who} found you, gave you water and waited until you woke up. They want nothing. It happens, even here.`], robbed: ['Your pockets are empty', `When you wake up, a crowd is looking down at you, and ${rs(n.bill)} is missing. Nobody saw anything.`] }[n.how]
  panel(n.how === 'stranger' ? 'good' : 'bad', story[0], [story[1], here().id === 'road' || n.how === 'mercy' ? 'The Long Road is no place to run dry. Buy bottled water at the dhaba or at the Last Drop tea stand.' : 'Keep an eye on the food and water bars.'], 'Get up')
}

// ---------- moving between scenes ----------
function through(mid: () => void, push = true, length = 0.9) { if (move) return; if (calm.matches) { mid(); return } move = { t: 0, length, mid, done: false, push }; keys.clear() }
const seed = () => Number(query.get('seed') ?? Math.floor(Math.random() * 1e9))
function begin(c: City, carried?: number) {
  city = c; me = c.players[ME] ?? join(c, ME, 'You', carried); known = {}; bannedUntil = {}; me.cab = null; group = null; talks = new Map(); me.at = at = ''; me.next = Math.max(me.next, 10); comer = null; chat = aside = null; reading = null; wallet = me.wallet; release()
  for (const k of me.cards) hear(act(city, ME, { do: 'inspect', at: k.company, facet: k.facet })); mode = 'street'; camera = 1e9; face = 1; $('title').hidden = true; $('top').hidden = $('hud').hidden = false; if (me.meet) meetComer(me.meet.who); save()
}
/** Whoever wants something from you gets an answer before you go anywhere. */
const held = () => { if (!me.meet) return false; toast(`${me.meet.name} wants an answer first.`, 'bad'); sounds.no(); return true }
function enter(id: string) {
  if (held()) return
  const p = place(id); if (company(city, id).closed) { toast('Police tape. This place is closed.'); sounds.no(); return } if (!HALLS[id]) { toast(`${p.name} is locked. It opens soon.`); sounds.no(); return } if ((bannedUntil[id] ?? 0) > city.time) { toast('They will not let you in again so soon.', 'bad'); sounds.no(); return }
  sounds.door(); zoom.x = clamp(doorX(id) - cam() + 112, view.left, view.right); zoom.y = 400; through(() => { comer = null; at = id; mode = 'hall'; hx = 96; floor = 0; climb = null; hcam = span(0, hallWidth(HALLS[id])); face = 1; vx = 0; greeted = new Set(); chat = null; reading = null; host = { look: 1, t: 3.2, suspicion: 0, line: 0, talk: 2.4, mood: 'calm' }; send({ do: 'where', at: id }) })
}
/** Out of the building, back on the street. */
function leave() { if (held()) return; if (place(at).fee && !me.hired.includes(at) && Object.keys(known[at] ?? {}).length > 1) send({ do: 'turn down', at }); sounds.door(); through(() => { comer = null; mode = 'street'; reading = null; chat = null; at = ''; vx = 0; send({ do: 'where', at: '' }) }, false, 0.6) }
/** From a close-up back to where you were standing. */
function toHall() { through(() => { mode = at ? 'hall' : 'street'; reading = null }, false, 0.5) }
function sit() { through(() => { mode = 'inside'; reading = null; host.look = 1; host.t = 3.2; host.talk = 2.4; host.line = Object.keys(me.labels).length ? -1 : 0 }, true, 0.7) }
function openBoard() { cases = [...new Set(me.cards.map((k) => k.company))].filter((id) => !company(city, id).closed); if (!cases.length) { toast('You have no evidence yet. Look around inside a company first.', 'bad'); sounds.no(); return } file = cases[0]; pins = new Set(Object.keys(known[file] ?? {}) as FacetId[]); stamp = 0; through(() => { mode = 'board' }, true, 0.6) }
function openMap(how: typeof riding) { if (how && held()) return; riding = how; chosen = here().id === 'road' ? 'social' : here().id; through(() => { mode = 'map' }, true, 0.6) }
function leaveCity(meetings: Meeting[]) { localStorage.removeItem('city'); sounds.ride(); through(() => { mode = 'train'; at = ''; train = { list: meetings.slice(-24), shown: 0, age: 0, done: false }; $('top').hidden = true }, true, 1.2) }
function departures() {
  const right = train.list.filter((m) => m.right).length, wrong = train.list.length - right, box = el('div', '', 'cities'), carried = me.wallet + me.safe; train.done = true
  for (const [name, text, credit, times, more] of [['Quietville', 'A sleepy town. Fewer liars, less money.', 1500, 1.25, 0], ['Port Maybe', 'Busy and bright. Read the small print.', 2500, 1.5, 1], ['Goldmouth', 'Everybody is rich, or says so.', 5000, 2, 2]] as const) { const b = el('button'), ticket = Math.round((city.ticket * times) / 100) * 100, danger = Math.min(5, city.danger + more); b.append(el('b', name), el('span', text), el('span', `Credit ${rs(credit)}. Ticket out ${rs(ticket)}.`), el('span', `Danger ${'●'.repeat(danger)}${'○'.repeat(5 - danger)}`)); b.onclick = () => { closePanel(); begin(newCity(seed() + ticket, danger, credit, ticket, carried), carried) }; box.append(b) }
  panel('good', train.list.length ? `Right about ${right}, wrong about ${wrong}` : 'You trusted nobody, and met nobody', [`${wrong ? 'The city kept some of its secrets from you.' : 'Nobody fooled you this time.'} You leave with ${rs(carried)}. Where next?`, box])
}

// ---------- people who come up to you ----------
function meetComer(who: string) {
  const m = me.meet!; if (who.startsWith('shop:')) { const id = who.slice(5), o = company(city, id).owner, door = doorX(id) + 112; comer = { who, name: o.name, at, x: clamp(door, me.x - far(120), me.x + far(120)), face: 1, moving: true, phase: 'coming', t: 0, look: hostOf(id), patrol: false, car: false, awareness: o.awareness, reputation: o.reputation } }
  else { const p = city.people.find((q) => q.id === who)!, from = at ? (hx > 500 ? hx - 560 : 60) : clamp(whereabouts(p, city.time).x, me.x - far(120), me.x + far(120)); comer = { who, name: p.name, at, x: from, face: 1, moving: true, phase: 'coming', t: 0, look: lookOf(p, 0), patrol: p.doing === 'patrol', car: m.kind === 'lift' && !at, awareness: p.awareness, reputation: p.reputation }; if (comer.car) { summon(me.x + 130, camera, 'hatch'); sounds.honk() } }
}
/** Walk up to a group and take part. */
function joinIn(people: Person[]) {
  const id = people[0].group, old = talks.get(id), three = people.slice(0, 3); group = old && old.people.length === three.length ? old : newParty(id, three, topicOf(people), here().name, three.map((p) => { const n = act(city, ME, { do: 'gossip', who: p.id })[0]; return n.is === 'said' ? n.text : '' })); talks.set(id, group); mode = 'talk'; chat = aside = null; keys.clear(); vx = 0; sounds.click()
}
/** Leave a conversation. If it is over, the group walks off as well. */
function partWays() { if (!group) return; if (group.over) { send({ do: 'part', group: group.group }); talks.delete(group.group) } group = null; talk.hide(); mode = 'street'; me.rest = Math.max(me.rest, 5); sounds.click(); (document.activeElement as HTMLElement | null)?.blur() }
function moveComer(dt: number) {
  const c = comer; if (!c) return; c.t += dt; c.moving = false; const gap = where() - c.x
  if (mode === 'meet' && !me.meet) { mode = at ? 'hall' : 'street'; c.phase = 'leaving'; c.t = 0 } if (c.phase !== 'leaving' && !me.meet) { c.phase = 'leaving'; c.t = 0 } if (mode === 'meet') return
  if (c.car) { follow(me.x + 130); const s = summoned(); if (s) c.x = s.x; else if (c.phase === 'coming') summon(me.x + 130, camera, 'hatch'); if (c.phase === 'coming' && s?.stopped) { c.phase = 'waiting'; c.t = 0 } if (c.phase === 'leaving') { release(); comer = null; return } }
  else if (c.phase === 'leaving') { c.moving = true; c.face = gap > 0 ? -1 : 1; c.x += c.face * 170 * dt; if (Math.abs(gap) > far(260) || c.t > 12 || (at && (c.x < 40 || c.x > hallWidth(HALLS[at]) - 40))) comer = null; return }
  else { const want = Math.abs(gap) > 86, hurry = c.patrol || Math.abs(gap) > 420 || Math.abs(vx) > 250; if (want) { c.moving = true; c.face = Math.sign(gap); c.x += c.face * Math.min(Math.abs(gap) - 80, (hurry ? Math.max(640, Math.abs(vx) + 340) : 230) * dt) } else c.face = Math.sign(gap) || 1; if (Math.abs(where() - c.x) < 90 && c.phase === 'coming') { c.phase = 'waiting'; c.t = 0; sounds.hey() } }
  if (c.phase === 'waiting' && c.t > (Math.abs(vx) > 60 ? 0 : 0.45) && (mode === 'street' || mode === 'hall') && !busy() && !reading && !climb) listen() // nobody can be left standing
}
function listen() { mode = 'meet'; chat = null; keys.clear(); vx = 0; sounds.click() }
function photo(selfie = false) {
  const m = mode === 'meet' ? me.meet : null; let text = selfie ? 'Me, in Trust City' : at ? place(at).name : here().name, proof: number | undefined
  if (m && !selfie) { const n = send({ do: 'photo' })[0]; if (n?.is === 'snap' && !n.ok) { sounds.no(); return } proof = m.n; text = `${m.name}${m.truth.code ? ' with their code' : ''}` } sounds.shutter(); flash()
  const box = aim(selfie); wanted.push((game) => { keep(crop(game, box, 360).toDataURL('image/jpeg', 0.8), `${text}. Day ${day(city)}.`, false, proof); if (!m) toast('Saved to Photos.', 'good', 1800) })
}
function flash() { const f = $('flash'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = 'flash .4s' }
/** What the phone camera sees, three parts wide and four parts high. */
function aim(selfie: boolean) {
  if (mode === 'meet') return selfie ? { x: 262, y: 176, w: 330, h: 440 } : { x: 690, y: 152, w: 345, h: 460 }; if (mode === 'inside') return { x: 860, y: 170, w: 315, h: 420 }
  if (mode === 'hall') { const x = hx - hcam + (selfie ? 0 : face * 100), y = (climb ? stairsAt(climb.k).y : FLOOR[floor]) - (selfie ? 190 : 270); return { x: clamp(x - (selfie ? 85 : 120), view.left, view.right - 240), y: clamp(y, 60, 300), w: selfie ? 170 : 240, h: selfie ? 226 : 320 } }
  const x = me.x - cam() + (selfie ? 0 : face * 120); return selfie ? { x: clamp(x - 85, view.left, view.right - 170), y: 330, w: 170, h: 226 } : { x: clamp(x - 165, view.left, view.right - 330), y: 150, w: 330, h: 440 }
}
function capture() { sounds.shutter(); wanted.push((game) => { const copy = crop(game, { x: view.left, y: view.top, w: view.right - view.left, h: 720 / view.k }, view.w); void screenshot(frame, copy).then((src) => { keep(src, `Screenshot. Day ${day(city)}.`, true); flash(); toast('Screenshot saved to Photos.', 'good', 1800) }) }) }
const phone = createPhone($('phone'), { city: () => city, me: () => me, send, agency: () => (mode === 'inside' ? at : ''), aim, shoot: photo, screenshot: capture, map: () => openMap(''), cab: hail, mute: () => { toggleMute(); return muted }, muted: () => muted, click: () => sounds.click(), beep: () => sounds.scan(), blocked: () => (at ? 'You are indoors.' : '') })
const talk = createTalk($('talk'), $('bubbles'), { say: (text) => { if (group) { sounds.click(); void speak(group, text).then(() => sounds.hey()) } }, leave: partWays })
const phoneFits = () => ['street', 'hall', 'inside', 'meet'].includes(mode)
function hail() { if (at) { toast('Go outside to hail a cab.', 'bad'); sounds.no(); return } if (me.meet) { toast('Somebody is talking to you.', 'bad'); return } send({ do: 'hail' }) }

// ---------- what you can do right now ----------
const near = () => {
  const p = PLACES.find((q) => district(q.district).row === me.row && Math.abs(doorX(q.id) + 112 - me.x) < 90), d = here(), stop = STOPS[d.id] !== undefined && Math.abs(startOf(d.id) + STOPS[d.id]! - me.x) < 90
  const crowd = city.people.filter((q) => q.row === me.row && !q.gone && q.id !== comer?.who).map((q) => ({ q, d: Math.abs(whereabouts(q, city.time).x - me.x) })).filter((c) => c.d < 95).sort((a, b) => a.d - b.d).map((c) => c.q); return { p, stop, plea: crowd.find((q) => q.plea && !q.plea.done), fight: crowd.find((q) => q.doing === 'fight'), crew: crowd.map((q) => groupOf(city.people, q)).find((q) => q.length > 1), talk: crowd[0] }
}
const cast = (): Folk[] => (HALLS[at]?.folk ?? []).map((f) => { if (!f.owner) return f; const o = company(city, at).owner; return { ...f, name: o.name, look: { ...hostOf(at), outfit: 'suit' }, awareness: o.awareness, reputation: o.reputation } })
const beside = () => (climb ? undefined : cast().filter((f) => f.floor === floor).map((f) => ({ f, d: Math.abs(folkAt(f, time).x - hx) })).filter((c) => c.d < 92).sort((a, b) => a.d - b.d)[0]?.f)
function talkTo(f: Folk) { const tip = f.service === 'tip' && Math.random() < 0.65, text = tip ? act(city, ME, { do: 'gossip', who: f.id, honest: f.reputation >= 60 })[0] : null; const at0 = f.lines.indexOf(chat?.text ?? ''); chat = { who: f.id, text: text?.is === 'said' ? text.text : f.lines[(at0 + 1) % f.lines.length], until: time + 5.5 }; greeted.add(f.id); sounds.click() }
function services(f: Folk): Choice[] {
  const go = (i: number, text: string, run: () => void, off = false): Choice => ({ code: ['KeyE', 'KeyF', 'KeyG', 'KeyH'][i], cap: 'EFGH'[i], text, run, main: !i, off }), p = place(at), talk = go(1, 'Talk', () => talkTo(f))
  const work = () => go(0, `Work, up to ${rs(p.job!.pay)}`, () => { shift = newBelt(); mode = 'work'; sounds.click() }), proof = me.shots.filter((s) => !s.used)
  const show = (to: 'inspector' | 'constable') => () => choose('Report a person', to === 'inspector' ? 'A photo that shows the person at work is enough for an arrest. Report only people who lied to you.' : '“Give me the picture, I take care of it. I pay 100 more than the desk.”', proof.slice(0, 6).map((s) => [s.name, 'Hand over this photo', () => send({ do: 'report person', n: s.n, to })]))
  switch (f.service) {
    case 'credit': return [go(0, me.credited ? 'Credit collected' : `Collect ${rs(city.credit)}`, () => send({ do: 'credit' }), me.credited), talk]
    case 'ticket': return [go(0, me.fines ? `Ticket and fine, ${rs(city.ticket + me.fines)}` : `Buy the ticket, ${rs(city.ticket)}`, () => send({ do: 'ticket' }), me.wallet < city.ticket + me.fines), talk]
    case 'work': return [work(), talk]
    case 'interview': return me.hired.includes(at) ? [work(), talk] : [go(0, 'Sit down with them', sit), talk]
    case 'eat': return [...(HALLS[at].food ?? []).map((id, i) => go(i, `${MENU[id].name}, ${rs(MENU[id].price)}`, () => send({ do: 'eat', item: id }))), { ...talk, code: 'KeyT', cap: 'T' }]
    case 'free meal': return [go(0, 'Free meal', () => send({ do: 'free meal' })), talk, ...(p.job ? [{ ...work(), code: 'KeyG', cap: 'G', main: false }] : [])]
    case 'case': return [go(0, 'Report a company', openBoard), go(1, 'Report a person', show('inspector'), !proof.length), { ...talk, code: 'KeyG', cap: 'G' }, ...(me.fines ? [go(3, `Pay the fine, ${rs(me.fines)}`, () => send({ do: 'pay fine' }), me.wallet < me.fines)] : [])]
    case 'constable': return [go(0, 'Hand over a photo', show('constable'), !proof.length), talk]
    case 'heal': return [go(0, `Get treated, ${rs(healing(city, at))}`, () => send({ do: 'heal', at })), talk]
    case 'sell': return [go(0, 'Sell something', () => choose('What do you have?', '“Put it on the counter. I will tell you what it really is.”', me.items.slice(0, 8).map((i, n) => [i.name, 'Ask for a price and sell', () => send({ do: 'sell', i: n })])), !me.items.length), talk]
    case 'bank': return [go(0, 'Put in or take out', () => choose('City Bank', `You carry ${rs(me.wallet)}. In the bank: ${rs(me.safe)}. Money in the bank cannot be stolen, but you need it with you to pay.`, [['Put in ₹5,000', '', () => send({ do: 'bank', amount: 5000 }), me.wallet < 5000], ['Put in everything', rs(me.wallet), () => send({ do: 'bank', amount: me.wallet }), !me.wallet], ['Take out ₹5,000', '', () => send({ do: 'bank', amount: -5000 }), me.safe < 5000], ['Take out everything', rs(me.safe), () => send({ do: 'bank', amount: -me.safe }), !me.safe]])), talk]
    case 'sleep': return [go(0, `Sleep until morning, ${rs(SLEEP)}`, () => through(() => send({ do: 'sleep' }), false, 2.4), me.wallet < SLEEP), talk]
    case 'records': return [go(0, 'Look up a company', () => choose('Records Office', 'The official file of any job office in the city. Free, and nobody there will know that you asked.', PLACES.filter((q) => q.fee && q.district === 'work').map((q) => [q.name, 'See the file', () => { send({ do: 'inspect', at: q.id, facet: 'records' }); reading = { at: q.id, facet: 'records', age: 0 } }]))), talk]
    default: return [{ ...talk, code: 'KeyE', cap: 'E', main: true }]
  }
}
function choices(): Choice[] {
  if (mode === 'title') return []; const go = (code: string, cap: string, text: string, run: () => void, main = false, off = false): Choice => ({ code, cap, text, run, main, off }), pocket = [go('KeyQ', 'Q', 'Phone', () => phone.toggle()), go('KeyC', 'C', 'Camera', () => phone.show('camera'))]
  if (mode === 'street') {
    const { p, stop, plea, fight, crew, talk } = near(), out: Choice[] = [], cab = me.cab && summoned(); if (me.danger?.warnings) out.push(go('KeyR', 'R', 'Run for it!', () => send({ do: 'run' }), true))
    if (cab?.stopped && Math.abs(cab.x - me.x) < 240) out.push(go('KeyE', 'E', 'Get in the cab', () => openMap('cab'), true), go('KeyF', 'F', 'Look at the meter', () => { send({ do: 'look at meter' }); sounds.paper() }, false, !!me.cab!.seal)); else if (plea && !me.meet) out.push(go('KeyE', 'E', `Talk to ${plea.name}`, () => send({ do: 'talk', who: plea.id }), true)); else if (crew && !me.meet) out.push(go('KeyE', 'E', 'Join the talk', () => joinIn(crew), true)); else if (talk) out.push(go('KeyE', 'E', `Talk to ${talk.name}`, () => { const n = act(city, ME, { do: 'gossip', who: talk.id })[0]; if (n.is === 'said') chat = { who: talk.id, text: n.text, until: time + 5.5 }; sounds.click() }, !p && !stop))
    if (fight && !out.some((c) => c.code === 'KeyF')) out.push(go('KeyF', 'F', 'Stop the fight', () => send({ do: 'step in', who: fight.id }))); if (p) out.push(go('KeyW', 'W', `Enter ${p.name.length > 13 ? 'building' : p.name}`, () => enter(p.id), true)); else if (stop) out.push(go('KeyW', 'W', 'Take the metro', () => openMap('metro'), true))
    out.push(...pocket, go('KeyM', 'M', 'Map', () => openMap('')), me.cab ? go('KeyT', 'T', 'Send the cab away', () => { send({ do: 'send cab away' }); release() }) : go('KeyT', 'T', 'Hail a cab', hail)); return out.slice(0, 6)
  }
  if (mode === 'hall') {
    if (reading) return [go('Escape', 'Esc', 'Close the file', () => { reading = null; sounds.paper() }, true)]; const f = beside(), out: Choice[] = []; if (f) out.push(...services(f))
    if (!climb && floor === 0 && Math.abs(hx - STAIRS - 30) < 80) out.push(go('KeyW', 'W', 'Go upstairs', () => { climb = { k: 0, to: 1 } }, !out.length)); if (!climb && floor === 1 && Math.abs(hx - stairsAt(1).x) < 80) out.push(go('KeyS', 'S', 'Go downstairs', () => { climb = { k: 1, to: 0 } }, !out.length))
    const door = floor === 0 && hx < 150; return [...out, ...(out.length < 5 ? pocket.slice(0, 5 - out.length) : []), door ? go('KeyS', 'S', 'Leave', leave, !out.length) : go('Escape', 'Esc', 'Leave', leave)].slice(0, 6)
  }
  if (mode === 'meet' && me.meet) {
    const m = me.meet, w = wordsFor(m); if (m.stage === 'dispute') return [go('Digit1', '1', 'Show the photo', () => send({ do: 'show photo' }), m.photo, !m.photo), go('Digit2', '2', `Pay again, ${rs(m.amount)}`, () => send({ do: 'pay again' }), false, me.wallet < m.amount), go('Digit3', '3', 'Refuse. They keep the money', () => send({ do: 'refuse' }), !m.photo)]
    if (m.stage === 'guess') return [go('Digit1', '1', 'Honest', () => send({ do: 'guess', scam: false }), true), go('Digit2', '2', 'Scammer', () => send({ do: 'guess', scam: true }), true)]
    return [...m.tests.map((t, i) => go(`Digit${i + 1}`, String(i + 1), t.ask, () => { if (t.id === 'code') phone.show('scan'); else send({ do: 'ask', test: t.id }) }, false, !!m.said[t.id])), go('KeyY', 'Y', w.yes, () => send({ do: 'yes' }), m.kind === 'tout', m.kind !== 'buyer' && me.wallet < m.amount), go('KeyN', 'N', w.no, () => send({ do: 'no' })), go('KeyC', 'C', m.photo ? 'Photo taken' : 'Take a photo', () => phone.show('camera'), false, m.photo)]
  }
  if (mode === 'map') { const fare = fareTo(city, chosen, riding === 'cab'), stay = riding === 'metro' && chosen === here().id; return [go('Enter', 'Enter', !riding ? 'Find a stop or hail a cab to ride' : stay ? 'You are here' : `Ride to ${district(chosen).short}, ${rs(fare)}`, ride, true, !riding || stay || me.wallet < fare), go('Escape', 'Esc', 'Close the map', () => through(() => { mode = 'street' }, false, 0.6))] }
  if (mode === 'board') { const i = cases.indexOf(file), turn = () => { file = cases[(i + 1) % cases.length]; pins = new Set(Object.keys(known[file] ?? {}) as FacetId[]); stamp = 0; sounds.paper() }; return [go('Enter', 'Enter', `File with ${pins.size} pinned`, () => send({ do: 'report', at: file, facets: [...pins] }), true, !pins.size), go('KeyD', 'D', cases.length > 1 ? `Next case, ${i + 1} of ${cases.length}` : 'Only one case', turn, false, cases.length < 2), go('Escape', 'Esc', 'Back to the desk', toHall)] }
  if (mode === 'inside') { if (reading) return [go('Escape', 'Esc', 'Put it back', () => { reading = null; sounds.paper() }, true)]; const fee = feeAt(me, at); return [go('KeyP', 'P', `Pay ${rs(fee)} deposit`, () => send({ do: 'pay fee', at }), false, me.wallet < fee), ...pocket, go('KeyS', 'S', 'Stand up', toHall)] }
  return []
}
function ride() { const to = chosen, by = riding === 'cab' ? ('cab' as const) : undefined; if (!riding || (!by && to === here().id)) return; const fare = fareTo(city, to, !!by); if (me.wallet < fare) { toast(`That ride costs ${rs(fare)}. You have ${rs(me.wallet)}.`, 'bad'); sounds.no(); return } through(() => { mode = 'street'; send({ do: 'travel', to, by }); release() }, true, 1.3) }
const left = () => `${((startOf('departure') + 700 - me.x) / 5120).toFixed(1)} km to the station`
function words(): [string, string] {
  if (mode === 'street') {
    const { p, stop, plea, fight, crew, talk } = near(), road = here().id === 'road'; if (me.danger?.warnings) return ['Somebody is following you', `${me.danger.from} did not like your report.`]; if (comer && comer.phase !== 'leaving') return [comer.name, comer.car ? 'A car is stopping for you.' : 'Is coming over to you.']; const cross = crossingsNear(me.row, me.x, 300)[0]; if (cross !== undefined && light(cross, city.time) === 'stop') return ['Red man', Math.abs(cross - me.x) < 100 ? 'You are on the crossing. Hurry!' : `Wait ${wait(cross, city.time)} seconds. Crossing on red costs ₹500.`]; if (me.cab && summoned()?.stopped) return [`Cab: ${me.cab.name}`, me.cab.seal || `Number plate ${me.cab.plate}.`]; if (me.sick > 0) return ['You feel ill', 'That snack was not clean. A hospital can help.']
    if (plea) return [plea.name, 'Looks like this person needs help. Or wants you to think so.']; if (fight) return ['A fight', 'You could step between them. Or keep your bag closed.']; if (crew && !p) return [crew.map((q) => q.name).join(', '), `They talk about: ${topicOf(crew).title.toLowerCase()}.`]; if (p) return [p.name, HALLS[p.id] ? p.what : 'Locked. It opens soon.']; if (stop) return ['Metro stop', `${rs(20)} in the city. Towards the station it is ${rs(fareTo(city, 'departure'))}.`]; if (talk) return [talk.name, `Awareness ${Math.round(talk.awareness)}, reputation ${Math.round(talk.reputation)}.`]
    if (!me.credited && here().id === 'arrival') return ['Welcome to Trust City', 'Walk right with D and find the City Welcome Desk.']; if (road) return ['The Long Road', me.water < 40 || me.food < 35 ? `${left()}. Drink and eat something now.` : `${left()}. It is hot. Watch your water.`]; return [here().name, me.wallet >= fareTo(city, 'departure') + city.ticket ? 'You can afford the ride and the ticket. Go!' : 'Hold Shift to run. Two numbers over every head: awareness and reputation.']
  }
  if (mode === 'hall') { const f = beside(); if (reading) return ['Official file', 'Compare it with what the office shows you.']; if (comer && comer.phase !== 'leaving') return [comer.name, 'Is coming over to you.']; return f ? [f.name, `${f.role}. Awareness ${Math.round(f.awareness)}, reputation ${Math.round(f.reputation)}.`] : [place(at).name, me.hired.includes(at) || !place(at).fee ? place(at).what : 'The recruiter is at the desk. Look around first.'] }
  if (mode === 'meet' && me.meet) return [me.meet.name, me.meet.stage === 'dispute' ? 'They say that your money never arrived.' : me.meet.stage === 'guess' ? `Your guess? Right pays ${rs(prize(city, me))}. Wrong costs points.` : me.meet.tests.length ? 'Strange is not the same as false. Find what cannot be true.' : 'An invitation. Yes or no?']
  if (mode === 'map') return riding === 'cab' && me.cab ? [`Cab: ${me.cab.name}`, me.cab.seal || `Plate ${me.cab.plate}. You did not look at the meter.`] : ['City map', riding ? 'Choose a district with WASD or the mouse.' : 'Prices are for the metro. The Long Road can only be walked.']; if (mode === 'work') return [place(at).job!.name, 'Send each parcel to its shape with A, S and D.']; if (mode === 'board') return ['Case board', 'Click a sheet to pin it or take it off. Pin what proves a lie.']
  if (mode === 'inside') return reading ? ['Look closely', 'Move the magnifier over the sheet. Compare it with the others.'] : [place(at).name, 'Click the yellow dots to look. Do it while the eye is closed.']; return ['', '']
}
const PITCH = ['You are just the person we need.', 'We have one place left today.', 'The deposit is for your uniform. Everybody pays it.', 'Many people ask. Few are chosen.', 'Shall we do the paperwork now?', 'Is there a problem?']
const MURMUR: Record<Person['doing'], string[]> = { chat: ['Did you hear? Another office was raided last night.', 'My rent is due and my boss is “on holiday” again.', 'She sent him ₹9,000. They have never met.', 'You are new here, right? Keep your phone in your pocket.'], laugh: ['And then he bought the clock tower!', 'No, no, listen, it gets better!', 'My uncle still thinks he won the lottery.'], fight: ['You sold me an empty box!', 'Give me my money back!', 'I saw you put the sticker there!'], busk: ['A song for a coin, friend?', 'This one is called “Terms and Conditions”.'], commute: ['Late again...', 'Excuse me, I have to catch the tram.', 'Eleven meetings, no lunch.'], patrol: ['Watch your bag in the crowd.', 'Move along, please.', 'We never take fines in gift cards.'], walk: ['Lovely weather for being lied to.', 'Is this the way to the market?', 'I swear that cab went round twice.', 'Good day!'] }
/** The one speech bubble on screen, if any. */
function speech(): { text: string; x: number; y: number } | null {
  if (reading) return null; if (mode === 'meet' && me.meet) return { text: me.meet.stage === 'guess' ? 'So? What do you think of me?' : me.meet.words, x: 836, y: Math.min(206, 566 - 2.45 * topOf(comer ? (comer.patrol ? 'hound' : comer.look.species) : 'cat')) }
  if (mode === 'inside') { if (host.suspicion > 0.66) return { text: 'Why are you touching everything?', x: 640, y: 326 }; return host.talk > 0 ? { text: host.line < 0 ? `Your file says that you fell for a ${Object.keys(me.labels)[0]} scam. With us you are safe.` : PITCH[host.line % PITCH.length], x: 640, y: 326 } : null }
  if (mode !== 'street' && mode !== 'hall') return null; const high = (s: Look['species'], hound = false) => (mode === 'hall' ? FLOOR[floor] - 1.12 * topOf(hound ? 'hound' : s) : GROUND - LIFT + 14 - 0.95 * topOf(hound ? 'hound' : s)) - 92, left = mode === 'hall' ? hcam : cam()
  if (comer?.phase === 'waiting' && me.meet) return { text: me.meet.words, x: comer.x - left, y: comer.car ? high('cat') + 44 : high(comer.look.species, comer.patrol) }
  const said = chat && chat.until > time ? chat : aside && aside.until > time ? aside : null; if (!said) return null
  if (mode === 'hall') { const f = cast().find((q) => q.id === said.who); return f && f.floor === floor ? { text: said.text, x: folkAt(f, time).x - left, y: high(f.look.species, f.hound) } : null } const p = city.people.find((q) => q.id === said.who); return p ? { text: said.text, x: whereabouts(p, city.time).x - left, y: high(p.species, p.doing === 'patrol') } : null
}
/** People nearby say something now and then, and the staff of a building greet you first. */
function murmur() {
  if (chat && chat.until > time) return; if (mode === 'hall') { const f = cast().find((q) => q.floor === floor && !greeted.has(q.id) && Math.abs(folkAt(q, time).x - hx) < 250); if (f) { greeted.add(f.id); chat = { who: f.id, text: f.lines[0], until: time + 4.5 }; sounds.hey() } return }
  if (time < asideAt || comer) return; asideAt = time + 7 + Math.random() * 6; const list = city.people.filter((p) => p.row === me.row && !p.gone && !p.plea && Math.abs(whereabouts(p, city.time).x - me.x) < 330), p = list[Math.floor(Math.random() * list.length)]; if (p) { const crew = groupOf(city.people, p), said = crew.length > 1 ? topicOf(crew).lines.filter((q) => q[0] === crew.indexOf(p)).map((q) => q[2]) : [], l = said.length ? said : MURMUR[p.doing]; aside = { who: p.id, text: l[Math.floor(Math.random() * l.length)], until: time + 4 } }
}

// ---------- every frame ----------
/** Keeps the camera inside a street or building. One that is narrower than the screen stands in the middle. */
const span = (x: number, width: number) => { const e = (view.w - 1280) / 2, most = width - 1280 - e; return most < e ? (width - 1280) / 2 : clamp(x, e, most) }, cam = () => span(camera, ROW_W[me.row])
/** From the middle to a little outside the screen. */
const far = (more: number) => view.w / 2 + more
function update(dt: number) {
  time += dt; if (move) { move.t += dt / move.length; if (!move.done && move.t >= 0.5) { move.done = true; move.mid() } if (move && move.t >= 1) move = null }
  if (mode === 'title') { travelled += dt * (calm.matches ? 26 : 900); camera = 640 + (travelled % SPAN); return } if (frozen) return
  if (mode !== 'train' && mode !== 'talk' && !(move && !move.done)) { // time stands still while you type
    hear(tick(city, dt)[ME] ?? []); if (time - saved > 5) { saved = time; save() } }
  const dir = busy() ? 0 : Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')), run = keys.has('ShiftLeft') || keys.has('ShiftRight')
  if ((mode === 'street' || mode === 'hall') && !busy() && !reading) {
    const top = run && me.water > 0 ? 540 : me.food > 0 && me.sick <= 0 ? 310 : 210; vx += (dir * top - vx) * Math.min(1, dt * 11); if (dir) face = dir; stride += (climb ? 230 : Math.abs(vx)) * dt * 0.043; if (Math.floor(stride / Math.PI) !== steps) { steps = Math.floor(stride / Math.PI); if (dir || climb) sounds.step() }
    if (mode === 'street') me.x = clamp(me.x + vx * dt, 60, ROW_W[me.row] - 60); else if (climb) { climb.k += (climb.to ? 1 : -1) * dt * 1.1; face = climb.to ? 1 : -1; hx = stairsAt(clamp(climb.k, 0, 1)).x; if (climb.k <= 0 || climb.k >= 1) { floor = climb.to; climb = null; vx = 0 } } else hx = clamp(hx + vx * dt, 44, hallWidth(HALLS[at]) - 44)
  } else vx = 0
  if (mode === 'street' || mode === 'hall') murmur(); moveComer(dt); const goal = span(me.x - 640 + face * 90, ROW_W[me.row]); camera = camera > 1e8 || calm.matches ? goal : camera + (goal - camera) * Math.min(1, dt * 4.5); if (at) hcam += (span(hx - 640 + face * 60, hallWidth(HALLS[at])) - hcam) * Math.min(1, dt * 5)
  if (!at) { moveTraffic(me.row, cam(), city.time, dt, [me.x, ...city.people.filter((p) => p.row === me.row && !p.gone).map((p) => whereabouts(p, city.time).x)]); if (me.cab && mode === 'street') { const s = summoned(); if (!s || Math.abs(s.x - me.x) > far(900)) { send({ do: 'send cab away' }); release() } } }
  if (mode === 'inside') { host.t -= dt; host.talk -= dt; host.suspicion = Math.max(0, host.suspicion - dt * 0.035); if (host.t <= 0) { host.look = -host.look; host.t = host.look > 0 ? 2.6 + Math.random() * 2.4 : 2.4 + Math.random() * 2.6; if (host.look > 0) { host.line++; host.talk = 3 } } host.mood = host.suspicion > 0.66 ? 'angry' : host.suspicion > 0.35 ? 'nervous' : 'calm'; if (reading) { reading.age += dt; if (host.look > 0) host.suspicion += dt * 0.07 } if (host.suspicion >= 1) { bannedUntil[at] = city.time + 60; toast('“You ask too many questions. Out!” Your notes are safe.', 'bad', 5000); sounds.bad(); host.suspicion = 0.9; if (phone.open) phone.hide(); me.meet ? toHall() : leave() } }
  else if (reading) reading.age += dt
  if (mode === 'work' && shift && moveBelt(shift, dt, Math.random)) { const score = shift.total ? shift.right / shift.total : 0; toast(`${shift.right} of ${shift.total} parcels right.`, score > 0.8 ? 'good' : ''); send({ do: 'work', at, score }); shift = null; mode = 'hall' }
  if (stamp > 0) stamp += dt; if (mode === 'train' && !train.done && !move) { train.age += dt; if (train.age > 1.9 || !train.list.length || train.shown === 0) { if (train.shown >= train.list.length) { if (train.age > (train.list.length ? 2.4 : 1.2)) departures() } else { train.shown++; train.age = 0; const m = train.list[train.shown - 1]; setTimeout(() => (m.right ? sounds.found() : sounds.no()), 900) } } }
}
function draw(dt: number) {
  stage.clear(); stage.look(false); const inHall = mode === 'hall' || (mode === 'meet' && !!at); let covered = true
  if (mode === 'street' || mode === 'title' || mode === 'talk' || (mode === 'meet' && !at)) { covered = false; drawStreet() } else if (inHall) drawHall()
  stage.look(!['street', 'hall', 'title'].includes(mode)); pointer = { x: view.left + raw.x / view.k, y: view.top + raw.y / view.k }; $('layer').style.scale = String(view.k)
  if (mode === 'inside') { const p = place(at), r = { place: p, time, look: host.look, mood: host.mood ?? 'calm', talking: !!speech() && time % 3 < 1.8, suspicion: host.suspicion, hot: reading || busy() ? null : (hit()?.id ?? null), seen: Object.keys(known[at] ?? {}), host: hostOf(at), crowd: company(city, at).truth.papers.victims.data }, o = company(city, at).owner; room(g, r); props(g, r); scores(g, 984, 262, o.awareness, o.reputation, o.name); scores(g, 428, 336, me.awareness, me.reputation); if (host.suspicion > 0.02) { rect(g, 772, 196, 200, 14, C.night, 7); rect(g, 772, 196, 200 * host.suspicion, 14, host.suspicion > 0.66 ? C.coral : C.sun, 7) } }
  else if (mode === 'work' && shift) belt(g, shift, place(at).job!.name); else if (mode === 'board') board(g, file, cards(), busy() ? -1 : cards().findIndex((_, i) => within(boardSlot(i))), time, stamp); else if (mode === 'map') { cityMap(g, here().id, chosen, time, (id) => (STOPS[id] === undefined ? 'Walk' : rs(fareTo(city, id, riding === 'cab')))); if (riding === 'cab' && me.cab) drawCabCard() } else if (mode === 'train') trainWindow(g, time, train.list.slice(0, train.shown), train.list.map((m) => { const p = city.people.find((q) => q.name === m.who), o = PLACES.find((q) => q.name === m.who); return p ? lookOf(p, time) : hostOf(o?.id ?? m.who) }), train.age, !calm.matches)
  if (reading && known[reading.at]?.[reading.facet]) magnified(g, reading.facet, known[reading.at]![reading.facet]!, reading.at, pointer, reading.age, (known[reading.at]!.certificate as FacetData['certificate'] | undefined)?.number)
  if (mode === 'meet' && me.meet && comer) meeting(g, { meet: me.meet, me, look: comer.look, patrol: comer.patrol, awareness: comer.awareness, reputation: comer.reputation, time, talking: time % 4 < 2.2, prize: prize(city, me) }); if (mode === 'talk' && group) party(g, group, me, time)
  if (!covered || inHall) { const weak = me.health < 45 && mode !== 'title' ? (45 - me.health) / 45 : 0; if (me.sick > 0 && mode !== 'title') fill(g, `rgba(70,220,90,${0.13 + Math.sin(time * 2) * 0.05})`); if (weak) { const v = g.createRadialGradient(640, 330, 260, 640, 330, 780); v.addColorStop(0, 'rgba(13,3,48,0)'); v.addColorStop(1, `rgba(120,6,40,${Math.min(0.9, weak * 1.2 + Math.sin(time * 5) * 0.08)})`); fill(g, v) } }
  const f = move ? Math.min(1, move.t * 2) : 0, back = move && move.t > 0.5 ? (move.t - 0.5) * 2 : 0; $('fade').style.opacity = String(move ? clamp(move.t < 0.5 ? f * 1.5 - 0.5 : 1 - back * 1.5, 0, 1) : 0)
  zoom.k = move?.push && move.t < 0.5 ? 1 + f * f * 1.1 : 1; stage.render(me.row, mode === 'title' ? camera : cam(), mode === 'title' ? 19.4 : hour(), time, { indoors: covered, zoom: zoom.k, x: zoom.x, y: zoom.y, calm: calm.matches, train: mode === 'title', soon: mode === 'title' && travelled % SPAN > SPAN - 2600 ? 640 : undefined })
  if (phoneFits()) phone.frame(stage.app.canvas, dt); for (const w of wanted.splice(0)) w(stage.app.canvas) // must stay right after drawing, the graphics card forgets the picture later
}
function drawCabCard() { const c = me.cab!, x = 28, y = 488; rect(g, x, y + 5, 306, 114, 'rgba(13,3,48,.4)', 20); rect(g, x, y, 306, 114, C.night, 20); g.save(); g.beginPath(); g.roundRect(x + 11, y + 11, 92, 92, 13); g.clip(); rect(g, x, y, 120, 114, C.sun); g.translate(x + 56, y + 158); g.scale(1.08, 1.08); person(g, { species: c.species, coat: c.coat, outfit: 'uniform', time, face: 1, mood: (['tired', 'calm', 'glad', 'stern'] as const)[c.coat % 4] }); g.restore(); label(g, c.name, x + 118, y + 27, 18, C.white, 'left'); label(g, `Your driver, ${c.plate}`, x + 118, y + 50, 12, '#c9c0ff', 'left', 700); g.save(); g.translate(x + 162, y + 96); g.scale(1.3, 1.3); scores(g, 0, 0, c.awareness, c.reputation); g.restore() }
const mark = (cx: number, cy: number, t: string) => { const y = cy + Math.sin(time * 5) * 3; rect(g, cx - 21, y - 17, 42, 36, '#b7a9ff', 11); rect(g, cx - 21, y - 17, 42, 31, C.white, 11); label(g, t, cx, y - 1, 19, C.night) }
const youMood = () => (me.health < 35 || me.danger?.warnings || me.sick > 0 ? 'worried' : 'calm')
/** Somebody on their way to you. */
function drawComer(x: number, y: number, k: number) { const c = comer!; g.save(); g.translate(x, y); g.scale(k, k); const s = { face: c.face, moving: c.moving && !calm.matches, stride: time * 13, time }; if (c.patrol) officer(g, { ...s, act: c.moving ? 'walk' : 'look' }); else person(g, { ...c.look, ...s, talking: c.phase === 'waiting' && time % 3 < 2, mood: me.meet?.mood ?? c.look.mood ?? 'calm' }); g.restore(); const top = y - k * (c.patrol ? topOf('hound') : topOf(c.look.species)); scores(g, x, top, c.awareness, c.reputation, c.name); if (c.phase === 'coming') asking(g, x, top - 64, time, C.coral) }
function drawHall() {
  const cx = Math.round(hcam * 1.5) / 1.5, people = cast(), talking = (f: Folk) => chat?.who === f.id && chat.until > time, behind = (f: Folk) => !f.walk && f.x < 480
  const one = (f: Folk) => { const p = folkAt(f, time), close = f.floor === floor && Math.abs(p.x - hx) < 130; resident(g, f, time, close && !p.moving ? { ...p, face: Math.sign(hx - p.x) || 1 } : p, talking(f)) }
  hall(g, at, cx, stage.basic ? 1 : 1.5, () => people.filter(behind).forEach(one), () => {
    people.filter((f) => !behind(f)).forEach(one); if (comer && comer.at === at && mode === 'hall') drawComer(comer.x, FLOOR[floor] + 6, 1.12)
    const tags: Parameters<typeof allScores>[1] = []; for (const f of people) { const p = folkAt(f, time); if (Math.abs(p.x - cx - 640) < far(120)) tags.push({ x: p.x, y: FLOOR[f.floor] - 1.12 * (f.hound ? topOf('hound') : topOf(f.look.species)), a: f.awareness, r: f.reputation, name: f.floor === floor && Math.abs(p.x - hx) < 150 ? f.name : '' }) }
    const s = climb ? stairsAt(clamp(climb.k, 0, 1)) : { x: hx, y: FLOOR[floor] }; if (mode === 'hall') { g.save(); g.translate(s.x, s.y + 8); g.scale(1.12, 1.12); traveller(g, { face, stride, moving: !!climb || Math.abs(vx) > 25, running: !climb && Math.abs(vx) > 380, time, mood: youMood() }); g.restore(); tags.unshift({ x: s.x, y: s.y + 8 - 1.12 * topOf('traveller'), a: me.awareness, r: me.reputation }) } allScores(g, tags)
    if (mode === 'hall' && !busy() && !climb) { if (floor === 0 && hx < 150) mark(66, FLOOR[0] - 212, 'S'); if (floor === 0 && Math.abs(hx - STAIRS - 30) < 80) mark(STAIRS + 30, FLOOR[0] - 196, 'W'); if (floor === 1 && Math.abs(hx - stairsAt(1).x) < 80) mark(stairsAt(1).x, FLOOR[1] - 196, 'S') }
  })
}
function drawStreet() {
  const title = mode === 'title', row = title ? 'lower' : me.row, left = title ? camera : cam(), h = hour(), night = Math.max(0, Math.min(1, h < 12 ? (7.2 - h) / 1.6 : (h - 17) / 2)); g.save(); if (!title) g.translate(0, -LIFT)
  if (row === 'lower' && left < 620 - view.left) { const x = 580 - left, m = title ? 19.4 : h, a = ((m % 12) / 12) * Math.PI * 2, b = (m % 1) * Math.PI * 2; limb(g, [x, 214, x + Math.sin(a) * 26, 214 - Math.cos(a) * 26], 7, C.night); limb(g, [x, 214, x + Math.sin(b) * 40, 214 - Math.cos(b) * 40], 4.5, C.night); oval(g, x, 214, 6, 6, C.coral) }
  for (const c of city.companies) if (c.closed) { const x = doorX(c.id) - left; if (Math.abs(x - 640) < far(260)) { for (const [a, b] of [[-120, 60], [-60, 130]]) { g.save(); g.translate(x + 40, GROUND + a - 210 + 210); g.rotate(b / 900); rect(g, -190, 0, 380, 20, C.sun); for (let k = -190; k < 180; k += 40) poly(g, [k, 20, k + 14, 0, k + 28, 0, k + 14, 20], C.night); g.restore() } } }
  const clock = title ? time : city.time, walkers = city.people.filter((p) => p.row === row && !p.gone && (title || p.id !== comer?.who)).map((p) => ({ p, w: whereabouts(p, clock), lane: p.doing === 'fight' || p.doing === 'laugh' || p.doing === 'chat' ? 17 : 11 + (p.coat % 4) * 4 })).filter(({ w }) => Math.abs(w.x - left - 640) < far(120)).sort((a, b) => a.lane - b.lane), spot = mode === 'street' ? near() : null
  if (!title) { drawLights(g, row, left, city.time); drawSide(g, left, night, false) }
  for (const { p, w, lane } of walkers) { const asks = p.plea && !p.plea.done, close = asks && !title && Math.abs(me.x - w.x) < 260; passer(g, p, w.x - left, GROUND + lane, { time, face: close ? Math.sign(me.x - w.x) || 1 : w.face, moving: w.moving, mood: moodOf(city.people, p, time), calm: calm.matches, talking: chat?.who === p.id && chat.until > time ? true : undefined }) }
  if (!title) { // the numbers come after the people, so that nobody covers them
    const x = me.x - left, tags: Parameters<typeof allScores>[1] = mode === 'street' ? [{ x, y: GROUND + 27 - topOf('traveller'), a: me.awareness, r: me.reputation }] : []
    for (const { p, w, lane } of walkers) { const close = mode === 'street' && Math.abs(me.x - w.x) < 100 && spot?.talk === p, y = GROUND + lane - 0.9 * (p.doing === 'patrol' ? topOf('hound') : topOf(p.species)); tags.push({ x: w.x - left, y, a: p.awareness, r: p.reputation, name: close ? p.name : '' }); if (p.plea && !p.plea.done && !close) asking(g, w.x - left, y - 46, time) }
    if (me.danger?.warnings) { const bx = x - face * (170 - me.danger.warnings * 40); g.save(); g.translate(bx, GROUND + 20); person(g, { species: 'bear', coat: 6, outfit: 'suit', mood: 'angry', face, time, moving: true, stride: time * 14 }); g.restore(); scores(g, bx, GROUND + 20 - topOf('bear'), 81, 9) }
    if (comer && !comer.car && !comer.at && mode === 'street') drawComer(comer.x - left, GROUND + 24, 0.95)
    if (mode === 'street') { g.save(); g.translate(x, GROUND + 27); traveller(g, { face, stride, moving: Math.abs(vx) > 25, running: Math.abs(vx) > 380, time, mood: youMood() }); g.restore() } allScores(g, tags)
    if (mode === 'street' && spot) { if (spot.p) mark(doorX(spot.p.id) + 112 - left, GROUND - 198, 'W'); if (spot.stop) mark(startOf(here().id) + STOPS[here().id]! - left, GROUND - 146, 'W') }
    if (mode === 'street') drawWait(g, row, left, city.time, me.x); drawSide(g, left, night, true); drawLane(g, 0, left, city.time, night); const s = summoned(); if (s && mode === 'street') { const c = me.cab ?? (comer?.car ? comer : null); if (c) scores(g, s.x - left, s.y - 88, c.awareness, c.reputation, c.name) } drawLane(g, 1, left, city.time, night)
  }
  g.restore(); if (title) titleWindow(g, time, travelled, SPAN, !calm.matches)
}
const within = (s: { x: number; y: number; w: number; h: number }) => pointer.x >= s.x && pointer.x <= s.x + s.w && pointer.y >= s.y && pointer.y <= s.y + s.h, hit = () => EVIDENCE.find(within), cards = (): Pinned[] => FACETS.filter((f) => known[file]?.[f]).map((f) => ({ facet: f, data: known[file]![f]!, on: pins.has(f) }))

let shown = '', wallet = 0
function hud() {
  if (mode === 'title') return; const c = choices(), [h, p] = words(), sig = c.map((q) => q.cap + q.text + q.main + q.off).join('|'); $('hud').hidden = mode === 'train' || mode === 'talk'; if (mode === 'talk' && group) talk.show(group); else talk.hide(); $('strip').style.visibility = mode === 'board' || mode === 'map' || mode === 'work' ? 'hidden' : ''; $('top').classList.toggle('slim', mode === 'hall' && floor === 1)
  if (sig !== shown) { shown = sig; $('acts').className = c.length < 3 ? 'few' : ''; $('acts').replaceChildren(...c.map((q) => { const b = el('button', '', q.main ? 'main' : '') as HTMLButtonElement; b.append(el('span', q.text), el('kbd', q.cap)); b.disabled = !!q.off; b.onclick = () => { if (busy()) return; b.blur(); choices().find((x) => x.code === q.code)?.run() }; return b })) }
  const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t }; set($('look').firstElementChild!, h); set($('look').lastElementChild!, p); wallet += (me.wallet - wallet) * 0.16; if (Math.abs(me.wallet - wallet) < 1) wallet = me.wallet; set($('wallet'), rs(Math.round(wallet))); set($('safe'), me.safe ? `+ ${rs(me.safe)} in bank` : 'Wallet')
  for (const k of ['food', 'water', 'health'] as const) { $(k).style.setProperty('--v', `${me[k].toFixed(0)}%`); $(k).classList.toggle('low', me[k] < 22) } const l = Object.keys(me.labels), s = `Awareness ${Math.round(me.awareness)}|Reputation ${Math.round(me.reputation)}|${me.fines ? `Fine to pay: ${rs(me.fines)}` : l.length ? `Fell for: ${l[0]}${l.length > 1 ? ` +${l.length - 1}` : ''}` : 'No scam labels'}`; if ($('stats').dataset.s !== s) { $('stats').dataset.s = s; const [a, b, d] = s.split('|'); $('stats').replaceChildren(a, el('br'), b, el('br'), el(l.length || me.fines ? 'b' : 'em', d)) }
  const out = here().id === 'departure' ? `Ticket ${rs(city.ticket)}${me.fines ? ` + fine ${rs(me.fines)}` : ''}` : here().id === 'road' ? left() : `Station ride ${rs(fareTo(city, 'departure'))} + ticket ${rs(city.ticket)}`; set($('goal'), out); const mins = Math.floor((hour() % 1) * 6) * 10; set($('clock'), `Day ${day(city)}, ${String(Math.floor(hour())).padStart(2, '0')}:${String(mins).padStart(2, '0')}`)
  const d = here(), key = at ? `in ${at}` : d.id; if ($('strip').dataset.d !== key) { $('strip').dataset.d = key; $('strip').replaceChildren(...(at ? [el('i', place(at).name, 'on')] : DISTRICTS.filter((q) => q.row === d.row).map((q) => el('i', q.short, q.id === d.id ? 'on' : '')))) }
  const q = frozen || move ? null : speech(), box = $('says'); box.hidden = !q; if (q) { if (box.dataset.t !== q.text) { box.dataset.t = q.text; box.textContent = q.text; box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '' } const half = box.offsetWidth / 2, x = clamp(q.x, view.left + half + 14, view.right - 14 - half); box.style.left = `${x}px`; box.style.top = `${Math.max(q.y, box.offsetHeight + (mode === 'hall' ? 8 : 64))}px`; box.style.setProperty('--tip', `${clamp(q.x - x, 26 - half, half - 26)}px`) }
}

// ---------- input ----------
/** Always as high as the screen. From 4:3 up to 32:9 it is also as wide; anything beyond that gets bars. */
const fit = () => { view.w = clamp(Math.ceil((360 * innerWidth) / innerHeight) * 2, 960, 2560); const k = Math.min(innerHeight / 720, view.w > 960 ? 9 : innerWidth / 960, view.w < 2560 ? 9 : innerHeight / 720); frame.style.width = `${view.w}px`; frame.style.setProperty('--z', String(Math.min(1, view.w / 1060))); frame.style.transform = `scale(${k}) translate(-50%, -50%)` }; addEventListener('resize', fit); fit()
addEventListener('pointermove', (e) => { const r = frame.getBoundingClientRect(); raw = { x: ((e.clientX - r.left) / r.width) * view.w, y: ((e.clientY - r.top) / r.height) * 720 }; pointer = { x: view.left + raw.x / view.k, y: view.top + raw.y / view.k }; if (mode === 'map' && riding && !busy() && pointer.y < 612) chosen = mapHit(pointer.x, pointer.y) ?? chosen; stage.app.canvas.style.cursor = !busy() && ((mode === 'inside' && !reading && hit()) || (mode === 'board' && cards().some((_, i) => within(boardSlot(i)))) || (mode === 'map' && riding && mapHit(pointer.x, pointer.y))) ? 'pointer' : reading ? 'none' : 'default' })
stage.app.canvas.addEventListener('pointerdown', () => {
  unlock(); if (phone.open) { phone.hide(); return } if (busy()) return
  if (reading) { if (pointer.x < SHEET.x - 60 || pointer.x > SHEET.x + 700 || pointer.y > SHEET.y + 470) { reading = null; sounds.paper() } return }
  if (mode === 'inside') { const s = hit(); if (s) look(s.id as FacetId) } else if (mode === 'board') { const c = cards(), i = c.findIndex((_, n) => within(boardSlot(n))); if (i >= 0) { const f = c[i].facet; if (!pins.delete(f)) pins.add(f); sounds.paper() } } else if (mode === 'map' && mapHit(pointer.x, pointer.y)) ride()
})
function look(f: FacetId) { host.suspicion += host.look > 0 ? { certificate: 0.3, documents: 0.3, qr: 0.26, victims: 0.16, records: 0.1 }[f] : 0.03; send({ do: 'inspect', at, facet: f }); reading = { at, facet: f, age: 0 } }
addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).tagName === 'INPUT') return; if (mode === 'talk') { if (e.code === 'Escape') partWays(); return }
  unlock(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) { if (e.repeat && e.code.startsWith('Arrow') && mode !== 'title' && !phone.open) e.preventDefault(); return } if (mode === 'title') return; if (e.code === 'KeyX') { capture(); return }
  if (frozen) { if (e.code === 'Escape' && $('panel').className === 'desk') $('panel').querySelector<HTMLButtonElement>('button.big')?.click(); return }
  if (phone.open) { if (e.code === 'KeyQ') phone.hide(); else if (e.code === 'Escape') phone.back(); else if (phone.app === 'camera' && (e.code === 'KeyC' || e.code === 'Space')) { e.preventDefault(); phone.shoot() } return } if ((e.code === 'Enter' || e.code === 'Space') && (e.target as HTMLElement).tagName === 'BUTTON') return; keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (move) return
  if (mode === 'work' && shift) { const bin = ['KeyA', 'KeyS', 'KeyD'].indexOf(e.code); if (bin >= 0) { const r = sort(shift, bin); if (r) r === 'right' ? sounds.click() : sounds.no() } return }
  if (mode === 'map') { const [dx, dy] = ({ KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.code] ?? [0, 0]; if (dx || dy) { chosen = nextOnMap(chosen, dx, dy); sounds.click(); return } if (e.code === 'KeyM') { choices().at(-1)!.run(); return } }
  if (mode === 'inside' && !reading && /^Digit[1-5]$/.test(e.code)) { look(EVIDENCE[Number(e.code[5]) - 1].id as FacetId); return }
  const alias: Record<string, string> = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', Space: reading ? 'Escape' : 'KeyE' }, code = alias[e.code] ?? e.code, c = choices(), pick = c.find((q) => q.code === code) ?? (code === 'Escape' && (mode === 'inside' || mode === 'hall') ? c.at(-1) : undefined); if (pick && !pick.off) { e.preventDefault(); keys.delete(e.code); pick.run() } // or the same press would also click the button that appears
})
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); addEventListener('pagehide', save); addEventListener('pointerdown', unlock)
const sayMute = () => { $('mute').textContent = muted ? 'Sound is off' : 'Sound is on' }; sayMute(); $('mute').onclick = () => { toggleMute(); sayMute() }; $('continue').hidden = !stored()
$('new').onclick = () => { unlock(); sounds.ride(); through(() => begin(newCity(seed())), true, 1.2) }; $('continue').onclick = () => { const c = stored(); if (c) { unlock(); through(() => begin(c), true, 1) } }

let last = performance.now(), slow = 0
function loop(now: number) { const dt = Math.min(0.05, (now - last) / 1000) * speed; slow += ((now - last) - slow) * 0.03; last = now; update(dt); draw(dt); hud(); if (mode !== 'title') music(here().id, mode !== 'street' || frozen); requestAnimationFrame(loop) }
requestAnimationFrame(loop)
if (import.meta.env.DEV) Object.assign(window, { game: { get city() { return city }, get me() { return me }, get mode() { return mode }, get busy() { return busy() }, get frozen() { return frozen }, get reading() { return reading }, get shift() { return shift }, get camera() { return camera }, get ms() { return slow }, get at() { return at }, get hx() { return hx }, set hx(v) { hx = v }, get floor() { return floor }, set floor(v) { floor = v }, get climb() { return climb }, get comer() { return comer }, get cab() { return summoned() }, get choices() { return choices().map((c) => c.cap + ' ' + c.text) }, hear: meetComer, joinIn, get group() { return group }, groups: () => city.people.filter((p) => groupOf(city.people, p).length > 1 && groupOf(city.people, p)[0] === p), folk: () => cast().map((f) => ({ ...f, now: folkAt(f, time).x })), send, phone, host: () => host, stage, SHIFT, crossingsNear, vehicle, widthOf } })
