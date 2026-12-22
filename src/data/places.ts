// The map of Trust City and everybody who has a door in it.
export const DISTRICT_W = 5120
export type Row = 'lower' | 'upper' | 'pier'
export type DistrictId = 'road' | 'arrival' | 'work' | 'market' | 'social' | 'departure' | 'homes' | 'bank' | 'civic' | 'news' | 'pier'
export const DISTRICTS: { id: DistrictId; name: string; short: string; row: Row; at: number; wide?: number }[] = [
  { id: 'arrival', name: 'Arrival', short: 'Arrival', row: 'lower', at: 0 }, { id: 'work', name: 'Work Street', short: 'Work', row: 'lower', at: 1 },
  { id: 'market', name: 'Market Mile', short: 'Market', row: 'lower', at: 2 }, { id: 'social', name: 'Social Square', short: 'Social', row: 'lower', at: 3 },
  { id: 'road', name: 'The Long Road', short: 'Long Road', row: 'lower', at: 4, wide: 10 }, { id: 'departure', name: 'Departure', short: 'Departure', row: 'lower', at: 14 },
  { id: 'homes', name: 'Homes', short: 'Homes', row: 'upper', at: 0 }, { id: 'bank', name: 'Bank Row', short: 'Bank', row: 'upper', at: 1 },
  { id: 'civic', name: 'Civic Centre', short: 'Civic', row: 'upper', at: 2 }, { id: 'news', name: 'News Quarter', short: 'News', row: 'upper', at: 3 },
  { id: 'pier', name: 'Starlight Pier', short: 'Pier', row: 'pier', at: 0 },
]
export const ROW_W: Record<Row, number> = { lower: 15 * DISTRICT_W, upper: 4 * DISTRICT_W, pier: DISTRICT_W }
export const district = (id: DistrictId) => DISTRICTS.find((d) => d.id === id)!
export const widthOf = (id: DistrictId) => (district(id).wide ?? 1) * DISTRICT_W
export const startOf = (id: DistrictId) => district(id).at * DISTRICT_W
export const districtAt = (row: Row, x: number) => DISTRICTS.filter((d) => d.row === row).find((d) => x < startOf(d.id) + widthOf(d.id)) ?? DISTRICTS.findLast((d) => d.row === row)!

