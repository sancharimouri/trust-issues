// Writes the paperwork of every company. A crooked one always leaves at least two clues that can be found.
import { NAMES, type Place } from '../data/places.ts'
import { int, pick, roll, shuffle, type Dice } from './rng.ts'

export const FACETS = ['certificate', 'documents', 'qr', 'records', 'victims'] as const
export type FacetId = (typeof FACETS)[number]
export type FacetData = {
  certificate: { company: string; number: string; seal: string; street: string }
  documents: { logoOf: string; dated: string; staff: { name: string; face: number; says: string }[] }
  qr: { payee: string; account: 'business' | 'personal' }
  records: { number: string; company: string; since: string; complaints: number }
  victims: { name: string; says: string; face: number }[]
}
/** `real` and `why` are the truth: they never leave the rules until the reveal. */
export type Facet<K extends FacetId = FacetId> = { [I in K]: { id: I; data: FacetData[I]; real: boolean; why: string } }[K]
export type Paperwork = { [K in FacetId]: Facet<K> }

/** Clues in a lie, by level 1 to 5. */
export const CLUES = [5, 4, 3, 3, 2]
const SEAL = 'Trust City Registry', OTHERS = ['Golden Crumb Bakery', 'Blue Kettle Repairs', 'Tiny Tails Vet', 'Sunny Side Laundry', 'Old Bridge Books', 'Green Spoon Farm']
const STREETS = ['Lantern Road', 'Mango Lane', 'Clock Street', 'River Steps']
const PRAISE = ['They found me work in a day.', 'Fair people. Paid on time.', 'It took a while, but it was real.', 'Friendly staff and a proper receipt.', 'I went back a second time.', 'No surprises, which I liked.']
const COMPLAINT = ['I paid and the office was empty the next day.', 'They keep asking for one more fee.', 'My receipt had somebody else’s name on it.', 'Nobody ever called me back.']

export function paperwork(d: Dice, place: Place, honest: boolean, level: number): Paperwork {
  const number = `TC-${int(d, 1000, 9999)}`, people = shuffle(d, NAMES), praise = shuffle(d, PRAISE), faces = shuffle(d, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  const year = int(d, 4, 22), told = new Set<FacetId>(honest ? [] : shuffle(d, FACETS).slice(0, CLUES[level - 1]))
  const other = pick(d, OTHERS), clumsy = level <= 2, street = `${int(d, 2, 98)} ${pick(d, STREETS)}`
  const p: Paperwork = {
    certificate: { id: 'certificate', real: false, why: 'The certificate is in order.', data: { company: place.name, number, seal: SEAL, street } },
    documents: { id: 'documents', real: false, why: 'The papers are in order.', data: { logoOf: place.name, dated: `${int(d, 1, 28)} June`, staff: [0, 1, 2].map((i) => ({ name: people[i], face: faces[i], says: praise[i] })) } },
    qr: { id: 'qr', real: false, why: 'The code pays the company.', data: { payee: place.name, account: 'business' } },
    records: { id: 'records', real: false, why: 'The records match.', data: { number, company: place.name, since: `${year} years ago`, complaints: 0 } },
    victims: { id: 'victims', real: false, why: 'Past customers are content.', data: [3, 4].map((i) => ({ name: people[i], says: praise[i], face: faces[i] })) },
  }
  const tell = (id: FacetId, why: string) => { p[id].real = true; p[id].why = why }
  if (told.has('certificate')) {
    if (clumsy && roll(d) < 0.5) { p.certificate.data.seal = 'Trust City Registery'; tell('certificate', 'The official seal is misspelled.') }
    else { p.certificate.data.number = `TC-${number.slice(3, 5)}${number[6]}${number[5] === number[6] ? (Number(number[5]) + 1) % 10 : number[5]}`; tell('certificate', `The certificate number is not the one on file, ${number}.`) }
  }
  if (told.has('documents')) {
    const how = clumsy ? int(d, 0, 2) : int(d, 1, 2), doc = p.documents.data
    if (how === 0) { doc.dated = '31 June'; tell('documents', 'June has only 30 days.') }
    else if (how === 1) { doc.staff[2].face = doc.staff[0].face; tell('documents', `${doc.staff[0].name} and ${doc.staff[2].name} are the same photograph.`) }
    else { doc.logoOf = other; tell('documents', `The logo belongs to ${other}.`) }
  }
  if (told.has('qr')) { p.qr.data = { payee: people[5], account: 'personal' }; tell('qr', `The code pays ${people[5]}, not the company.`) }
  if (told.has('records')) {
    if (roll(d) < 0.5) { p.records.data.company = other; tell('records', `The number on file belongs to ${other}.`) }
    else { p.records.data.since = 'yesterday'; tell('records', 'The company was registered yesterday.') }
  }
  if (told.has('victims')) {
    if (clumsy) { p.victims.data.forEach((v, i) => { v.says = COMPLAINT[(i + number.charCodeAt(4)) % COMPLAINT.length] }); p.records.data.complaints = 2; tell('victims', 'Two people lost money here.') }
    else { p.victims.data[1].says = p.victims.data[0].says; tell('victims', 'Two strangers used exactly the same words. They were paid.') }
  }
  // honest companies are untidy too: odd, but never proof
  if (honest || roll(d) < 0.4) { if (roll(d) < 0.5) p.certificate.data.street = street.replace(/([aeiou])/, '$1$1'); else if (honest) { p.victims.data[0].says = 'The queue was far too long.'; p.records.data.complaints = 1 } }
  return p
}
