// All rules of Trust City. No drawing, sound, network or clock in here: the same file runs in the browser (Solo City) and on the server (Live City).
import { DISTRICTS, NAMES, PLACES, ROW_W, SPECIES, STOPS, crossings, district, districtAt, light, place, startOf, widthOf, type DistrictId, type Mood, type Row, type ScamType, type Species } from '../data/places.ts'
import { HALLS } from '../data/halls.ts'
import { FACETS, paperwork, type Facet, type FacetData, type FacetId, type Paperwork } from './lies.ts'
import { PROFILE, TROUBLES, deal, type Answer } from './clues.ts'
import { FINE, SCRIPTS, agencies, faceFor, kindsFor, makeMeet, rs, type Kind, type Meet, type Thing } from './meet.ts'
import { clamp, int, pick, roll, shuffle, type Dice } from './rng.ts'

export const DAY = 480, WATER = 2400, FOOD = 3600, HEALTH = 180 // seconds until empty, when you stand still
export const CASE = 10, REVENGE = 0.35, HOSPITAL = 400
export const FARE = 20, CAB = 90, SLEEP = 160
/** You start with `START`. The ride to the station always costs a little more than you have: `NEED` is what you must still earn. */
export const START = 20000, NEED = 4000
/** On the open road thirst and hunger come faster. */
export const HEAT = 7
/** Half the width of a side street, and how often somebody sees you cross it on red. */
export const CROSSING = 100, SEEN = 0.6
/** What a right guess about somebody pays. Being right several times in a row pays more. */
export const prize = (city: City, me: Player) => 100 + city.danger * 50 + Math.min(6, me.streak) * 25
export type Item = { name: string; price: number; food: number; water: number }
export const MENU = {
  chai: { name: 'Chai', price: 20, food: 4, water: 30 }, water: { name: 'Water', price: 15, food: 0, water: 45 },
  thali: { name: 'Hot thali', price: 90, food: 65, water: 8 }, samosa: { name: 'Samosa', price: 30, food: 25, water: -4 },
  crisps: { name: 'Mega crisps', price: 12, food: 30, water: -38 }, cola: { name: 'Cola next door', price: 70, food: 5, water: 40 },
  paratha: { name: 'Paratha', price: 160, food: 55, water: -4 }, lassi: { name: 'Cold lassi', price: 120, food: 14, water: 55 }, bottle: { name: 'Bottled water', price: 90, food: 0, water: 60 },
} satisfies Record<string, Item>
export type ItemId = keyof typeof MENU

type Truth = { honest: boolean; level: number; papers: Paperwork; points: number; reporters: string[] }
export type Company = { id: string; closed: boolean; owner: { name: string; awareness: number; reputation: number }; truth: Truth }
/** What somebody is busy with on the street. */
export type Doing = 'walk' | 'commute' | 'chat' | 'laugh' | 'fight' | 'busk' | 'patrol'
export type Person = { id: string; name: string; species: Species; coat: number; row: Row; home: number; range: number; pace: number; labels: Partial<Record<ScamType, number>>; awareness: number; reputation: number; doing: Doing; face: number; group: number; gone: boolean; phase?: number; truth: { honest: boolean }
  plea?: { ask: number; words: string; mood: Mood; truth: { honest: boolean; answers: Record<string, Answer> }; done: boolean } }
export type Cabbie = { name: string; species: Species; coat: number; awareness: number; reputation: number; plate: string; seal: string; truth: { honest: boolean; seal: string } }
/** Proof that somebody was there, with their code in the picture. `n` is the meeting it came from. */
export type Shot = { n: number; who: string; name: string; kind: Kind; used: boolean; truth: { honest: boolean } }
export type Entry = { amount: number; note: string; day: number }
export type Card = { company: string; facet: FacetId }
export type Meeting = { who: string; honest: boolean; right: boolean; note: string }
export type Player = { id: string; name: string; row: Row; x: number; last: number; wallet: number; ledger: number; water: number; food: number; health: number
  awareness: number; reputation: number; labels: Partial<Record<ScamType, number>>; cards: Card[]; meetings: Meeting[]; hired: string[]; paid: Record<string, number>
  /** Unpaid fines, red lights nobody has punished yet, the crossing you stand on, right guesses in a row, and seconds of peace. */
  fines: number; wanted: number; crossing: number | null; streak: number; rest: number; danger: { from: string; warnings: number; in: number } | null; state: 'city' | 'dead' | 'left'; freeMeal: number; credited: boolean
  safe: number; book: Entry[]; items: Thing[]; shots: Shot[]; deals: Record<string, number>; sick: number; at: string; meet: Meet | null; next: number; met: number; recent: string[]; cab: Cabbie | null }
export type City = { seed: number; dice: Dice; danger: number; credit: number; ticket: number; fare: number; time: number; companies: Company[]; people: Person[]; players: Record<string, Player>; truth: { constable: boolean } }

export type Action =
  | { do: 'credit' } | { do: 'eat'; item: ItemId } | { do: 'free meal' } | { do: 'heal'; at?: string } | { do: 'ticket' }
  | { do: 'work'; at: string; score: number } | { do: 'pay fee'; at: string } | { do: 'turn down'; at: string }
  | { do: 'inspect'; at: string; facet: FacetId } | { do: 'report'; at: string; facets: FacetId[] }
  | { do: 'run' } | { do: 'hail' } | { do: 'look at meter' } | { do: 'send cab away' } | { do: 'travel'; to: DistrictId; by?: 'cab' }
  | { do: 'talk'; who: string } | { do: 'ask'; test: string } | { do: 'photo' } | { do: 'yes' } | { do: 'no' } | { do: 'guess'; scam: boolean } | { do: 'show photo' } | { do: 'pay again' } | { do: 'refuse' } | { do: 'pay fine' } | { do: 'part'; group: number }
  | { do: 'where'; at: string } | { do: 'gossip'; who: string; honest?: boolean } | { do: 'step in'; who: string } | { do: 'report person'; n: number; to: 'inspector' | 'constable' }
  | { do: 'sell'; i: number } | { do: 'bank'; amount: number } | { do: 'sleep' }
