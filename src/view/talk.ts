// Standing in a group and talking. The people are drawn on the canvas; the speech bubbles and the text field are ordinary page content.
import type { Ask, Said } from '../../server/chat.ts'
import type { Person } from '../rules/city.ts'
import type { Mood } from '../data/places.ts'
import { TURNS, type Topic } from '../data/talks.ts'
import { type G, glow, oval, rect, fill } from '../art/draw.ts'
import { person, traveller } from '../art/people.ts'
import { lookOf, scores, topOf } from './life.ts'

type Line = { who: number; text: string }
export type Party = { group: number; people: Person[]; topic: Topic; place: string; rumours: string[]; moods: Mood[]; lines: Line[]; now: Line[]; turn: number; waiting: boolean; over: boolean; source: '' | 'ai' | 'written' }
const YOU = 210, FEET = 604, spot = (i: number, n: number) => (n === 1 ? 760 : n === 2 ? 620 + i * 340 : 520 + i * 285)
export const newParty = (group: number, people: Person[], topic: Topic, place: string, rumours: string[]): Party => { const [who, mood, text] = topic.lines[0], moods = people.map((_, i) => topic.lines.find((l) => l[0] === i)?.[1] ?? 'calm'); moods[who] = mood; const first = { who, text }; return { group, people, topic, place, rumours, moods, lines: [first], now: [first], turn: 0, waiting: false, over: false, source: '' } }

/** The next written line, for when no AI answers. Halfway through, somebody shares a rumour. */
function written(p: Party): Said[] {
  if (p.turn === 3 && p.rumours[0]) return [{ who: 0, mood: 'calm', text: p.rumours[0] }]
  const l = p.topic.lines[p.turn > 3 ? p.turn - 1 : p.turn]; return l && l[0] < p.people.length ? [{ who: l[0], mood: l[1], text: l[2] }] : [{ who: 0, mood: 'glad', text: 'We have to go. Look after yourself, traveller.' }]
}
/** You say something, they answer. Resolves when the answer is on screen. */
export async function speak(p: Party, text: string) {
  const said = text.replace(/\s+/g, ' ').trim().slice(0, 200); if (!said || p.waiting || p.over) return
  p.turn++; p.lines.push({ who: -1, text: said }); p.now = [{ who: -1, text: said }]; p.waiting = true; let answer: Said[] = []
  try {
    const body: Ask = { place: p.place, about: p.topic.about, turn: p.turn, lines: p.lines.slice(-24), people: p.people.map((q, i) => ({ name: q.name, species: q.species, mood: p.moods[i], honest: q.truth.honest, rumour: p.rumours[i] ?? '' })) } // the page knows who lies, fine for Solo City; Live City builds this on the server
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000) }); if (r.ok) answer = ((await r.json()) as { lines?: Said[] }).lines ?? []
  } catch { /* offline, or everybody is busy: written lines take over */ }
  p.source = answer.length ? 'ai' : 'written'; if (!answer.length) { answer = written(p); if (p.turn > p.topic.lines.length) p.over = true }
  for (const l of answer) { p.moods[l.who] = l.mood; p.lines.push({ who: l.who, text: l.text }) } p.now = answer.map((l) => ({ who: l.who, text: l.text })); if (p.turn >= TURNS) p.over = true; p.waiting = false
}

export function party(g: G, p: Party, me: { awareness: number; reputation: number }, time: number) {
  fill(g, 'rgba(13,3,48,.62)'); glow(g, 780, 400, 520, p.topic.kind === 'fight' ? '255,90,110' : '255,220,150', 0.26); oval(g, 640, 608, 580, 26, 'rgba(255,255,255,.07)'); const big = (x: number, y: number, a: number, r: number, name: string) => { g.save(); g.translate(x, y); g.scale(1.3, 1.3); scores(g, 0, 0, a, r, name); g.restore() }
  g.save(); g.translate(YOU, FEET); g.scale(1.95, 1.95); traveller(g, { face: 1, stride: 0, moving: false, time, mood: 'calm' }); g.restore(); big(YOU, FEET - 1.95 * topOf('traveller'), me.awareness, me.reputation, 'You')
  p.people.forEach((q, i) => { const x = spot(i, p.people.length), talking = p.now.some((l) => l.who === i) && time % 3.4 < 2.3; g.save(); g.translate(x, FEET); g.scale(2.05, 2.05); person(g, { ...lookOf(q, time + i * 2), prop: undefined, face: i === p.people.length - 1 || q.id === p.people[1]?.id ? -1 : 1, look: -1, mood: p.moods[i], talking }); g.restore(); big(x, FEET - 2.05 * topOf(q.species) + 12, q.awareness, q.reputation, q.name) })
}

