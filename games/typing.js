import { state } from '../state.js';
import { loadRoom, patchRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderTyping(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  const words = (rd.words && rd.words.length) ? rd.words : ['type', 'faster', 'now'];
  let wordIdx = 0, submitted = false, totalMs = 0, wordStart = null, hasError = false;

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
        <div class="round-pill" id="typing-left">${words.length} WORDS</div>
      </div>
      <div class="typing-game" style="margin-top:80px">
        <div id="word-display" class="word-display"></div>
        <input id="typing-input" class="typing-input"
          autocomplete="off" autocorrect="off" autocapitalize="off"
          spellcheck="false" placeholder="type here...">
        <div id="typing-progress" class="players-progress"></div>
        <div id="typing-status" class="status-msg"></div>
      </div>
    </div>`;

  _renderWord(words[0], '');

  const input = document.getElementById('typing-input');
  input.focus();

  input.addEventListener('keydown', () => {
    if (wordStart === null && !submitted) wordStart = performance.now();
  });

  input.addEventListener('input', () => {
    if (submitted) { input.value = ''; return; }
    if (wordStart === null) wordStart = performance.now();
    const val = input.value;
    const target = words[wordIdx];

    _renderWord(target, val);

    if (val.length > 0 && !target.startsWith(val)) {
      if (!hasError) {
        hasError = true;
        input.classList.add('error');
        setTimeout(() => input.classList.remove('error'), 300);
      }
      return;
    }
    hasError = false;

    if (val === target) {
      totalMs += performance.now() - wordStart;
      wordIdx++;
      input.value = '';
      wordStart = null;
      if (wordIdx >= words.length) {
        submitted = true;
        input.disabled = true;
        const leftEl = document.getElementById('typing-left');
        if (leftEl) leftEl.textContent = 'DONE';
        const statusEl = document.getElementById('typing-status');
        if (statusEl) statusEl.textContent = `Finished in ${(totalMs / 1000).toFixed(2)}s — waiting...`;
        _renderWord('', '');
        _submitTyping(totalMs);
      } else {
        _renderWord(words[wordIdx], '');
        const leftEl = document.getElementById('typing-left');
        if (leftEl) leftEl.textContent = `${words.length - wordIdx} WORDS LEFT`;
      }
    }
  });

  const progInterval = setInterval(() => {
    if (!document.getElementById('typing-progress')) { clearInterval(progInterval); return; }
    const r2 = loadRoom(state.roomCode);
    if (!r2) { clearInterval(progInterval); return; }
    const prog = { ...(r2.roundData.progress || {}), [state.playerName]: wordIdx };
    if (!submitted) patchRoom({ roundData: { ...r2.roundData, progress: prog } });
    const progressEl = document.getElementById('typing-progress');
    if (progressEl) {
      progressEl.innerHTML = Object.entries(prog).map(([name, done]) => `
        <div class="player-progress-row">
          <span class="prog-name">${name}</span>
          <div class="prog-bar-wrap"><div class="prog-bar" style="width:${Math.min(100, (done/words.length)*100)}%"></div></div>
          <span style="font-size:10px;font-weight:600;color:var(--text-muted);width:40px;text-align:right">${done}/${words.length}</span>
        </div>`).join('');
    }
  }, 250);
  window._typingProgInterval = progInterval;
}

function _renderWord(word, typed) {
  const el = document.getElementById('word-display'); if (!el) return;
  if (!word) { el.innerHTML = ''; return; }
  el.innerHTML = word.split('').map((c, i) => {
    let cls = '';
    if (i < typed.length) cls = typed[i] === c ? 'correct' : 'wrong';
    else if (i === typed.length) cls = 'current';
    return `<span class="char ${cls}">${c}</span>`;
  }).join('');
}

function _submitTyping(totalMs) {
  patchRoundDataAndCheck('typing', totalMs, room => {
    const subs = room.roundData.submissions;
    const vals = Object.values(subs).filter(v => v > 0);
    const fastest = vals.length ? Math.min(...vals) : totalMs;
    Object.entries(subs).forEach(([name, val]) => {
      room.scores[name] = (room.scores[name] || 0) + (val > 0 ? Math.round(fastest / val * 100) : 0);
    });
    return room;
  });
}