export type News =
  | { is: 'money'; amount: number; why: string } | { is: 'no'; why: string } | { is: 'evidence'; at: string; facet: FacetId; data: FacetData[FacetId]; fresh: boolean }
  | { is: 'approach'; who: string; kind: Kind } | { is: 'said'; test: string; text: string } | { is: 'snap'; ok: boolean; why: string } | { is: 'dispute' } | { is: 'guess' } | { is: 'cab' } | { is: 'crossed'; seen: boolean }
  | { is: 'verdict'; name: string; honest: boolean; right: boolean; story: string; prize: number; money: number; awareness: number; reputation: number; clues: string[]; harmless: string[] }
  | { is: 'outcome'; tone: 'good' | 'bad' | 'plain'; head: string; text: string; missed?: string[] } | { is: 'note'; tone: 'good' | 'bad' | ''; text: string } | { is: 'invited'; at: string }
  | { is: 'hired'; at: string } | { is: 'scammed'; at: string; lost: number; missed: string[]; type: ScamType }
  | { is: 'raid'; at: string; reward: number; players: string[] } | { is: 'filed'; at: string } | { is: 'wrong report'; at: string } | { is: 'weak report'; at: string }
  | { is: 'warning'; count: number } | { is: 'attacked'; lost: number } | { is: 'escaped' } | { is: 'collapsed'; bill: number; how: 'hospital' | 'mercy' | 'stranger' | 'robbed'; who: string } | { is: 'died' }
  | { is: 'midnight'; day: number; fines: number } | { is: 'left'; meetings: Meeting[] } | { is: 'ate'; item: ItemId } | { is: 'healed' } | { is: 'arrived'; to: DistrictId }

export function newCity(seed: number, danger = 1, credit = 2000, ticket = 3500, carried = START): City {
  const dice: Dice = { s: seed | 0 }
  const companies = PLACES.map((p): Company => { const honest = !p.scam || roll(dice) > 0.42 + danger * 0.06, level = clamp(danger + int(dice, -1, 1), 1, 5); const owner = { name: pick(dice, NAMES), ...marks(dice, honest) }; return { id: p.id, closed: false, owner, truth: { honest, level, papers: paperwork(dice, p, honest, level), points: honest ? 0 : int(dice, 0, 8), reporters: [] } } })
  // Work Street always holds both kinds, so a first visit has something to find and somewhere to earn.
  const jobs = companies.filter((c) => place(c.id).district === 'work'), redo = (c: Company, honest: boolean) => { c.truth.honest = honest; c.truth.papers = paperwork(dice, place(c.id), honest, c.truth.level); c.truth.points = honest ? 0 : int(dice, 0, 8) }
  if (jobs.every((c) => c.truth.honest)) redo(pick(dice, jobs), false); if (jobs.every((c) => !c.truth.honest)) redo(pick(dice, jobs), true)
  const people = populate(dice, danger), fare = Math.max(3000, Math.round((carried + credit + NEED * (1 + 0.25 * (danger - 1)) - ticket) / 100) * 100)
  return { seed, dice, danger, credit, ticket, fare, time: DAY * 0.37, companies, people, players: {}, truth: { constable: roll(dice) < 0.5 } }
}
/** Two public numbers. Liars score a little lower on average, but the ranges overlap, so a number is a hint and never proof. */
const marks = (d: Dice, honest: boolean) => ({ awareness: int(d, 28, 95), reputation: honest ? int(d, 42, 97) : int(d, 26, 86) })

/** Everybody in the street. Each district gets friends chatting, a group laughing, a fight or a musician, commuters, somebody asking for help and an officer. */
function populate(d: Dice, danger: number): Person[] {
  const names = shuffle(d, NAMES), people: Person[] = []; let group = 0
  const add = (id: DistrictId, doing: Doing, home: number, face = 1, range = 120 + roll(d) * 500): Person => {
    const i = people.length, name = names[i % names.length], honest = roll(d) > 0.4 + danger * 0.04, fell = roll(d) < 0.25
    const p: Person = { id: `p${i}`, name: doing === 'patrol' ? `Officer ${name}` : name, species: pick(d, SPECIES), coat: int(d, 0, 7), row: district(id).row, home, range, pace: doing === 'commute' ? 88 + roll(d) * 40 : 40 + roll(d) * 44, labels: fell ? { [pick(d, ['fake job', 'payment', 'loan'] as const)]: 1 } : {}, ...marks(d, honest), doing, face, group, gone: false, truth: { honest } }
    people.push(p); return p
  }
  for (const [k, { id }] of DISTRICTS.entries()) {
    const left = startOf(id), wide = widthOf(id), any = () => left + 300 + roll(d) * (wide - 600)
    if (id === 'road') { for (let i = 0; i < 12; i++) add(id, i % 3 ? 'walk' : 'commute', left + 2500 + i * 4000 + roll(d) * 900); for (const x of [13260, 38260]) { group++; add(id, 'chat', left + x, 1); add(id, 'chat', left + x + 74, -1) } add(id, 'patrol', left + 20500); continue }
    const free: number[] = []; for (let x = 420; x < wide - 420; x += 60) if (PLACES.every((p) => p.district !== id || Math.abs(p.x + 112 - x) > 200) && Math.abs((STOPS[id] ?? -9e9) - x) > 230 && crossings(id).every((c) => Math.abs(c - x) > 230) && !(id === 'arrival' && x < 1000)) free.push(x)
    const spot = () => { const x = pick(d, free); for (let i = free.length - 1; i >= 0; i--) if (Math.abs(free[i] - x) < 420) free.splice(i, 1); return left + x }
    group++; let x = spot(); add(id, 'chat', x, 1); add(id, 'chat', x + 74, -1)
    group++; x = spot(); add(id, 'laugh', x - 66, 1); add(id, 'laugh', x, 1); add(id, 'laugh', x + 72, -1)
    if (free.length) { group++; x = spot(); if (k % 2) { const fighters = [add(id, 'fight', x, 1), add(id, 'fight', x + 82, -1)]; fighters[1].truth.honest = fighters[0].truth.honest } else { add(id, 'busk', x, 1); add(id, 'chat', x + 96, -1) } }
    group++; add(id, 'commute', any(), 1, 700); add(id, 'commute', any(), 1, 900); add(id, 'walk', any()); add(id, 'patrol', any(), 1, 600)
    if (free.length) { const p = add(id, 'walk', spot(), 1); p.plea = plea(d, p, danger); p.truth.honest = p.plea!.truth.honest }
  }
  return people
}

function plea(d: Dice, p: Person, danger: number): Person['plea'] {
  const honest = roll(d) < 0.55, need = pick(d, TROUBLES), agency = place(pick(d, ['dream', 'hands', 'courier', 'tasktap'])).name, ask = int(d, 4, 16) * 50, tests = [PROFILE, { id: 'belongings', ...need.bag }, { id: 'story', ...need.story }]
  p.labels = need === TROUBLES[0] && honest ? { 'fake job': 1 } : {}
  return { ask, mood: need.mood, words: need.words(rs(ask), agency), done: false, truth: { honest, answers: deal(d, tests, honest, danger, tests.map((q) => q.id)) } }
}

