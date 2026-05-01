import { state } from './state.js';
import { getPlayerId, saveRoomData, loadRoom, patchRoom } from './firebase.js';
import { GAMES } from './state.js';
import { showToast, copyLink } from './utils/ui.js';

export function renderLobby() {
  document.getElementById('game-content').innerHTML = `
    <div class="lobby">
      <div class="lobby-box">
        <div class="lobby-title">JOIN GAME</div>
        <div>
          <div class="lobby-label">Your Name</div>
          <input class="lobby-input" id="name-input" placeholder="Enter your name" maxlength="16" autocomplete="off">
        </div>
        <button class="btn-primary" id="create-btn">CREATE ROOM</button>
        <div class="divider">OR</div>
        <div>
          <div class="lobby-label">Room Code</div>
          <input class="lobby-input" id="code-input" placeholder="ABC123" maxlength="6"
            style="text-transform:uppercase;letter-spacing:6px;font-family:var(--display);font-size:20px;text-align:center"
            autocomplete="off">
        </div>
        <button class="btn-secondary" id="join-btn">JOIN ROOM</button>
      </div>
    </div>`;
  document.getElementById('name-input').focus();

  document.getElementById('code-input').addEventListener('input', e => {
    e.target.value = e.target.value.toUpperCase();
  });
  document.getElementById('create-btn').addEventListener('click', createRoom);
  document.getElementById('join-btn').addEventListener('click', joinRoom);
}

function genCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function createRoom() {
  const name = document.getElementById('name-input').value.trim();
  if (!name) { showToast('Enter your name'); return; }
  state.playerName = name;
  state.roomCode = genCode();
  state.isHost = true;
  state.players = [{ name, id: getPlayerId(), isHost: true }];
  state.scores = { [name]: 0 };
  saveRoomData(state.roomCode, {
    gameId: state.gameId, roomCode: state.roomCode,
    players: state.players, phase: 'lobby',
    round: 0, totalRounds: 5, roundData: {},
    scores: state.scores, hostAction: null, created: Date.now(),
  });
  renderWaitingRoom();
  window._startPoll();
}

function joinRoom() {
  const name = document.getElementById('name-input').value.trim();
  const code = document.getElementById('code-input').value.trim().toUpperCase();
  if (!name) { showToast('Enter your name'); return; }
  if (code.length < 4) { showToast('Enter room code'); return; }
  const room = loadRoom(code);
  if (!room) {
    // Try fetching first (might not be in cache yet)
    fetch(`https://classroom-arena-default-rtdb.firebaseio.com/rooms/${code}.json`)
      .then(r => r.json())
      .then(data => {
        if (!data || !data.roomCode) { showToast('Room not found'); return; }
        if (data.phase !== 'lobby') { showToast('Game already started'); return; }
        _doJoin(name, code, data);
      });
    return;
  }
  if (room.phase !== 'lobby') { showToast('Game already started'); return; }
  _doJoin(name, code, room);
}

function _doJoin(name, code, room) {
  state.playerName = name;
  state.roomCode = code;
  state.gameId = room.gameId;
  state.isHost = false;
  if (!room.players.find(p => p.name === name)) {
    room.players.push({ name, id: getPlayerId(), isHost: false });
    room.scores[name] = 0;
    saveRoomData(code, room);
  }
  document.getElementById('nav-game-title').textContent =
    GAMES.find(x => x.id === room.gameId)?.title.toUpperCase() || '';
  renderWaitingRoom();
  window._startPoll();
}

export function renderWaitingRoom() {
  const link = `${location.origin}${location.pathname}?room=${state.roomCode}&game=${state.gameId}`;
  document.getElementById('game-content').innerHTML = `
    <div class="lobby" id="waiting-lobby">
      <div class="lobby-box">
        <div class="lobby-title">WAITING</div>
        <div class="room-code-display">
          <span class="code">${state.roomCode}</span>
          <div class="hint">Share this code with friends</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;background:var(--surface2);border:1px solid var(--border-bright);border-radius:2px;padding:10px 14px">
          <span style="font-size:11px;color:var(--text-muted);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${link}</span>
          <button id="copy-link-btn" class="copy-btn">&#10697;</button>
        </div>
        ${state.isHost
          ? `<button class="btn-primary" id="start-game-btn">START GAME</button>`
          : `<div class="status-msg">Waiting for host to start<span class="waiting-dots"></span></div>`}
      </div>
      <div class="players-list" id="player-list"></div>
    </div>`;

  document.getElementById('copy-link-btn')?.addEventListener('click', () => copyLink(link));
  document.getElementById('start-game-btn')?.addEventListener('click', () => window._startGame());
  updatePlayerList();
}

export function updatePlayerList() {
  const room = loadRoom(state.roomCode);
  if (!room) return;
  const list = document.getElementById('player-list');
  if (!list) return;
  const colors = ['#e8d5b0','#c94040','#5cb88a','#7b7bff','#c49a5a','#a0a0ff','#ff9a9a','#a0e8c8'];
  list.innerHTML = room.players.map((p, i) => `
    <div class="player-row">
      <div class="player-avatar" style="background:${colors[i%colors.length]}20;color:${colors[i%colors.length]}">${p.name[0].toUpperCase()}</div>
      <span class="player-name">${p.name}</span>
      <span class="player-badge ${p.isHost ? 'badge-host' : 'badge-waiting'}">${p.isHost ? 'HOST' : 'JOINED'}</span>
    </div>`).join('');
}