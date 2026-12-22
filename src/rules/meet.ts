// People who come up to you. Each kind of meeting has an honest and a crooked version that open with the same words.
// Three things can be checked. What you find is in clues.ts.
import { PLACES, startOf, type DistrictId, type Mood } from '../data/places.ts'
import { CHECKS, deal, type Answer, type Test } from './clues.ts'
import { int, pick, roll, type Dice } from './rng.ts'

export type Kind = 'seller' | 'buyer' | 'snack' | 'mistake' | 'officer' | 'ring' | 'charity' | 'lift' | 'toll' | 'beg' | 'tout'
export type Thing = { name: string; worth: number }
export type Code = { payee: string; account: 'business' | 'personal' }
export type Meet = {
  n: number; who: string; name: string; kind: Kind; at: string; words: string; amount: number; stage: 'offer' | 'guess' | 'dispute'; mood: Mood; choice?: 'yes' | 'no'; was?: { wallet: number; awareness: number; reputation: number }; item?: Thing; tests: { id: string; ask: string }[]; said: Record<string, string>; photo: boolean
  truth: { scam?: boolean;  honest: boolean; shy: string; code?: Code; answers: Record<string, Answer> }
}
type Script = { words: (a: string, item: string) => string; yes: (a: string) => string; no: string }

export const SCRIPTS: Record<Exclude<Kind, 'beg' | 'tout'>, Script> = {
  seller: { words: (a, i) => `You look like somebody who needs a ${i}. ${a}, today only. Just scan my code.`, yes: (a) => `Buy, ${a}`, no: 'No, thanks' },
  buyer: { words: (a, i) => `I love your ${i}! ${a}, and I have already paid. Look, here is the screenshot.`, yes: () => 'Hand it over', no: 'Keep it' },
  snack: { words: (a) => (a === '₹0' ? 'You look tired. Have one of my sweets, it is free!' : `Cold drink, my friend? You look thirsty. Only ${a}.`), yes: (a) => (a === '₹0' ? 'Eat it' : `Drink it, ${a}`), no: 'No, thanks' },
  mistake: { words: (a) => `Please help! I sent ${a} to you by mistake. I have made a request. Just approve it, and we are even.`, yes: (a) => `Approve, ${a}`, no: 'Refuse' },
  officer: { words: (a) => `Stop there! You crossed on red. The fine is ${a}. Pay now, or come to the station.`, yes: (a) => `Pay ${a}`, no: 'Refuse to pay' },
  ring: { words: (a) => `Is this gold ring yours? No? Then we both found it. Give me ${a} for my half, and keep it.`, yes: (a) => `Take it, ${a}`, no: 'Not for me' },
  charity: { words: (a) => `Would you give ${a} for hungry children? Every rupee arrives.`, yes: (a) => `Give ${a}`, no: 'Not today' },
  lift: { words: () => 'You are walking all the way to the station? I am driving there right now. Hop in, no charge!', yes: () => 'Get in', no: 'Keep walking' },
  toll: { words: (a) => `This is where the road is repaired. The toll is ${a}.`, yes: (a) => `Pay ${a}`, no: 'Walk past' },
}
const GOODS: Thing[] = [{ name: 'phone', worth: 2400 }, { name: 'watch', worth: 1400 }, { name: 'headset', worth: 1100 }, { name: 'camera', worth: 3200 }, { name: 'table fan', worth: 700 }, { name: 'pair of boots', worth: 900 }]
/** The fine for crossing on red. A real officer never asks for more. */
export const FINE = 500
/** How they look when they come to you. The same for honest people and liars. */
const FACES: Record<Exclude<Kind, 'beg'>, Mood[]> = { seller: ['tired', 'glad', 'nervous'], buyer: ['glad', 'calm'], snack: ['calm', 'glad', 'tired'], mistake: ['nervous', 'afraid', 'sad'], officer: ['stern'], ring: ['shocked', 'glad'], charity: ['calm', 'sad', 'glad'], lift: ['calm', 'glad', 'tired'], toll: ['tired', 'stern'], tout: ['glad', 'calm', 'tired'] }
export const faceFor = (kind: Exclude<Kind, 'beg'>, n: number) => FACES[kind][n % FACES[kind].length]
export const rs = (n: number) => `₹${n.toLocaleString('en-IN')}`

