Arena Games (Multiplayer Browser Games)

A real-time multiplayer gaming platform featuring 8 competitive mini-games playable directly in the browser — no installs, no accounts, just share a link and play.
This project implements a full multiplayer architecture using Firebase Realtime Database for cross-device synchronization, with a clean modular codebase split across lobby, game logic, and state management layers.

---

Overview

The goal of this project is to build a system that can:

* Host multiplayer game sessions with room-code-based matchmaking
* Synchronize game state in real time across all connected players
* Support 8 distinct game types with unique mechanics
* Work on any device — desktop, tablet, or mobile — with zero setup for players

> Note: Multiplayer sync requires a Firebase Realtime Database URL configured in `firebase.js`. The game falls back to `localStorage` for single-device / same-tab testing without Firebase.

---

Key Features

* **Room System**
  * Host creates a room and shares a 6-character code or direct link
  * Players join from any device by entering the code
  * Host controls game start; all players sync automatically

* **8 Competitive Games**
  * Reaction Test, Angle Copy, Position Match, Time Guess
  * Odd One Wins, Number Guess, Invisible Maze, Typing Master

* **Real-Time Sync**
  * Firebase Realtime Database via REST polling (no SDK dependency)
  * 200ms sync interval across all connected clients

* **Scoring & Results**
  * Per-round leaderboard with ranked results
  * Cumulative score tracked across all rounds
  * Final results screen with winner announcement and rematch option

* **Seeded Round Data**
  * All game data (angles, dot positions, words, etc.) generated from a shared seed
  * Guarantees every player sees identical game state without extra network calls

---

Project Architecture

```
arena-games/
│
├── index.html           — Shell HTML, loads all scripts
├── style.css            — All styles and CSS variables
│
├── state.js             — Global state object + GAMES registry
├── firebase.js          — Firebase REST read/write + polling listener
├── app.js               — Routing, home screen, game dispatcher
│
├── lobby.js             — Create/join room, waiting room UI
├── realtime.js          — Poll loop, room change handler, action dispatcher
│
├── games/
│   ├── reaction.js      — Reaction time click game
│   ├── angle.js         — Angle copy with canvas drag
│   ├── position.js      — Memorize and mark dot positions
│   ├── timeguess.js     — Hold button for exact duration
│   ├── unique.js        — Odd One Wins — name something unique
│   ├── numberguess.js   — Guess the hidden 6-digit code
│   ├── invisiblemaze.js — Navigate a maze you cannot see
│   └── typing.js        — Speed typing with accuracy check
│
└── utils/
    ├── helpers.js       — Seeded RNG, round data generator, score helpers
    └── ui.js            — Toast, countdown overlay, results screens
```

---

Workflow

```
Player opens link → Enters name + room code → Lobby syncs via Firebase
→ Host starts game → Round data generated from seed → Players submit answers
→ All submissions collected → Scores calculated → Round results shown
→ Next round or Final leaderboard
```

---

Tech Stack

* **Language:** Vanilla JavaScript (no framework, no build step)
* **Rendering:** HTML5 Canvas (angle, position, maze games)
* **Styling:** CSS custom properties, Google Fonts (Anton, Jost)
* **Database:** Firebase Realtime Database (REST API)
* **Hosting:** Any static host — Netlify, Vercel, GitHub Pages, Cloudflare Pages

---

Installation

```
git clone https://github.com/your-username/arena-games.git
cd arena-games
```

No `npm install` needed. This is a pure static project.

---

Firebase Setup (Required for Cross-Device Multiplayer)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a project → **Build → Realtime Database → Create Database**
3. Choose a region → select **Start in test mode** → Enable
4. Copy the database URL (e.g. `https://your-project-default-rtdb.firebaseio.com`)
5. Open `firebase.js` and paste it on line 13:

```js
const FIREBASE_URL = 'https://your-project-default-rtdb.firebaseio.com';
```

That is the **only line you need to edit** in the entire project.

---

Usage

### Run Locally

Just open `index.html` in a browser. No server needed for local/same-device testing.

### Deploy (Netlify — recommended)

Drag the `arena-games/` folder to [app.netlify.com/drop](https://app.netlify.com/drop) — you get a live `https://` URL in under 30 seconds.

Deploy (Vercel)

```bash
npm i -g vercel
vercel
```

Deploy (GitHub Pages)

Push the folder to a repository, then go to **Settings → Pages → Deploy from main branch**.

---

Games

| Game | Mechanic | Scoring |
|---|---|---|
| Reaction | Click when signal fires | Faster = more points |
| Angle Copy | Drag to match a target angle | Closest angle wins |
| Position Match | Memorize dots, mark positions | Accuracy % → points |
| Time Guess | Hold button for exact duration | Closest time wins |
| Odd One Wins | Name something unique in a category | Unique answer = 100 pts |
| Number Guess | Guess the hidden 6-digit code | First to find it wins |
| Invisible Maze | Navigate without seeing walls | Fastest escape wins |
| Typing Master | Type words with no mistakes | Fastest accurate typist wins |

---

Backtesting / Solo Play

You can play any game solo in multiple browser tabs to test all mechanics before inviting others. Open the same URL in two tabs, create a room in one, join with the other.

---

Disclaimer

This project is for entertainment and educational purposes only.
It does not collect any user data.
Firebase usage in test mode is open — set up proper security rules before any large-scale deployment.

---

Future Improvements

* Firebase Authentication for persistent player profiles
* Spectator mode for observers
* Custom round count and game selection per room
* Mobile swipe controls for maze game
* Tournament bracket mode (round-robin scoring)
* Sound effects and haptic feedback

---

Author

Sowrabhi Narayanan

---

⭐ If you like this project, give it a star and consider contributing!