/** Where the metro, tram or ferry stops in each district. Nothing stops on the Long Road. */
export const STOPS: Partial<Record<DistrictId, number>> = { arrival: 4620, work: 4150, market: 3850, social: 3050, departure: 1000, homes: 3150, bank: 3750, civic: 2300, news: 2800, pier: 1000 }
export type ScamType = 'fake job' | 'payment' | 'romance' | 'fake news' | 'false charity' | 'loan' | 'rental' | 'identity' | 'fake police' | 'medicine'
/** `scam` is what a crooked version would do. No `scam` means the place is always honest. `x` is the door, inside its district. */
export type Place = { id: string; name: string; district: DistrictId; x: number; what: string; scam?: ScamType; job?: { name: string; pay: number }; fee?: number }
export const PLACES: Place[] = [
  { id: 'rail', name: 'Trust Rail', district: 'departure', x: 3300, what: 'The only real tickets out of the city.' },
  { id: 'welcome', name: 'City Welcome Desk', district: 'arrival', x: 1500, what: 'Collect your city credit and a map.', scam: 'identity' },
  { id: 'luggage', name: 'Left Luggage Co.', district: 'arrival', x: 2500, what: 'Store things safely.', scam: 'payment', fee: 300 },
  { id: 'sweep', name: 'Clean Sweep', district: 'arrival', x: 3900, what: 'There is always work with a broom.', job: { name: 'Sweep the platform', pay: 140 } },
  { id: 'dream', name: 'Dream Desk', district: 'work', x: 700, what: 'Job interviews. Earn ₹5,000 daily, they say.', scam: 'fake job', fee: 2500, job: { name: 'Office helper', pay: 440 } },
  { id: 'hands', name: 'Honest Hands Exchange', district: 'work', x: 1750, what: 'Day jobs for anybody.', scam: 'fake job', fee: 750, job: { name: 'Sort parcels', pay: 340 } },
  { id: 'courier', name: 'Quick Feet Couriers', district: 'work', x: 2750, what: 'Deliver parcels across the city.', scam: 'fake job', fee: 1250, job: { name: 'Deliver parcels', pay: 380 } },
  { id: 'tasktap', name: 'TaskTap', district: 'work', x: 3700, what: 'Small online tasks, paid by the piece.', scam: 'fake job', fee: 1500, job: { name: 'Online tasks', pay: 360 } },
  { id: 'ladder', name: 'Skill Ladder Institute', district: 'work', x: 4600, what: 'Courses that lead to better jobs.', scam: 'fake job', fee: 3000, job: { name: 'Teaching assistant', pay: 500 } },
  { id: 'union', name: "Market Traders' Union", district: 'market', x: 600, what: 'Rent a stall or settle a dispute.', scam: 'payment', fee: 1000 },
  { id: 'resale', name: 'Second Chance Resale', district: 'market', x: 1500, what: 'Buy and sell used goods.', scam: 'payment' },
  { id: 'paypip', name: 'PayPip Help Point', district: 'market', x: 2450, what: 'Fix payment problems.', scam: 'payment', fee: 500 },
  { id: 'chai', name: 'Chai & Charge', district: 'market', x: 3350, what: 'Food, drink and phone charging.', scam: 'identity', job: { name: 'Pour chai', pay: 250 } },
  { id: 'thirst', name: 'Thirst Trap Snacks', district: 'market', x: 4350, what: 'The cheapest food in the city.', scam: 'medicine' },
  { id: 'bank', name: 'First Bank of Trust', district: 'bank', x: 900, what: 'Keep your money where thieves cannot reach it.' },
  { id: 'loans', name: 'Feather Loans', district: 'bank', x: 2100, what: 'Quick money, light as a feather.', scam: 'loan' },
  { id: 'insure', name: 'SureSafe Insurance', district: 'bank', x: 3200, what: 'Cover for theft and illness.', scam: 'loan', fee: 900 },
  { id: 'moonrise', name: 'Moonrise Investments', district: 'bank', x: 4300, what: 'Double your money in two days.', scam: 'loan', fee: 2500 },
  { id: 'police', name: 'Trust City Police', district: 'civic', x: 700, what: 'Report scams, collect rewards, check a badge.' },
  { id: 'hospital', name: 'City Hospital', district: 'civic', x: 1800, what: 'Get better, for a price.' },
  { id: 'records', name: 'Records Office', district: 'civic', x: 2800, what: 'Look up any company. Freeze a stolen identity.' },
  { id: 'court', name: 'Consumer Court', district: 'civic', x: 3700, what: 'Get your money back, with evidence.' },
  { id: 'jail', name: 'City Jail', district: 'civic', x: 4600, what: 'Bail, visits and laundry.' },
  { id: 'heartline', name: 'Heartline', district: 'social', x: 700, what: 'Find a travelling partner.', scam: 'romance', fee: 600 },
  { id: 'faces', name: 'Famous Faces', district: 'social', x: 1700, what: 'Meet the most followed person in the city.', scam: 'romance', fee: 1750 },
  { id: 'follow', name: 'FollowFarm', district: 'social', x: 2650, what: 'Advertise. Get followers.', scam: 'romance', fee: 1100 },
  { id: 'kitchen', name: 'Community Kitchen', district: 'social', x: 3550, what: 'One free meal a day.', job: { name: 'Serve lunch', pay: 190 } },
  { id: 'palm', name: 'Open Palm Charity', district: 'social', x: 4450, what: 'Donate to people in need.', scam: 'false charity', fee: 500 },
  { id: 'channel', name: 'Channel True', district: 'news', x: 800, what: 'Breaking news on every big screen.', scam: 'fake news' },
  { id: 'rumour', name: 'The Daily Rumour', district: 'news', x: 2100, what: 'Buy and sell stories.', scam: 'fake news' },
  { id: 'pixel', name: 'PixelProof Lab', district: 'news', x: 3500, what: 'Test whether a picture or video is real.', job: { name: 'Check pictures', pay: 420 } },
  { id: 'rentals', name: 'Cosy Key Rentals', district: 'homes', x: 900, what: 'Rooms and shops to rent.', scam: 'rental', fee: 3500 },
  { id: 'hostel', name: 'Rest Easy Hostel', district: 'homes', x: 2400, what: 'A bed for the night.', scam: 'payment', fee: 800 },
  { id: 'parcel', name: 'Parcel Point', district: 'homes', x: 3900, what: 'Collect deliveries.', scam: 'payment', fee: 400 },
  { id: 'dhaba', name: 'Halfway Dhaba', district: 'road', x: 13000, what: 'Hot food and cold water, at the only table for miles.' },
  { id: 'mercy', name: 'MercyPlus Clinic', district: 'road', x: 25000, what: 'A clinic by the road. Nobody remembers it opening.', scam: 'medicine' },
  { id: 'lastdrop', name: 'Last Drop Tea Stand', district: 'road', x: 38000, what: 'The last water before the station.' },
  { id: 'starlight', name: 'Starlight Pier Co.', district: 'pier', x: 2500, what: 'Ferris wheel, coaster and ghost train.', scam: 'payment', fee: 250 },
]
/** Side streets. They sit in the widest gaps between doors, so nothing is ever built on one. */
const crossed = new Map<DistrictId, number[]>()
export function crossings(id: DistrictId): number[] {
  if (id === 'road') return [6500, 19500, 32000, 45500]; const known = crossed.get(id); if (known) return known
  const doors = PLACES.filter((p) => p.district === id), out: number[] = [], room = (x: number) => Math.min(...doors.map((p) => Math.abs(p.x - x) - 218), Math.abs(STOPS[id]! - x) - 110, id === 'arrival' ? x - 1200 : 9e9, id === 'arrival' ? Math.abs(x - 3200) - 150 : 9e9, id === 'work' ? Math.abs(x - 2250) - 130 : 9e9, ...out.map((o) => Math.abs(o - x) - 1300), x - 60, DISTRICT_W - x - 60)
  for (let k = 0; k < 2; k++) { let best = 0; for (let x = 200; x < DISTRICT_W - 200; x += 10) if (room(x) > room(best)) best = x; if (room(best) >= 125) out.push(best) } crossed.set(id, out); return out
}
export const place = (id: string) => { const p = PLACES.find((q) => q.id === id); if (!p) throw new Error(`no place called ${id}`); return p }