export function join(city: City, id: string, name: string, carried = START): Player {
  return (city.players[id] = { id, name, row: 'lower', x: 640, last: 640, wallet: carried, ledger: carried, water: 80, food: 75, health: 100, awareness: 50, reputation: 70, labels: {}, cards: [], meetings: [], hired: [], paid: {}, fines: 0, wanted: 0, crossing: null, streak: 0, rest: 9, danger: null, state: 'city', freeMeal: -1, credited: false,
    safe: 0, book: [], items: [], shots: [], deals: {}, sick: 0, at: '', meet: null, next: 14, met: 0, recent: [], cab: null })
}
export const company = (city: City, id: string) => { const c = city.companies.find((q) => q.id === id); if (!c) throw new Error(`no company ${id}`); return c }
export const day = (city: City) => Math.floor(city.time / DAY) + 1
export const doorX = (id: string) => { const p = place(id); return startOf(p.district) + p.x }
/** Where a citizen is now. Worked out from the clock, so the server never has to send it. */
export function whereabouts(p: Person, time: number): { x: number; face: number; moving: boolean } {
  if (!['walk', 'commute', 'patrol'].includes(p.doing)) return { x: p.home, face: p.face, moving: false }
  const lap = (p.range * 2) / p.pace, rest = 5, t = (time + (p.phase ?? p.home)) % (lap * 2 + rest * 2), out = t < lap ? t / lap : t < lap + rest ? 1 : t < lap * 2 + rest ? 1 - (t - lap - rest) / lap : 0
  return { x: clamp(p.home - p.range + out * p.range * 2, 60, ROW_W[p.row] - 60), face: t < lap + rest ? 1 : -1, moving: t < lap || (t >= lap + rest && t < lap * 2 + rest) }
}

