// What you find when you check somebody. Nothing here is easy on purpose:
// `clean` looks fine and may come from anybody. `odd` looks bad and proves nothing, and honest people have it as often as liars.
// `proof` cannot be true, but only if you read it closely. A liar always has at least one, an honest person never.
import { int, pick, roll, type Dice } from './rng.ts'

/** What you see, and why it matters or does not. The second part is only shown at the end. */
export type Clue = [text: string, why: string]
export type Test = { id: string; ask: string; clean: string[]; odd: Clue[]; proof: Clue[] }
export type Answer = { text: string; why: string; real: boolean }

/** Deals one answer for each check. `must` are the checks of which at least one has to give a liar away. */
export function deal(d: Dice, tests: Test[], honest: boolean, danger: number, must: string[]): Record<string, Answer> {
  const lies = new Set(honest ? [] : [pick(d, must)]); if (!honest && danger < 3 && roll(d) < 0.5) lies.add(pick(d, tests).id)
  const quirk = roll(d) < 0.8 ? int(d, 0, tests.length - 1) : -1
  return Object.fromEntries(tests.map((t, i) => { if (lies.has(t.id)) { const [text, why] = pick(d, t.proof); return [t.id, { text, why, real: true }] } if (i === quirk || roll(d) < 0.25) { const [text, why] = pick(d, t.odd); return [t.id, { text, why, real: false }] } return [t.id, { text: pick(d, t.clean), why: '', real: false }] }))
}

export const PROFILE: Test = { id: 'profile', ask: 'Check the profile',
  clean: ['Four years old. 112 friends, a birthday every March, and a lot of blurry dinners.', 'Six years old and very dull: buses, a cousin’s wedding, a broken fridge.'],
  odd: [['Made last week: “Lost my old phone, write to me here.” Nine friends, who tease each other about it.', 'A new profile is no crime. People do lose phones, and these friends were real.'], ['No picture, and three posts in five years.', 'Some people simply do not post.']],
  proof: [['Eight years old, 4,000 friends. Under the oldest picture somebody asks: “Why did you change your name again?”', 'The account was old, the name was not. Old accounts are bought and renamed.'], ['Three years old, 300 friends. All 300 of them joined on the same Tuesday.', 'Friends who all arrive on one day are bought.'], ['Five years of holidays, one picture each summer. The plaster on the thumb is the same in all of them.', 'Five years of pictures, taken on one day.']] }

