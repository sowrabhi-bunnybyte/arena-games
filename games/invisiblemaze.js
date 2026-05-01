import { state } from '../state.js';
import { loadRoom, patchRoom } from '../firebase.js';
import { seededRand, patchRoundDataAndCheck } from '../utils/helpers.js';

export function renderMaze(gc, round, rd) {
  const SIZE = 13;
  const CELL = Math.min(36, Math.floor((Math.min(window.innerWidth, 520) - 48) / SIZE));
  const W = SIZE * CELL, H = SIZE * CELL;
  const maze = _generateMaze(SIZE, SIZE, rd.seed);

  let myPos = { x: 0, y: 0 };
  let myFinished = false;
  let myStartTime = Date.now();
  let flashedWalls = [];
  let playerFlashExpires = 0;

  gc.innerHTML = `
    <div class="game-area" style="padding:16px;justify-content:flex-start;padding-top:80px">
      <div class="round-info">
        <div class="round-pill">INVISIBLE MAZE</div>
        <div class="round-pill" id="maze-status-pill">NAVIGATE TO EXIT</div>
      </div>
      <div style="margin-top:16px;display:flex;flex-direction:column;align-items:center;gap:12px">
        <canvas id="maze-canvas" width="${W}" height="${H}" style="border:1px solid #ffffff14;border-radius:2px"></canvas>
        <div style="font-size:10px;font-weight:600;color:var(--text-muted);letter-spacing:2px;text-transform:uppercase">Arrow Keys / WASD · Reach the bottom-right corner</div>
        <div style="display:grid;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(2,48px);gap:5px">
          <div></div>
          <button class="back-btn" id="mz-up"   style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:16px;padding:0">&#8593;</button>
          <div></div>
          <button class="back-btn" id="mz-left"  style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:16px;padding:0">&#8592;</button>
          <button class="back-btn" id="mz-down"  style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:16px;padding:0">&#8595;</button>
          <button class="back-btn" id="mz-right" style="width:48px;height:48px;display:flex;align-items:center;justify-content:center;font-size:16px;padding:0">&#8594;</button>
        </div>
      </div>
    </div>`;

  const canvas = document.getElementById('maze-canvas');
  const ctx = canvas.getContext('2d');

  function draw() {
    const now = Date.now();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, W, H);
    ctx.fillStyle = '#5cb88a50'; ctx.beginPath(); ctx.arc(CELL/2, CELL/2, 5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#e8d5b050'; ctx.beginPath(); ctx.arc((SIZE-0.5)*CELL, (SIZE-0.5)*CELL, 5, 0, Math.PI*2); ctx.fill();

    const still = [];
    for (const fw of flashedWalls) {
      if (now < fw.expires) {
        still.push(fw);
        const alpha = Math.min(1, (fw.expires - now) / 300);
        ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.9})`; ctx.lineWidth = 2;
        _drawWall(ctx, fw.x, fw.y, fw.dx, fw.dy, CELL);
      }
    }
    flashedWalls = still;

    if (now < playerFlashExpires) {
      const alpha = Math.min(1, (playerFlashExpires - now) / 200);
      ctx.fillStyle = `rgba(232,213,176,${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(myPos.x * CELL + CELL/2, myPos.y * CELL + CELL/2, CELL/2 - 5, 0, Math.PI*2);
      ctx.fill();
    }

    window._mazeAnimFrame = requestAnimationFrame(draw);
  }
  window._mazeAnimFrame = requestAnimationFrame(draw);

  function tryMove(dx, dy) {
    if (myFinished) return;
    const nx = myPos.x + dx, ny = myPos.y + dy;
    if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) {
      playerFlashExpires = Date.now() + 1000; return;
    }
    if (_checkWall(maze, myPos.x, myPos.y, dx, dy)) {
      flashedWalls.push({ x: myPos.x, y: myPos.y, dx, dy, expires: Date.now() + 1000 });
      playerFlashExpires = Date.now() + 1000; return;
    }
    myPos = { x: nx, y: ny };

    const r2 = loadRoom(state.roomCode);
    if (r2) {
      const pos = r2.roundData.positions || {};
      pos[state.playerName] = { x: nx, y: ny };
      patchRoom({ roundData: { ...r2.roundData, positions: pos } });
    }

    if (nx === SIZE - 1 && ny === SIZE - 1 && !myFinished) {
      myFinished = true;
      playerFlashExpires = Date.now() + 99999;
      const elapsed = (Date.now() - myStartTime) / 1000;
      const pill = document.getElementById('maze-status-pill');
      if (pill) pill.textContent = `ESCAPED — ${elapsed.toFixed(1)}s`;
      patchRoundDataAndCheck('maze', elapsed, room => {
        Object.entries(room.roundData.submissions).forEach(([name, val]) => {
          room.scores[name] = (room.scores[name] || 0) + Math.max(10, Math.round(1000 - val * 10));
        });
        return room;
      });
    }
  }

  document.getElementById('mz-up').addEventListener('click',    () => tryMove(0, -1));
  document.getElementById('mz-down').addEventListener('click',  () => tryMove(0,  1));
  document.getElementById('mz-left').addEventListener('click',  () => tryMove(-1, 0));
  document.getElementById('mz-right').addEventListener('click', () => tryMove(1,  0));

  window._mazeKeyHandler = e => {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'ArrowUp'    || e.key === 'w') tryMove(0, -1);
    if (e.key === 'ArrowDown'  || e.key === 's') tryMove(0,  1);
    if (e.key === 'ArrowLeft'  || e.key === 'a') tryMove(-1, 0);
    if (e.key === 'ArrowRight' || e.key === 'd') tryMove(1,  0);
  };
  document.addEventListener('keydown', window._mazeKeyHandler);
}