/** Somebody standing still starts to walk from where they are. */
function stroll(p: Person, time: number, dir: number) { const x = p.home; p.doing = 'walk'; p.range = 340; p.home = x + dir * p.range; p.phase = dir > 0 ? -time : (p.range * 2) / p.pace + 5 - time }
/** The only way money moves. The ledger must always equal the wallet; the tests hold us to it. */
function money(city: City, me: Player, amount: number, why: string, news: News[]) { me.wallet += amount; me.ledger += amount; if (amount) { me.book.unshift({ amount, note: why, day: day(city) }); me.book.length = Math.min(me.book.length, 30) } news.push({ is: 'money', amount, why }) }
const no = (why: string): News[] => [{ is: 'no', why }]
/** Awareness has no upper limit. */
const learn = (me: Player, by: number) => { me.awareness = Math.max(0, me.awareness + by) }
const standing = (me: Player, by: number) => { me.reputation = clamp(me.reputation + by, 0, 100) }
export function act(city: City, playerId: string, a: Action): News[] {
  const me = city.players[playerId], news: News[] = []
  if (!me || me.state !== 'city') return no('This journey is over.')
  switch (a.do) {
    case 'credit': if (me.credited) return no('You already have your city credit.'); me.credited = true; money(city, me, city.credit, 'City credit', news); return news
    case 'eat': {
      const item = MENU[a.item]; if (!item) return no('Not on the menu.'); if (me.wallet < item.price) return no(`${item.name} costs ₹${item.price}.`)
      money(city, me, -item.price, item.name, news); me.food = clamp(me.food + item.food, 0, 100); me.water = clamp(me.water + item.water, 0, 100); news.push({ is: 'ate', item: a.item }); return news
    }
    case 'free meal': if (me.reputation < 20) return no('The kitchen has heard how you treat people.'); if (me.freeMeal === day(city)) return no('One free meal a day. Come back tomorrow.'); me.freeMeal = day(city); me.food = clamp(me.food + 55, 0, 100); me.water = clamp(me.water + 30, 0, 100); news.push({ is: 'ate', item: 'thali' }); return news
    case 'heal': { const price = healing(city, a.at); if (me.wallet < price) return no(`Treatment costs ${rs(price)}.`); money(city, me, -price, a.at === 'mercy' ? 'MercyPlus Clinic' : 'City Hospital', news); me.health = 100; me.sick = 0; news.push({ is: 'healed' }); return news }
    case 'ticket': if (me.wallet < city.ticket + me.fines) return no(`You are ${rs(city.ticket + me.fines - me.wallet)} short.`); money(city, me, -city.ticket, 'Train ticket', news); if (me.fines) { money(city, me, -me.fines, 'Fine', news); me.fines = 0 } me.state = 'left'; news.push({ is: 'left', meetings: me.meetings }); return news
    case 'work': {
      const p = place(a.at), c = company(city, a.at); if (!p.job) return no('There is no work here.'); if (c.closed) return no('This place is closed.')
      if (p.fee && !me.hired.includes(a.at)) return no('You are not hired here.'); if (me.food <= 0 && me.water <= 0) return no('You are too weak to work.')
      const score = clamp(Number.isFinite(a.score) ? a.score : 0, 0, 1); me.food = clamp(me.food - 3, 0, 100); me.water = clamp(me.water - 4, 0, 100)
      money(city, me, Math.round((p.job.pay * (0.5 + score * 0.5)) / 5) * 5, p.job.name, news); return news
    }
    case 'pay fee': {
      const p = place(a.at), c = company(city, a.at); if (!p.fee || !p.scam) return no('Nothing to pay here.'); if (c.closed) return no('This place is closed.'); if (me.hired.includes(a.at)) return no('Already paid.'); const fee = feeAt(me, a.at); if (me.wallet < fee) return no(`The deposit is ${rs(fee)}.`)
      money(city, me, -fee, `${p.name} deposit`, news); me.paid[a.at] = (me.paid[a.at] ?? 0) + fee
      if (c.truth.honest) { me.hired.push(a.at); me.meetings.push({ who: p.name, honest: true, right: true, note: 'You trusted them, and they were real.' }); news.push({ is: 'hired', at: a.at }); return news }
      const missed = FACETS.map((f) => c.truth.papers[f]).filter((f) => f.real).map((f) => f.why)
      me.labels[p.scam] = (me.labels[p.scam] ?? 0) + 1; learn(me, -8); me.meetings.push({ who: p.name, honest: false, right: false, note: `They took ${rs(fee)}.` }); news.push({ is: 'scammed', at: a.at, lost: fee, missed, type: p.scam }); return news
    }
    case 'pay fine': if (!me.fines) return no('You have no fine to pay.'); if (me.wallet < me.fines) return no(`The fine is ${rs(me.fines)}.`); money(city, me, -me.fines, 'Fine', news); me.fines = 0; news.push({ is: 'note', tone: 'good', text: 'Paid and stamped. Wait for the green man next time.' }); return news
    case 'part': city.people.filter((q) => q.group === a.group && !q.gone).forEach((q, i) => stroll(q, city.time, i % 2 ? 1 : -1)); return news
    case 'turn down': {
      const p = place(a.at), c = company(city, a.at); if (!p.fee || me.meetings.some((m) => m.who === p.name)) return news
      me.meetings.push({ who: p.name, honest: c.truth.honest, right: !c.truth.honest, note: c.truth.honest ? 'A real company. You walked away.' : 'You did not fall for it.' }); return news
    }
    case 'inspect': {
      const c = company(city, a.at); if (!FACETS.includes(a.facet)) return no('Nothing to see.'); const fresh = !me.cards.some((k) => k.company === a.at && k.facet === a.facet)
      if (fresh) me.cards.push({ company: a.at, facet: a.facet }); news.push({ is: 'evidence', at: a.at, facet: a.facet, data: structuredClone(c.truth.papers[a.facet].data), fresh }); return news
    }
    case 'report': return report(city, me, a.at, a.facets)
    case 'where': me.at = a.at; return news
    case 'hail': { if (me.cab) return news; const honest = roll(city.dice) > 0.32 + city.danger * 0.05, plate = `TC ${int(city.dice, 10, 99)} ${int(city.dice, 1000, 9999)}`
      me.cab = { name: pick(city.dice, NAMES), species: pick(city.dice, SPECIES), coat: int(city.dice, 0, 7), ...marks(city.dice, honest), plate, seal: '', truth: { honest, seal: honest ? 'The seal on the meter is whole.' : 'The seal on the meter is broken.' } }; return [{ is: 'cab' }] }
    case 'look at meter': if (!me.cab) return no('There is no cab here.'); me.cab.seal = me.cab.truth.seal; return news
    case 'send cab away': me.cab = null; return news
    case 'travel': if (me.meet) return no(`${me.meet.name} wants an answer first.`); return travel(city, me, a.to, a.by === 'cab')
    case 'talk': {
      const p = city.people.find((q) => q.id === a.who); if (!p?.plea || p.plea.done) return no('Nobody is asking.'); if (me.meet) return news
      me.meet = { n: ++me.met, who: p.id, name: p.name, kind: 'beg', at: '', words: p.plea.words, amount: p.plea.ask, stage: 'offer', mood: p.plea.mood, tests: [{ id: 'profile', ask: 'Check the profile' }, { id: 'belongings', ask: 'Look at the bag' }, { id: 'story', ask: 'Ask again' }], said: {}, photo: false, truth: { honest: p.plea.truth.honest, shy: '', answers: p.plea.truth.answers } }; return [{ is: 'approach', who: p.id, kind: 'beg' }]
    }
    case 'ask': { const m = me.meet, k = m?.truth.answers[a.test]; if (!m || !k) return no('Nothing to check.'); m.said[a.test] = k.text; return [{ is: 'said', test: a.test, text: k.text }] }
    case 'photo': { const m = me.meet; if (!m) return no('Nobody is in front of you.'); if (m.photo) return [{ is: 'snap', ok: true, why: 'You already have proof of this one.' }]; if (m.truth.shy) return [{ is: 'snap', ok: false, why: m.truth.shy }]
      m.photo = true; me.shots.unshift({ n: m.n, who: m.who, name: m.name, kind: m.kind, used: false, truth: { honest: m.truth.honest } }); me.shots.length = Math.min(me.shots.length, 20); return [{ is: 'snap', ok: true, why: `Saved: ${m.name}${m.truth.code ? ', with the code in the picture' : ''}.` }] }
    case 'yes': case 'no': case 'show photo': case 'pay again': case 'refuse': return settle(city, me, a.do)
    case 'guess': return settle(city, me, a.scam ? 'scammer' : 'honest')
    case 'gossip': return [{ is: 'said', test: a.who, text: gossip(city, a.who, a.honest) }]
    case 'step in': {
      const p = city.people.find((q) => q.id === a.who); if (p?.doing !== 'fight') return no('Nobody is fighting here.'); for (const q of city.people) if (q.group === p.group) q.doing = 'chat'
      if (p.truth.honest) { standing(me, 4); return [{ is: 'note', tone: 'good', text: 'They calm down and shake hands. People saw it: reputation +4.' }] }
      const lost = Math.min(me.wallet, 100 + Math.round((me.wallet * 0.04) / 10) * 10); money(city, me, -lost, 'Lost in a crowd', news); learn(me, -3); return [...news, { is: 'outcome', tone: 'bad', head: 'It was a show', text: `The two shouted, you stepped between them, and a third pair of paws took ${rs(lost)} from your bag. A staged fight is an old trick.` }]
    }
    case 'report person': {
      const shot = me.shots.find((q) => q.n === a.n && !q.used); if (!shot) return no('You need a photo of them first.'); shot.used = true; const p = city.people.find((q) => q.id === shot.who)
      if (a.to === 'constable' && !city.truth.constable) return [{ is: 'outcome', tone: 'plain', head: 'The photo got lost', text: 'Weeks pass at the desk. Nobody can find your picture, and nobody seems surprised. Was it the paperwork, or the constable?' }]
      if (shot.truth.honest) { learn(me, -10); standing(me, -4); me.meetings.push({ who: shot.name, honest: true, right: false, note: 'You reported an honest person.' }); return [{ is: 'outcome', tone: 'bad', head: 'They did nothing wrong', text: `${shot.name} was honest. Your awareness fell by 10, and word gets around.` }] }
      const reward = 300 + city.danger * 100 + (a.to === 'constable' ? 100 : 0); if (p) { p.gone = true; for (const q of city.people) if (q.group === p.group && q.doing !== 'patrol' && q !== p && q.doing === 'fight') q.doing = 'chat' } learn(me, 6); money(city, me, reward, 'Police reward', news); me.meetings.push({ who: shot.name, honest: false, right: true, note: 'You had them arrested.' })
      return [...news, { is: 'outcome', tone: 'good', head: `${shot.name} is arrested`, text: `Your photo was all they needed. The reward is ${rs(reward)}, and one liar fewer walks the streets.` }]
    }
    case 'sell': { const it = me.items[a.i]; if (!it) return no('You have nothing like that.'); me.items.splice(a.i, 1); const pay = Math.round((it.worth * 0.8) / 5) * 5; money(city, me, pay, `Sold a ${it.name}`, news); if (it.worth < 50) news.push({ is: 'note', tone: 'bad', text: `“This ${it.name} is junk. I can give you ${rs(pay)}.” Somebody fooled you.` }); return news }
    case 'bank': { const n = Math.trunc(Number(a.amount)) || 0; if (!n || n > me.wallet || -n > me.safe) return no(n > 0 ? 'You do not have that much with you.' : 'You do not have that much in the bank.'); me.safe += n; money(city, me, -n, n > 0 ? 'Into the bank' : 'Out of the bank', news); return news }
    case 'sleep': { // moves the whole city's clock, fine for one player; Live City needs a personal nap instead
      if (me.wallet < SLEEP) return no(`A bed costs ${rs(SLEEP)}.`); money(city, me, -SLEEP, 'Rest Easy Hostel', news); const water = me.water, food = me.food, long = ((DAY * (31.5 / 24) - (city.time % DAY)) % DAY) + 0.01, bad = !company(city, 'hostel').truth.honest; me.water = me.food = me.health = 100; me.sick = 0; me.danger = null; me.next = long + 30; news.push(...(tick(city, long)[me.id] ?? [])); me.water = Math.max(18, water - 25); me.food = Math.max(18, food - 25); me.health = 100
      if (bad && roll(city.dice) < 0.6) { const lost = Math.round((me.wallet * 0.05) / 10) * 10; money(city, me, -lost, 'Missing after the night', news); news.push({ is: 'outcome', tone: 'bad', head: 'Your bag was opened', text: `You slept well. Somebody else worked: ${rs(lost)} is missing. Money in the bank cannot be stolen at night.` }) } else news.push({ is: 'note', tone: 'good', text: 'Good morning! You slept like a stone.' }); return news
    }
    case 'run': if (!me.danger) return no('Nobody is after you.'); me.danger = null; me.water = clamp(me.water - 15, 0, 100); return [{ is: 'escaped' }]
  }
}

