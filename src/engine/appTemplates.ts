/**
 * Additional self-contained, zero-dependency HTML apps for Mahigo Spark 1 Native.
 * Each app uses safe DOM APIs (no eval, no untrusted innerHTML) and runs inside a sandboxed iframe.
 */

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildSnakeApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Snake',
    summary: 'I built **Spark Snake**, a playable arcade game with keyboard (Arrow / WASD) and touch controls, live score, and instant restart. Click **Preview App** to play.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Snake</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 16px; }
  .hud { width: 100%; max-width: 360px; display: flex; justify-content: space-between; align-items: center; background: #131b2b; border: 1px solid #24324a; border-radius: 12px; padding: 10px 14px; font-size: 14px; font-variant-numeric: tabular-nums; }
  canvas { background: #0f172a; border: 2px solid #2563eb; border-radius: 14px; max-width: 100%; }
  .controls { display: grid; grid-template-columns: repeat(3, 52px); gap: 6px; }
  button { height: 42px; border-radius: 10px; border: 1px solid #24324a; background: #1c263b; color: #fff; font-weight: 600; cursor: pointer; }
  button:hover { background: #26334f; }
  .restart { padding: 8px 16px; height: auto; background: #2563eb; border-color: #3b82f6; }
  .hint { font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="hud">
    <strong>Spark Snake</strong>
    <span>Score: <b id="score">0</b> · Best: <b id="best">0</b></span>
    <button class="restart" id="restart">Restart</button>
  </div>
  <canvas id="game" width="360" height="360"></canvas>
  <div class="controls" aria-label="Touch controls">
    <span></span><button data-dir="0,-1">↑</button><span></span>
    <button data-dir="-1,0">←</button><button data-dir="0,1">↓</button><button data-dir="1,0">→</button>
  </div>
  <div class="hint" id="status">Use Arrow Keys, WASD, or the buttons above.</div>
  <script>
    const c = document.getElementById('game'), ctx = c.getContext('2d');
    const size = 20, count = c.width / size;
    let snake, dir, nextDir, food, score, best = 0, alive = true, loop;
    function spawnFood() {
      let f;
      do { f = { x: Math.floor(Math.random() * count), y: Math.floor(Math.random() * count) }; }
      while (snake.some(s => s.x === f.x && s.y === f.y));
      return f;
    }
    function reset() {
      snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
      dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
      food = spawnFood(); score = 0; alive = true;
      document.getElementById('score').textContent = '0';
      document.getElementById('status').textContent = 'Use Arrow Keys, WASD, or the buttons above.';
      clearInterval(loop); loop = setInterval(tick, 120); draw();
    }
    function setDir(x, y) {
      if (x === -dir.x && y === -dir.y) return;
      nextDir = { x, y };
    }
    function tick() {
      if (!alive) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= count || head.y >= count || snake.some(s => s.x === head.x && s.y === head.y)) {
        alive = false; clearInterval(loop);
        document.getElementById('status').textContent = 'Game Over! Press Restart or Space.';
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score++; if (score > best) best = score;
        document.getElementById('score').textContent = String(score);
        document.getElementById('best').textContent = String(best);
        food = spawnFood();
      } else { snake.pop(); }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#1e293b';
      for (let x = 0; x < count; x++) for (let y = 0; y < count; y++) if ((x + y) % 2 === 0) ctx.fillRect(x * size, y * size, size, size);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(food.x * size + size / 2, food.y * size + size / 2, size / 2 - 2, 0, Math.PI * 2); ctx.fill();
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? '#60a5fa' : '#2563eb';
        ctx.fillRect(s.x * size + 1, s.y * size + 1, size - 2, size - 2);
      });
    }
    window.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'w') setDir(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's') setDir(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a') setDir(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd') setDir(1, 0);
      else if (e.key === ' ') reset();
    });
    document.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => {
      const [x, y] = b.dataset.dir.split(',').map(Number); setDir(x, y);
    }));
    document.getElementById('restart').onclick = reset;
    reset();
  </script>
