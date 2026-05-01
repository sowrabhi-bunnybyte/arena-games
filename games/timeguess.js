import { state } from '../state.js';
import { loadRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderTimeGuess(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  let holding = false, startTime = null, submitted = false;

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
      </div>
      <div class="time-task" style="margin-top:80px">
        <div class="task-label">Hold the button for exactly</div>
        <div class="target-time">${rd.targetTime}s</div>
        <div class="task-label">Release when you think the time is up</div>
        <div id="hold-btn" class="hold-btn">
          <span id="hold-label">HOLD</span>
        </div>
        <div class="status-msg" id="time-status"></div>
      </div>
    </div>`;

  const btn = document.getElementById('hold-btn');

  const already = room.roundData?.submissions?.[state.playerName];
  if (already !== undefined) {
    submitted = true;
    document.getElementById('hold-label').textContent = `${parseFloat(already).toFixed(2)}s`;
    btn.className = 'hold-btn done';
    document.getElementById('time-status').textContent = 'Waiting for others...';
    return;
  }

  const startHold = e => {
    e.preventDefault();
    if (submitted) return;
    holding = true; startTime = performance.now();
    btn.className = 'hold-btn holding';
    document.getElementById('hold-label').textContent = '...';
  };
  const stopHold = e => {
    e.preventDefault();
    if (!holding || submitted) return;
    holding = false; submitted = true;
    const dur = (performance.now() - startTime) / 1000;
    btn.className = 'hold-btn done';
    document.getElementById('hold-label').textContent = dur.toFixed(2) + 's';
    document.getElementById('time-status').textContent = 'Waiting for others...';
    patchRoundDataAndCheck('timeguess', dur, room => {
      const target = room.roundData.targetTime;
      Object.entries(room.roundData.submissions).forEach(([name, val]) => {
        const diff = Math.abs(val - target);
        room.scores[name] = (room.scores[name] || 0) + Math.max(0, Math.round((1 - diff / target) * 100));
      });
      return room;
    });
  };

  btn.addEventListener('mousedown', startHold);
  btn.addEventListener('mouseup', stopHold);
  btn.addEventListener('touchstart', startHold, { passive: false });
  btn.addEventListener('touchend', stopHold, { passive: false });
}