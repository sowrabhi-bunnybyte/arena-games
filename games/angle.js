import { state } from '../state.js';
import { loadRoom } from '../firebase.js';
import { patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderAngle(gc, round, rd) {
  const room = loadRoom(state.roomCode);
  let myAngle = 90;

  gc.innerHTML = `
    <div class="game-area">
      <div class="round-info">
        <div class="round-pill">ROUND ${round} / ${room.totalRounds || 5}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:24px;margin-top:80px">
        <div style="font-size:11px;font-weight:600;letter-spacing:3px;color:var(--text-muted);text-transform:uppercase">
          Study the target angle, then drag to match it
        </div>
        <div class="angle-canvas-wrap">
          <div class="angle-panel">
            <div class="angle-label-title">Target</div>
            <canvas class="angle-canvas" id="target-canvas" width="200" height="200"></canvas>
          </div>
          <div class="angle-panel">
            <div class="angle-label-title">Your Guess — Drag to Adjust</div>
            <canvas class="angle-canvas" id="my-canvas" width="200" height="200"></canvas>
            <div class="angle-readout" id="my-angle-readout">90°</div>
          </div>
        </div>
        <button class="btn-primary" style="max-width:180px" id="angle-submit-btn">SUBMIT</button>
        <div class="status-msg" id="angle-status"></div>
      </div>
    </div>`;

  drawAngleCanvas('target-canvas', rd.angle, '#e8d5b0');
  drawAngleCanvas('my-canvas', myAngle, '#5cb88a');

  const myCanvas = document.getElementById('my-canvas');
  let dragging = false;

  const getAngle = e => {
    const rect = myCanvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    let a = Math.atan2(clientY - cy, clientX - cx) * 180 / Math.PI + 90;
    if (a < 0) a += 360;
    return Math.round(a) % 360;
  };

  const onMove = e => {
    if (!dragging) return;
    myAngle = getAngle(e);
    drawAngleCanvas('my-canvas', myAngle, '#5cb88a');
    document.getElementById('my-angle-readout').textContent = myAngle + '°';
  };

  myCanvas.addEventListener('mousedown', () => { dragging = true; });
  myCanvas.addEventListener('touchstart', e => { dragging = true; onMove(e); });
  document.addEventListener('mousemove', onMove);
  myCanvas.addEventListener('touchmove', e => { e.preventDefault(); onMove(e); }, { passive: false });
  document.addEventListener('mouseup', () => { dragging = false; });

  document.getElementById('angle-submit-btn').addEventListener('click', () => {
    document.getElementById('angle-status').textContent = `Submitted ${myAngle}° — waiting for others`;
    document.getElementById('angle-submit-btn').disabled = true;
    patchRoundDataAndCheck('angle', myAngle, room => {
      const target = room.roundData.angle;
      Object.entries(room.roundData.submissions).forEach(([name, val]) => {
        const diff = Math.abs(val - target);
        room.scores[name] = (room.scores[name] || 0) + Math.max(0, Math.round((1 - diff / 180) * 100));
      });
      return room;
    });
  });

  const already = room.roundData?.submissions?.[state.playerName];
  if (already !== undefined) {
    document.getElementById('angle-status').textContent = `Submitted ${already}° — waiting for others`;
    document.getElementById('angle-submit-btn').disabled = true;
  }
}

function drawAngleCanvas(id, deg, color) {
  const c = document.getElementById(id); if (!c) return;
  const ctx = c.getContext('2d');
  const cx = 100, cy = 100, r = 75;
  ctx.clearRect(0, 0, 200, 200);
  ctx.strokeStyle = '#ffffff08'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff0a'; ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(cx, cy - r - 8); ctx.lineTo(cx, cy + r + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r - 8, cy); ctx.lineTo(cx + r + 8, cy); ctx.stroke();
  ctx.setLineDash([]);
  const rad = (deg - 90) * Math.PI / 180;
  const ex = cx + Math.cos(rad) * r, ey = cy + Math.sin(rad) * r;
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff25';
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
}