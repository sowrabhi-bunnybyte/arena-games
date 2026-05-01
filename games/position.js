import { state } from '../state.js';
import { loadRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderPosition(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  const W = Math.min(480, window.innerWidth - 48);
  const H = Math.round(W * 0.62);
  let phase = 'memorize', clicks = [];

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
        <div class="round-pill" id="pos-phase-pill">MEMORIZE</div>
      </div>
      <div style="margin-top:80px;display:flex;flex-direction:column;align-items:center;gap:16px">
        <canvas id="dot-canvas" class="dot-canvas" width="${W}" height="${H}"></canvas>
        <div class="dot-feedback" id="dot-feedback">Memorize dot positions — disappearing in 3s</div>
        <div class="timer-badge" id="dot-timer" style="margin:0;font-size:16px">3</div>
      </div>
    </div>`;

  const canvas = document.getElementById('dot-canvas');
  const ctx = canvas.getContext('2d');
  _drawDots(ctx, W, H, rd.dots, true);

  let t = 3;
  const tv = setInterval(() => {
    t--;
    const tel = document.getElementById('dot-timer');
    if (tel) tel.textContent = t;
    if (t <= 0) {
      clearInterval(tv);
      phase = 'click';
      ctx.clearRect(0, 0, W, H); _drawGrid(ctx, W, H);
      const df = document.getElementById('dot-feedback');
      if (df) df.textContent = `Click the ${rd.dots.length} dot position${rd.dots.length > 1 ? 's' : ''}`;
      const pp = document.getElementById('pos-phase-pill');
      if (pp) pp.textContent = 'MARK DOTS';
      const dtel = document.getElementById('dot-timer');
      if (dtel) dtel.style.display = 'none';
    }
  }, 1000);

  const already = room.roundData?.submissions?.[state.playerName];
  if (already !== undefined) { phase = 'done'; }

  canvas.addEventListener('click', e => {
    if (phase !== 'click') return;
    const rect = canvas.getBoundingClientRect();
    clicks.push({ x: (e.clientX - rect.left) / W, y: (e.clientY - rect.top) / H });
    ctx.clearRect(0, 0, W, H); _drawGrid(ctx, W, H);
    clicks.forEach((c, i) => {
      ctx.fillStyle = '#e8d5b0'; ctx.beginPath();
      ctx.arc(c.x * W, c.y * H, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d0d0d'; ctx.font = 'bold 10px Jost';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(i + 1, c.x * W, c.y * H);
    });
    const df = document.getElementById('dot-feedback');
    if (df) df.textContent = `Marked ${clicks.length} / ${rd.dots.length}`;
    if (clicks.length >= rd.dots.length) {
      phase = 'done';
      setTimeout(() => {
        const score = _calcScore(clicks, rd.dots, W, H);
        if (document.getElementById('dot-feedback'))
          document.getElementById('dot-feedback').textContent = `${score}% accuracy — waiting...`;
        patchRoundDataAndCheck('position', score, room => {
          Object.entries(room.roundData.submissions).forEach(([name, val]) => {
            room.scores[name] = (room.scores[name] || 0) + Math.round(val);
          });
          return room;
        });
      }, 300);
    }
  });
}

function _drawDots(ctx, W, H, dots, show) {
  ctx.clearRect(0, 0, W, H); _drawGrid(ctx, W, H);
  if (!show) return;
  dots.forEach((d, i) => {
    ctx.fillStyle = '#c94040'; ctx.beginPath();
    ctx.arc(d.x * W, d.y * H, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Jost';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(i + 1, d.x * W, d.y * H);
  });
}

function _drawGrid(ctx, W, H) {
  ctx.strokeStyle = '#ffffff05'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += W / 10) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += H / 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}

function _calcScore(clicks, targets, W, H) {
  if (!clicks.length || !targets.length) return 0;
  let total = 0;
  targets.forEach((t, i) => {
    const c = clicks[i] || clicks[clicks.length - 1];
    const dist = Math.hypot((c.x - t.x) * W, (c.y - t.y) * H);
    total += Math.max(0, 1 - dist / Math.hypot(W, H) / 0.3);
  });
  return Math.round(total / targets.length * 100);
}