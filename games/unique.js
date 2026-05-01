import { state } from '../state.js';
import { loadRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderOddOne(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  let answered = false;
  let timerVal = rd.timerDuration || 8;

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
        <div class="round-pill" id="odd-timer-pill" style="color:var(--accent)">${timerVal}s</div>
      </div>
      <div class="odd-game" style="margin-top:100px">
        <div class="topic-display">
          <div class="category-label">Name a</div>
          <div class="topic-word">${rd.topic.toUpperCase()}</div>
        </div>
        <input class="lobby-input" id="odd-answer" placeholder="Your answer..." maxlength="20"
          autocomplete="off" style="text-align:center;font-size:18px;letter-spacing:2px">
        <button class="btn-primary" style="max-width:180px" id="odd-submit-btn">SUBMIT</button>
        <div class="status-msg" id="odd-status"></div>
      </div>
    </div>`;

  document.getElementById('odd-answer').focus();

  const submit = () => {
    if (answered) return;
    answered = true; clearInterval(tv);
    const ans = (document.getElementById('odd-answer').value || 'nothing').trim() || 'nothing';
    document.getElementById('odd-status').textContent = 'Waiting for others...';
    document.getElementById('odd-submit-btn').disabled = true;
    patchRoundDataAndCheck('oddone', ans, room => {
      const subs = room.roundData.submissions;
      const vals = Object.values(subs).map(v => v.toLowerCase());
      Object.entries(subs).forEach(([name, val]) => {
        if (vals.filter(v => v === val.toLowerCase()).length === 1)
          room.scores[name] = (room.scores[name] || 0) + 100;
      });
      return room;
    });
  };

  document.getElementById('odd-answer').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  document.getElementById('odd-submit-btn').addEventListener('click', submit);

  const tv = setInterval(() => {
    timerVal = Math.max(0, timerVal - 1);
    const pill = document.getElementById('odd-timer-pill');
    if (pill) pill.textContent = timerVal + 's';
    if (timerVal <= 0) { clearInterval(tv); if (!answered) submit(); }
  }, 1000);

  const already = room.roundData?.submissions?.[state.playerName];
  if (already) {
    answered = true; clearInterval(tv);
    document.getElementById('odd-answer').value = already;
    document.getElementById('odd-status').textContent = 'Waiting for others...';
    document.getElementById('odd-submit-btn').disabled = true;
  }
}