export function makeMeet(d: Dice, kind: Exclude<Kind, 'beg' | 'tout'>, n: number, p: { id: string; name: string; honest: boolean }, danger: number, at: string, stranger: string, mine?: Thing, dry = false): Meet {
  const s = SCRIPTS[kind], thing = kind === 'ring' ? { name: 'gold ring', worth: p.honest ? 1500 : 15 } : kind === 'buyer' ? mine! : kind === 'seller' ? { ...pick(d, GOODS) } : undefined, fives = (v: number) => Math.round(v / 50) * 50
  const amount = kind === 'seller' ? fives(thing!.worth * (0.5 + roll(d) * 0.2)) : kind === 'buyer' ? fives(thing!.worth * 1.15) : kind === 'snack' ? (dry ? 150 : 0) : kind === 'mistake' ? int(d, 8, 30) * 100 : kind === 'officer' ? (p.honest ? FINE : pick(d, [500, 800, 1000, 1500])) : kind === 'ring' ? 600 : kind === 'charity' ? int(d, 2, 6) * 100 : kind === 'toll' ? 800 : 0
  // the code pays somebody. The wrong name may be one letter away from the right one
  const org = kind === 'officer' ? 'Trust City Police' : kind === 'charity' ? 'Open Palm Charity' : '', right: Code = org ? { payee: org, account: 'business' } : { payee: p.name, account: 'personal' }
  const branch: Code = { payee: kind === 'officer' ? `${org}, Fines Desk` : kind === 'charity' ? `${org}, Office 2` : `${p.name} Repairs`, account: 'business' }, wrong: Code[] = org ? [{ payee: kind === 'officer' ? 'Trust Citi Police' : 'Open Palms Charity', account: 'business' }, { payee: `${org} Help`, account: 'personal' }] : [{ payee: p.name + p.name.at(-1), account: 'personal' }, { payee: stranger, account: 'personal' }]
  const says = (c: Code) => `The code pays ${c.payee}${c.account === 'business' ? ', a business account' : ''}.${c.payee === stranger ? ` “My brother,” says ${p.name}.` : ''}`
  const scan: Test = { id: 'code', ask: 'Scan the code', clean: [says(right)], odd: [[says(branch), org ? 'The right name, and one of its offices.' : 'A small business under their own name.']], proof: wrong.map((c) => [says(c), c.payee === stranger ? 'The money goes to the name on the code, whoever that is.' : `Read it letter by letter. The right name is ${right.payee}.`]) }
  const { must, tests: all } = CHECKS[kind], tests = all.map((q) => (q === 'code' ? scan : q)), answers = deal(d, tests, p.honest, danger, must), a = rs(amount)
  for (const k of Object.values(answers)) for (const f of ['text', 'why'] as const) k[f] = k[f].replaceAll('{a}', a).replaceAll('{n}', p.name)
  const code = answers.code && [right, branch, ...wrong].find((c) => says(c) === answers.code.text)
  const shy = kind === 'seller' || kind === 'officer' ? (roll(d) < (p.honest ? 0.25 : 0.45) ? pick(d, ['No pictures! You will make a deepfake of me.', 'Put that away. My face is private.', 'Photos? What do you take me for?']) : '') : ''
  return { n, who: p.id, name: p.name, kind, at, words: s.words(a, thing?.name ?? ''), amount, stage: 'offer', mood: faceFor(kind, n), item: thing, tests: tests.map(({ id, ask }) => ({ id, ask })), said: {}, photo: false, truth: { honest: p.honest, shy, code, answers } }
}
/** Which kinds may happen where. */
export function kindsFor(id: DistrictId, indoors: boolean, selling: boolean, dry: boolean): Exclude<Kind, 'beg' | 'tout'>[] {
  if (id === 'road') return ['lift', 'lift', 'toll', 'snack', dry ? 'snack' : 'seller', 'officer', 'ring']; const list: Exclude<Kind, 'beg' | 'tout'>[] = ['seller', 'mistake', 'charity', 'ring']
  if (!indoors) list.push('officer', 'snack'); if (selling) list.push('buyer', 'buyer', 'buyer'); if (dry && !indoors) list.push('snack', 'snack'); return list
}
export const agencies = PLACES.filter((p) => p.fee && startOf(p.district) >= 0 && p.district === 'work')