type Pages = { ask: string } & Pick<Test, 'clean' | 'odd' | 'proof'>
const test = (id: string, p: Pages): Test => ({ id, ...p })
/** The checks for each kind of meeting. The payment code is added by meet.ts, because it depends on names. */
export const CHECKS: Record<string, { must: string[]; tests: (Test | 'code')[] }> = {
  seller: { must: ['item', 'code'], tests: [test('item', { ask: 'Look at the item',
    clean: ['It works, and the number on it is the number on the box.', 'A few scratches, and an old receipt with the same number on it.'],
    odd: [['No box and no receipt. “It was a present.” It works perfectly.', 'A missing receipt proves nothing. It worked.'], ['“I move out on Friday, everything must go.” There are packed boxes behind them.', 'Cheap, but for a reason you could see.']],
    proof: [['As good as new. The number on the box ends in 4471, the one on the receipt in 4417.', 'Two different numbers. The receipt belonged to something else.'], ['It works well while {n} holds it. “Better not touch it, it is new.”', 'What you may not touch before you pay has something to hide.']] }), PROFILE, 'code'] },
  buyer: { must: ['book'], tests: [test('book', { ask: 'Open your payments',
    clean: ['{a} from {n} is on hold. The app releases it when you hand the item over.'],
    odd: [['{a} is on hold for you. The sender is “{n} and Sons”.', 'A family account. The money was in your own app, and that is what counts.']],
    proof: [['A message with the bank’s logo says: “{a} from {n} is on hold.” The list below it has not changed.', 'Anybody can send you a logo. Only the list is real.'], ['{a} from {n} is on hold “until you pay the release fee of ₹99”.', 'Nobody has to pay to be paid.']] }),
  test('trap', { ask: 'Give a false name',
    clean: ['{n} looks it up, and says that the name does not match.'],
    odd: [['“Yes, yes,” says {n}, and looks again. “Wait, no. There is another name here.”', 'They corrected themselves before you had to.']],
    proof: [['“That is exactly the name on my payment,” says {n}, and thanks you.', 'You had just made that name up.'], ['{n} says the name does not match. A minute later the new screenshot shows it.', 'A screenshot that learns is a drawing.']] }), PROFILE] },
  snack: { must: ['seal', 'bite'], tests: [test('seal', { ask: 'Look at the wrapper',
    clean: ['Sealed, with today’s date on it.', 'Homemade and wrapped in foil, like the one they are having themselves.'],
    odd: [['The wrapper is torn at a corner. “Bottom of my bag.” The seal inside is whole.', 'Torn is not opened. The seal was whole.'], ['The date on it is yesterday’s. They tell you before you see it.', 'People who want to fool you do not point at the date.']],
    proof: [['Sealed, with today’s date on it. The glue sticks to your finger.', 'Factory glue is dry. Somebody had closed it again.'], ['Sealed, and nicely printed. The maker is “Sunny” on the front and “Suny” on the back.', 'It was printed at home.']] }),
  test('others', { ask: 'See who else buys',
    clean: ['Two people nearby are having the same.'], odd: [['Nobody else has one. “You are my first today.” The box is still full.', 'Somebody has to be the first.']],
    proof: [['Two people nearby are having the same. Theirs came out of a different box.', 'Helpers, and a second box just for you.']] }),
  test('bite', { ask: 'Ask them to try it',
    clean: ['They take one out of the same box and try it at once.'], odd: [['“Not for me, doctor’s orders.” They show you the card.', 'The card was real.']],
    proof: [['They try one at once, and smile. It came out of the other pocket.', 'Watch where it comes from, not how they smile.'], ['They lift it, smile, and say “mmm”. It is as full as before.', 'They never tried it.']] })] },
  mistake: { must: ['book'], tests: [test('book', { ask: 'Open your payments',
    clean: ['{a} from {n} came in two minutes ago.'], odd: [['{a} came in two minutes ago. The sender is “{n} and Family”.', 'A family account. The money was really there.']],
    proof: [['A new message: “{a} received from {n}.” The list below it has not changed.', 'A message is not money. Only the list is real.'], ['“{a}, {n}” is there. It stands under Requests, not under Received.', 'A request takes money out of your wallet.']] }),
  test('request', { ask: 'Read the request',
    clean: ['“{n} asks you for {a}. Note: sent to the wrong person, sorry.”'], odd: [['“{n} asks you for {a}. Note: PLEASE HURRY!!! wrong persn!!!”', 'Panic is not a lie, and nor is bad spelling.']],
    proof: [['“{n} asks you for {a}. Note: enter your PIN to receive it.”', 'A PIN is for paying. You never need one to receive.'], ['“{n} asks you for {a}, today and on the first of every month.”', 'A mistake is paid back once.']] }), PROFILE] },
  officer: { must: ['badge', 'rule', 'code'], tests: [test('badge', { ask: 'Check the badge',
    clean: ['Badge P-4172. Four digits, and the station lists it.'], odd: [['Badge P-2093, scratched and hard to read. You call the station yourself, and they know it.', 'You chose the number you called. That is a real check.']],
    proof: [['Badge P-4172, bright and clean. The station says that P-4172 retired in spring.', 'The number was real. The officer was not.'], ['Badge P-3350. “Call and check!” {n} gives you the number to call.', 'Whoever gives you the number decides who answers.']] }),
  test('rule', { ask: 'Ask which rule',
    clean: ['“Rule 12, crossing on red.” You get a printed notice with the police stamp.'], odd: [['“Rule 12! I say it forty times a day!” Rude, but the notice has the police stamp.', 'Rude is not crooked.']],
    proof: [['“Rule 12, crossing on red.” You get a printed notice with the stamp of Trust Rail.', 'A railway stamp on a police notice.'], ['“Rule 12, {a}. If you need no notice, we can talk about the price.”', 'A real fine has one price, and always a notice.']] }), 'code'] },
  ring: { must: ['stamp', 'weight'], tests: [test('stamp', { ask: 'Read the stamp',
    clean: ['Inside it says 916, the mark for gold.'], odd: [['No mark at all. The inside is worn smooth.', 'Old rings lose their mark.']],
    proof: [['Inside it says 961. It shines beautifully.', 'The mark for gold is 916. Two digits had changed places.'], ['Inside it says 916 and, much smaller, “plated”.', 'Plated means a thin coat of gold on something cheap.']] }),
  test('weight', { ask: 'Feel the weight',
    clean: ['Small, but surprisingly heavy.'], odd: [['Lighter than you thought. It is a thin ring.', 'A thin ring is light, gold or not.']],
    proof: [['Surprisingly heavy. It clings a little to the magnet on your bag.', 'Gold is heavy too, but no magnet pulls it.'], ['Surprisingly heavy. Where the paving stone scratched it, it is grey.', 'Gold is gold all the way through.']] }),
  test('finger', { ask: 'Look at their hand',
    clean: ['Clean hands, and no hurry.'], odd: [['They wear three shiny rings themselves.', 'Some people like rings.']],
    proof: [['Clean hands, and no hurry. There is another ring in the open bag, just like this one.', 'Nobody finds the same ring twice.']] })] },
  charity: { must: ['code'], tests: [test('receipt', { ask: 'Ask for a receipt',
    clean: ['You get a numbered receipt from Open Palm Charity.'], odd: [['“The book is full. I can send you one.” It arrives at once, with a number.', 'A receipt with a number is a receipt, on paper or not.']],
    proof: [['You get a numbered receipt: 0001. The person before you got 0001 as well.', 'A number that is always the same is only decoration.'], ['A beautiful receipt with a gold edge, from Open Palms Charity.', 'The real one is Open Palm, without an s.']] }), 'code', PROFILE] },
  lift: { must: ['plate', 'seat', 'route'], tests: [test('plate', { ask: 'Read the number plate',
    clean: ['The plate matches the licence in the window.'], odd: [['The plate is bent and dirty. The number is the one on the licence.', 'Dirt is dirt. The numbers agreed.']],
    proof: [['The plate matches the licence in the window. The face on the licence is not {n}’s.', 'The car was real. The driver was somebody else.'], ['The plate matches the licence. It is spotless, and the car is grey with dust.', 'A clean plate on a dusty car was put there today.']] }),
  test('seat', { ask: 'Look at the back seat',
    clean: ['A child seat, shopping bags and a train timetable.'], odd: [['A spade, a rope and a muddy blanket, next to six tomato plants.', 'They had a garden.']],
    proof: [['A child seat and shopping bags. The door has no handle on the inside.', 'You could have got in, but not out.']] }),
  test('route', { ask: 'Ask for the route',
    clean: ['They name every turn as far as the station.'], odd: [['“First I fetch my aunt.” The aunt waves from the tea stand.', 'There really was an aunt.']],
    proof: [['They name every turn. The road to the station is straight.', 'There is not one turn between here and the station.'], ['“Twenty minutes, straight ahead.” The car is parked facing the other way, with the motor running.', 'They never meant to drive to the station.']] })] },
  toll: { must: ['sign', 'receipt', 'work'], tests: [test('sign', { ask: 'Look for a sign',
    clean: ['A printed price board from the road office.'], odd: [['The board is written by hand. You call the road office, and they know about it.', 'You checked it yourself. Handwriting is no crime.']],
    proof: [['A printed price board from the road office of Goldmouth.', 'That is another city.'], ['A printed price board. The price is on a sticker, over a smaller one.', 'The road office does not cover its own prices.']] }),
  test('receipt', { ask: 'Ask for a receipt',
    clean: ['You are offered a ticket from a numbered roll.'], odd: [['The roll is empty. They write you one by hand, with the date, the time and a name.', 'A name is worth more than a number.']],
    proof: [['You are offered a ticket from a numbered roll. It is for row 4, seat 11.', 'A cinema ticket.']] }),
  test('work', { ask: 'Look at the road',
    clean: ['Five workers are filling a hole behind them.'], odd: [['Five workers, and all of them are drinking tea. The hole is half full.', 'Workers take breaks. The work was real.']],
    proof: [['Five workers are busy around a hole. They are making it bigger.', 'They dug the hole to charge you for it.'], ['Five workers in clean vests. There is no tar on any of the shovels.', 'Nobody had worked there.']] })] },
}

