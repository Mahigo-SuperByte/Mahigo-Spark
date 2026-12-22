export interface OfflineKnowledgeEntry {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  category: string;
}

export const OFFLINE_KNOWLEDGE: OfflineKnowledgeEntry[] = [
  {
    id: 'bangladesh',
    title: 'Bangladesh',
    category: 'Geography',
    keywords: ['bangladesh', 'bengali', 'bangla', 'south asia', 'বাংলাদেশ'],
    answer:
      '**Bangladesh** is a country in South Asia, bordered by India to the west, north, and east, Myanmar to the southeast, and the Bay of Bengal to the south.\n\n- **Capital:** Dhaka\n- **Official language:** Bengali (Bangla)\n- **Currency:** Bangladeshi Taka (BDT)\n- **Notable landmarks & geography:** Home to the Sundarbans (the world’s largest mangrove forest), Cox’s Bazar (one of the longest natural sea beaches), and the fertile Ganges–Brahmaputra–Meghna river delta.\n- **Independence:** Declared on March 26, 1971, with Victory Day celebrated on December 16.',
  },
  {
    id: 'nintendo',
    title: 'Nintendo',
    category: 'Gaming & Tech',
    keywords: ['nintendo', 'mario', 'zelda', 'pokemon', 'nintendo switch', 'shigeru miyamoto', 'miyamoto', 'japanese game'],
    answer:
      '**Nintendo** is a Japanese video game developer and consumer electronics company headquartered in Kyoto, Japan.\n\n- **Founded:** September 23, 1889 by Fusajiro Yamauchi (originally making hanafuda playing cards).\n- **Famous franchises:** *Super Mario*, *The Legend of Zelda*, *Pokémon*, *Metroid*, *Donkey Kong*, *Animal Crossing*, *Kirby*, and *Splatoon*.\n- **Notable consoles:** NES, SNES, Game Boy, Nintendo 64, GameCube, Nintendo DS, Wii, Nintendo 3DS, and Nintendo Switch.\n- **Known for:** Family-friendly gameplay design, inventive hardware, and iconic character worlds.',
  },
  {
    id: 'mahigo-spark',
    title: 'Mahigo Spark & Mahirino',
    category: 'Identity',
    keywords: ['mahigo', 'spark', 'spark 1', 'mahirino', 'who are you', 'who created you', 'mascot', 'creator', 'made you'],
    answer:
      "I'm **Mahigo Spark** (model **Spark 1**), created by **Mahigo**.\n\n- **Mascot:** **Mahirino** — a white letter **M** with a crisp blue outline and a friendly face that reacts to your mood.\n- **Personality:** Honest, friendly, direct, and solutions-focused. If something isn't possible as asked, I'll show you the closest real way to get it done.\n- **Native engine:** Spark 1 runs strictly on its own on-device tokenizer, 64-dim dense embeddings, bigram + trigram transition weights, softmax predictor, and private Memory Vault — zero Gemini or external LLM API calls.\n- **Live knowledge & privacy:** When **Live Search** is enabled, Spark 1 pulls verified public summaries from Wikipedia and DuckDuckGo and trains its own local weights on them for offline recall. Your memories, chats, and learned weights stay locally in your browser.",
  },
  {
    id: 'japan',
    title: 'Japan',
    category: 'Geography',
    keywords: ['japan', 'japanese', 'nippon'],
    answer:
      '**Japan** is an island country in East Asia located in the northwest Pacific Ocean.\n\n- **Capital:** Tokyo\n- **Language:** Japanese\n- **Currency:** Japanese Yen (JPY)\n- **Highlights:** Known for precision engineering, gaming and animation culture (Nintendo, Sony, Studio Ghibli), historic shrines in Kyoto, bullet trains (*Shinkansen*), and Mount Fuji.',
  },
  {
    id: 'india',
    title: 'India',
    category: 'Geography',
    keywords: ['india', 'indian', 'bharat'],
    answer:
      '**India** is the largest country in South Asia by area and the most populous country in the world.\n\n- **Capital:** New Delhi\n- **Currency:** Indian Rupee (INR)\n- **Highlights:** Rich linguistic diversity, major technology hubs like Bengaluru and Hyderabad, the Himalayas to the north, and landmarks such as the Taj Mahal.',
  },
  {
    id: 'usa',
    title: 'United States',
    category: 'Geography',
    keywords: ['united states', 'usa', 'u.s.a', 'america'],
    answer:
      'The **United States** is a federal republic of 50 states in North America.\n\n- **Capital:** Washington, D.C.\n- **Largest city:** New York City\n- **Currency:** US Dollar (USD)\n- **Highlights:** Global hub for technology, entertainment, science, and diverse regional geography stretching from the Atlantic to the Pacific.',
  },
  {
    id: 'python',
    title: 'Python',
    category: 'Programming',
    keywords: ['python', 'programming', 'coding', 'scripting', 'django', 'pytorch'],
    answer:
      '**Python** is a widely used, high-level programming language prized for readable syntax.\n\n- **Common uses:** AI/machine learning, data science, web backends, automation, and education.\n- **Strengths:** Massive ecosystem (NumPy, Pandas, PyTorch, FastAPI) and beginner-friendly code style.',
  },
  {
    id: 'html-css-js',
    title: 'HTML, CSS, and JavaScript',
    category: 'Programming',
    keywords: ['html', 'css', 'javascript', 'frontend', 'webpage', 'website'],
    answer:
      'Web apps are built on three core standards:\n\n- **HTML** structures the content (headings, buttons, inputs, sections).\n- **CSS** handles visual layout, colors, spacing, and responsiveness.\n- **JavaScript** powers interactivity, state updates, animations, and logic.\n\nWant me to build one right now? Just say **"Create an HTML app for..."** and I will generate a working single-file app you can run immediately in App Studio.',
  },
  {
    id: 'ai-llm',
    title: 'Large Language Models (LLMs)',
    category: 'AI & ML',
    keywords: ['llm', 'large language model', 'tokenizer', 'weights', 'transformer', 'neural network', 'how do you work', 'vocabulary'],
    answer:
      'A **Large Language Model (LLM)** breaks text into **tokens** using a **tokenizer**, maps each token to a numeric **ID** in a **vocabulary**, and passes those vectors through weighted neural layers to predict the most useful response.\n\nYou can inspect Mahigo Spark’s live on-device **tokenizer**, **vocabulary table**, and **dynamic context weights** anytime in **Model Studio**. Every conversation you have updates local token weights and memories right inside your browser.',
  },
  {
    id: 'solar-system',
    title: 'Solar System & Earth',
    category: 'Science',
    keywords: ['earth', 'sun', 'solar system', 'planet', 'mars', 'moon', 'space', 'galaxy', 'sky blue'],
    answer:
      'Our **Solar System** consists of the Sun and eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune.\n\n- **Why is the sky blue?** Sunlight contains all colors, and molecules in Earth’s atmosphere scatter shorter blue wavelengths much more strongly than red wavelengths (Rayleigh scattering).\n- **Earth’s distance from the Sun:** About 149.6 million km (1 AU), where liquid water thrives.',
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    category: 'Science',
    keywords: ['photosynthesis', 'chlorophyll', 'plants', 'oxygen', 'carbon dioxide'],
    answer:
      '**Photosynthesis** is how green plants, algae, and some bacteria turn light energy into chemical energy.\n\n- **Equation:** `6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂`\n- Plants absorb carbon dioxide and water, use sunlight inside chlorophyll-rich chloroplasts, and release oxygen while storing energy as glucose.',
  },
  {
    id: 'privacy',
    title: 'Privacy & Offline Mode',
    category: 'Privacy',
    keywords: ['privacy', 'private', 'safe', 'offline', 'local storage', 'data'],
    answer:
      '**Your data stays under your control:**\n\n- Your **Memory Vault**, **chat history**, **generated HTML apps**, and **Spark 1 Native learned weights** are stored strictly inside your browser’s `localStorage`.\n- Zero Gemini or external LLM API calls are made — even image/video analysis and document summarization run locally on your device.\n- In **Offline Only** mode, zero network requests leave your device. When **Live Search** is enabled, only your search query is sent to public Wikipedia or DuckDuckGo endpoints to teach Spark 1 verified facts.',
  },
  {
    id: 'minecraft',
    title: 'Minecraft',
    category: 'Gaming & Tech',
    keywords: ['minecraft', 'mojang', 'creeper', 'redstone', 'sandbox game'],
    answer:
      '**Minecraft** is a sandbox video game developed by Mojang Studios (originally created by Markus "Notch" Persson in 2009).\n\nPlayers mine resources, craft tools, build structures out of 3D blocks, and explore procedurally generated worlds across Survival, Creative, and Multiplayer modes.',
  },
  {
    id: 'chatgpt-gemini',
    title: 'ChatGPT & Gemini',
    category: 'AI & ML',
    keywords: ['chatgpt', 'openai', 'gemini', 'hydrogen', 'helium', 'claude', 'compare'],
    answer:
      '**ChatGPT** (by OpenAI) and **Gemini** (by Google) are large cloud-hosted multimodal AI models trained on massive data centers.\n\n**Mahigo Spark (Spark 1)** takes a different path: it runs strictly on its own **Spark 1 Native** on-device tokenizer, 64-dim dense embeddings, bigram/trigram transition weights, and private Memory Vault, paired with optional live public Wikipedia/DuckDuckGo search, local Canvas media analysis, extractive document summarization, and an interactive HTML App Studio — with zero external LLM calls.',
  },
];

