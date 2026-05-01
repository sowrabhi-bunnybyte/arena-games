import { state } from '../state.js';
import { loadRoom, saveRoomData, patchRoom } from '../firebase.js';
import { generateRoundData } from '../utils/helpers.js';
import { showToast } from '../utils/ui.js';

export function renderNumGuess(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  const allGuesses = rd.guesses || [];
  const won = allGuesses.some(g => g.correct);

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">GUESS THE 6-DIGIT CODE</div>
        <div class="round-pill" id="ng-attempts">ATTEMPTS: ${allGuesses.filter(g => g.player === state.playerName).length}</div>
      </div>
      <div class="number-guess" style="margin-top:80px">
        <div style="font-size:10px;font-weight:600;color:var(--text-muted);letter-spacing:3px;text-align:center;text-transform:uppercase">Correct position · Close but wrong position</div>
        <div class="num-input-row">
          <input class="num-input" id="num-input" maxlength="6" placeholder="000000" autocomplete="off">
          <button class="btn-primary" style="width:auto;padding:14px 20px" id="num-submit-btn">&#8594;</button>
        </div>
        <div class="guess-history" id="guess-history"></div>
        <div class="status-msg" id="ng-status"></div>
      </div>
    </div>`;

  const numInput = document.getElementById('num-input');
  numInput.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
  numInput.focus();

  _renderHistory(allGuesses, rd.secret);

  if (won) {
    document.getElementById('ng-status').textContent = 'Number found!';
    numInput.disabled = true;
    document.getElementById('num-submit-btn').disabled = true;
    return;
  }

  const submit = () => {
    const val = numInput.value;
    if (val.length !== 6) { showToast('Enter 6 digits'); return; }
    const r = loadRoom(state.roomCode);
    const newGuesses = [...(r.roundData.guesses || []), {
      player: state.playerName, guess: val, time: Date.now(), correct: val === r.roundData.secret,
    }];
    patchRoom({ roundData: { ...r.roundData, guesses: newGuesses } });
    numInput.value = ''; numInput.focus();
    document.getElementById('ng-attempts').textContent =
      `ATTEMPTS: ${newGuesses.filter(g => g.player === state.playerName).length}`;
    _renderHistory(newGuesses, r.roundData.secret);

    if (val === r.roundData.secret) {
      const updated = loadRoom(state.roomCode);
      updated.scores[state.playerName] = (updated.scores[state.playerName] || 0) + 200;
      if (round >= (updated.totalRounds || 5)) {
        saveRoomData(state.roomCode, { ...updated, hostAction: { type: 'showResults', ts: Date.now() } });
      } else {
        const next = round + 1;
        saveRoomData(state.roomCode, {
          ...updated, round: next,
          roundData: { ...generateRoundData(state.gameId, next), submissions: {} },
          hostAction: { type: 'nextRound', ts: Date.now() },
        });
      }
    }
  };

  document.getElementById('num-submit-btn').addEventListener('click', submit);
  numInput.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
}

function _renderHistory(guesses, secret) {
  const el = document.getElementById('guess-history'); if (!el) return;
  el.innerHTML = guesses.slice().reverse().slice(0, 12).map(g => {
    const bulls = [...g.guess].filter((c, i) => c === secret[i]).length;
    const cows  = [...g.guess].filter((c, i) => c !== secret[i] && secret.includes(c)).length;
    return `<div class="guess-row">
      <span style="font-family:var(--display);letter-spacing:6px;color:var(--text)">${g.guess}</span>
      <span style="font-size:10px;color:var(--text-muted);flex:1">${g.player}</span>
      <span style="color:var(--accent3);font-size:12px;font-weight:600">${bulls} right</span>
      <span style="color:var(--accent);font-size:12px;font-weight:600">${cows} close</span>
      ${g.correct ? '<span style="color:var(--accent3);font-weight:700;font-size:11px;letter-spacing:2px">FOUND</span>' : ''}
    </div>`;
  }).join('');
}