/**
 * Mahigo Spark 1 Native HTML App Builder.
 * Routes prompts to the closest matching real interactive HTML app and dynamically
 * builds a topic-specific app when no built-in template matches (never blindly returning Spark Tasks).
 */

import {
  buildCustomTopicWorkspaceApp,
  buildDiceCoinApp,
  buildExpenseTrackerApp,
  buildFlappyApp,
  buildMemoryMatchApp,
  buildNotesApp,
  buildPianoApp,
  buildQuizApp,
  buildSnakeApp,
  buildTicTacToeApp,
  buildUnitConverterApp,
  buildWebsiteOrPortfolioApp,
} from './appTemplates.ts';

export interface BuiltHtmlApp {
  title: string;
  code: string;
  summary: string;
}

export function detectHtmlAppRequest(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return /\b(create|build|make|generate|write|design|code)\b.*\b(html|web ?app|website|web ?page|landing ?page|portfolio|site|app|calculator|calc|timer|stopwatch|clock|pomodoro|todo|to-do|task|checklist|note|notes|journal|canvas|draw|paint|sketch|quiz|trivia|password|palette|color|converter|unit|game|arcade|snake|flappy|bird|tic ?tac ?toe|memory|match|piano|synth|music|keyboard|budget|expense|finance|dice|coin|flip|tracker|dashboard|board)\b/i.test(lower);
}