export function buildOfflineHtmlApp(prompt: string): { title: string; code: string; summary: string } {
  const lower = prompt.toLowerCase();

  if (lower.includes('calc')) {
    return {
      title: 'Spark Calculator',
      summary: "I built a clean, responsive **Spark Calculator** HTML app right now. Click **Preview App** below to use it live or download the standalone `.html` file.",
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
  button { height: 52px; border: 1px solid #24324a; border-radius: 12px; background: #1c263b; color: #e2e8f0; font-size: 18px; font-weight: 600; cursor: pointer; transition: transform .1s, background .15s; }
  button:hover { background: #26334f; }
  button:active { transform: scale(.96); }
  .op { background: #1e3a5f; color: #93c5fd; }
  .eq { background: #2563eb; color: #fff; border-color: #3b82f6; grid-column: span 2; }
  .eq:hover { background: #1d4ed8; }
  .clear { color: #fca5a5; }
</style>
</head>
<body>
  <div class="calc">
    <div class="brand">Spark Calculator · Offline HTML App</div>
    <div class="display" id="display">0</div>
    <div class="grid">
      <button class="clear" data-act="clear">C</button>
      <button data-act="back">⌫</button>
      <button class="op" data-val="%">%</button>
      <button class="op" data-val="/">÷</button>
      <button data-val="7">7</button>
      <button data-val="8">8</button>
      <button data-val="9">9</button>
      <button class="op" data-val="*">×</button>
      <button data-val="4">4</button>
      <button data-val="5">5</button>
      <button data-val="6">6</button>
      <button class="op" data-val="-">−</button>
      <button data-val="1">1</button>
      <button data-val="2">2</button>
      <button data-val="3">3</button>
      <button class="op" data-val="+">+</button>
      <button data-val="0">0</button>
      <button data-val=".">.</button>
      <button class="eq" data-act="eq">=</button>
    </div>
  </div>
  <script>
    const display = document.getElementById('display');
    let expr = '0';
    function render() { display.textContent = expr || '0'; }
    function safeCalc(s) {
      const clean = s.replace(/[^0-9+\\-*/.%() ]/g, '');
      const tokens = clean.match(/\\d*\\.?\\d+|[+\\-*/%]/g);
      if (!tokens || tokens.length === 0) return '0';
      let result = parseFloat(tokens[0]);
      for (let i = 1; i < tokens.length - 1; i += 2) {
        const op = tokens[i];
        const next = parseFloat(tokens[i + 1]);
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
        const val = btn.dataset.val;
        const act = btn.dataset.act;
        if (act === 'clear') expr = '0';
        else if (act === 'back') expr = expr.length > 1 ? expr.slice(0, -1) : '0';
        else if (act === 'eq') expr = safeCalc(expr);
        else if (val) expr = expr === '0' && /[0-9]/.test(val) ? val : (expr === 'Error' ? val : expr + val);
        render();
      });
    });
  </script>
</body>
</html>`,
    };
  }

  if (lower.includes('timer') || lower.includes('stopwatch') || lower.includes('clock')) {
    return {
      title: 'Focus Timer',
      summary: "I created a **Focus Timer** HTML app that works completely offline. Click **Preview App** to start timing.",
      code: `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Focus Timer</title>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0b0f17; color: #f8fafc; padding: 16px; }
  .card { width: 100%; max-width: 360px; background: #131b2b; border: 1px solid #24324a; border-radius: 20px; padding: 28px; text-align: center; }
  h1 { font-size: 16px; margin: 0 0 8px; color: #93c5fd; font-weight: 600; }
  .time { font-size: 56px; font-weight: 700; font-variant-numeric: tabular-nums; margin: 18px 0; letter-spacing: -.02em; }
  .presets, .actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  button { padding: 10px 16px; border-radius: 10px; border: 1px solid #24324a; background: #1c263b; color: #e2e8f0; cursor: pointer; font-weight: 600; font-size: 14px; }
  button:hover { background: #26334f; }
  .primary { background: #2563eb; border-color: #3b82f6; color: #fff; min-width: 110px; }
  .primary:hover { background: #1d4ed8; }
</style>
</head>
<body>
  <div class="card">
    <h1>Spark Focus Timer</h1>
    <div class="presets">
      <button data-min="5">5 min</button>
      <button data-min="15">15 min</button>
      <button data-min="25">25 min</button>
    </div>
    <div class="time" id="time">25:00</div>
    <div class="actions">
      <button class="primary" id="toggle">Start</button>
      <button id="reset">Reset</button>
    </div>
  </div>
  <script>
    let base = 25 * 60, left = base, timer = null;
    const el = document.getElementById('time'), toggle = document.getElementById('toggle');
    function fmt(s) { return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
    function draw() { el.textContent = fmt(left); }
    document.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => {
      clearInterval(timer); timer = null; toggle.textContent = 'Start';
      base = Number(b.dataset.min) * 60; left = base; draw();
    }));
    toggle.addEventListener('click', () => {
      if (timer) { clearInterval(timer); timer = null; toggle.textContent = 'Start'; return; }
      toggle.textContent = 'Pause';
      timer = setInterval(() => {
        if (left > 0) { left--; draw(); }
        else { clearInterval(timer); timer = null; toggle.textContent = 'Done'; }
      }, 1000);
    });
    document.getElementById('reset').addEventListener('click', () => {
      clearInterval(timer); timer = null; toggle.textContent = 'Start'; left = base; draw();
    });
  </script>
</body>
</html>`,
    };
  }

  return {
    title: 'Spark Quick Notes & Tasks',
    summary: "I generated a working **Quick Notes & Tasks** HTML app in offline mode. Click **Preview App** to try it live, or switch to **Online Mode** for custom AI-designed HTML apps.",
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
  input { flex: 1; padding: 12px 14px; border-radius: 10px; border: 1px solid #24324a; background: #131b2b; color: #fff; font-size: 14px; outline: none; }
  input:focus { border-color: #3b82f6; }
  button { padding: 10px 16px; border-radius: 10px; border: none; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; background: #131b2b; border: 1px solid #24324a; border-radius: 12px; }
  li.done span { text-decoration: line-through; color: #64748b; }
  .del { background: transparent; color: #94a3b8; padding: 4px 8px; font-size: 13px; }
  .del:hover { color: #f87171; }
  .empty { text-align: center; padding: 24px; color: #64748b; font-size: 14px; }
</style>
</head>
<body>
  <div class="app">
    <h1>Spark Tasks</h1>
    <p>Created by Mahigo Spark · Click any task to toggle done.</p>
    <form id="f">
      <input id="inp" placeholder="Add a task..." required />
      <button type="submit">Add</button>
    </form>
    <ul id="list"></ul>
    <div id="empty" class="empty">No tasks yet. Add your first one above.</div>
  </div>
  <script>
    let items = [{ id: 1, text: 'Try Mahigo Spark App Studio', done: false }];
    const list = document.getElementById('list');
    const empty = document.getElementById('empty');
    function render() {
      list.innerHTML = '';
      empty.style.display = items.length ? 'none' : 'block';
      items.forEach(item => {
        const li = document.createElement('li');
        if (item.done) li.className = 'done';
        const span = document.createElement('span');
        span.textContent = item.text;
        span.style.cursor = 'pointer';
        span.style.flex = '1';
        span.onclick = () => { item.done = !item.done; render(); };
        const del = document.createElement('button');
        del.className = 'del';
        del.textContent = 'Remove';
        del.onclick = () => { items = items.filter(i => i.id !== item.id); render(); };
        li.append(span, del);
        list.appendChild(li);
      });
    }
    document.getElementById('f').addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('inp');
      const text = inp.value.trim();
      if (!text) return;
      items.unshift({ id: Date.now(), text, done: false });
      inp.value = '';
      render();
    });
    render();
  </script>
</body>
</html>`,
  };
}