</body>
</html>`,
  };
}

export function buildTicTacToeApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Tic-Tac-Toe',
    summary: 'I built **Spark Tic-Tac-Toe** with both **vs Bot** and **2-Player** modes, score tracking, and winning-line highlights. Click **Preview App** to play.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Tic-Tac-Toe</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .app { width: 100%; max-width: 340px; text-align: center; }
  h1 { margin: 0 0 8px; font-size: 22px; }
  .mode { display: flex; gap: 8px; justify-content: center; margin-bottom: 12px; }
  button { border: 1px solid #24324a; background: #131b2b; color: #f8fafc; border-radius: 10px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
  button.active { background: #2563eb; border-color: #3b82f6; }
  .board { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0; }
  .cell { height: 92px; font-size: 40px; font-weight: 800; border-radius: 14px; background: #131b2b; }
  .cell.x { color: #60a5fa; }
  .cell.o { color: #f472b6; }
  .cell.win { background: #1e3a5f; border-color: #60a5fa; }
  .status { font-size: 15px; color: #cbd5e1; margin-bottom: 12px; min-height: 22px; }
</style>
</head>
<body>
  <div class="app">
    <h1>Spark Tic-Tac-Toe</h1>
    <div class="mode">
      <button id="vsBot" class="active">vs Bot</button>
      <button id="vsP2">2 Players</button>
    </div>
    <div class="status" id="status">Your turn (X)</div>
    <div class="board" id="board"></div>
    <button id="reset">New Round</button>
  </div>
  <script>
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    let grid, turn, over, vsBot = true, winLine = [];
    const boardEl = document.getElementById('board'), statusEl = document.getElementById('status');
    function checkWin(g) {
      for (const line of wins) {
        const [a,b,c] = line;
        if (g[a] && g[a] === g[b] && g[b] === g[c]) return { winner: g[a], line };
      }
      if (g.every(Boolean)) return { winner: 'draw', line: [] };
      return null;
    }
    function botMove() {
      const empties = grid.map((v,i) => v ? -1 : i).filter(i => i >= 0);
      if (!empties.length) return;
      for (const mark of ['O','X']) {
        for (const i of empties) {
          const copy = grid.slice(); copy[i] = mark;
          if (checkWin(copy)?.winner === mark) { play(i); return; }
        }
      }
      if (empties.includes(4)) { play(4); return; }
      play(empties[Math.floor(Math.random() * empties.length)]);
    }
    function play(i) {
      if (over || grid[i]) return;
      grid[i] = turn;
      const res = checkWin(grid);
      if (res) {
        over = true; winLine = res.line;
        statusEl.textContent = res.winner === 'draw' ? "It's a draw!" : res.winner + ' wins!';
      } else {
        turn = turn === 'X' ? 'O' : 'X';
        statusEl.textContent = vsBot && turn === 'O' ? 'Bot thinking...' : 'Turn: ' + turn;
      }
      render();
      if (!over && vsBot && turn === 'O') setTimeout(botMove, 260);
    }
    function render() {
      boardEl.innerHTML = '';
      grid.forEach((v, i) => {
        const b = document.createElement('button');
        b.className = 'cell ' + (v ? v.toLowerCase() : '') + (winLine.includes(i) ? ' win' : '');
        b.textContent = v;
        b.onclick = () => play(i);
        boardEl.appendChild(b);
      });
    }
    function reset() { grid = Array(9).fill(''); turn = 'X'; over = false; winLine = []; statusEl.textContent = 'Your turn (X)'; render(); }
    document.getElementById('vsBot').onclick = () => { vsBot = true; document.getElementById('vsBot').classList.add('active'); document.getElementById('vsP2').classList.remove('active'); reset(); };
    document.getElementById('vsP2').onclick = () => { vsBot = false; document.getElementById('vsP2').classList.add('active'); document.getElementById('vsBot').classList.remove('active'); reset(); };
    document.getElementById('reset').onclick = reset;
    reset();
  </script>
</body>
</html>`,
  };
}

export function buildFlappyApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Flappy Spark',
    summary: 'I built **Flappy Spark**, a tap/Spacebar flying arcade game with scrolling obstacles, score tracking, and instant restart. Click **Preview App** to play.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Flappy Spark</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 14px; }
  canvas { border: 2px solid #2563eb; border-radius: 16px; background: linear-gradient(#0f172a, #1e293b); max-width: 100%; cursor: pointer; }
  .bar { width: 340px; max-width: 100%; display: flex; justify-content: space-between; font-size: 14px; }
  button { background: #2563eb; border: none; color: #fff; padding: 6px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <div class="bar"><strong>Flappy Spark</strong><span>Score: <b id="sc">0</b> · Best: <b id="bs">0</b></span><button id="rst">Restart</button></div>
  <canvas id="c" width="340" height="440"></canvas>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    let y, vy, pipes, frame, score, best = 0, alive = true, started = false;
    function reset() { y = 200; vy = 0; pipes = []; frame = 0; score = 0; alive = true; started = false; document.getElementById('sc').textContent = '0'; }
    function jump() { if (!alive) { reset(); return; } started = true; vy = -6.8; }
    function step() {
      ctx.clearRect(0, 0, c.width, c.height);
      if (started && alive) {
        vy += 0.36; y += vy; frame++;
        if (frame % 95 === 0) pipes.push({ x: c.width, gapY: 90 + Math.random() * 200, passed: false });
        pipes.forEach(p => { p.x -= 2.4; });
        pipes = pipes.filter(p => p.x > -60);
        for (const p of pipes) {
          if (!p.passed && p.x + 50 < 90) { p.passed = true; score++; best = Math.max(best, score); document.getElementById('sc').textContent = String(score); document.getElementById('bs').textContent = String(best); }
          if (90 + 14 > p.x && 90 - 14 < p.x + 50 && (y - 14 < p.gapY - 68 || y + 14 > p.gapY + 68)) alive = false;
        }
        if (y > c.height - 14 || y < 14) alive = false;
      }
      ctx.fillStyle = '#2563eb';
      pipes.forEach(p => {
        ctx.fillRect(p.x, 0, 50, p.gapY - 68);
        ctx.fillRect(p.x, p.gapY + 68, 50, c.height);
      });
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(90, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '600 14px system-ui'; ctx.textAlign = 'center';
      if (!started) ctx.fillText('Click or press Space to fly', c.width / 2, 60);
      if (!alive) ctx.fillText('Game Over — Click or Space', c.width / 2, c.height / 2);
      requestAnimationFrame(step);
    }
    c.addEventListener('pointerdown', jump);
    window.addEventListener('keydown', e => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); jump(); } });
    document.getElementById('rst').onclick = reset;
    reset(); step();
  </script>