export const NAMES = ['Priya', 'Dev', 'Bhola', 'Meera', 'Kabir', 'Tara', 'Omar', 'Lina', 'Arjun', 'Zoya', 'Nikhil', 'Farah', 'Ishaan', 'Rosa', 'Vikram', 'Anya', 'Samir', 'Leela', 'Hugo', 'Divya', 'Yusuf', 'Nora', 'Rahul', 'Mina', 'Gopal', 'Ira', 'Tomas', 'Kavya', 'Felix', 'Sana', 'Manoj', 'Elif', 'Rohan', 'Uma', 'Pavel', 'Jaya', 'Imran', 'Sofia', 'Kiran', 'Bela', 'Ravi', 'Asha', 'Milo', 'Neha', 'Tariq', 'Gita', 'Oscar', 'Reena', 'Harish', 'Chitra',
  'Bruno', 'Lakshmi', 'Jonas', 'Pooja', 'Stefan', 'Amara', 'Deepak', 'Ingrid', 'Faisal', 'Maya', 'Otto', 'Sunita', 'Leon', 'Geeta', 'Marek', 'Ritu', 'Hassan', 'Clara', 'Ajay', 'Freya', 'Suresh', 'Lola', 'Naveen', 'Petra', 'Yash', 'Rekha', 'Emil', 'Shanti', 'Bashir', 'Vera',
  'Anil', 'Celia', 'Mohan', 'Greta', 'Karan', 'Dalia', 'Prem', 'Hana', 'Vinod', 'Ruth', 'Sahil', 'Mabel', 'Tarun', 'Ines', 'Kamal', 'Odette', 'Nitin', 'Selma', 'Girish', 'Wanda', 'Jatin', 'Edith', 'Varun', 'Noor', 'Lalit', 'Agnes', 'Rajiv', 'Tilda', 'Umesh', 'Paloma', 'Ashok', 'Birgit', 'Sunil', 'Zara', 'Dinesh', 'Flora']
export const SPECIES = ['fox', 'rabbit', 'bear', 'cat', 'frog', 'owl', 'pig', 'panda', 'mouse', 'tiger', 'penguin', 'dog'] as const
export type Species = (typeof SPECIES)[number]

/** Faces. They follow somebody's story, never their honesty, so a face is no clue. */
export const MOODS = ['calm', 'glad', 'happy', 'sad', 'tired', 'nervous', 'afraid', 'shocked', 'angry', 'stern'] as const
export type Mood = (typeof MOODS)[number] | 'pushy'
/** Traffic lights: one round takes 17 seconds. The main road goes first, and people on the pavement with it; then the side street. */
export const ROUND = 17
const phase = (x: number, time: number) => (time + (x % ROUND)) % ROUND
export const sidePhase = (x: number, time: number) => phase(x, time) - 10.5
export const light = (x: number, time: number): 'go' | 'slow' | 'stop' => { const p = phase(x, time); return p < 9 ? 'go' : p < 10.5 ? 'slow' : 'stop' }
/** Seconds until the walking man changes. */
export const wait = (x: number, time: number) => { const p = phase(x, time); return Math.ceil((p < 10.5 ? 10.5 : ROUND) - p) }
