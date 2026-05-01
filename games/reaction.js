import { state } from '../state.js';
import { loadRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';
import { showToast } from '../utils/ui.js';

export function renderReaction(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
        <div class="round-pill">SCORE: ${room.scores[state.playerName] || 0}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:24px;margin-top:80px">
        <div id="reaction-target" class="reaction-target waiting">
          <span id="reaction-label">WAIT</span>
        </div>
        <div class="status-msg" id="reaction-status">Click the moment it turns green</div>
      </div>
    </div>`;

  const already = room.roundData?.submissions?.[state.playerName];
  if (already !== undefined) {
    document.getElementById('reaction-target').className = 'reaction-target clicked';
    document.getElementById('reaction-label').textContent = already > 0 ? `${already.toFixed(0)}ms` : 'EARLY';
    document.getElementById('reaction-status').textContent = 'Submitted — waiting for others';
    return;
  }

  let started = false, startTime = null;

  const tgt = document.getElementById('reaction-target');
  tgt.addEventListener('click', () => {
    if (tgt.className.includes('clicked')) return;
    if (!started) { showToast('Too early'); _submit(0); return; }
    _submit(performance.now() - startTime);
  });

  setTimeout(() => {
    if (!document.getElementById('reaction-target')) return;
    started = true; startTime = performance.now();
    document.getElementById('reaction-target').className = 'reaction-target go';
    document.getElementById('reaction-label').textContent = 'CLICK';
  }, rd.delay);

  function _submit(ms) {
    const t = document.getElementById('reaction-target'); if (!t) return;
    t.className = 'reaction-target clicked';
    document.getElementById('reaction-label').textContent = ms > 0 ? `${ms.toFixed(0)}ms` : 'EARLY';
    document.getElementById('reaction-status').textContent = 'Waiting for others...';
    patchRoundDataAndCheck('reaction', ms, room => {
      Object.entries(room.roundData.submissions).forEach(([name, val]) => {
        if (val > 0) room.scores[name] = (room.scores[name] || 0) + Math.round(10000 / val);
      });
      return room;
    });
  }
}