function report(city: City, me: Player, at: string, facets: FacetId[]): News[] {
  const p = place(at), c = company(city, at), t = c.truth
  if (c.closed) return no('This place is already closed.'); if (t.reporters.includes(me.id)) return no('Your report is already on file.')
  const mine = [...new Set(facets)].filter((f) => me.cards.some((k) => k.company === at && k.facet === f)); if (!mine.length) return no('Pin at least one piece of evidence to the board.')
  if (t.honest) { learn(me, -10); me.meetings.push({ who: p.name, honest: true, right: false, note: 'You reported an honest business.' }); return [{ is: 'wrong report', at }] }
  const real = mine.filter((f) => t.papers[f].real).length; if (!real) { learn(me, -3); return [{ is: 'weak report', at }] }
  t.points += real; t.reporters.push(me.id); learn(me, 8); if (!me.meetings.some((m) => m.who === p.name && m.right)) me.meetings.push({ who: p.name, honest: false, right: true, note: 'You reported them.' })
  if (t.points < CASE) { if (roll(city.dice) < REVENGE) me.danger = { from: p.name, warnings: 0, in: 40 }; return [{ is: 'filed', at }] }
  c.closed = true; const reward = 300 + t.level * 150, news: News[] = [{ is: 'raid', at, reward, players: [...t.reporters] }]
  for (const id of t.reporters) { const r = city.players[id]; if (r?.state !== 'city') continue; const mineToo = id === me.id ? news : []; money(city, r, reward, 'Police reward', mineToo); if (p.scam && r.labels[p.scam]) { r.labels[p.scam]!--; if (!r.labels[p.scam]) delete r.labels[p.scam] } if (r.paid[at]) { money(city, r, Math.round(r.paid[at] / 2), `Recovered from ${p.name}`, mineToo); r.paid[at] = 0 } }
  return news
}

export const feeAt = (me: Player, at: string) => { const f = place(at).fee ?? 0; return Math.round((f * (me.deals[at] ?? 1)) / 5) * 5 }
export const healing = (city: City, at?: string) => (at === 'mercy' && !company(city, 'mercy').truth.honest ? 1800 : HOSPITAL)
/** Trains, trams and cabs are cheap, except towards the station. The two districts next to it cost nearly half as much. */
export function fareTo(city: City, to: DistrictId, cab = false) { const k = to === 'departure' ? 1 : to === 'social' || to === 'news' ? 0.4 : 0; return k ? Math.round((city.fare * k * (cab ? 1.1 : 1)) / 100) * 100 : cab ? CAB : FARE }
function travel(city: City, me: Player, to: DistrictId, byCab: boolean): News[] {
  const d = DISTRICTS.find((q) => q.id === to), news: News[] = [], cab = me.cab, stop = d && STOPS[d.id]; if (!d || stop === undefined) return no('Nothing stops there.'); if (byCab && !cab) return no('There is no cab here.')
  const fare = fareTo(city, to, byCab); if (me.wallet < fare) return no(`That ride costs ${rs(fare)}.`); let goal = d
  // a crooked driver cheats on the cheap rides only; the long ones are paid in advance at the stand
  if (byCab && cab) { const trick = !cab.truth.honest && fare < 1000 ? int(city.dice, 0, 1) : -1; me.cab = null
    if (trick === 0) { const pay = Math.min(me.wallet, fare * 6); money(city, me, -pay, `Cab, ${cab.name}`, news); news.push({ is: 'note', tone: 'bad', text: `“The meter jumped.” ${cab.name} charged ${rs(pay)} instead of ${rs(fare)}.` }); learn(me, -2) }
    else { money(city, me, -fare, `Cab, ${cab.name}`, news); if (trick === 1) { goal = DISTRICTS.find((q) => q.row === d.row && q.id !== d.id && q.id !== 'road' && fareTo(city, q.id) < 1000) ?? d; if (goal !== d) { news.push({ is: 'note', tone: 'bad', text: `“Here we are!” This is ${goal.name}, not ${d.name}. The cab is gone.` }); learn(me, -2) } } } }
  else money(city, me, -fare, 'Fare', news)
  me.row = goal.row; me.x = startOf(goal.id) + STOPS[goal.id]!; news.push({ is: 'arrived', to: goal.id }); return news
}
/** What people say about the job agencies. Honest people know the truth, liars tell the opposite. */
function gossip(city: City, who: string, told?: boolean): string {
  const p = city.people.find((q) => q.id === who), honest = told ?? p?.truth.honest ?? true, h = [...who].reduce((n, c) => n * 31 + c.charCodeAt(0), day(city) * 7) >>> 0, at = agencies[h % agencies.length], good = company(city, at.id).truth.honest === honest
  if (company(city, at.id).closed) return `Did you hear? The police closed ${at.name}.`
  return good ? [`My cousin works at ${at.name}. They pay every Friday.`, `${at.name}? Real people, real work.`, `I got my first job through ${at.name}.`][h % 3] : [`I paid ${at.name} and never heard from them again.`, `Careful with ${at.name}. My neighbour lost money there.`, `${at.name}? The desk was empty the next day.`][h % 3]
}