function _drawWall(ctx, x, y, dx, dy, CELL) {
  const px = x * CELL, py = y * CELL;
  ctx.beginPath();
  if (dx === 1)       { ctx.moveTo(px + CELL, py);        ctx.lineTo(px + CELL, py + CELL); }
  else if (dx === -1) { ctx.moveTo(px,         py);        ctx.lineTo(px,         py + CELL); }
  else if (dy === 1)  { ctx.moveTo(px,         py + CELL); ctx.lineTo(px + CELL, py + CELL); }
  else if (dy === -1) { ctx.moveTo(px,         py);        ctx.lineTo(px + CELL, py); }
  ctx.stroke();
}

function _generateMaze(w, h, seed) {
  const rand = seededRand(seed || 42);
  const cells = Array.from({ length: h }, () =>
    Array.from({ length: w }, () => ({ n: true, s: true, e: true, w: true })));
  const visited = Array.from({ length: h }, () => new Array(w).fill(false));
  const stack = [{ x: 0, y: 0 }];
  visited[0][0] = true;
  while (stack.length) {
    const { x, y } = stack[stack.length - 1];
    const nb = [];
    if (y > 0     && !visited[y-1][x]) nb.push({ nx: x,   ny: y-1, dir:'n', opp:'s' });
    if (y < h - 1 && !visited[y+1][x]) nb.push({ nx: x,   ny: y+1, dir:'s', opp:'n' });
    if (x < w - 1 && !visited[y][x+1]) nb.push({ nx: x+1, ny: y,   dir:'e', opp:'w' });
    if (x > 0     && !visited[y][x-1]) nb.push({ nx: x-1, ny: y,   dir:'w', opp:'e' });
    if (!nb.length) { stack.pop(); continue; }
    const n = nb[Math.floor(rand() * nb.length)];
    cells[y][x][n.dir] = false; cells[n.ny][n.nx][n.opp] = false;
    visited[n.ny][n.nx] = true;
    stack.push({ x: n.nx, y: n.ny });
  }
  return cells;
}

function _checkWall(maze, x, y, dx, dy) {
  if (dx === 1)  return maze[y][x].e;
  if (dx === -1) return maze[y][x].w;
  if (dy === 1)  return maze[y][x].s;
  if (dy === -1) return maze[y][x].n;
  return false;
}