function extractAppTopic(prompt: string): string {
  const cleaned = prompt
    .replace(/^(?:please\s+)?(?:can you\s+)?(?:create|build|make|generate|write|design|code)\s+(?:me\s+)?(?:an?|the)?\s*(?:html|web|simple|interactive|modern|responsive)?\s*(?:app|web ?app|website|web ?page|page|site|tool)?\s*(?:for|about|called|named|of)?\s*/i, '')
    .replace(/[?.!]+$/, '')
    .trim();
  if (!cleaned) return 'Spark Studio App';
  return cleaned
    .split(/\s+/)
    .slice(0, 6)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function buildSparkHtmlApp(prompt: string): BuiltHtmlApp {
  const lower = prompt.toLowerCase();

  // Games
  if (lower.includes('snake')) return buildSnakeApp();
  if (lower.includes('tic tac') || lower.includes('tictactoe') || lower.includes('tic-tac')) return buildTicTacToeApp();
  if (lower.includes('flappy') || lower.includes('bird') || lower.includes('jump game')) return buildFlappyApp();
  if (lower.includes('memory') && (lower.includes('game') || lower.includes('match') || lower.includes('card'))) {
    return buildMemoryMatchApp();
  }
  if (lower.includes('quiz') || lower.includes('trivia')) return buildQuizApp();
  if (/\bgame\b/.test(lower)) return buildSnakeApp();

  // Creative / Media
  if (lower.includes('piano') || lower.includes('synth') || lower.includes('keyboard') || lower.includes('music')) {
    return buildPianoApp();
  }
  if (lower.includes('draw') || lower.includes('paint') || lower.includes('sketch') || lower.includes('canvas')) {
    return {
      title: 'Spark Sketch Pad',
      summary: 'I built **Spark Sketch Pad** with color choices, brush size control, clear, and PNG export. Click **Preview App** to start drawing.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Sketch Pad</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f1f5f9; display: flex; flex-direction: column; padding: 14px; gap: 10px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; background: #131b2b; border: 1px solid #24324a; border-radius: 12px; padding: 10px 14px; }
  .tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  button { padding: 6px 12px; border-radius: 8px; border: 1px solid #24324a; background: #1c263b; color: #f1f5f9; cursor: pointer; font-size: 13px; }
  button.primary { background: #2563eb; border-color: #3b82f6; }
  canvas { flex: 1; width: 100%; min-height: 360px; background: #ffffff; border-radius: 12px; touch-action: none; cursor: crosshair; }
</style>
</head>
<body>
  <div class="bar">
    <div class="tools">
      <input type="color" id="color" value="#2563eb" aria-label="Brush color" />
      <label style="font-size:12px;color:#94a3b8;">Size <input type="range" id="size" min="2" max="28" value="5" /></label>
    </div>
    <div class="tools">
      <button id="clear">Clear</button>
      <button class="primary" id="save">Save PNG</button>
    </div>
  </div>
  <canvas id="pad"></canvas>
  <script>
    const canvas = document.getElementById('pad');
    const ctx = canvas.getContext('2d');
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const snap = canvas.toDataURL();
      canvas.width = rect.width;
      canvas.height = rect.height;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = snap;
    }
    window.addEventListener('resize', resize);
    resize();
    let drawing = false;
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    canvas.addEventListener('pointerdown', e => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
    canvas.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = pos(e);
      ctx.strokeStyle = document.getElementById('color').value;
      ctx.lineWidth = Number(document.getElementById('size').value);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineTo(p.x, p.y); ctx.stroke();
    });
    window.addEventListener('pointerup', () => { drawing = false; });
    document.getElementById('clear').onclick = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); };
    document.getElementById('save').onclick = () => {
      const a = document.createElement('a');
      a.download = 'mahigo-sketch.png'; a.href = canvas.toDataURL('image/png'); a.click();
    };
  </script>
</body>
</html>`,
    };
  }

  // Utilities & Productivity
  if (lower.includes('calc')) {
    return {
      title: 'Spark Calculator',
      summary: 'I built **Spark Calculator** right inside Mahigo Spark 1. Click **Preview App** to use it live or download the standalone `.html` file.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Calculator</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0f17; color: #f1f5f9; padding: 16px; }
  .calc { width: 100%; max-width: 320px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 20px; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
  .brand { font-size: 12px; color: #60a5fa; letter-spacing: .04em; margin-bottom: 10px; font-weight: 600; }
  .display { width: 100%; background: #0b0f17; border: 1px solid #24324a; border-radius: 12px; padding: 16px; font-size: 28px; text-align: right; color: #fff; margin-bottom: 14px; font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  button { height: 52px; border: 1px solid #24324a; border-radius: 12px; background: #1c263b; color: #e2e8f0; font-size: 18px; font-weight: 600; cursor: pointer; }
  button:hover { background: #26334f; }
  .op { background: #1e3a5f; color: #93c5fd; }
  .eq { background: #2563eb; color: #fff; border-color: #3b82f6; grid-column: span 2; }
  .clear { color: #fca5a5; }
</style>
</head>
<body>
  <div class="calc">
    <div class="brand">Spark Calculator · Mahigo Spark 1</div>
    <div class="display" id="display">0</div>
    <div class="grid">
      <button class="clear" data-act="clear">C</button><button data-act="back">⌫</button><button class="op" data-val="%">%</button><button class="op" data-val="/">÷</button>
      <button data-val="7">7</button><button data-val="8">8</button><button data-val="9">9</button><button class="op" data-val="*">×</button>
      <button data-val="4">4</button><button data-val="5">5</button><button data-val="6">6</button><button class="op" data-val="-">−</button>
      <button data-val="1">1</button><button data-val="2">2</button><button data-val="3">3</button><button class="op" data-val="+">+</button>
      <button data-val="0">0</button><button data-val=".">.</button><button class="eq" data-act="eq">=</button>
    </div>
  </div>
  <script>
    const display = document.getElementById('display');
    let expr = '0';
    function safeCalc(s) {
      const clean = s.replace(/[^0-9+\\-*/.% ]/g, '');
      const tokens = clean.match(/\\d*\\.?\\d+|[+\\-*/%]/g);
      if (!tokens || tokens.length === 0) return '0';
      let result = parseFloat(tokens[0]);
      for (let i = 1; i < tokens.length - 1; i += 2) {
        const op = tokens[i], next = parseFloat(tokens[i + 1]);
        if (Number.isNaN(next)) continue;
        if (op === '+') result += next;
        else if (op === '-') result -= next;
        else if (op === '*') result *= next;
        else if (op === '/') result = next === 0 ? NaN : result / next;
        else if (op === '%') result = result % next;
      }
      return Number.isFinite(result) ? String(Number(result.toFixed(8))) : 'Error';
    }
    document.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.val, act = btn.dataset.act;
        if (act === 'clear') expr = '0';
        else if (act === 'back') expr = expr.length > 1 ? expr.slice(0, -1) : '0';
        else if (act === 'eq') expr = safeCalc(expr);
        else if (val) expr = expr === '0' && /[0-9]/.test(val) ? val : (expr === 'Error' ? val : expr + val);
        display.textContent = expr || '0';
      });
    });
  </script>
</body>
</html>`,
    };
  }
  if (lower.includes('password')) {
    return {
      title: 'Spark Password Generator',
      summary: 'I built a cryptographically random **Password Generator** using `crypto.getRandomValues`. Click **Preview App** to generate strong passwords offline.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Password Generator</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0f17; color: #f1f5f9; padding: 16px; }
  .card { width: 100%; max-width: 380px; background: #131b2b; border: 1px solid #24324a; border-radius: 18px; padding: 24px; }
  h1 { margin: 0 0 12px; font-size: 18px; color: #93c5fd; }
  .out { display: flex; gap: 8px; margin-bottom: 16px; }
  input[type=text] { flex: 1; padding: 12px; border-radius: 10px; border: 1px solid #24324a; background: #0b0f17; color: #fff; font-family: monospace; font-size: 15px; }
  button { padding: 10px 14px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
  button.sec { background: #1c263b; border: 1px solid #24324a; }
  label { display: flex; align-items: center; justify-content: space-between; font-size: 14px; margin: 10px 0; color: #cbd5e1; }
</style>
</head>
<body>
  <div class="card">
    <h1>Spark Password Generator</h1>
    <div class="out"><input type="text" id="pw" readonly /><button class="sec" id="copy">Copy</button></div>
    <label>Length: <span id="lenVal">16</span> <input type="range" id="len" min="8" max="40" value="16" /></label>
    <label>Uppercase (A-Z) <input type="checkbox" id="up" checked /></label>
    <label>Numbers (0-9) <input type="checkbox" id="num" checked /></label>
    <label>Symbols (!@#$) <input type="checkbox" id="sym" checked /></label>
    <button id="gen" style="width:100%;margin-top:12px;">Generate Password</button>
  </div>
  <script>
    function gen() {
      let pool = 'abcdefghijklmnopqrstuvwxyz';
      if (document.getElementById('up').checked) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (document.getElementById('num').checked) pool += '0123456789';
      if (document.getElementById('sym').checked) pool += '!@#$%^&*()-_=+[]{}';
      const len = Number(document.getElementById('len').value);
      document.getElementById('lenVal').textContent = len;
      const arr = new Uint32Array(len); crypto.getRandomValues(arr);
      let out = ''; for (let i = 0; i < len; i++) out += pool[arr[i] % pool.length];
      document.getElementById('pw').value = out;
    }
    document.getElementById('gen').onclick = gen; document.getElementById('len').oninput = gen;
    document.getElementById('copy').onclick = () => {
      navigator.clipboard?.writeText(document.getElementById('pw').value);
      document.getElementById('copy').textContent = 'Copied';
      setTimeout(() => document.getElementById('copy').textContent = 'Copy', 1200);
    };
    gen();
  </script>
</body>
</html>`,
    };
  }
  if (lower.includes('palette') || lower.includes('color')) {
    return {
      title: 'Spark Color Palette',
      summary: 'I created **Spark Color Palette** so you can generate harmonious themes and copy any hex code with one click.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Color Palette</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f8fafc; padding: 24px; display: flex; flex-direction: column; gap: 16px; }
  header { display: flex; justify-content: space-between; align-items: center; }
  button { padding: 10px 18px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
  .grid { flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; min-height: 300px; }
  .swatch { border-radius: 14px; display: flex; flex-direction: column; justify-content: flex-end; padding: 14px; cursor: pointer; border: 1px solid rgba(255,255,255,.1); }
  .label { background: rgba(0,0,0,.55); color: #fff; padding: 6px 10px; border-radius: 8px; font-family: monospace; font-size: 13px; text-align: center; }
</style>
</head>
<body>
  <header><h1 style="margin:0;font-size:18px;">Spark Color Palette</h1><button id="gen">Generate Palette</button></header>
  <div class="grid" id="grid"></div>
  <script>
    function hslToHex(h, s, l) {
      s /= 100; l /= 100; const a = s * Math.min(l, 1 - l);
      const f = n => { const k = (n + h / 30) % 12; const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1); return Math.round(255 * c).toString(16).padStart(2, '0'); };
      return '#' + f(0) + f(8) + f(4);
    }
    function make() {
      const base = Math.floor(Math.random() * 360), grid = document.getElementById('grid'); grid.innerHTML = '';
      [0, 28, 180, 210, 330].forEach(offset => {
        const hex = hslToHex((base + offset) % 360, 68, 52).toUpperCase();
        const div = document.createElement('div'); div.className = 'swatch'; div.style.background = hex;
        const lbl = document.createElement('div'); lbl.className = 'label'; lbl.textContent = hex;
        div.onclick = () => { navigator.clipboard?.writeText(hex); lbl.textContent = 'Copied!'; setTimeout(() => lbl.textContent = hex, 900); };
        div.appendChild(lbl); grid.appendChild(div);
      });
    }
    document.getElementById('gen').onclick = make; make();
  </script>
</body>
</html>`,
    };
  }
  if (lower.includes('timer') || lower.includes('stopwatch') || lower.includes('clock') || lower.includes('pomodoro')) {
    return {
      title: 'Spark Focus Timer',
      summary: 'I built **Spark Focus Timer** with 5, 15, and 25 minute presets. Click **Preview App** to start timing.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Focus Timer</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0f17; color: #f8fafc; padding: 16px; }
  .card { width: 100%; max-width: 360px; background: #131b2b; border: 1px solid #24324a; border-radius: 20px; padding: 28px; text-align: center; }
  h1 { font-size: 16px; margin: 0 0 8px; color: #93c5fd; font-weight: 600; }
  .time { font-size: 56px; font-weight: 700; font-variant-numeric: tabular-nums; margin: 18px 0; }
  .presets, .actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  button { padding: 10px 16px; border-radius: 10px; border: 1px solid #24324a; background: #1c263b; color: #e2e8f0; cursor: pointer; font-weight: 600; font-size: 14px; }
  .primary { background: #2563eb; border-color: #3b82f6; color: #fff; min-width: 110px; }
</style>
</head>
<body>
  <div class="card">
    <h1>Spark Focus Timer</h1>
    <div class="presets"><button data-min="5">5 min</button><button data-min="15">15 min</button><button data-min="25">25 min</button></div>
    <div class="time" id="time">25:00</div>
    <div class="actions"><button class="primary" id="toggle">Start</button><button id="reset">Reset</button></div>
  </div>
  <script>
    let base = 25 * 60, left = base, timer = null;
    const el = document.getElementById('time'), toggle = document.getElementById('toggle');
    function draw() { el.textContent = String(Math.floor(left/60)).padStart(2,'0') + ':' + String(left%60).padStart(2,'0'); }
    document.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => { clearInterval(timer); timer = null; toggle.textContent = 'Start'; base = Number(b.dataset.min) * 60; left = base; draw(); }));
    toggle.addEventListener('click', () => {
      if (timer) { clearInterval(timer); timer = null; toggle.textContent = 'Start'; return; }
      toggle.textContent = 'Pause';
      timer = setInterval(() => { if (left > 0) { left--; draw(); } else { clearInterval(timer); timer = null; toggle.textContent = 'Done'; } }, 1000);
    });
    document.getElementById('reset').addEventListener('click', () => { clearInterval(timer); timer = null; toggle.textContent = 'Start'; left = base; draw(); });
  </script>
</body>
</html>`,
    };
  }
  if (lower.includes('note') || lower.includes('journal') || lower.includes('editor')) return buildNotesApp();
  if (lower.includes('budget') || lower.includes('expense') || lower.includes('money') || lower.includes('finance')) {
    return buildExpenseTrackerApp();
  }
  if (lower.includes('convert') || lower.includes('unit')) return buildUnitConverterApp();
  if (lower.includes('dice') || lower.includes('coin') || lower.includes('flip') || lower.includes('random')) {
    return buildDiceCoinApp();
  }

  // Websites / Landing pages / Portfolios
  if (lower.includes('website') || lower.includes('web page') || lower.includes('webpage') || lower.includes('landing') || lower.includes('portfolio') || lower.includes('site')) {
    return buildWebsiteOrPortfolioApp(extractAppTopic(prompt));
  }

  // Explicit task / todo app ONLY when requested!
  if (lower.includes('task') || lower.includes('todo') || lower.includes('to-do') || lower.includes('checklist')) {
    return {
      title: 'Spark Tasks',
      summary: 'I created **Spark Tasks**, a clean single-file HTML task manager built natively by Mahigo Spark 1. Click **Preview App** to use it right now.',
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Spark Tasks</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; background: #0b0f17; color: #f1f5f9; display: flex; justify-content: center; padding: 32px 16px; }
  .app { width: 100%; max-width: 440px; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  p { margin: 0 0 18px; color: #94a3b8; font-size: 14px; }
  form { display: flex; gap: 8px; margin-bottom: 16px; }
  input { flex: 1; padding: 12px 14px; border-radius: 10px; border: 1px solid #24324a; background: #131b2b; color: #fff; font-size: 14px; }
  button { padding: 10px 16px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; background: #131b2b; border: 1px solid #24324a; border-radius: 12px; }
  li.done span { text-decoration: line-through; color: #64748b; }
  .del { background: transparent; color: #94a3b8; padding: 4px 8px; font-size: 13px; }
</style>
</head>
<body>
  <div class="app">
    <h1>Spark Tasks</h1>
    <p>Created by Mahigo Spark 1 · Click any task to toggle done.</p>
    <form id="f"><input id="inp" placeholder="Add a task..." required /><button type="submit">Add</button></form>
    <ul id="list"></ul>
  </div>
  <script>
    let items = [{ id: 1, text: 'Explore Mahigo Spark 1 Model Studio', done: false }];
    const list = document.getElementById('list');
    function render() {
      list.innerHTML = '';
      items.forEach(item => {
        const li = document.createElement('li'); if (item.done) li.className = 'done';
        const span = document.createElement('span'); span.textContent = item.text; span.style.cursor = 'pointer'; span.style.flex = '1';
        span.onclick = () => { item.done = !item.done; render(); };
        const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Remove';
        del.onclick = () => { items = items.filter(i => i.id !== item.id); render(); };
        li.append(span, del); list.appendChild(li);
      });
    }
    document.getElementById('f').onsubmit = e => {
      e.preventDefault(); const inp = document.getElementById('inp'); const text = inp.value.trim(); if (!text) return;
      items.unshift({ id: Date.now(), text, done: false }); inp.value = ''; render();
    };
    render();
  </script>
</body>
</html>`,
    };
  }

  // Smart custom topic-aware fallback (never blindly returning Spark Tasks!)
  return buildCustomTopicWorkspaceApp(extractAppTopic(prompt));
}