/** A meeting: first you say yes or no, then you guess whether they are honest, and only then you see what happened. Nobody can be left standing. */
function settle(city: City, me: Player, move: 'yes' | 'no' | 'honest' | 'scammer' | 'show photo' | 'pay again' | 'refuse'): News[] {
  const m = me.meet; if (!m) return no('Nobody is in front of you.'); const { honest } = m.truth, news: News[] = [], a = rs(m.amount), p = city.people.find((q) => q.id === m.who)
  const end = () => { me.meet = null; me.recent = [m.who, ...me.recent].slice(0, 8); me.rest = 12; me.next = districtAt(me.row, me.x).id === 'road' ? 16 + roll(city.dice) * 12 : 32 + roll(city.dice) * 26 }
  /** The last step: what happened, what the guess was worth, and what gave them away. */
  const verdict = (story: string): News[] => {
    const found = (real: boolean) => Object.values(m.truth.answers).filter((k) => k.why && k.real === real).map((k) => `${k.text}\n${k.why}`), right = m.truth.scam === !honest, was = m.was!, won = right ? prize(city, me) : 0
    if (right) { money(city, me, won, 'Right guess', news); me.streak++; if (!honest) learn(me, 5) } else { me.streak = 0; if (honest) standing(me, -4); else if (m.choice === 'no') learn(me, -4) }
    me.meetings.push({ who: m.name, honest, right, note: story.split(/(?<=\.) /)[0] }); end()
    news.push({ is: 'verdict', name: m.name, honest, right, story, prize: won, money: me.wallet - was.wallet - won, awareness: me.awareness - was.awareness, reputation: me.reputation - was.reputation, clues: [...found(true), ...(m.kind === 'officer' && !honest && m.amount > FINE ? [`${rs(m.amount)} for crossing on red.\nThe fine is ${rs(FINE)}, never more.`] : [])], harmless: found(false) }); return news
  }
  const fell = (type: ScamType) => { me.labels[type] = (me.labels[type] ?? 0) + 1; learn(me, -8) }

  if (move === 'yes' || move === 'no') {
    if (m.stage !== 'offer') return no('You have answered already.')
    if (m.kind === 'tout') { if (move === 'yes') { if (place(m.at).fee) me.deals[m.at] = 0.8; news.push({ is: 'invited', at: m.at }) } end(); return news }
    if (move === 'yes' && m.kind !== 'buyer' && me.wallet < m.amount) return no('You do not have that much.')
    m.choice = move; m.stage = 'guess'; return [{ is: 'guess' }]
  }
  if (m.stage === 'dispute') { // you paid the code, and the seller says that nothing arrived
    const friend = m.truth.code?.payee ?? 'a friend', thing = m.item!.name
    if (move === 'show photo') { if (!m.photo) return no('You did not take a photo.'); money(city, me, m.amount, `Refund from ${m.name}`, news); learn(me, 6); return verdict(`${m.name} with the switched code, both in one picture. The money comes back at once. The police would like that photo too.`) }
    if (move === 'pay again') { if (me.wallet < m.amount) return no('You cannot pay twice.'); money(city, me, -m.amount, `Paid ${friend}`, news); me.items.push({ name: thing, worth: 20 }); fell('payment'); return verdict(`You paid twice. The code belonged to ${friend}, so the first ${a} went to a friend of ${m.name}. The ${thing} hardly works.`) }
    if (move === 'refuse') { standing(me, -5); fell('payment'); return verdict(`They kept ${a} and shouted “thief” after you. The code belonged to ${friend}, not to ${m.name}. A photo of the seller with the code would have ended it.`) }
    return no('They are blocking the way.')
  }
  if (m.stage !== 'guess' || (move !== 'honest' && move !== 'scammer')) return no('They are waiting for an answer.')

  m.truth.scam = move === 'scammer'; m.was = { wallet: me.wallet, awareness: me.awareness, reputation: me.reputation }
  if (m.choice === 'yes' && m.kind !== 'buyer') m.amount = Math.min(m.amount, me.wallet) // you may have been robbed since you said yes
  const yes = m.choice === 'yes', pay = (why: string) => money(city, me, -m.amount, why, news)
  switch (m.kind as Exclude<Kind, 'tout'>) {
    case 'beg': if (p?.plea) p.plea.done = true; if (yes) pay(`Gave to ${m.name}`); if (honest) { standing(me, yes ? 6 : -8); return verdict(yes ? 'The need was real, and you helped.' : 'The need was real. Nobody else stopped for them that day.') } if (yes) learn(me, -5); return verdict(yes ? `There was no need at all. Your ${a} joined a roll of notes.` : 'There was no need at all. They tried the next person at once.')
    case 'charity': if (yes) pay(`Paid ${m.truth.code!.payee}`); if (honest) { if (yes) standing(me, 6); return verdict(yes ? 'Your money bought forty warm lunches with the others.' : 'It was a real collector. A no is allowed.') } if (yes) learn(me, -5); return verdict(yes ? 'The box was for one person only. No child ever saw it.' : 'No child ever saw money from that box.')
    case 'seller': if (yes) { pay(`Paid ${m.truth.code!.payee}`); if (!honest && m.truth.code!.payee === m.name) { me.items.push({ name: m.item!.name, worth: 20 }); fell('payment'); return verdict(`The ${m.item!.name} worked for ten minutes. ${m.name} is gone, and so are your ${a}.`) } if (!honest) { m.stage = 'dispute'; m.mood = 'angry'; m.words = 'You never paid me! Nothing arrived. Pay, or I call the police!'; return [...news, { is: 'dispute' }] } me.items.push(m.item!); standing(me, 1); return verdict(`A fair deal. The ${m.item!.name} is yours, and Second Chance Resale buys such things.`) } return verdict(honest ? 'A real seller with a fair price.' : m.truth.code!.payee === m.name ? `The ${m.item!.name} was junk with a nice coat of paint.` : 'The code belonged to somebody else. They would have asked you to pay twice.')
    case 'ring': if (yes) { pay(`Gave to ${m.name}`); me.items.push(m.item!); if (!honest) learn(me, -5) } return verdict(honest ? (yes ? 'Real gold. Second Chance Resale will pay well for it.' : 'It was real gold.') : yes ? 'The ring is painted metal, worth a few rupees.' : 'Painted metal. There is a whole bag of those rings.')
    case 'buyer': { const i = me.items.findIndex((q) => q.name === m.item!.name && q.worth === m.item!.worth); if (yes && i >= 0) { me.items.splice(i, 1); if (honest) { money(city, me, m.amount, `From ${m.name}`, news); standing(me, 1); return verdict(`A fair deal. ${a} is in your wallet.`) } fell('payment'); return verdict(`Your ${m.item!.name} is gone, and ${a} never arrived. The screenshot was a drawing. Only your own payment list shows what you received.`) } return verdict(honest ? 'The money was real, and it goes back to them.' : 'The screenshot was a drawing. Your own list is the only proof.') }
    case 'mistake': if (yes) pay(honest ? `Returned to ${m.name}` : `Paid ${m.name}`); if (honest) { standing(me, yes ? 5 : -8); return verdict(yes ? `${m.name} almost cries with relief. It really was a mistake.` : `It really was a mistake. You kept ${a} that was not yours.`) } if (yes) fell('payment'); return verdict(yes ? `${m.name} never sent you anything. Approving a request always sends money. You never need to approve anything to receive it.` : 'Nothing was ever sent to you. Approving would have paid them.')
    case 'officer': if (yes) pay(`Paid ${m.truth.code!.payee}`)
      if (honest) { me.wanted = 0; if (yes) return verdict('You crossed on red, and that was the real fine.'); me.fines += m.amount * 2; standing(me, -3); return verdict(`It was a real officer, and you did cross on red. The fine is now ${rs(m.amount * 2)}. Pay it at the police station: it grows every night, and the train will not take you without it.`) }
      if (yes) learn(me, -5); return verdict(yes ? `Trust City Police never saw that money. It went to ${m.truth.code!.payee}.` : '“Er, only a warning this time.” They hurry off.')
    case 'snack': if (yes) { if (m.amount) pay(`Drink, ${m.name}`); if (honest) { if (m.amount) me.water = clamp(me.water + 45, 0, 100); else me.food = clamp(me.food + 18, 0, 100); standing(me, 1); news.push({ is: 'ate', item: m.amount ? 'water' : 'samosa' }); return verdict('Just a kind snack. Those exist as well.') } me.sick = 45; me.water = clamp(me.water - 20, 0, 100); fell('medicine'); return verdict('Something was in it. Your stomach turns, and you lose health until it passes or a hospital helps.') } return verdict(honest ? 'It was only a snack.' : 'It would have made you ill.')
    case 'lift': if (yes) { if (honest) { me.row = 'lower'; me.x = startOf('departure') + 700; standing(me, 1); news.push({ is: 'arrived', to: 'departure' }); return verdict(`${m.name} sings the whole way and drops you in Departure. Trust Rail is straight ahead.`) } const lost = Math.round((me.wallet * 0.25) / 10) * 10; money(city, me, -lost, `Robbed by ${m.name}`, news); me.health = Math.max(12, me.health - 25); me.x = Math.max(startOf('road') + 400, me.x - 9000); news.push({ is: 'arrived', to: 'road' }); fell('identity'); return verdict(`The doors locked. They took ${rs(lost)} and threw you out miles back. Money in the bank cannot be robbed on the road.`) } return verdict(honest ? 'It was a real lift to the station.' : 'Two people were waiting under a blanket in that car.')
    case 'toll': if (yes) { pay('Road toll'); if (!honest) learn(me, -5); return verdict(honest ? 'A real toll for a real road.' : 'Nobody was repairing anything.') } if (honest) { standing(me, -3); return verdict('It was a real toll. They write down your name.') } if (roll(city.dice) < 0.5) { const lost = Math.round((me.wallet * 0.06) / 10) * 10; money(city, me, -lost, 'Taken on the road', news); me.health = Math.max(12, me.health - 20); return verdict(`They did not step aside. A shove, a kick, and ${rs(lost)} is gone.`) } return verdict('They look at each other, and let you pass.')
  }
}

