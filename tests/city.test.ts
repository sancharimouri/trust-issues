import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DISTRICTS, PLACES, STOPS, crossings, light, place, startOf, widthOf } from '../src/data/places.ts'
import { CLUES, FACETS, paperwork } from '../src/rules/lies.ts'
import { CASE, DAY, FARE, START, act, company, doorX, fareTo, join, newCity, prize, tick, visible, whereabouts, type Action, type City, type News } from '../src/rules/city.ts'
import { FINE, SCRIPTS, makeMeet, type Kind } from '../src/rules/meet.ts'
import { pick, roll } from '../src/rules/rng.ts'

const crook = (c: City) => c.companies.find((q) => !q.truth.honest && place(q.id).fee)!, good = (c: City) => c.companies.find((q) => q.truth.honest && place(q.id).fee && place(q.id).scam)!
const start = (seed = 7) => { const c = newCity(seed), me = join(c, 'me', 'Robin', 0); act(c, 'me', { do: 'credit' }); me.next = me.rest = 1e9; return { c, me } }
/** Says yes or no, then guesses. Returns everything that happened. */
const decide = (c: City, yes: boolean, scam: boolean) => [...act(c, 'me', { do: yes ? 'yes' : 'no' }), ...act(c, 'me', { do: 'guess', scam })]
const meets = (kind: Exclude<Kind, 'beg' | 'tout'>, honest: boolean) => { const { c, me } = start(), p = c.people.find((q) => q.truth.honest === honest && q.doing === 'walk' && !q.plea)!; for (let s = 4; !me.meet || (kind === 'seller' && !honest && !me.meet.truth.answers.code.real); s++) me.meet = makeMeet({ s }, kind, 1, { id: p.id, name: p.name, honest }, 1, '', 'Pavel', { name: 'phone', worth: 2400 }); me.meet.truth.shy = ''; return { c, me, p } }

