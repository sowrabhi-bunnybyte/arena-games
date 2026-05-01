import { state } from './state.js';

// ─── PASTE YOUR FIREBASE REALTIME DB URL HERE ───
// e.g. https://my-project-default-rtdb.firebaseio.com
const FIREBASE_URL = 'https://classroom-arena-default-rtdb.firebaseio.com';

const _roomCache = {};

export function getPlayerId() {
  if (!localStorage.getItem('arena_pid'))
    localStorage.setItem('arena_pid', Math.random().toString(36).substring(2));
  return localStorage.getItem('arena_pid');
}

export function saveRoomData(code, data) {
  _roomCache[code] = JSON.parse(JSON.stringify(data));
  fetch(`${FIREBASE_URL}/rooms/${code}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(e => console.error('saveRoomData:', e));
}

export function loadRoom(code) {
  return _roomCache[code] ? JSON.parse(JSON.stringify(_roomCache[code])) : null;
}

export function patchRoom(patch) {
  const room = loadRoom(state.roomCode);
  if (!room) return;
  Object.assign(room, patch);
  saveRoomData(state.roomCode, room);
}

let _pollInterval = null;
let _listeningCode = null;

export function startFirebaseListener(code) {
  if (_listeningCode === code) return;
  stopFirebaseListener();
  _listeningCode = code;
  _fetchRoom(code);
  _pollInterval = setInterval(() => _fetchRoom(code), 250);
}

export function stopFirebaseListener() {
  if (_pollInterval) { clearInterval(_pollInterval); _pollInterval = null; }
  _listeningCode = null;
}

function _fetchRoom(code) {
  fetch(`${FIREBASE_URL}/rooms/${code}.json`)
    .then(r => r.json())
    .then(data => { if (data && data.roomCode) _roomCache[code] = data; })
    .catch(e => console.error('fetchRoom:', e));
}