/** Decides who comes up to you next. */
function approach(city: City, me: Player): News[] {
  const d = city.dice, here = districtAt(me.row, me.x), road = here.id === 'road', dry = me.water < 38, labels = Object.values(me.labels).reduce((n, v) => n + v!, 0)
  const door = me.at ? undefined : PLACES.find((p) => p.district === here.id && !me.recent.includes(`shop:${p.id}`) && Math.abs(doorX(p.id) + 112 - me.x) < 620 && !company(city, p.id).closed && HALLS[p.id] && (p.fee || p.scam) && !me.hired.includes(p.id))
  if (door && roll(d) < 0.5) { const o = company(city, door.id).owner; me.meet = { n: ++me.met, who: `shop:${door.id}`, name: o.name, kind: 'tout', at: door.id, mood: faceFor('tout', me.met), words: door.fee ? (Object.keys(me.labels)[0] ? `I saw your file. You fell for a ${Object.keys(me.labels)[0]} scam, poor thing. With ${door.name} you are safe, and the deposit is 20% lower.` : `Hello, friend! ${o.name} from ${door.name}. Come in today, and the deposit is 20% lower.`) : `Good day! I am ${o.name}. Come and see ${door.name}. ${door.what}`, amount: 0, stage: 'offer', tests: [], said: {}, photo: false, truth: { honest: company(city, door.id).truth.honest, shy: '', answers: {} } }; return [{ is: 'approach', who: me.meet.who, kind: 'tout' }] }
  const kind = pick(d, kindsFor(here.id, !!me.at, me.items.length > 0, dry)), officer = kind === 'officer', near = city.people.filter((p) => p.row === me.row && !p.gone && !p.plea && !me.recent.includes(p.id) && (p.doing === 'walk' || p.doing === 'commute'))
  if (officer) return stopped(city, me, me.wanted > 0 && roll(d) < 0.6) // nobody honest stops you for nothing
  // each scam label brings more people who smell an easy victim
  const want = roll(d) > 0.42 + city.danger * 0.03 + Math.min(0.2, labels * 0.05), who = near.filter((p) => p.truth.honest === want).sort((a, b) => Math.abs(a.home - me.x) - Math.abs(b.home - me.x))[0] ?? near[0]; if (!who) { me.next = 15; return [] }
  me.meet = makeMeet(d, kind, ++me.met, { id: who.id, name: who.name, honest: who.truth.honest }, city.danger, road ? 'road' : me.at, pick(d, NAMES.filter((q) => q !== who.name)), me.items[0], dry)
  if (kind === 'mistake' && who.truth.honest) { const got: News[] = []; money(city, me, me.meet.amount, `From ${who.name}`, got); return [...got, { is: 'approach', who: who.id, kind }] }
  return [{ is: 'approach', who: who.id, kind }]
}
/** An officer walks up to you about a red light. */
function stopped(city: City, me: Player, honest: boolean): News[] {
  const near = city.people.filter((p) => p.row === me.row && !p.gone && p.doing === 'patrol').sort((a, b) => Math.abs(a.home - me.x) - Math.abs(b.home - me.x)), who = near.find((p) => p.truth.honest === honest) ?? near[0]; if (!who) { me.next = 15; return [] }
  me.meet = makeMeet(city.dice, 'officer', ++me.met, { id: who.id, name: who.name, honest }, city.danger, '', pick(city.dice, NAMES)); return [{ is: 'approach', who: who.id, kind: 'officer' }]
}
export const wordsFor = (m: Meet) => (m.kind === 'beg' ? { yes: `Give ${rs(m.amount)}`, no: 'Refuse' } : m.kind === 'tout' ? { yes: 'Come along', no: 'Not now' } : { yes: SCRIPTS[m.kind].yes(rs(m.amount)), no: SCRIPTS[m.kind].no })