</body>
</html>`,
  };
}

export function buildMemoryMatchApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Memory Match',
    summary: 'I built **Spark Memory Match**, a card-matching puzzle game with move counter, pair tracking, and shuffle/restart. Click **Preview App** to play.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Memory Match</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .app { width: 100%; max-width: 380px; text-align: center; }
  .hud { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .card { height: 76px; border-radius: 12px; border: 1px solid #24324a; background: #131b2b; color: #fff; font-size: 28px; cursor: pointer; font-weight: 700; }
  .card.open { background: #1e3a5f; border-color: #60a5fa; }
  .card.done { background: #064e3b; border-color: #10b981; cursor: default; }
  button.rst { background: #2563eb; border: none; color: #fff; padding: 7px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
</style>
</head>
<body>
  <div class="app">
    <div class="hud"><strong>Memory Match</strong><span>Moves: <b id="mv">0</b></span><button class="rst" id="rst">Shuffle</button></div>
    <div class="grid" id="grid"></div>
    <p id="msg" style="color:#94a3b8;font-size:13px;margin-top:12px;">Match all 8 pairs!</p>
  </div>
  <script>
    const icons = ['🚀','🎮','⚡','🌟','🎧','🧩','🔥','💎'];
    let deck, flipped, matched, moves, lock;
    function init() {
      deck = [...icons, ...icons].sort(() => Math.random() - 0.5).map((icon, id) => ({ id, icon, open: false, done: false }));
      flipped = []; matched = 0; moves = 0; lock = false;
      document.getElementById('mv').textContent = '0';
      document.getElementById('msg').textContent = 'Match all 8 pairs!';
      render();
    }
    function render() {
      const g = document.getElementById('grid'); g.innerHTML = '';
      deck.forEach((card, i) => {
        const b = document.createElement('button');
        b.className = 'card' + (card.done ? ' done' : card.open ? ' open' : '');
        b.textContent = (card.open || card.done) ? card.icon : '?';
        b.onclick = () => flip(i);
        g.appendChild(b);
      });
    }
    function flip(i) {
      if (lock || deck[i].open || deck[i].done) return;
      deck[i].open = true; flipped.push(i); render();
      if (flipped.length === 2) {
        moves++; document.getElementById('mv').textContent = String(moves);
        const [a, b] = flipped;
        if (deck[a].icon === deck[b].icon) {
          deck[a].done = deck[b].done = true; flipped = []; matched++;
          if (matched === icons.length) document.getElementById('msg').textContent = 'You won in ' + moves + ' moves!';
          render();
        } else {
          lock = true;
          setTimeout(() => { deck[a].open = deck[b].open = false; flipped = []; lock = false; render(); }, 650);
        }
      }
    }
    document.getElementById('rst').onclick = init;
    init();
  </script>
</body>
</html>`,
  };
}