/** Why somebody needs money: what they say, what is in the bag, and what happens when you ask again. */
export const TROUBLES: { mood: 'sad' | 'afraid' | 'nervous' | 'tired' | 'angry'; words: (a: string, agency: string) => string; bag: Pages; story: Pages }[] = [
  { mood: 'sad', words: (a, g) => `${g} took everything I had. Could you spare ${a}? I only want to eat and go home.`,
    bag: { ask: 'Look at the bag', clean: ['Worn shoes, an empty lunch box and a train map.'], odd: [['An expensive phone. The screen shows forty calls to the job office, and no answer.', 'People who lose their money still have their phone.']], proof: [['An empty lunch box and a train map. Under it are three more phones, all of them ringing.', 'One person, four phones: that is a workplace.']] },
    story: { ask: 'Ask again', clean: ['The story stays the same, in other words.'], odd: [['They mix up the days. The desk and the name on it stay the same.', 'Real memories are untidy.']], proof: [['The same story, word for word, with the same sigh in the same place.', 'Real memories change their words. This one was learned by heart.']] } },
  { mood: 'afraid', words: (a) => `My little boy has a fever, and the medicine costs ${a}. Please. I have asked everybody.`,
    bag: { ask: 'Look at the bag', clean: ['A prescription from City Hospital, with today’s date.'], odd: [['The prescription is from last week. “I could not pay it then.”', 'That was the whole problem.']], proof: [['A prescription from City Hospital, with today’s date. Patient: 41 years old.', 'That is no little boy.']] },
    story: { ask: 'Ask again', clean: ['The same boy, the same fever, the same doctor.'], odd: [['They start to cry and cannot finish the sentence.', 'Tears prove nothing, for or against.']], proof: [['You offer to pay at the pharmacy yourself. “It is closed.” The lights are on, and people walk in.', 'They wanted the money, not the medicine.']] } },
  { mood: 'nervous', words: (a) => `Somebody took my bag on the tram. I need ${a} to get home before dark.`,
    bag: { ask: 'Look at the bag', clean: ['No bag, only a torn strap over one shoulder.'], odd: [['They still have a purse. It is empty, apart from a photo.', 'Thieves take the bag, not what is in your pocket.']], proof: [['No bag, only a strap over one shoulder. The cut is straight, and there are scissors in the coat.', 'They had cut it themselves.']] },
    story: { ask: 'Ask again', clean: ['They name the same tram and the same stop.'], odd: [['They are not sure about the tram. They are sure about the stop.', 'Frightened people forget things.']], proof: [['“It was so full, nobody saw it.” And a little later: “I was all alone on that tram.”', 'It cannot have been both.']] } },
  { mood: 'tired', words: (a) => `I have not eaten since yesterday. ${a} would feed the three of us tonight.`,
    bag: { ask: 'Look at the bag', clean: ['A button, a bus ticket, and two small children by the wall.'], odd: [['Half a sandwich, wrapped with care. “That is for the little one.”', 'Hungry people save food for their children.']], proof: [['A button, a bus ticket, and two small children by the wall. An ice cream seller calls them home.', 'The children belonged to somebody else.']] },
    story: { ask: 'Ask again', clean: ['You offer to buy the food instead. They nod at once.'], odd: [['You offer to buy the food instead. “Could it be rice? The small one gets ill from bread.”', 'Being careful is not being fussy.']], proof: [['You offer to buy the food instead. “How kind! But the cook takes money only from me.”', 'Every cook takes your money.']] } },
  { mood: 'angry', words: (a) => `My landlord changed the lock today! With ${a} we could sleep at the hostel. I hate asking.`,
    bag: { ask: 'Look at the bag', clean: ['A bundle of clothes, and a key that fits nothing any more.'], odd: [['A new suitcase. The shop’s label is still on it.', 'Whoever is thrown out needs a suitcase.']], proof: [['A bundle of clothes and a key. The label on the key says: Room 12, with breakfast.', 'They had a hotel room already.']] },
    story: { ask: 'Ask again', clean: ['Street, house and landlord: the same answer twice.'], odd: [['They shout at you for asking twice. The answers are the same.', 'Angry people can be right.']], proof: [['The same street, the same house. “We have been sleeping outside since Sunday.”', 'The lock was changed “today”.']] } },
]
