import { GAMES, state, resetState } from './state.js';
import { loadRoom, saveRoomData, patchRoom } from './firebase.js';
import { generateRoundData } from './utils/helpers.js';
import { showView, showToast, showCountdown, showRoundResults, showFinalResults } from './utils/ui.js';
import { renderLobby, renderWaitingRoom } from './lobby.js';
import { startPoll, clearPoll } from './realtime.js';
import { renderReaction  } from './games/reaction.js';
import { renderAngle     } from './games/angle.js';
import { renderPosition  } from './games/position.js';
import { renderTimeGuess } from './games/timeguess.js';
import { renderOddOne    } from './games/unique.js';
import { renderNumGuess  } from './games/numberguess.js';
import { renderMaze      } from './games/invisiblemaze.js';
import { renderTyping    } from './games/typing.js';

// ─── RENDER HOME ──────────────────────────────────────────
function renderHome() {
  const grid = document.getElementById('games-grid');
  grid.innerHTML = GAMES.map(g => `
    <div class="game-card" style="--card-accent:${g.accent}" data-game="${g.id}">
      <div class="card-arrow">&#8594;</div>
      <div class="card-title">${g.title}</div>
      <div class="card-subtitle">${g.subtitle}</div>
      <div class="card-desc">${g.desc}</div>
    </div>`).join('');

  grid.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => openGame(card.dataset.game));
  });
}

function openGame(id) {
  state.gameId = id;
  const g = GAMES.find(x => x.id === id);
  document.getElementById('nav-game-title').textContent = g.title.toUpperCase();
  showView('game-wrapper');
  renderLobby();
}

// ─── GO HOME ──────────────────────────────────────────────
function goHome() {
  clearPoll();
  if (window._mazeKeyHandler) { document.removeEventListener('keydown', window._mazeKeyHandler); window._mazeKeyHandler = null; }
  if (window._mazeAnimFrame)  { cancelAnimationFrame(window._mazeAnimFrame); window._mazeAnimFrame = null; }
  if (window._typingProgInterval) { clearInterval(window._typingProgInterval); window._typingProgInterval = null; }
  resetState();
  showView('home');
}

// ─── GAME FLOW ────────────────────────────────────────────
function startGame() {
  const room = loadRoom(state.roomCode); if (!room) return;
  const rd = generateRoundData(state.gameId, 1);
  patchRoom({
    phase: 'playing', round: 1, totalRounds: 5,
    roundData: { ...rd, submissions: {} },
    scores: Object.fromEntries(room.players.map(p => [p.name, 0])),
    hostAction: { type: 'start', ts: Date.now() },
  });
}

function startGamePlay(room) {
  document.getElementById('game-content').innerHTML = '';
  showCountdown(() => renderGame(room));
}

function startRound(room) {
  showCountdown(() => renderGame(room));
}

function renderGame(room) {
  const gc = document.getElementById('game-content');
  gc.innerHTML = '';
  const { round, roundData: rd } = room;
  switch (state.gameId) {
    case 'reaction':  renderReaction(gc, round, rd);  break;
    case 'angle':     renderAngle(gc, round, rd);     break;
    case 'position':  renderPosition(gc, round, rd);  break;
    case 'timeguess': renderTimeGuess(gc, round, rd); break;
    case 'oddone':    renderOddOne(gc, round, rd);    break;
    case 'numguess':  renderNumGuess(gc, round, rd);  break;
    case 'maze':      renderMaze(gc, round, rd);      break;
    case 'typing':    renderTyping(gc, round, rd);    break;
  }
}

// ─── WIRE CALLBACKS NEEDED BY OTHER MODULES ──────────────
// realtime.js dispatches to these via window.*
window._startGamePlay   = startGamePlay;
window._startRound      = startRound;
window._showRoundResults = room => showRoundResults(room, renderGame);
window._showFinalResults = room => showFinalResults(room, renderWaitingRoom);
window._startGame       = startGame;
window._startPoll       = startPoll;
window._goHome          = goHome;

// back button in nav
document.querySelector('.back-btn').addEventListener('click', goHome);

// ─── URL PARAM HANDLING ───────────────────────────────────
function handleUrlParams() {
  const params = new URLSearchParams(location.search);
  const roomParam = params.get('room'), gameParam = params.get('game');
  if (!roomParam || !gameParam) return;

  state.gameId = gameParam;
  state.roomCode = roomParam;
  const g = GAMES.find(x => x.id === gameParam);
  if (!g) return;

  document.getElementById('nav-game-title').textContent = g.title.toUpperCase();
  showView('game-wrapper');

  document.getElementById('game-content').innerHTML = `
    <div class="lobby">
      <div class="lobby-box">
        <div class="lobby-title">JOIN ROOM</div>
        <div class="room-code-display"><span class="code">${roomParam}</span></div>
        <div>
          <div class="lobby-label">Your Name</div>
          <input class="lobby-input" id="name-input" placeholder="Enter your name" maxlength="16" autocomplete="off">
        </div>
        <button class="btn-primary" id="direct-join-btn">JOIN GAME</button>
      </div>
    </div>`;
  document.getElementById('name-input').focus();

  document.getElementById('direct-join-btn').addEventListener('click', () => {
    const name = document.getElementById('name-input').value.trim();
    if (!name) { showToast('Enter your name'); return; }
    state.playerName = name;
    state.isHost = false;

    // Fetch room fresh from Firebase
    fetch(`https://classroom-arena-default-rtdb.firebaseio.com/rooms/${roomParam}.json`)
      .then(r => r.json())
      .then(room => {
        if (!room || !room.roomCode) { showToast('Room not found'); return; }
        state.gameId = room.gameId;
        if (!room.players.find(p => p.name === name)) {
          room.players.push({ name, id: crypto.randomUUID?.() || Math.random().toString(36), isHost: false });
          room.scores[name] = 0;
          saveRoomData(roomParam, room);
        }
        renderWaitingRoom();
        startPoll();
      })
      .catch(() => showToast('Could not connect'));
  });
}

// ─── BOOT ─────────────────────────────────────────────────
renderHome();
handleUrlParams();