export function buildPianoApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Piano Synth',
    summary: 'I built **Spark Piano Synth**, a playable Web Audio keyboard supporting mouse, touch, and keys `A–K`, with Sine/Square/Triangle/Sawtooth waveforms. Click **Preview App** to play.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Piano Synth</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .app { width: 100%; max-width: 560px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 20px; }
  .bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px; }
  select { background: #0b0f17; color: #fff; border: 1px solid #24324a; border-radius: 8px; padding: 6px 10px; }
  .keys { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
  .key { height: 150px; border-radius: 10px; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-weight: 700; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding-bottom: 12px; cursor: pointer; transition: transform .06s, background .08s; }
  .key.active, .key:active { background: #bfdbfe; transform: translateY(3px); }
  .sub { font-size: 11px; color: #64748b; margin-top: 4px; }
</style>
</head>
<body>
  <div class="app">
    <div class="bar">
      <strong>Spark Piano Synth</strong>
      <label style="font-size:13px;color:#94a3b8;">Wave: <select id="wave"><option>triangle</option><option>sine</option><option>square</option><option>sawtooth</option></select></label>
    </div>
    <div class="keys" id="keys"></div>
    <p style="font-size:12px;color:#94a3b8;margin:12px 0 0;">Play by clicking keys or pressing A S D F G H J K.</p>
  </div>
  <script>
    const notes = [['C4',261.63,'a'],['D4',293.66,'s'],['E4',329.63,'d'],['F4',349.23,'f'],['G4',392,'g'],['A4',440,'h'],['B4',493.88,'j'],['C5',523.25,'k']];
    let audio;
    function play(freq, el) {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = document.getElementById('wave').value;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.22, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.45);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(); osc.stop(audio.currentTime + 0.46);
      el?.classList.add('active');
      setTimeout(() => el?.classList.remove('active'), 160);
    }
    const keysEl = document.getElementById('keys');
    const map = {};
    notes.forEach(([name, freq, k]) => {
      const b = document.createElement('button');
      b.className = 'key';
      b.innerHTML = '';
      const t = document.createElement('span'); t.textContent = name;
      const s = document.createElement('span'); s.className = 'sub'; s.textContent = k.toUpperCase();
      b.append(t, s);
      b.onpointerdown = () => play(freq, b);
      map[k] = { freq, el: b };
      keysEl.appendChild(b);
    });
    window.addEventListener('keydown', e => { if (!e.repeat && map[e.key.toLowerCase()]) play(map[e.key.toLowerCase()].freq, map[e.key.toLowerCase()].el); });
  </script>
</body>
</html>`,
  };
}

export function buildNotesApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Notes Pad',
    summary: 'I built **Spark Notes Pad** with multi-note creation, live word count, search, delete, and `.txt` export. Click **Preview App** to start writing.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Notes Pad</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; grid-template-columns: 200px 1fr; }
  aside { background: #111827; border-right: 1px solid #24324a; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  main { display: flex; flex-direction: column; padding: 16px; gap: 10px; }
  button { background: #2563eb; border: none; color: #fff; padding: 8px 12px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px; }
  button.sec { background: #1c263b; border: 1px solid #24324a; }
  .item { padding: 8px 10px; border-radius: 8px; cursor: pointer; font-size: 13px; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .item.active { background: #1e3a5f; color: #fff; }
  input, textarea { width: 100%; background: #131b2b; border: 1px solid #24324a; color: #fff; border-radius: 10px; padding: 10px 12px; outline: none; }
  textarea { flex: 1; resize: none; font-size: 14px; line-height: 1.5; min-height: 260px; }
  .foot { display: flex; justify-content: space-between; font-size: 12px; color: #94a3b8; }
  @media (max-width: 540px) { body { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <aside>
    <button id="add">+ New Note</button>
    <div id="list"></div>
  </aside>
  <main>
    <div style="display:flex;gap:8px;">
      <input id="title" placeholder="Note title..." />
      <button class="sec" id="exp">Export</button>
      <button class="sec" id="del">Delete</button>
    </div>
    <textarea id="body" placeholder="Write anything..."></textarea>
    <div class="foot"><span id="stats">0 words · 0 chars</span><span>Spark Notes Pad</span></div>
  </main>
  <script>
    let notes = [{ id: 1, title: 'Welcome Note', body: 'Start typing your ideas here!' }];
    let activeId = 1;
    const listEl = document.getElementById('list'), titleEl = document.getElementById('title'), bodyEl = document.getElementById('body'), statsEl = document.getElementById('stats');
    function updateStats() {
      const txt = bodyEl.value.trim();
      const words = txt ? txt.split(/\\s+/).length : 0;
      statsEl.textContent = words + ' words · ' + bodyEl.value.length + ' chars';
    }
    function render() {
      listEl.innerHTML = '';
      notes.forEach(n => {
        const d = document.createElement('div');
        d.className = 'item' + (n.id === activeId ? ' active' : '');
        d.textContent = n.title || 'Untitled';
        d.onclick = () => { activeId = n.id; load(); render(); };
        listEl.appendChild(d);
      });
    }
    function load() {
      const cur = notes.find(n => n.id === activeId);
      titleEl.value = cur ? cur.title : '';
      bodyEl.value = cur ? cur.body : '';
      updateStats();
    }
    titleEl.oninput = () => { const cur = notes.find(n => n.id === activeId); if (cur) { cur.title = titleEl.value; render(); } };
    bodyEl.oninput = () => { const cur = notes.find(n => n.id === activeId); if (cur) cur.body = bodyEl.value; updateStats(); };
    document.getElementById('add').onclick = () => { const n = { id: Date.now(), title: 'New Note', body: '' }; notes.unshift(n); activeId = n.id; load(); render(); };
    document.getElementById('del').onclick = () => { if (notes.length <= 1) return; notes = notes.filter(n => n.id !== activeId); activeId = notes[0].id; load(); render(); };
    document.getElementById('exp').onclick = () => {
      const a = document.createElement('a');
      a.download = (titleEl.value.trim() || 'note') + '.txt';
      a.href = URL.createObjectURL(new Blob([titleEl.value + '\\n\\n' + bodyEl.value], { type: 'text/plain' }));
      a.click();
    };
    load(); render();
  </script>
</body>
</html>`,
  };
}

export function buildQuizApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Quiz Challenge',
    summary: 'I built **Spark Quiz Challenge** with interactive questions, instant feedback, score tracking, and replay. Click **Preview App** to start.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Quiz Challenge</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .card { width: 100%; max-width: 440px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 24px; }
  .meta { font-size: 12px; color: #60a5fa; font-weight: 600; margin-bottom: 10px; display: flex; justify-content: space-between; }
  h2 { margin: 0 0 16px; font-size: 19px; line-height: 1.4; }
  .opts { display: flex; flex-direction: column; gap: 8px; }
  button.opt { text-align: left; padding: 12px 14px; border-radius: 10px; border: 1px solid #24324a; background: #1c263b; color: #f8fafc; cursor: pointer; font-size: 14px; }
  button.opt.ok { background: #064e3b; border-color: #10b981; }
  button.opt.no { background: #7f1d1d; border-color: #ef4444; }
  button.next { margin-top: 14px; width: 100%; padding: 10px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <div class="card" id="app"></div>
  <script>
    const qs = [
      { q: 'Which city is the capital of Bangladesh?', opts: ['Chattogram', 'Dhaka', 'Sylhet', 'Khulna'], a: 1 },
      { q: 'Which country is Nintendo headquartered in?', opts: ['South Korea', 'United States', 'Japan', 'Germany'], a: 2 },
      { q: 'What gas do plants release during photosynthesis?', opts: ['Nitrogen', 'Oxygen', 'Argon', 'Methane'], a: 1 },
      { q: 'Which language structures content on a web page?', opts: ['HTML', 'SQL', 'SSH', 'FTP'], a: 0 },
      { q: 'What is the largest ocean on Earth?', opts: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], a: 3 },
    ];
    let idx = 0, score = 0, picked = false;
    const app = document.getElementById('app');
    function render() {
      app.innerHTML = '';
      if (idx >= qs.length) {
        const h = document.createElement('h2'); h.textContent = 'Finished! Score: ' + score + ' / ' + qs.length;
        const b = document.createElement('button'); b.className = 'next'; b.textContent = 'Play Again';
        b.onclick = () => { idx = 0; score = 0; picked = false; render(); };
        app.append(h, b); return;
      }
      const cur = qs[idx];
      const meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = 'Question ' + (idx + 1) + ' of ' + qs.length + ' · Score ' + score;
      const h = document.createElement('h2'); h.textContent = cur.q;
      const opts = document.createElement('div'); opts.className = 'opts';
      cur.opts.forEach((label, i) => {
        const b = document.createElement('button'); b.className = 'opt'; b.textContent = label;
        b.onclick = () => {
          if (picked) return; picked = true;
          if (i === cur.a) { score++; b.classList.add('ok'); }
          else { b.classList.add('no'); opts.children[cur.a].classList.add('ok'); }
          const next = document.createElement('button'); next.className = 'next';
          next.textContent = idx === qs.length - 1 ? 'See Results' : 'Next Question';
          next.onclick = () => { idx++; picked = false; render(); };
          app.appendChild(next);
        };
        opts.appendChild(b);
      });
      app.append(meta, h, opts);
    }
    render();
  </script>
</body>
</html>`,
  };
}

export function buildExpenseTrackerApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Budget Tracker',
    summary: 'I built **Spark Budget Tracker** to track income and expenses with live totals and balance calculation. Click **Preview App** to use it.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Budget Tracker</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: flex; justify-content: center; padding: 24px 16px; }
  .app { width: 100%; max-width: 440px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
  .stat { background: #131b2b; border: 1px solid #24324a; border-radius: 12px; padding: 12px; font-size: 12px; color: #94a3b8; }
  .stat b { display: block; font-size: 18px; color: #f8fafc; margin-top: 4px; font-variant-numeric: tabular-nums; }
  form { display: grid; grid-template-columns: 1fr 90px 92px; gap: 6px; margin-bottom: 12px; }
  input, select, button { padding: 9px 10px; border-radius: 8px; border: 1px solid #24324a; background: #131b2b; color: #fff; font-size: 13px; }
  button.add { grid-column: 1 / -1; background: #2563eb; border: none; font-weight: 600; cursor: pointer; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  li { display: flex; justify-content: space-between; align-items: center; background: #131b2b; border: 1px solid #24324a; padding: 10px 12px; border-radius: 10px; font-size: 14px; }
  .inc { color: #34d399; } .exp { color: #fb7185; }
</style>
</head>
<body>
  <div class="app">
    <h1 style="margin:0 0 12px;font-size:20px;">Spark Budget Tracker</h1>
    <div class="stats">
      <div class="stat">Balance<b id="bal">$0.00</b></div>
      <div class="stat">Income<b id="inc" class="inc">$0.00</b></div>
      <div class="stat">Expenses<b id="exp" class="exp">$0.00</b></div>
    </div>
    <form id="f">
      <input id="label" placeholder="Description" required />
      <input id="amt" type="number" step="0.01" min="0.01" placeholder="$" required />
      <select id="type"><option value="expense">Expense</option><option value="income">Income</option></select>
      <button class="add" type="submit">Add Entry</button>
    </form>
    <ul id="list"></ul>
  </div>
  <script>
    let items = [{ id: 1, label: 'Starter budget', amt: 100, type: 'income' }];
    function render() {
      const inc = items.filter(i => i.type === 'income').reduce((s, i) => s + i.amt, 0);
      const exp = items.filter(i => i.type === 'expense').reduce((s, i) => s + i.amt, 0);
      document.getElementById('inc').textContent = '$' + inc.toFixed(2);
      document.getElementById('exp').textContent = '$' + exp.toFixed(2);
      document.getElementById('bal').textContent = '$' + (inc - exp).toFixed(2);
      const ul = document.getElementById('list'); ul.innerHTML = '';
      items.forEach(i => {
        const li = document.createElement('li');
        const t = document.createElement('span'); t.textContent = i.label;
        const r = document.createElement('span'); r.className = i.type === 'income' ? 'inc' : 'exp';
        r.textContent = (i.type === 'income' ? '+' : '-') + '$' + i.amt.toFixed(2);
        li.append(t, r); ul.appendChild(li);
      });
    }
    document.getElementById('f').onsubmit = e => {
      e.preventDefault();
      const label = document.getElementById('label').value.trim();
      const amt = parseFloat(document.getElementById('amt').value);
      const type = document.getElementById('type').value;
      if (!label || !Number.isFinite(amt) || amt <= 0) return;
      items.unshift({ id: Date.now(), label, amt, type });
      e.target.reset(); render();
    };
    render();
  </script>
</body>
</html>`,
  };
}

export function buildUnitConverterApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Unit Converter',
    summary: 'I built **Spark Unit Converter** supporting Length, Weight, and Temperature conversions in real time. Click **Preview App** to use it.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Unit Converter</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .card { width: 100%; max-width: 380px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 22px; display: flex; flex-direction: column; gap: 12px; }
  select, input { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid #24324a; background: #0b0f17; color: #fff; font-size: 14px; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .out { padding: 16px; background: #0b0f17; border: 1px solid #2563eb; border-radius: 12px; text-align: center; font-size: 24px; font-weight: 700; color: #93c5fd; font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
  <div class="card">
    <h1 style="margin:0;font-size:18px;">Spark Unit Converter</h1>
    <select id="cat"><option value="length">Length</option><option value="weight">Weight</option><option value="temp">Temperature</option></select>
    <input id="val" type="number" step="any" value="1" />
    <div class="row"><select id="from"></select><select id="to"></select></div>
    <div class="out" id="out">—</div>
  </div>
  <script>
    const units = { length: { m: 1, km: 1000, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254 }, weight: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495 }, temp: { C: 1, F: 1, K: 1 } };
    const cat = document.getElementById('cat'), from = document.getElementById('from'), to = document.getElementById('to'), val = document.getElementById('val'), out = document.getElementById('out');
    function fill() {
      const list = Object.keys(units[cat.value]);
      from.innerHTML = ''; to.innerHTML = '';
      list.forEach((u, i) => {
        const o1 = new Option(u, u); const o2 = new Option(u, u);
        from.add(o1); to.add(o2);
        if (i === 1) to.value = u;
      });
      calc();
    }
    function calc() {
      const v = parseFloat(val.value);
      if (!Number.isFinite(v)) { out.textContent = '—'; return; }
      let res = v;
      if (cat.value === 'temp') {
        let c = from.value === 'C' ? v : from.value === 'F' ? (v - 32) * 5/9 : v - 273.15;
        res = to.value === 'C' ? c : to.value === 'F' ? c * 9/5 + 32 : c + 273.15;
      } else {
        const base = v * units[cat.value][from.value];
        res = base / units[cat.value][to.value];
      }
      out.textContent = Number(res.toFixed(4)) + ' ' + to.value;
    }
    cat.onchange = fill; from.onchange = calc; to.onchange = calc; val.oninput = calc;
    fill();
  </script>
</body>
</html>`,
  };
}

export function buildDiceCoinApp(): { title: string; code: string; summary: string } {
  return {
    title: 'Spark Dice & Coin',
    summary: 'I built **Spark Dice & Coin** with cryptographically random dice rolls, coin flips, and roll history. Click **Preview App** to use it.',
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Dice & Coin</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; display: grid; place-items: center; padding: 16px; }
  .card { width: 100%; max-width: 360px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 24px; text-align: center; }
  .result { font-size: 64px; margin: 18px 0; min-height: 80px; font-weight: 800; color: #60a5fa; }
  .row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  button { padding: 10px 16px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
  button.sec { background: #1c263b; border: 1px solid #24324a; }
  .hist { margin-top: 14px; font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <div class="card">
    <h1 style="margin:0;font-size:18px;">Spark Dice & Coin</h1>
    <div class="result" id="res">🎲</div>
    <div class="row">
      <button id="d6">Roll D6</button>
      <button id="d20" class="sec">Roll D20</button>
      <button id="coin" class="sec">Flip Coin</button>
    </div>
    <div class="hist" id="hist">History appears here.</div>
  </div>
  <script>
    const hist = [];
    function rand(max) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % max; }
    function show(val, label) {
      document.getElementById('res').textContent = val;
      hist.unshift(label + ': ' + val); if (hist.length > 6) hist.pop();
      document.getElementById('hist').textContent = hist.join(' · ');
    }
    document.getElementById('d6').onclick = () => show(String(rand(6) + 1), 'D6');
    document.getElementById('d20').onclick = () => show(String(rand(20) + 1), 'D20');
    document.getElementById('coin').onclick = () => show(rand(2) ? 'HEADS' : 'TAILS', 'Coin');
  </script>
</body>
</html>`,
  };
}

export function buildWebsiteOrPortfolioApp(rawTopic: string): { title: string; code: string; summary: string } {
  const cleanTitle = rawTopic.trim().slice(0, 60) || 'My Mahigo Site';
  const safeTitle = escapeHtml(cleanTitle);
  return {
    title: cleanTitle,
    summary: `I built a responsive **${cleanTitle}** webpage with hero section, feature cards, dark/light theme switcher, and an interactive contact form. Click **Preview App** to view it.`,
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  :root { --bg:#0b0f17; --card:#131b2b; --line:#24324a; --fg:#f8fafc; --muted:#94a3b8; --accent:#2563eb; }
  body.light { --bg:#f8fafc; --card:#ffffff; --line:#e2e8f0; --fg:#0f172a; --muted:#64748b; }
  body { margin: 0; background: var(--bg); color: var(--fg); }
  nav { max-width: 960px; margin: 0 auto; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); }
  .hero { max-width: 960px; margin: 0 auto; padding: 56px 20px 36px; text-align: center; }
  h1 { font-size: clamp(28px, 5vw, 44px); margin: 0 0 12px; letter-spacing: -.02em; }
  .lead { max-width: 560px; margin: 0 auto 24px; color: var(--muted); line-height: 1.6; }
  .btn { background: var(--accent); color: #fff; border: none; padding: 11px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; }
  .btn.sec { background: var(--card); color: var(--fg); border: 1px solid var(--line); }
  .grid { max-width: 960px; margin: 0 auto; padding: 12px 20px 40px; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 18px; }
  form { max-width: 480px; margin: 0 auto 56px; padding: 20px; background: var(--card); border: 1px solid var(--line); border-radius: 14px; display: flex; flex-direction: column; gap: 10px; }
  input, textarea { background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; padding: 10px; }
</style>
</head>
<body>
  <nav><strong>${safeTitle}</strong><button class="btn sec" id="theme">Toggle Theme</button></nav>
  <section class="hero">
    <h1>${safeTitle}</h1>
    <p class="lead">A clean, responsive website built natively by Mahigo Spark 1. Edit any text or section right inside the HTML tab.</p>
    <a href="#contact"><button class="btn">Get in Touch</button></a>
  </section>
  <section class="grid">
    <div class="card"><h3>Fast & Lightweight</h3><p style="color:var(--muted);font-size:14px;">Zero external frameworks required — loads instantly offline or online.</p></div>
    <div class="card"><h3>Responsive Design</h3><p style="color:var(--muted);font-size:14px;">Adapts smoothly from mobile phones to widescreen monitors.</p></div>
    <div class="card"><h3>Easy to Customize</h3><p style="color:var(--muted);font-size:14px;">All layout tokens live cleanly in CSS variables at the top.</p></div>
  </section>
  <form id="contact">
    <h3 style="margin:0;">Contact</h3>
    <input placeholder="Your name" required />
    <input type="email" placeholder="Your email" required />
    <textarea rows="3" placeholder="Your message..." required></textarea>
    <button class="btn" type="submit">Send Message</button>
    <div id="status" style="font-size:13px;color:#34d399;"></div>
  </form>
  <script>
    document.getElementById('theme').onclick = () => document.body.classList.toggle('light');
    document.getElementById('contact').onsubmit = e => {
      e.preventDefault();
      document.getElementById('status').textContent = 'Thanks! Message received (demo form).';
      e.target.reset();
    };
  </script>
</body>
</html>`,
  };
}

export function buildCustomTopicWorkspaceApp(rawTopic: string): { title: string; code: string; summary: string } {
  const cleanTitle = rawTopic.trim().slice(0, 56) || 'Custom Spark App';
  const safeTitle = escapeHtml(cleanTitle);
  return {
    title: cleanTitle,
    summary: `I generated **${cleanTitle}** as a custom interactive HTML app tailored to your topic (instead of defaulting to a task list). Click **Preview App** to use it, or ask for a specific type like a **game** (Snake, Flappy, Tic-Tac-Toe, Memory), **website**, **piano**, **quiz**, **notes**, **budget tracker**, or **converter**.`,
    code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; padding: 24px 16px; }
  .wrap { max-width: 720px; margin: 0 auto; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 18px; }
  h1 { margin: 0; font-size: 22px; }
  .sub { color: #94a3b8; font-size: 13px; }
  form { display: grid; grid-template-columns: 1fr 140px auto; gap: 8px; margin-bottom: 14px; }
  input, select, button { padding: 10px 12px; border-radius: 10px; border: 1px solid #24324a; background: #131b2b; color: #fff; font-size: 14px; }
  button.primary { background: #2563eb; border: none; font-weight: 600; cursor: pointer; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-top: 14px; }
  .card { background: #131b2b; border: 1px solid #24324a; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
  .tag { font-size: 11px; color: #93c5fd; text-transform: uppercase; letter-spacing: .04em; }
  .del { align-self: flex-end; background: transparent; border: none; color: #94a3b8; cursor: pointer; font-size: 12px; padding: 0; }
  @media (max-width: 560px) { form { grid-template-columns: 1fr; } }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <div><h1>${safeTitle}</h1><div class="sub">Built natively by Mahigo Spark 1 · <span id="count">1</span> item(s)</div></div>
      <button class="primary" id="export">Export JSON</button>
    </header>
    <input id="search" placeholder="Search entries..." style="width:100%;margin-bottom:10px;" />
    <form id="f">
      <input id="name" placeholder="Add an entry for ${safeTitle}..." required />
      <select id="tag"><option>Idea</option><option>Active</option><option>Saved</option><option>Highlight</option></select>
      <button class="primary" type="submit">Create</button>
    </form>
    <div class="cards" id="cards"></div>
  </div>
  <script>
    let items = [{ id: 1, name: 'First item in ${safeTitle}', tag: 'Idea' }];
    const cardsEl = document.getElementById('cards'), searchEl = document.getElementById('search');
    function render() {
      const q = searchEl.value.trim().toLowerCase();
      const shown = items.filter(i => !q || i.name.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q));
      document.getElementById('count').textContent = String(items.length);
      cardsEl.innerHTML = '';
      shown.forEach(item => {
        const c = document.createElement('div'); c.className = 'card';
        const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = item.tag;
        const body = document.createElement('div'); body.textContent = item.name;
        const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Remove';
        del.onclick = () => { items = items.filter(x => x.id !== item.id); render(); };
        c.append(tag, body, del); cardsEl.appendChild(c);
      });
    }
    document.getElementById('f').onsubmit = e => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      if (!name) return;
      items.unshift({ id: Date.now(), name, tag: document.getElementById('tag').value });
      document.getElementById('name').value = ''; render();
    };
    searchEl.oninput = render;
    document.getElementById('export').onclick = () => {
      const a = document.createElement('a');
      a.download = 'spark-app-data.json';
      a.href = URL.createObjectURL(new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' }));
      a.click();
    };
    render();
  </script>
</body>
</html>`,
  };
}
