import { state } from './state.js';
import { loadRoom, startFirebaseListener, stopFirebaseListener } from './firebase.js';
import { updatePlayerList } from './lobby.js';

let pollInterval = null;
let lastSeenState = null;

export function startPoll() {
  clearPoll();
  startFirebaseListener(state.roomCode);
  pollInterval = setInterval(() => {
    const room = loadRoom(state.roomCode);
    if (!room) return;
    const roomStr = JSON.stringify(room);
    if (roomStr === lastSeenState) return;
    lastSeenState = roomStr;
    onRoomUpdate(room);
  }, 150);
}

export function clearPoll() {
  if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
  stopFirebaseListener();
  lastSeenState = null;
}

function onRoomUpdate(room) {
  state.players = room.players;
  state.scores = room.scores;
  if (room.phase === 'lobby' && document.getElementById('waiting-lobby')) {
    updatePlayerList(); return;
  }
  if (room.hostAction) {
    const key = `${room.hostAction.type}_${room.hostAction.ts}`;
    if (key !== state._lastAction) {
      state._lastAction = key;
      handleHostAction(room, room.hostAction);
    }
  }
}

function handleHostAction(room, action) {
  if (action.type === 'start')        { state.round = room.round; window._startGamePlay(room); }
  if (action.type === 'nextRound')    { state.round = room.round; window._startRound(room); }
  if (action.type === 'showResults')  { state.scores = room.scores; window._showFinalResults(room); }
  if (action.type === 'roundResults') { state.scores = room.scores; window._showRoundResults(room); }
}