/** The bubbles over their heads and the bar at the bottom. */
export function createTalk(bar: HTMLElement, bubbles: HTMLElement, on: { say: (text: string) => void; leave: () => void }) {
  const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e }, title = el('h2'), note = el('p'), dots = el('div', 'dots'), form = el('form') as HTMLFormElement, field = el('input') as HTMLInputElement, send = el('button', 'main', 'Say it') as HTMLButtonElement, chips = el('div', 'chips'), leave = el('button', '', 'Leave') as HTMLButtonElement
  field.maxLength = 200; field.autocomplete = 'off'; field.setAttribute('aria-label', 'What you say'); send.type = 'submit'; leave.type = 'button'; leave.append(el('kbd', '', 'Esc')); leave.onclick = on.leave; form.append(field, send); form.onsubmit = (e) => { e.preventDefault(); const t = field.value; if (!t.trim()) return; field.value = ''; on.say(t) }
  const left = el('div'), mid = el('div', 'mid'); left.append(title, note, dots); mid.append(form, chips); bar.replaceChildren(left, mid, leave); field.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') on.leave() }; let drawn = ''
  return {
    field, hide() { bar.hidden = bubbles.hidden = true; drawn = '' },
    show(p: Party) {
      const now = `${p.group}|${p.turn}|${p.waiting}|${p.over}|${p.lines.length}`; if (now === drawn) return; drawn = now; const fresh = bar.hidden; bar.hidden = bubbles.hidden = false
      title.textContent = p.topic.title; note.textContent = p.over ? 'They have to go.' : p.source === 'ai' ? 'An AI speaks for them. Share nothing private.' : p.source === 'written' ? 'No AI right now. They speak written lines.' : 'Say anything. Share nothing private.'
      dots.replaceChildren(...Array.from({ length: TURNS }, (_, i) => el('i', i < p.turn ? 'on' : ''))); dots.title = `${p.turn} of ${TURNS} replies used`
      const names = p.people.map((q) => q.name), quick = ['What happened then?', 'Are you sure that is true?', `What do you think, ${names[names.length - 1]}?`, 'What would you do now?']
      chips.replaceChildren(...(p.over ? [] : quick.map((t) => { const b = el('button', '', t) as HTMLButtonElement; b.type = 'button'; b.disabled = p.waiting; b.onclick = () => on.say(t); return b }))); field.disabled = send.disabled = p.waiting || p.over; field.placeholder = p.over ? 'The conversation is over.' : p.waiting ? 'They are thinking...' : 'Say something to them'; leave.firstChild!.textContent = p.over ? 'Goodbye' : 'Leave'
      bubbles.replaceChildren(...p.now.map((l) => { const n = p.people.length, x = l.who < 0 ? YOU : spot(l.who, n), top = l.who < 0 ? FEET - 1.95 * 138 - 70 : FEET - 2.05 * topOf(p.people[l.who].species) - 52, b = el('div', 'says', l.text); b.style.left = `${Math.max(175, Math.min(1105, x))}px`; b.style.top = `${top}px`; b.style.setProperty('--tip', `${x - Math.max(175, Math.min(1105, x))}px`); return b }), ...(p.waiting ? p.people.slice(0, 1).map((q, i) => { const b = el('div', 'says dotty', '...'); b.style.left = `${spot(i, p.people.length)}px`; b.style.top = `${FEET - 2.05 * topOf(q.species) - 52}px`; return b }) : []))
      if (!field.disabled) field.focus({ preventScroll: true }); else if (fresh || p.over) leave.focus({ preventScroll: true })
    },
  }
}
