import { state } from '../state.js';
import { loadRoom, saveRoomData } from '../firebase.js';

export function seededRand(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

export function generateRoundData(gameId, round) {
  const seed = parseInt(state.roomCode, 36) + round * 137 + 1;
  const rand = seededRand(seed);
  switch (gameId) {
    case 'reaction':  return { delay: 1500 + rand() * 3500 };
    case 'angle':     return { angle: Math.floor(10 + rand() * 340) };
    case 'position': {
      const dots = [];
      for (let i = 0; i < round; i++) dots.push({ x: 0.1 + rand() * 0.8, y: 0.1 + rand() * 0.8 });
      return { dots };
    }
    case 'timeguess': {
      const times = [3, 5, 7, 8, 10, 12.5, 15];
      return { targetTime: times[Math.floor(rand() * times.length)] };
    }
    case 'oddone': {
      const topics = ['Fruit','Animal','Country','Color','Sport','Vehicle','Planet','Movie','Food','Flower','Bird','Ocean Creature'];
      return { topic: topics[Math.floor(rand() * topics.length)], timerDuration: Math.max(5, 10 - round) };
    }
    case 'numguess': {
      if (round === 1) {
        const n = []; for (let i = 0; i < 6; i++) n.push(Math.floor(rand() * 10));
        return { secret: n.join(''), guesses: [] };
      }
      return loadRoom(state.roomCode)?.roundData || {};
    }
    case 'maze':   return { seed, width: 13, height: 13 };
    case 'typing': {
      const words = ['quantum','nebula','glacier','phosphor','zenith','alchemy','vortex','cipher','mirage','cascade','eclipse','prism','aurora','paradox','vertex','labyrinth','obsidian','chromatic','fractal','synapse'];
      const shuffled = [...words].sort(() => rand() - 0.5);
      return { words: shuffled.slice(0, Math.min(3 + round, 8)) };
    }
    default: return {};
  }
}

export function formatVal(gameId, val) {
  if (gameId === 'reaction')  return val > 0 ? `${Math.round(val)}ms` : 'MISS';
  if (gameId === 'angle')     return `${val}°`;
  if (gameId === 'position')  return `${val}%`;
  if (gameId === 'timeguess') return `${parseFloat(val).toFixed(2)}s`;
  if (gameId === 'oddone')    return `${val}`;
  if (gameId === 'numguess')  return val;
  if (gameId === 'maze')      return `${parseFloat(val).toFixed(1)}s`;
  if (gameId === 'typing')    return `${(val / 1000).toFixed(2)}s`;
  return val;
}

export function patchRoundDataAndCheck(gameId, value, scoreCalc) {
  const room = loadRoom(state.roomCode); if (!room) return;
  room.roundData = room.roundData || {};
  room.roundData.submissions = room.roundData.submissions || {};
  room.roundData.submissions[state.playerName] = value;

  const totalPlayers = room.players.length;
  const submittedCount = Object.keys(room.roundData.submissions).length;

  if (submittedCount >= totalPlayers) {
    const updated = scoreCalc(room);
    const cur = updated.round, total = updated.totalRounds || 5;
    if (cur >= total) {
      saveRoomData(state.roomCode, { ...updated, hostAction: { type: 'showResults', ts: Date.now() } });
    } else {
      const next = cur + 1;
      saveRoomData(state.roomCode, {
        ...updated, round: next,
        roundData: { ...generateRoundData(gameId, next), submissions: {}, progress: {} },
        hostAction: { type: 'roundResults', roundSummary: updated.roundData.submissions, ts: Date.now() },
      });
    }
  } else {
    saveRoomData(state.roomCode, room);
  }
}

export function cleanupGameState() {
  if (window._mazeKeyHandler) { document.removeEventListener('keydown', window._mazeKeyHandler); window._mazeKeyHandler = null; }
  if (window._mazeAnimFrame)  { cancelAnimationFrame(window._mazeAnimFrame); window._mazeAnimFrame = null; }
  if (window._typingProgInterval) { clearInterval(window._typingProgInterval); window._typingProgInterval = null; }
}