test('there are 38 organizations, all inside their district and far enough apart', () => {
  assert.equal(PLACES.length, 38); assert.equal(new Set(PLACES.map((p) => p.id)).size, 38)
  for (const d of DISTRICTS) { const xs = PLACES.filter((p) => p.district === d.id).map((p) => p.x); assert.ok(xs.length, d.name); for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 800, d.name); assert.ok(xs.every((x) => x > 300 && x < widthOf(d.id) - 300)); assert.ok(crossings(d.id).length >= 2 && crossings(d.id).every((c) => xs.every((x) => Math.abs(x - c) > 340)), `${d.name} has side streets, and nothing is built on them`) }
})
test('every lie has exactly the promised clues, at least two, and every clue changes what is shown', () => {
  for (let s = 1; s < 3000; s++) for (const level of [1, 2, 3, 4, 5]) {
    const p = paperwork({ s }, place('dream'), false, level), real = FACETS.filter((f) => p[f].real); assert.equal(real.length, CLUES[level - 1]); assert.ok(real.length >= 2)
    const cert = p.certificate.data, rec = p.records.data, doc = p.documents.data
    if (p.certificate.real) assert.ok(cert.seal !== 'Trust City Registry' || cert.number !== rec.number, 'certificate')
    if (p.documents.real) assert.ok(doc.dated === '31 June' || doc.logoOf !== 'Dream Desk' || doc.staff[0].face === doc.staff[2].face, 'documents')
    if (p.qr.real) assert.equal(p.qr.data.account, 'personal'); if (p.records.real) assert.ok(rec.company !== 'Dream Desk' || rec.since === 'yesterday')
    if (p.victims.real) assert.ok(rec.complaints >= 2 || p.victims.data[0].says === p.victims.data[1].says, 'victims')
  }
})
test('honest companies never show proof of a lie', () => {
  for (let s = 1; s < 3000; s++) { const p = paperwork({ s }, place('hands'), true, 1 + (s % 5)); assert.ok(FACETS.every((f) => !p[f].real)); assert.equal(p.certificate.data.number, p.records.data.number); assert.equal(p.certificate.data.seal, 'Trust City Registry'); assert.equal(p.records.data.company, 'Honest Hands Exchange'); assert.equal(p.qr.data.account, 'business'); assert.equal(new Set(p.documents.data.staff.map((x) => x.face)).size, 3); assert.notEqual(p.victims.data[0].says, p.victims.data[1].says) }
})
test('Work Street always has a crook and a real employer', () => { for (let s = 0; s < 500; s++) { const w = newCity(s, 1 + (s % 5)).companies.filter((c) => place(c.id).district === 'work'); assert.ok(w.some((c) => c.truth.honest) && w.some((c) => !c.truth.honest)) } })
test('people who lie about their need always slip somewhere, people in need never', () => { const moods = new Set<string>(); for (let s = 1; s <= 200; s++) for (const p of newCity(s, 1 + (s % 5)).people) if (p.plea) { moods.add(p.plea.mood); const n = Object.values(p.plea.truth.answers).filter((a) => a.real).length; assert.ok(p.plea.truth.honest ? n === 0 : n >= 1) } assert.ok(moods.size >= 5) })
test('what a player sees never contains the truth, nor what others fell for', () => { const { c } = start(); assert.ok(c.people.some((p) => Object.keys(p.labels).length)); assert.ok(visible(c, 'me').people.every((p) => !('labels' in p))); act(c, 'me', { do: 'talk', who: c.people.find((p) => p.plea)!.id }); assert.ok(!/honest"|"real"|"why"|"truth"|"points"|"seed"|"dice"|"right"|"labels":\{[^}]*\}[^}]*"doing"/.test(JSON.stringify(visible(c, 'me')))) })

test('paying a crook costs money, awareness and a label, and explains the missed clues', () => {
  const { c, me } = start(), bad = crook(c), fee = place(bad.id).fee!, had = me.wallet, news = act(c, 'me', { do: 'pay fee', at: bad.id }), hit = news.find((n) => n.is === 'scammed')
  assert.equal(me.wallet, had - fee); assert.equal(me.awareness, 42); assert.equal(me.labels[place(bad.id).scam!], 1); assert.ok(hit && hit.is === 'scammed' && hit.missed.length >= 2)
})
test('nine earlier points and one clue are enough; the reward is shared and half the loss returns', () => {
  const { c, me } = start(), other = join(c, 'other', 'Sam'), bad = crook(c), t = bad.truth, f = FACETS.find((x) => t.papers[x].real)!, fee = place(bad.id).fee!
  act(c, 'me', { do: 'pay fee', at: bad.id }); t.points = CASE - 2
  for (const id of ['other', 'me']) { c.players[id].next = 1e9; act(c, id, { do: 'inspect', at: bad.id, facet: f }); const news = act(c, id, { do: 'report', at: bad.id, facets: [f, f] }); assert.equal(news[0].is, id === 'me' ? 'raid' : 'filed') }
  assert.ok(bad.closed); const reward = 300 + t.level * 150; assert.equal(other.wallet, START + reward); assert.equal(me.wallet, 2000 - fee + reward + Math.round(fee / 2)); assert.deepEqual(me.labels, {})
})
test('reports need evidence, count once, and wrong ones cost awareness', () => {
  const { c, me } = start(), bad = crook(c), ok = good(c); bad.truth.points = 0
  assert.equal(act(c, 'me', { do: 'report', at: bad.id, facets: [...FACETS] })[0].is, 'no', 'no cards yet')
  for (const f of FACETS) { act(c, 'me', { do: 'inspect', at: bad.id, facet: f }); act(c, 'me', { do: 'inspect', at: ok.id, facet: f }) }
  assert.equal(act(c, 'me', { do: 'report', at: bad.id, facets: [...FACETS] })[0].is, 'filed'); assert.equal(act(c, 'me', { do: 'report', at: bad.id, facets: [...FACETS] })[0].is, 'no'); assert.equal(me.awareness, 58)
  assert.equal(act(c, 'me', { do: 'report', at: ok.id, facets: [...FACETS] })[0].is, 'wrong report'); assert.equal(me.awareness, 48)
})
test('nobody can be left standing: a yes or no, then a guess, and only then the truth', () => {
  const { c, me } = meets('charity', true); assert.equal(act(c, 'me', { do: 'guess', scam: false })[0].is, 'no'); assert.equal(act(c, 'me', { do: 'travel', to: 'market' })[0].is, 'no'); assert.equal(act(c, 'me', { do: 'yes' })[0].is, 'guess'); assert.equal(act(c, 'me', { do: 'no' })[0].is, 'no', 'the answer stands'); assert.ok(me.meet); for (let i = 0; i < 60; i++) { me.water = me.food = 90; tick(c, 10) } assert.ok(me.meet, 'waiting changes nothing')
  const v = act(c, 'me', { do: 'guess', scam: false }).at(-1)!; assert.ok(v.is === 'verdict' && v.right && v.honest); assert.equal(me.meet, null)
})
test('a right guess pays, catching a scammer raises awareness past 100, only rejecting one does nothing', () => {
  const { c, me } = meets('ring', false); me.awareness = 99; const had = me.wallet, pays = prize(c, me); assert.ok(pays > 0); decide(c, false, true); assert.equal(me.wallet, had + pays); assert.equal(me.awareness, 104); assert.equal(prize(c, me), pays + 25)
  const b = meets('ring', false), w = b.me.wallet; decide(b.c, false, false); assert.equal(b.me.wallet, w); assert.equal(b.me.awareness, 46, 'you refused, but believed them'); assert.equal(b.me.streak, 0)
  const h = meets('lift', true); decide(h.c, false, true); assert.equal(h.me.reputation, 66, 'calling an honest person a scammer'); assert.equal(h.me.awareness, 50)
})
test('people in need see you and come, and refusing them costs reputation', () => {
  let came = 0; for (let s = 1; s <= 40; s++) { const c = newCity(s), me = join(c, 'me', 'Robin'), p = c.people.find((q) => q.plea)!; me.next = 1e9; me.rest = 0; me.row = p.row; me.x = whereabouts(p, c.time).x + 300; me.crossing = me.x; const news = tick(c, 0.1).me; if (news.some((n) => n.is === 'approach' && n.kind === 'beg')) came++; if (me.meet?.truth.honest) { decide(c, false, false); assert.equal(me.reputation, 62) } } assert.ok(came >= 38, `${came} of 40`)
})
test('crossing on red brings officers; a real one never asks for more than the fine, and refusing them doubles it at the station', () => {
  let seen = 0, real = 0, crooked = 0
  for (let s = 1; s <= 300; s++) { const { c, me } = start(s), x = startOf('work') + crossings('work')[0]; me.row = 'lower'; me.x = x - 300; tick(c, 0.1); while (light(x, c.time) !== 'stop') tick(c, 0.5); me.x = x - 50; const news = tick(c, 0.1).me, hit = news.find((n) => n.is === 'crossed'); assert.ok(hit?.is === 'crossed'); assert.equal(me.wanted, 1); assert.equal(tick(c, 0.1).me.filter((n) => n.is === 'crossed').length, 0, 'counted once'); if (!hit.seen) continue; seen++; assert.equal(me.meet!.kind, 'officer')
    if (me.meet!.truth.honest) { real++; assert.equal(me.meet!.amount, FINE); decide(c, false, true); assert.equal(me.fines, FINE * 2); assert.equal(me.wanted, 0) } else { crooked++; decide(c, false, true); assert.equal(me.fines, 0) } }
  assert.ok(seen > 140 && real > crooked && crooked > 30, `${seen} seen, ${real} real, ${crooked} crooked`)
  const { c, me } = start(), g = start(), x = startOf('work') + crossings('work')[0]; g.me.x = x - 300; tick(g.c, 0.1); while (light(x, g.c.time) !== 'go') tick(g.c, 0.5); g.me.x = x; assert.ok(!tick(g.c, 0.1).me.some((n) => n.is === 'crossed'), 'green is fine')
  me.fines = 1000; me.wallet = me.ledger = c.ticket + 999; assert.equal(act(c, 'me', { do: 'ticket' })[0].is, 'no'); assert.equal(act(c, 'me', { do: 'pay fine' }).at(-1)!.is, 'note'); assert.equal(me.fines, 0); assert.equal(me.wallet, c.ticket - 1)
  me.fines = 1000; me.next = 1e9; for (let i = 0; i < DAY; i += 5) { me.water = me.food = 90; tick(c, 5) } assert.equal(me.fines, 1200, 'it grows at midnight')
})
test('a group that is done talking walks off from where it stood', () => {
  const { c } = start(), p = c.people.find((q) => q.doing === 'laugh')!, crew = c.people.filter((q) => q.group === p.group), before = crew.map((q) => whereabouts(q, c.time).x); act(c, 'me', { do: 'part', group: p.group }); crew.forEach((q, i) => assert.ok(Math.abs(whereabouts(q, c.time).x - before[i]) < 2)); tick(c, 5); crew.forEach((q, i) => { const w = whereabouts(q, c.time); assert.ok(w.moving && Math.abs(w.x - before[i]) > 100) })
})
test('standing still costs little, walking three times as much; collapse sends a bill that can never exceed the wallet', () => {
  const { c, me } = start(); me.water = 100; me.food = 100; me.wallet = me.ledger = 120; me.next = me.rest = 1e9; me.at = 'chai'; for (let i = 0; i < 480; i++) tick(c, 1); assert.ok(me.water > 78 && me.food > 85, 'a day of standing'); me.at = ''; me.water = 100; me.row = 'lower'; me.x = me.last = startOf('market') + 100; for (let i = 0; i < 480; i++) { me.x += i % 2 ? 300 : -300; tick(c, 1); if (me.meet) me.meet = null } assert.ok(me.water > 35 && me.water < 45, `a day of walking: ${me.water}`); me.water = 0; const paid = me.wallet; const all = []; for (let i = 0; i < 180; i++) all.push(...tick(c, 1).me); const fell = all.find((n) => n.is === 'collapsed')!; assert.ok(fell.is === 'collapsed' && fell.bill <= 120); assert.equal(me.wallet, paid - fell.bill); assert.ok(me.health > 0)
})
test('revenge gives two warnings first, and running away ends it', () => {
  const { c, me } = start(); me.danger = { from: 'Dream Desk', warnings: 0, in: 1 }; const seen: string[] = []; for (let i = 0; i < 80; i++) { me.water = me.food = 90; seen.push(...tick(c, 1).me.map((n) => n.is)) } assert.deepEqual(seen.filter((s) => s === 'warning' || s === 'attacked'), ['warning', 'warning', 'attacked'])
  me.danger = { from: 'x', warnings: 1, in: 5 }; assert.equal(act(c, 'me', { do: 'run' })[0].is, 'escaped'); assert.equal(me.danger, null)
})
test('ten thousand random moves: the ledger always matches, nothing goes negative, saving changes nothing', () => {
  for (let s = 1; s <= 10; s++) {
    let c = newCity(s, 1 + (s % 5)); join(c, 'me', 'Robin'); const d = { s: s * 99 }, ids = c.companies.map((q) => q.id), who = c.people.map((p) => p.id)
    for (let i = 0; i < 1000; i++) {
      const at = pick(d, ids), a = pick<Action>(d, [{ do: 'credit' }, { do: 'eat', item: 'thali' }, { do: 'eat', item: 'water' }, { do: 'work', at, score: roll(d) * 9 - 4 }, { do: 'work', at: 'sweep', score: NaN }, { do: 'pay fee', at }, { do: 'turn down', at }, { do: 'inspect', at, facet: pick(d, FACETS) }, { do: 'report', at, facets: [...FACETS] }, { do: 'talk', who: pick(d, who) }, { do: 'yes' }, { do: 'yes' }, { do: 'no' }, { do: 'guess', scam: roll(d) < 0.5 }, { do: 'guess', scam: roll(d) < 0.5 }, { do: 'pay fine' }, { do: 'part', group: Math.floor(roll(d) * 30) }, { do: 'photo' }, { do: 'show photo' }, { do: 'pay again' }, { do: 'refuse' }, { do: 'ask', test: 'code' }, { do: 'heal', at: pick(d, ['mercy', 'hospital']) }, { do: 'free meal' }, { do: 'hail' }, { do: 'travel', to: pick(d, DISTRICTS).id, by: pick(d, ['cab', undefined]) }, { do: 'bank', amount: Math.floor(roll(d) * 4000 - 2000) }, { do: 'sell', i: 0 }, { do: 'sleep' }, { do: 'report person', n: c.players.me.shots[0]?.n ?? 0, to: pick(d, ['inspector', 'constable']) }, { do: 'step in', who: pick(d, who) }, { do: 'gossip', who: pick(d, who) }, { do: 'run' }])
      if (i % 50 === 0) { const copy = JSON.parse(JSON.stringify(c)) as City; assert.deepEqual(act(copy, 'me', a), act(structuredClone(c), 'me', a)); c = copy } else act(c, 'me', a)
      tick(c, 3); const me = c.players.me; assert.equal(me.wallet, me.ledger); assert.ok(me.wallet >= 0 && me.safe >= 0 && Number.isInteger(me.wallet), JSON.stringify(a)); for (const v of [me.water, me.food, me.health, me.reputation]) assert.ok(v >= 0 && v <= 100); assert.ok(me.awareness >= 0 && me.fines >= 0)
    }
  }
})
test('work and right guesses pay for the ride in 15 to 35 minutes, and it never fits in the first wallet', () => {
  const minutes: number[] = []
  for (let s = 1; s <= 200; s++) { const c = newCity(s), me = join(c, 'me', 'Robin'); act(c, 'me', { do: 'credit' }); const d = { s }, talk = () => { if (!me.meet) return; if (me.meet.kind === 'tout') { act(c, 'me', { do: 'no' }); return } const truth = !me.meet.truth.honest, scam = roll(d) < 0.7 ? truth : !truth; tick(c, 20); if (me.meet) decide(c, false, scam) }; const goal = fareTo(c, 'departure') + c.ticket; assert.ok(me.wallet < goal); const job = c.companies.filter((q) => q.truth.honest && place(q.id).district === 'work').sort((a, b) => place(b.id).job!.pay - place(a.id).job!.pay)[0]; const t0 = c.time; for (let i = 0; i < 24; i++) { tick(c, 10); talk() } act(c, 'me', { do: 'pay fee', at: job.id })
    while (me.wallet < goal && c.time - t0 < 7200) { if (me.water < 40) act(c, 'me', { do: 'eat', item: 'water' }); if (me.food < 40) act(c, 'me', { do: 'eat', item: 'thali' }); act(c, 'me', { do: 'work', at: job.id, score: 0.75 }); tick(c, 70); talk() } minutes.push((c.time - t0) / 60) }
  minutes.sort((a, b) => a - b); console.log(`   minutes of work before the ride: median ${minutes[100].toFixed(1)}, slowest ${minutes[199].toFixed(1)}`); assert.ok(minutes[100] > 14 && minutes[100] < 32 && minutes[199] < 50)
})
test('fares: cheap in the city, pricey near the station, and always just out of reach in the next city too', () => {
  const { c, me } = start(); assert.equal(fareTo(c, 'market'), FARE); assert.ok(fareTo(c, 'social') > 5000 && fareTo(c, 'news') > 5000 && fareTo(c, 'departure', true) > fareTo(c, 'departure')); assert.equal(act(c, 'me', { do: 'travel', to: 'departure' })[0].is, 'no'); assert.equal(act(c, 'me', { do: 'travel', to: 'road' })[0].is, 'no')
  for (const d of DISTRICTS) if (STOPS[d.id]) { me.wallet = me.ledger = 90000; assert.equal(act(c, 'me', { do: 'travel', to: d.id }).at(-1)!.is, 'arrived'); assert.equal(me.row, d.row); assert.ok(PLACES.every((p) => p.district !== d.id || Math.abs(startOf(d.id) + p.x - me.x) > 260), d.name) }
  for (const carried of [500, 9000, 60000]) { const n = newCity(3, 2, 2500, 5300, carried); assert.ok(carried + 2500 < fareTo(n, 'departure') + n.ticket) }
})
test('walking the Long Road without food or drink ends in a faint, with supplies it can be done', () => {
  const walk = (supplies: boolean) => { const c = newCity(5), me = join(c, 'me', 'Robin'); me.row = 'lower'; me.x = startOf('road'); me.water = me.food = 70; me.next = 1e9; let t = 0, fell = false
    while (me.x < startOf('departure') && t++ < 900) { if (supplies) for (const id of ['dhaba', 'lastdrop']) if (Math.abs(doorX(id) - me.x) < 160) { act(c, 'me', { do: 'eat', item: 'bottle' }); act(c, 'me', { do: 'eat', item: 'paratha' }) } me.x += me.food > 0 ? 310 : 210; if ((tick(c, 1).me as News[]).some((n) => n.is === 'collapsed')) { fell = true; break } } return { fell, t } }
  assert.ok(walk(false).fell); const ok = walk(true); assert.ok(!ok.fell && ok.t > 150, `${ok.t} s`)
})
test('people come up to you by themselves, in the street and indoors', () => {
  const kinds = new Set<string>()
  for (let s = 1; s <= 60; s++) { const c = newCity(s), me = join(c, 'me', 'Robin'); me.x = s % 3 ? 7000 : startOf('road') + 9000; for (let i = 0; i < 400; i++) { me.water = me.food = me.health = 80; if (i === 100) act(c, 'me', { do: 'where', at: 'chai' }); for (const n of tick(c, 1).me) if (n.is === 'approach') { kinds.add(n.kind); decide(c, true, true); if (me.meet) act(c, 'me', { do: 'refuse' }) } if (i % 90 === 0) me.items.push({ name: 'phone', worth: 2400 }) } assert.ok(me.met >= 6, `${me.met} meetings in 400 s`) }
  for (const k of [...Object.keys(SCRIPTS), 'beg', 'tout']) assert.ok(kinds.has(k), k)
})
test('a liar always shows something that cannot be true, honest people never do, and looking odd proves nothing', () => {
  let odd = 0, oddLiars = 0, tidy = 0, n = 0; const seen = new Set<string>()
  for (const kind of Object.keys(SCRIPTS) as Exclude<Kind, 'beg' | 'tout'>[]) for (let s = 1; s < 300; s++) for (const honest of [true, false]) {
    const m = makeMeet({ s }, kind, 1, { id: 'p1', name: 'Zoya', honest }, 1 + (s % 5), '', 'Pavel', { name: 'phone', worth: 2400 }, s % 2 > 0), all = Object.values(m.truth.answers), lies = all.filter((a) => a.real).length, strange = all.some((a) => a.why && !a.real)
    assert.ok(honest ? lies === 0 : lies >= 1 && lies <= 2, kind); assert.equal(all.length, 3); assert.doesNotMatch(JSON.stringify(m), /\{a\}|\{n\}|undefined/); all.forEach((a) => { seen.add(a.text); assert.ok(a.text.length < 125, a.text) }); if (honest) { n++; odd += Number(strange) } else { oddLiars += Number(strange); tidy += Number(all.some((a) => !a.why)) }
    if (m.truth.code) assert.equal(!m.truth.code.payee.match(/^(Zoya( Repairs)?|Trust City Police(, Fines Desk)?|Open Palm Charity(, Office 2)?)$/), m.truth.answers.code.real, m.truth.code.payee)
  }
  assert.ok(odd / n > 0.7, 'most honest people look odd somewhere'); assert.ok(oddLiars / n > 0.4 && tidy / n > 0.6, 'and liars look tidy'); assert.ok(seen.size > 90, `${seen.size} different clues`)
})
test('the switched code: a photo gets the money back and then arrests the seller, no photo costs you', () => {
  const meet = (photo: boolean) => { const { c, me, p } = meets('seller', false); me.wallet = me.ledger = 9000; if (photo) assert.equal(act(c, 'me', { do: 'photo' })[0].is, 'snap'); assert.ok(decide(c, true, false).some((n) => n.is === 'dispute')); return { c, me, p } }
  const a = meet(true); act(a.c, 'me', { do: 'show photo' }); assert.equal(a.me.wallet, 9000); act(a.c, 'me', { do: 'report person', n: 1, to: 'inspector' }); assert.equal(a.me.wallet, 9400); assert.ok(a.p.gone); assert.equal(act(a.c, 'me', { do: 'report person', n: 1, to: 'inspector' })[0].is, 'no')
  const b = meet(false); assert.equal(act(b.c, 'me', { do: 'show photo' })[0].is, 'no'); act(b.c, 'me', { do: 'refuse' }); assert.ok(b.me.wallet < 9000); assert.equal(b.me.labels.payment, 1); assert.equal(b.me.meet, null)
})
