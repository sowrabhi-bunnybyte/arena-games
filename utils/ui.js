import { state } from '../state.js';
import { loadRoom, patchRoom } from '../firebase.js';
import { formatVal, cleanupGameState, generateRoundData } from './helpers.js';

export function showView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

export function showToast(msg, dur = 2200) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), dur);
}

export function copyLink(link) {
  navigator.clipboard.writeText(link).then(() => showToast('Link copied'));
}

export function showCountdown(cb) {
  const overlay = document.getElementById('countdown-overlay');
  const num = document.getElementById('countdown-num');
  overlay.classList.add('show');
  let count = 3;
  num.textContent = count; num.className = 'countdown-num';
  const iv = setInterval(() => {
    count--;
    if (count > 0) {
      num.textContent = count; num.className = 'countdown-num';
      void num.offsetWidth;
    } else if (count === 0) {
      num.textContent = 'GO'; num.className = 'countdown-num go';
    } else {
      clearInterval(iv);
      overlay.classList.remove('show');
      if (cb) cb();
    }
  }, 700);
}

export function showRoundResults(room, renderGameFn) {
  cleanupGameState();
  const gc = document.getElementById('game-content');
  const subs = room.hostAction?.roundSummary || room.roundData?.submissions || {};

  gc.innerHTML = `
    <div class="game-area">
      <div style="display:flex;flex-direction:column;align-items:center;gap:20px;width:100%;max-width:500px">
        <div style="font-size:10px;font-weight:700;color:var(--text-muted);letter-spacing:3px;text-transform:uppercase">Round ${(room.round || 1) - 1} Results</div>
        <div style="width:100%;display:flex;flex-direction:column;gap:6px">
          ${Object.entries(subs)
            .sort((a, b) => state.gameId === 'reaction' ? a[1] - b[1] : b[1] - a[1])
            .map(([name, val], i) => `
              <div class="score-row">
                <span class="score-pos ${i===0?'gold':i===1?'silver':i===2?'bronze':''}">#${i+1}</span>
                <span class="score-name">${name}</span>
                <span class="score-value">${formatVal(state.gameId, val)}</span>
              </div>`).join('')}
        </div>
        <div style="font-size:12px;font-weight:500;color:var(--text-muted);letter-spacing:1px">
          Next round in <span id="next-cd" style="color:var(--accent)">5</span>s
        </div>
      </div>
    </div>`;

  let t = 5;
  const iv = setInterval(() => {
    t--;
    const el = document.getElementById('next-cd');
    if (el) el.textContent = t;
    if (t <= 0) { clearInterval(iv); renderGameFn(loadRoom(state.roomCode)); }
  }, 1000);
}

export function showFinalResults(room, renderWaitingRoomFn) {
  cleanupGameState();
  const gc = document.getElementById('game-content');
  const sorted = Object.entries(room.scores).sort((a, b) => b[1] - a[1]);
  const winner = sorted[0];

  gc.innerHTML = `
    <div class="game-area">
      <div class="results-screen">
        <div class="results-title">RESULTS</div>
        <div class="winner-announcement">
          <div style="font-size:10px;font-weight:700;color:var(--text-muted);letter-spacing:3px;text-transform:uppercase">Winner</div>
          <div class="winner-name">${winner[0].toUpperCase()}</div>
          <div class="winner-label">${winner[1]} points</div>
        </div>
        <div class="scoreboard">
          ${sorted.map(([name, pts], i) => `
            <div class="score-row">
              <div class="score-bar" style="width:${pts > 0 ? (pts / winner[1] * 100) : 0}%"></div>
              <span class="score-pos ${i===0?'gold':i===1?'silver':i===2?'bronze':''}">#${i+1}</span>
              <span class="score-name">${name}</span>
              <span class="score-value">${pts} pts</span>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:12px;width:100%">
          <button class="btn-secondary" style="flex:1" id="back-btn-results">&#8592; BACK</button>
          ${room.players.find(p => p.name === state.playerName)?.isHost
            ? `<button class="btn-primary" style="flex:1" id="rematch-btn">REMATCH</button>` : ''}
        </div>
      </div>
    </div>`;

  document.getElementById('back-btn-results')?.addEventListener('click', () => {
    window._goHome();
  });
  document.getElementById('rematch-btn')?.addEventListener('click', () => {
    const r = loadRoom(state.roomCode);
    patchRoom({
      phase: 'lobby', round: 0, roundData: {},
      scores: Object.fromEntries(r.players.map(p => [p.name, 0])),
      hostAction: null,
    });
    state._lastAction = null;
    renderWaitingRoomFn();
  });
}