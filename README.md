<div align="center">

<a href="https://mytrustissues.vercel.app">
  <img src="media/banner.gif" alt="Trust Issues: The City of Liars. A raccoon with a suitcase walks through a busy cartoon city." width="100%">
</a>

<br>

<a href="https://mytrustissues.vercel.app"><img alt="Play now, free in your browser" src="https://img.shields.io/badge/play_now-free_in_your_browser-ffc21a?style=for-the-badge&labelColor=1c0a45"></a>
<img alt="Tests: 29 passing" src="https://img.shields.io/badge/tests-29_passing-1fbf6b?style=for-the-badge&labelColor=1c0a45">
<img alt="Made for LARPATHON 2026" src="https://img.shields.io/badge/made_for-LARPATHON_2026-ff3d5e?style=for-the-badge&labelColor=1c0a45">

<p>
  <a href="#the-problem"><b>The problem</b></a> ·
  <a href="#how-it-plays"><b>How it plays</b></a> ·
  <a href="#the-city"><b>The city</b></a> ·
  <a href="#architecture"><b>Architecture</b></a> ·
  <a href="#run-it-locally"><b>Run it locally</b></a>
</p>

</div>

**Trust Issues: The City of Liars is a free browser game about spotting scams.** You step off a train with ₹20,000.
The way out costs ₹26,000. Everybody would like to help you with that, and some of them are even telling the truth.

<table>
  <tr>
    <td width="50%"><img src="media/scan-the-code.gif" alt="Gopal sells a camera. The player checks the profile and scans a payment code that pays Gopall, with two L's." width="100%"></td>
    <td width="50%"><img src="media/check-the-badge.gif" alt="An officer asks for a fine. The player checks the badge, guesses scammer, and the game explains why that was right." width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Scan the code.</b> His name is Gopal. The code pays Gopall.</sub></td>
    <td align="center"><sub><b>Check the badge.</b> It retired in spring.</sub></td>
  </tr>
</table>

## The problem

Fake jobs, fake payment requests and fake officers work because they look normal in the moment. Most of us learn the
warning signs only after paying. This game lets you make those mistakes with money that isn't real, and shows you
what gave the liar away every time.

## How it plays

<img src="media/how-a-meeting-works.jpg" alt="Four steps: somebody comes to you, you check what they say, you guess honest or scammer, and you see what gave them away." width="100%">

You can't just walk away from a meeting. You say yes or no, and then you have to call it: **honest or scammer?**
A right guess pays. A wrong one costs you.

What makes it hard is that every clue is one of three kinds:

| Clue | What it means | Example from the game |
|---|---|---|
| **Clean** | Looks fine, and could come from anybody | A few scratches, and an old receipt with the same number on it |
| **Odd** | Looks bad and proves nothing. Honest people have these too | A profile made last week, because they lost their old phone |
| **Proof** | Cannot be true, if you read it closely | Five years of holiday photos with the same plaster on the thumb |

A liar always has at least one proof. An honest person never does. **Strange is not the same as false.**

## The city

<table>
  <tr>
    <td width="50%"><img src="media/talk.jpg" alt="Talking to a tiger and a bear who are arguing in the street" width="100%"></td>
    <td width="50%"><img src="media/office.jpg" alt="A job agency with a certificate, a payment code and records to inspect" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Join a conversation.</b> Type anything, and an AI answers in character.</sub></td>
    <td align="center"><sub><b>Inspect an office.</b> Look while nobody is watching.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/police.jpg" alt="The police station, with a front desk, a case room and cells" width="100%"></td>
    <td width="50%"><img src="media/map.jpg" alt="The map of Trust City with its districts and cab fares" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Report a crook.</b> Bring a photo, or build a case.</sub></td>
    <td align="center"><sub><b>Get around.</b> Walk, or take a cab. Check the meter.</sub></td>
  </tr>
</table>

- **11 districts, 38 places and 137 people**, with new liars and new clues in every city.
- **Real and fake police officers.** Take a real one for a fake, and your fine doubles.
- **Food, water and health.** Walking makes you hungry, and running makes you hungrier.
- **More cities after this one**, with better money and more dangerous company.

<img src="media/expressions.jpg" alt="Ten characters, each with a different expression, from calm to stern" width="100%">