/** Moves time on. Returns what happened to each player. */
export function tick(city: City, dt: number): Record<string, News[]> {
  const before = day(city), out: Record<string, News[]> = {}; city.time += dt; const midnight = day(city) > before
  if (midnight) for (const c of city.companies) if (!c.truth.honest && !c.closed && roll(city.dice) < 0.5) c.truth.points = Math.min(CASE - 1, c.truth.points + 1) // other victims report too
  if (midnight) for (const p of city.people) if (p.plea?.done && roll(city.dice) < 0.6) { p.plea = plea(city.dice, p, city.danger); p.truth.honest = p.plea!.truth.honest } // a new day, new trouble
  for (const me of Object.values(city.players)) {
    if (me.state !== 'city') continue; const news: News[] = (out[me.id] = [])
    const heat = !me.at && districtAt(me.row, me.x).id === 'road' ? HEAT : 1, pace = Math.abs(me.x - (me.last ?? me.x)) / dt, effort = pace < 30 || pace > 900 ? 1 : pace < 400 ? 3 : 5; me.last = me.x // walking costs three times as much as standing, running five times
    me.water = clamp(me.water - (100 / WATER) * heat * effort * dt, 0, 100); me.food = clamp(me.food - (100 / FOOD) * heat * effort * dt, 0, 100); me.sick = Math.max(0, me.sick - dt)
    const empty = Number(me.water <= 0) + Number(me.food <= 0) + (me.sick > 0 ? 1.4 : 0); me.health = clamp(me.health + (empty ? -(100 / HEALTH) * empty * (heat > 1 ? 1.6 : 1) : 0.15) * dt, 0, 100)
    if (me.health <= 0) news.push(...collapse(city, me))
    // crossing a side street: whoever steps on it while the man is red breaks the rule
    const here = districtAt(me.row, me.x), on = me.at ? null : (crossings(here.id).map((x) => startOf(here.id) + x).find((x) => Math.abs(x - me.x) < CROSSING) ?? null)
    if (on !== null && me.crossing === null && light(on, city.time) === 'stop') { const seen = !me.meet && !me.cab && roll(city.dice) < SEEN; me.wanted++; news.push({ is: 'crossed', seen }); if (seen) news.push(...stopped(city, me, roll(city.dice) < 0.65)) } me.crossing = on
    if (!me.meet && !me.cab) { me.next -= dt; me.rest = Math.max(0, me.rest - dt)
      // whoever needs help sees you and comes over
      const asks = me.at || me.rest > 0 ? undefined : city.people.find((p) => p.row === me.row && p.plea && !p.plea.done && !p.gone && Math.abs(whereabouts(p, city.time).x - me.x) < 700)
      if (asks) news.push(...act(city, me.id, { do: 'talk', who: asks.id })); else if (me.next <= 0) news.push(...approach(city, me)) }
    if (me.danger) { me.danger.in -= dt; if (me.danger.in <= 0) { me.danger.warnings++; if (me.danger.warnings < 3) { me.danger.in = 25; news.push({ is: 'warning', count: me.danger.warnings }) } else { const lost = Math.round(me.wallet * 0.3); money(city, me, -lost, `Robbed by ${me.danger.from}`, news); me.danger = null; if (me.health <= 40) { me.state = 'dead'; news.push({ is: 'died' }) } else { me.health -= 40; news.push({ is: 'attacked', lost }) } } } }
    if (midnight && me.state === 'city') { me.fines = Math.round((me.fines * 1.2) / 10) * 10; news.push({ is: 'midnight', day: day(city), fines: me.fines }) }
  }
  return out
}

/** You faint. Where you wake up depends on who finds you. */
function collapse(city: City, me: Player): News[] {
  const road = districtAt(me.row, me.x).id === 'road', r = roll(city.dice), how = r < (road ? 0.4 : 0.2) ? 'mercy' : r < (road ? 0.6 : 0.35) ? 'stranger' : r < (road ? 0.8 : 0.5) ? 'robbed' : 'hospital', news: News[] = [], who = pick(city.dice, city.people.filter((p) => p.truth.honest === (how === 'stranger'))).name; let bill = 0
  me.meet = null; me.cab = null; me.sick = 0; me.food = me.water = 45; me.health = 60; me.next = 25
  if (how === 'hospital' || how === 'mercy') { const fake = how === 'mercy' && !company(city, 'mercy').truth.honest; bill = Math.min(me.wallet, fake ? Math.max(1800, Math.round((me.wallet * 0.15) / 10) * 10) : HOSPITAL); money(city, me, -bill, how === 'mercy' ? 'MercyPlus Clinic' : 'Ambulance', news); if (fake) me.health = 42; me.row = district(place(how).district).row; me.x = doorX(how) + 112 }
  if (how === 'robbed') { bill = Math.round((me.wallet * 0.2) / 10) * 10; money(city, me, -bill, 'Missing when you woke up', news); me.health = 40 }
  news.push({ is: 'collapsed', bill, how, who }); return news
}

/** The city as a player may see it. Nothing in here says who is lying. */
export function visible(city: City, playerId: string) {
  const { dice: _dice, seed: _seed, truth: _truth, companies, people, players, ...rest } = city, me = players[playerId], bare = <T extends { truth: unknown }>({ truth: _t, ...x }: T) => x
  return { ...rest, companies: companies.map(bare), me: { ...me, meetings: [], shots: me.shots.map(bare), meet: me.meet && { ...bare(me.meet), code: me.meet.truth.code }, cab: me.cab && bare(me.cab) },
    // what other people fell for is only for those who run a business
    people: people.map(({ plea: q, truth: _t, labels: _l, ...p }) => ({ ...p, plea: q && { ask: q.ask, words: q.words, mood: q.mood, done: q.done } })) }
}
export type { Facet, FacetId, Kind, Meet, Mood, Thing }