### Controls

| Key | What it does |
|---|---|
| `A` `D` or the arrow keys | Walk. Hold `Shift` to run |
| `W` | Go through a door |
| `E` | Talk, or do what the yellow button says |
| `1` `2` `3` | Check something about the person in front of you |
| `Y` `N` | Say yes or no |
| `Q` `C` `M` | Phone, camera, map |
| `T` | Hail a cab |
| `X` | Take a screenshot |
| `Esc` | Leave, or go back |

Most actions also have a button on the screen. The game is made for a keyboard and a wide screen; touch controls are not there yet.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser, served by Vercel"]
    Rules["Rules<br/>who lies, who wins"] --> View["Picture and sound<br/>PixiJS"]
    View --> Talk["Street groups"]
  end
  Talk -- "/api/chat" --> Server["Backend<br/>Node.js on Cloud Run"]
  Server --> Groq["1. Groq"]
  Server --> Gemini["2. Google Gemini"]
  Server --> Mistral["3. Mistral"]
  Talk -. "nobody answers" .-> Written["Pre-written lines"]
```

- **The rules decide, not the AI.** The AI only speaks for the people in street groups. Who lies, what the clues are
  and whether you win all come from plain code that can be tested without a browser. The same seed always builds the same city.
- **Always an answer.** The backend asks the fastest service first, spreads the work over all keys, and asks the next
  one when a reply takes too long. If nobody answers, people use pre-written lines.
- **Keys stay on the server.** They never reach the browser. Requests from other websites are refused, and each visitor has a limit per minute.
- **Drawn in code.** Streets, people, cars and buildings are drawn by the game itself, without image files.

```
├── index.html            the page
├── src/
│   ├── main.ts           starts the game and connects everything
│   ├── data/             places, building interiors, conversations
│   ├── rules/            city, meetings, clues and lies, without any graphics
│   ├── art/              how people, cars and streets are drawn
│   └── view/             street, interiors, phone, map, traffic, conversations
├── server/               the backend for the AI conversations
└── tests/                rule and backend tests, and a bot that plays the game
```

## Built with

<p>
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-1c0a45?style=flat-square&logo=typescript&logoColor=3fe8ff">
<img alt="PixiJS" src="https://img.shields.io/badge/PixiJS-1c0a45?style=flat-square">
<img alt="Vite" src="https://img.shields.io/badge/Vite-1c0a45?style=flat-square&logo=vite&logoColor=ffc21a">
<img alt="Node.js" src="https://img.shields.io/badge/Node.js-1c0a45?style=flat-square&logo=nodedotjs&logoColor=1fbf6b">
<img alt="Docker" src="https://img.shields.io/badge/Docker-1c0a45?style=flat-square&logo=docker&logoColor=3fe8ff">
<img alt="Google Cloud Run" src="https://img.shields.io/badge/Cloud_Run-1c0a45?style=flat-square&logo=googlecloud&logoColor=ffffff">
<img alt="Vercel" src="https://img.shields.io/badge/Vercel-1c0a45?style=flat-square&logo=vercel&logoColor=ffffff">
</p>

## Run it locally

You need [Node.js 24](https://nodejs.org).

```bash
git clone https://github.com/sancharimouri/trust-issues.git
cd trust-issues
npm install
npm run dev
```

Open the address it prints. The whole game works without any keys; street groups then use their pre-written lines.

**To hear the AI,** copy `.env.example` to `.env` and add at least one free key from
[Groq](https://console.groq.com/keys), [Google AI Studio](https://aistudio.google.com/apikey) or
[Mistral](https://console.mistral.ai/api-keys), then start it again.

| Command | What it does |
|---|---|
| `npm test` | Tests the rules and the backend |
| `npm run test:play` | A bot plays the real game in Chrome (expects `/usr/bin/google-chrome`) |
| `npm run build` | Checks the types and builds the site into `dist/` |

## What's next

- Romance scams, and a business of your own in the city
- Playing with friends, where one of you is lying
- Touch controls for phones

---

<div align="center">
<sub>In Trust City even honest offices take a deposit. In real life, treat any payment for a job as a warning sign.<br>In India, report online fraud by calling <b>1930</b>.</sub>
</div>
