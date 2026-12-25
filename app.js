(() => {
  'use strict';

  const STORAGE_KEY = 'thirteen_wishes_standalone_v1';
  const PREFS_KEY = 'thirteen_wishes_standalone_prefs_v1';

  const DAILY_QUOTES = [
    { text: 'In the deepest winter night, a single quiet intention becomes a lantern for the year ahead.', author: 'Solstice Reflection' },
    { text: 'Letting go is not losing; it is making room for what is meant to meet you halfway.', author: 'Winter Contemplation' },
    { text: 'What you release with gratitude returns to you transformed by patience and grace.', author: 'Quiet Wisdom' },
    { text: 'The seed does not rush beneath the snow; it trusts the unseen rhythm of its own becoming.', author: 'Solstice Reflection' },
    { text: 'Surrender the need to control every step, and your next true step will reveal itself.', author: 'Mindful Path' },
    { text: 'Smoke rises without effort. Let your worries ascend with the same quiet lightness.', author: 'Winter Contemplation' },
    { text: 'Halfway through the dark, notice how much stillness has begun to feel like strength.', author: 'Solstice Reflection' },
    { text: 'Clarity rarely arrives in noise; it gathers slowly in moments you choose to pause.', author: 'Quiet Wisdom' },
    { text: 'Trusting the journey means honoring both what you release and what you are called to build.', author: 'Mindful Path' },
    { text: 'Every ember carries warmth; every ending carries the quiet outline of a beginning.', author: 'Winter Contemplation' },
    { text: 'Peace is found when your hopes are held gently—with open hands rather than clenched fists.', author: 'Quiet Wisdom' },
    { text: 'One final surrender remains before destiny asks for your own steady hands.', author: 'Solstice Reflection' },
    { text: 'The twelfth flame has faded. What remains is yours—not by chance, but by your own devotion.', author: 'Day 13 — Destiny' },
  ];

  /* ---------------- Date & Crypto Helpers ---------------- */
  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getDefaultSolsticeDate() {
    const now = new Date();
    const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    return `${y}-12-21`;
  }

  function addDays(dateKey, delta) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return dt.toISOString().slice(0, 10);
  }

  function diffDays(fromKey, toKey) {
    const [fy, fm, fd] = fromKey.split('-').map(Number);
    const [ty, tm, td] = toKey.split('-').map(Number);
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  }

  function nextMidnightMs(targetKey) {
    if (targetKey) {
      const [y, m, d] = targetKey.split('-').map(Number);
      return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0).getTime();
  }

  function formatCountdown(targetMs) {
    const diff = Math.max(0, targetMs - Date.now());
    const sec = Math.floor(diff / 1000);
    const days = Math.floor(sec / 86400);
    const h = String(Math.floor((sec % 86400) / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return days > 0 ? `${days}d ${h}:${m}:${s}` : `${h}:${m}:${s}`;
  }

  function randomInt(max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function encodeWish(text) {
    return btoa(unescape(encodeURIComponent(text)));
  }

  function decodeWish(encoded) {
    return decodeURIComponent(escape(atob(encoded)));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------------- Storage ---------------- */
  function loadRitual() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveRitual(ritual) {
    if (!ritual) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(ritual));
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? JSON.parse(raw) : { reminderEnabled: false, reminderTime: '20:00' };
    } catch {
      return { reminderEnabled: false, reminderTime: '20:00' };
    }
  }

  function savePrefs(p) {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  }

  /* ---------------- Sky Canvas ---------------- */
  function initSky() {
    const canvas = document.getElementById('sky-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    const stars = Array.from({ length: Math.min(140, Math.floor((w * h) / 11000)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.85,
      r: 0.5 + Math.random() * 1.5,
      a: 0.25 + Math.random() * 0.65,
      p: Math.random() * Math.PI * 2,
      s: 0.008 + Math.random() * 0.018,
    }));

    const snow = Array.from({ length: Math.min(55, Math.floor(w / 26)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.1,
      vy: 0.22 + Math.random() * 0.45,
      vx: -0.15 + Math.random() * 0.3,
      a: 0.14 + Math.random() * 0.32,
    }));

    const motes = Array.from({ length: 26 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.1 + Math.random() * 2.2,
      vy: -0.15 - Math.random() * 0.28,
      d: Math.random() * Math.PI * 2,
      a: 0.2 + Math.random() * 0.5,
    }));

    let tick = 0;
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const tw = prefersReduced ? s.a : s.a * (0.65 + 0.35 * Math.sin(tick * s.s + s.p));
        ctx.fillStyle = `rgba(244,240,228,${tw.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const f of snow) {
        if (!prefersReduced) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * 0.01 + f.y * 0.01) * 0.15;
          if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
          if (f.x > w + 10) f.x = -10;
          if (f.x < -10) f.x = w + 10;
        }
        ctx.fillStyle = `rgba(220,232,255,${f.a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const m of motes) {
        if (!prefersReduced) {
          m.y += m.vy;
          m.x += Math.sin(tick * 0.015 + m.d) * 0.25;
          if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
        }
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.5);
        g.addColorStop(0, `rgba(249,217,134,${m.a.toFixed(3)})`);
        g.addColorStop(1, 'rgba(249,217,134,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!prefersReduced) {
        tick += 1;
        requestAnimationFrame(frame);
      }
    }
    frame();
  }

  /* ---------------- Ambient Audio ---------------- */
  function initAudio() {
    const btn = document.getElementById('ambient-btn');
    const icon = document.getElementById('ambient-icon');
    const label = document.getElementById('ambient-label');
    let audio = null;
    let url = null;
    let playing = false;

    function buildWav() {
      const sr = 22050;
      const dur = 6;
      const len = sr * dur;
      const buf = new ArrayBuffer(44 + len * 2);
      const v = new DataView(buf);
      const ws = (o, s) => { for (let i = 0; i < s.length; i += 1) v.setUint8(o + i, s.charCodeAt(i)); };
      ws(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      ws(36, 'data'); v.setUint32(40, len * 2, true);
      const notes = [
        { f: 147.0, a: 0.28 }, { f: 220.5, a: 0.20 }, { f: 294.0, a: 0.16 },
        { f: 367.5, a: 0.12 }, { f: 588.0, a: 0.06 },
      ];
      for (let i = 0; i < len; i += 1) {
        const t = i / sr;
        const swell = 0.72 + 0.28 * Math.sin((2 * Math.PI * t) / dur);
        let s = 0;
        for (const n of notes) s += Math.sin(2 * Math.PI * n.f * t) * n.a;
        v.setInt16(44 + i * 2, Math.floor(Math.max(-0.95, Math.min(0.95, s * swell)) * 32767), true);
      }
      return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    }

    btn.addEventListener('click', async () => {
      if (playing && audio) {
        audio.pause();
        playing = false;
        icon.textContent = '🔇';
        label.textContent = 'Ambient Off';
        return;
      }
      if (!url) url = buildWav();
      if (!audio) {
        audio = new Audio(url);
        audio.loop = true;
        audio.volume = 0.65;
      }
      try {
        await audio.play();
        playing = true;
        icon.textContent = '🔊';
        label.textContent = 'Ambient On';
      } catch {
        playing = false;
      }
    });
  }

  /* ---------------- Crystal Bowl Renderer ---------------- */
  function generateChits() {
    return Array.from({ length: 13 }, (_, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      return {
        x: Math.max(-68, Math.min(68, (col - 1.5) * 30 + (Math.random() - 0.5) * 16)),
        y: Math.max(-24, Math.min(30, 26 - row * 12 + (Math.random() - 0.5) * 7)),
        r: (Math.random() - 0.5) * 56,
      };
    });
  }

  let chitLayout = generateChits();

  function renderBowlMarkup(count, allowMix) {
    const chitsHtml = chitLayout
      .slice(0, count)
      .map(
        (c) =>
          `<div class="chit" style="transform: translate(${c.x}px, ${c.y}px) rotate(${c.r}deg);"></div>`
      )
      .join('');

    return `
      <div class="bowl-wrap" id="bowl-wrap">
        <div class="bowl-caustic"></div>
        <svg class="bowl-svg" viewBox="0 0 300 220" aria-hidden="true">
          <defs>
            <radialGradient id="bInt" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stop-color="rgba(160,190,255,0.08)" />
              <stop offset="65%" stop-color="rgba(20,30,68,0.28)" />
              <stop offset="100%" stop-color="rgba(6,10,26,0.55)" />
            </radialGradient>
            <linearGradient id="bFront" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
              <stop offset="28%" stop-color="rgba(210,228,255,0.05)" />
              <stop offset="70%" stop-color="rgba(16,24,52,0.18)" />
              <stop offset="100%" stop-color="rgba(255,245,220,0.14)" />
            </linearGradient>
          </defs>
          <ellipse cx="150" cy="195" rx="68" ry="8" fill="rgba(0,0,0,0.55)" />
          <path d="M 24 44 C 24 142, 76 192, 150 192 C 224 192, 276 142, 276 44 Z" fill="url(#bInt)" />
          <path d="M 24 44 A 126 22 0 0 1 276 44" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2.2" />
        </svg>
        <div class="bowl-chits" id="bowl-chits">${chitsHtml}</div>
        <svg class="bowl-svg" viewBox="0 0 300 220" aria-hidden="true">
          <path d="M 24 44 C 24 142, 76 192, 150 192 C 224 192, 276 142, 276 44 A 126 22 0 0 1 24 44 Z" fill="url(#bFront)" stroke="rgba(235,242,255,0.32)" stroke-width="1.5" />
          <path d="M 76 168 C 102 184, 198 184, 224 168 C 198 190, 102 190, 76 168 Z" fill="rgba(255,255,255,0.14)" />
          <path d="M 38 62 C 42 118, 72 158, 102 174 C 84 156, 60 116, 54 62 Z" fill="rgba(255,255,255,0.22)" />
          <path d="M 262 64 C 258 112, 234 148, 210 168" fill="none" stroke="rgba(249,230,179,0.25)" stroke-width="3" stroke-linecap="round" />
          <path d="M 24 44 A 126 22 0 0 0 276 44" fill="none" stroke="rgba(255,252,244,0.55)" stroke-width="2.4" />
        </svg>
      </div>
      ${
        allowMix && count >= 2
          ? `<button type="button" id="mix-bowl-btn" class="pill-btn" style="margin-top:8px;">🔀 Mix Bowl</button>`
          : ''
      }
    `;
  }

  function wireMixButton(count) {
    const mixBtn = document.getElementById('mix-bowl-btn');
    if (!mixBtn) return;
    mixBtn.addEventListener('click', () => {
      const wrap = document.getElementById('bowl-wrap');
      const chitsEl = document.getElementById('bowl-chits');
      if (!wrap || !chitsEl) return;
      mixBtn.disabled = true;
      mixBtn.textContent = 'Mixing Chits...';
      wrap.classList.add('mixing');
      chitLayout = generateChits();
      const els = chitsEl.querySelectorAll('.chit');
      els.forEach((el, idx) => {
        const c = chitLayout[idx];
        el.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${c.r + 360}deg)`;
      });
      setTimeout(() => {
        wrap.classList.remove('mixing');
        mixBtn.disabled = false;
        mixBtn.textContent = '🔀 Mix Bowl';
      }, 1800);
    });
  }

  /* ---------------- Fire Canvas ---------------- */
  function startFireCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    const w = (canvas.width = 300);
    const h = (canvas.height = 260);
    const cx = w / 2;
    const baseY = h - 40;
    const particles = [];
    let running = true;

    function loop() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 4; i += 1) {
        particles.push({
          t: 'f', x: cx + (Math.random() - 0.5) * 44, y: baseY,
          vx: (Math.random() - 0.5) * 0.9, vy: -1.6 - Math.random() * 2.4,
          r: 8 + Math.random() * 14, l: 1, d: 0.022 + Math.random() * 0.02,
        });
      }
      if (Math.random() < 0.65) {
        particles.push({
          t: 'e', x: cx + (Math.random() - 0.5) * 56, y: baseY - 12,
          vx: (Math.random() - 0.5) * 1.4, vy: -1.8 - Math.random() * 2.2,
          r: 1.4 + Math.random() * 2.2, l: 1, d: 0.011 + Math.random() * 0.01,
        });
      }
      if (Math.random() < 0.4) {
        particles.push({
          t: 's', x: cx + (Math.random() - 0.5) * 28, y: baseY - 60,
          vx: (Math.random() - 0.5) * 0.5, vy: -0.9 - Math.random() * 0.8,
          r: 12 + Math.random() * 16, l: 1, d: 0.008 + Math.random() * 0.006,
        });
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx + Math.sin(p.y * 0.04) * 0.25;
        p.y += p.vy;
        p.l -= p.d;
        if (p.l <= 0) { particles.splice(i, 1); continue; }
        if (p.t === 's') {
          ctx.fillStyle = `rgba(180,190,215,${(p.l * 0.12).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.8 - p.l * 0.8), 0, Math.PI * 2); ctx.fill();
        } else if (p.t === 'e') {
          ctx.fillStyle = `rgba(255,200,90,${p.l.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(255,244,180,${(p.l * 0.9).toFixed(3)})`);
          g.addColorStop(0.45, `rgba(255,138,36,${(p.l * 0.72).toFixed(3)})`);
          g.addColorStop(1, 'rgba(200,40,10,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      requestAnimationFrame(loop);
    }
    loop();
    return () => { running = false; };
  }

  /* ---------------- App State & Views ---------------- */
  const appEl = document.getElementById('app');
  let countdownTimer = null;
  let draftWishes = [];
  let draftDateMode = 'solstice';
  let draftCustomDate = getDefaultSolsticeDate();
  let burnPhase = 'idle'; // idle | burning | released
  let unfoldedFinal = false;

  function clearCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function computeState(ritual) {
    if (!ritual) return null;
    const todayKey = getTodayKey();
    const burnedCount = ritual.burnHistory.length;
    const remainingCount = ritual.wishes.filter((w) => w.status === 'bowl').length;
    const hasStarted = todayKey >= ritual.startDate;
    const rawDay = hasStarted ? diffDays(ritual.startDate, todayKey) + 1 : 0;
    const currentDay = hasStarted ? Math.min(13, Math.max(1, rawDay)) : 0;
    const alreadyBurnedToday = ritual.burnHistory.some((b) => b.dateKey === todayKey);
    const canBurnToday = ritual.status === 'active' && hasStarted && !alreadyBurnedToday && burnedCount < 12 && remainingCount > 1;
    const isFinalUnlocked = burnedCount >= 12 && (rawDay >= 13 || !alreadyBurnedToday);
    let nextUnlockMs = null;
    if (ritual.status === 'active') {
      if (!hasStarted) nextUnlockMs = nextMidnightMs(ritual.startDate);
      else if (!isFinalUnlocked && (alreadyBurnedToday || burnedCount === 12)) nextUnlockMs = nextMidnightMs(null);
    }
    let finalWishText = null;
    if (isFinalUnlocked && ritual.finalWishId) {
      const fw = ritual.wishes.find((w) => w.id === ritual.finalWishId);
      if (fw) finalWishText = decodeWish(fw.encodedText);
    }
    const quoteIdx = Math.max(0, Math.min(12, (isFinalUnlocked ? 13 : Math.max(1, currentDay)) - 1));
    return {
      todayKey, burnedCount, remainingCount, hasStarted, currentDay,
      alreadyBurnedToday, canBurnToday, isFinalUnlocked, nextUnlockMs,
      finalWishText, quote: DAILY_QUOTES[quoteIdx],
    };
  }

  function renderLanding() {
    clearCountdown();
    const ritual = loadRitual();
    appEl.innerHTML = `
      <section class="hero">
        <div class="badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
          Winter Solstice Tradition
        </div>
        <h1>13 Wishes. <span class="gold-text">12 Surrenders.</span> 1 Destiny.</h1>
        <p class="hero-sub">
          &ldquo;Release your intentions to the universe and embrace the one that remains yours to fulfil.&rdquo;
        </p>
        <button type="button" id="begin-btn" class="gold-btn">
          ${ritual ? 'Continue Your Ritual' : 'Begin Your Ritual'}
        </button>

        <div class="glass-panel tradition-grid">
          <div class="tradition-card">
            <div class="tradition-icon">🪶</div>
            <h2>1. Write 13 Intentions</h2>
            <p>At the turning of the winter solstice, write thirteen heartfelt wishes on parchment, fold each one in quiet reflection, and seal them unseen inside a glass bowl.</p>
          </div>
          <div class="tradition-card">
            <div class="tradition-icon">🔥</div>
            <h2>2. Release Twelve Nights</h2>
            <p>Across twelve consecutive days, draw one folded paper at random without reading it and release it to the flame—practicing trust and non-attachment.</p>
          </div>
          <div class="tradition-card">
            <div class="tradition-icon">🧭</div>
            <h2>3. Claim Your Destiny</h2>
            <p>On the thirteenth day, unfold the final remaining wish. That intention belongs to you—your compass for purposeful action in the year ahead.</p>
          </div>
        </div>

        <p class="disclaimer">
          The 13 Wishes ritual is presented here as a symbolic, contemplative intention-setting practice for personal clarity and mindfulness, rather than a scientifically proven manifestation method. Your wishes remain strictly private in your browser.
        </p>
      </section>
    `;

    document.getElementById('begin-btn').addEventListener('click', () => {
      const r = loadRitual();
      if (!r) renderWrite();
      else {
        const s = computeState(r);
        if (s.isFinalUnlocked) renderFinal();
        else renderDashboard();
      }
    });
  }

  function renderWrite() {
    clearCountdown();
    const defaultSolstice = getDefaultSolsticeDate();
    const startDate = draftDateMode === 'solstice' ? defaultSolstice : draftCustomDate;
    const allDone = draftWishes.length === 13;

    appEl.innerHTML = `
      <section>
        <div class="section-head">
          <div class="eyebrow">Ceremony of Intention</div>
          <h1>Write Your 13 Wishes</h1>
          <p>Each wish folds into a parchment envelope and glides into the glass bowl. Mix them anytime, and once all 13 are sealed, their words stay hidden until Day 13.</p>
        </div>

        <div class="glass-panel date-bar">
          <div>
            <h2>Ritual Start Date</h2>
            <p>Begin on the traditional Winter Solstice or choose your own Day 1.</p>
          </div>
          <div class="date-controls">
            <button type="button" id="date-solstice" class="${draftDateMode === 'solstice' ? 'btn-amber' : 'btn-secondary'}">
              Dec 21 (${defaultSolstice})
            </button>
            <button type="button" id="date-custom" class="${draftDateMode === 'custom' ? 'btn-amber' : 'btn-secondary'}">
              Custom Date
            </button>
            ${draftDateMode === 'custom' ? `<input type="date" id="custom-date-input" value="${escapeHtml(draftCustomDate)}" />` : ''}
          </div>
        </div>

        <div class="write-grid">
          <div>
            ${
              !allDone
                ? `
              <form id="wish-form">
                <div class="parchment-meta">
                  <span style="color:#f9e6b3;font-weight:600;">Wish ${draftWishes.length + 1} of 13</span>
                  <span id="char-count">0 / 500</span>
                </div>
                <div class="envelope-stage" id="envelope-stage">
                  <div class="parchment" id="parchment-box">
                    <div style="font-size:11px;font-weight:600;letter-spacing:0.15em;text-transform:uppercase;color:rgba(120,75,20,0.65);margin-bottom:10px;">
                      🪶 Parchment Slip #${draftWishes.length + 1}
                    </div>
                    <textarea id="wish-input" rows="4" maxlength="500" placeholder="Write a heartfelt intention for the coming year..."></textarea>
                    <div style="border-top:1px solid rgba(120,75,20,0.16);padding-top:10px;margin-top:10px;font-size:11px;color:rgba(120,75,20,0.65);">
                      Once folded into an envelope, this wish drops into the bowl unseen.
                    </div>
                  </div>
                </div>
                <div id="write-err"></div>
                <button type="submit" id="fold-btn" class="gold-btn" style="width:100%;margin-top:16px;border-radius:14px;">
                  Fold &amp; Place in Bowl
                </button>
              </form>
            `
                : `
              <div class="glass-panel" style="padding:36px;text-align:center;">
                <div style="font-size:28px;margin-bottom:10px;">✓</div>
                <h2 style="font-family:var(--font-display);font-size:24px;color:var(--gold-100);margin:0 0 8px;">
                  All 13 Wishes Are Folded
                </h2>
                <p style="font-size:14px;color:#cbd5e1;line-height:1.6;">
                  Your thirteen folded envelopes rest inside the glass bowl. Shuffle and seal them to begin your 13-night ritual.
                </p>
                <button type="button" id="seal-btn" class="gold-btn" style="margin-top:18px;">
                  Shuffle &amp; Seal the Bowl
                </button>
              </div>
            `
            }
          </div>

          <div class="glass-panel bowl-card">
            ${renderBowlMarkup(draftWishes.length, true)}
            <div style="margin-top:14px;font-size:14px;font-weight:500;color:var(--gold-200);">
              🪶 ${draftWishes.length} / 13 Folded Slips in Bowl
            </div>
            <div class="dots">
              ${Array.from({ length: 13 }, (_, i) => `<span class="dot ${i < draftWishes.length ? 'lit' : ''}"></span>`).join('')}
            </div>
          </div>
        </div>
      </section>
    `;

    wireMixButton(draftWishes.length);

    document.getElementById('date-solstice').addEventListener('click', () => {
      draftDateMode = 'solstice';
      renderWrite();
    });
    document.getElementById('date-custom').addEventListener('click', () => {
      draftDateMode = 'custom';
      renderWrite();
    });
    const customInput = document.getElementById('custom-date-input');
    if (customInput) {
      customInput.addEventListener('change', (e) => {
        draftCustomDate = e.target.value || defaultSolstice;
      });
    }

    if (!allDone) {
      const form = document.getElementById('wish-form');
      const input = document.getElementById('wish-input');
      const countEl = document.getElementById('char-count');
      const foldBtn = document.getElementById('fold-btn');
      const stage = document.getElementById('envelope-stage');
      const errEl = document.getElementById('write-err');

      input.addEventListener('input', () => {
        countEl.textContent = `${input.value.length} / 500`;
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (text.length < 2) {
          errEl.innerHTML = `<div class="error-box">Write a meaningful intention (at least 2 characters).</div>`;
          return;
        }
        errEl.innerHTML = '';
        foldBtn.disabled = true;
        foldBtn.textContent = 'Folding Envelope...';

        // Stage 1: Envelope fold
        stage.innerHTML = `
          <div class="parchment folding-envelope" id="active-env">
            <div class="envelope-flap"></div>
            <div style="font-family:var(--font-display);font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:rgba(120,75,20,0.75);">
              Sealed Chit #${draftWishes.length + 1}
            </div>
          </div>
        `;

        setTimeout(() => {
          foldBtn.textContent = 'Placing in Bowl...';
          const env = document.getElementById('active-env');
          if (env) env.classList.add('envelope-flying');
          setTimeout(() => {
            draftWishes.push(text);
            renderWrite();
          }, 950);
        }, 1050);
      });
    } else {
      document.getElementById('seal-btn').addEventListener('click', () => {
        const shuffled = shuffle(draftWishes);
        const ritual = {
          startDate,
          status: 'active',
          wishes: shuffled.map((text, idx) => ({
            id: `w-${idx + 1}-${Date.now()}`,
            encodedText: encodeWish(text),
            status: 'bowl',
            burnedOnDay: null,
          })),
          burnHistory: [],
          finalWishId: null,
          actionPlan: { summary: '', steps: [] },
        };
        saveRitual(ritual);
        draftWishes = [];
        burnPhase = 'idle';
        renderDashboard();
      });
    }
  }

  function renderDashboard() {
    clearCountdown();
    const ritual = loadRitual();
    if (!ritual) return renderWrite();

    const s = computeState(ritual);
    const prefs = loadPrefs();
    const r = 54;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - Math.min(1, s.burnedCount / 13));

    const calendarHtml = Array.from({ length: 13 }, (_, idx) => {
      const day = idx + 1;
      const done = day <= 12 ? s.burnedCount >= day : ritual.status === 'completed' || s.isFinalUnlocked;
      const current = s.hasStarted && ((day <= 12 && day === s.burnedCount + 1 && s.canBurnToday) || (day === 13 && s.isFinalUnlocked));
      return `
        <div class="cal-day ${done ? 'done' : current ? 'current' : ''}">
          <div style="text-transform:uppercase;font-size:10px;letter-spacing:0.06em;">
            ${day === 13 ? 'Destiny' : `Day ${day}`}
          </div>
          <div style="margin-top:6px;font-size:15px;">
            ${day === 13 ? '🧭' : done ? '✓' : '🔥'}
          </div>
        </div>
      `;
    }).join('');

    let burnSectionHtml = '';
    if (s.isFinalUnlocked) {
      burnSectionHtml = `
        <div class="glass-panel burn-card" style="border-color:rgba(243,207,122,0.38);">
          <div style="font-size:32px;margin-bottom:10px;">🧭</div>
          <h2 style="font-family:var(--font-display);font-size:26px;color:var(--gold-100);margin:0 0 8px;">
            Day 13: Your Final Wish Awaits
          </h2>
          <p style="max-width:520px;margin:0 auto 22px;font-size:14px;color:#cbd5e1;">
            Twelve wishes have been released to the universe. Open your final remaining parchment and craft your action plan.
          </p>
          <button type="button" id="open-final-btn" class="gold-btn">Unfold Your Final Wish</button>
        </div>
      `;
    } else if (burnPhase === 'burning') {
      burnSectionHtml = `
        <div class="glass-panel burn-card">
          <div class="fire-stage">
            <canvas id="fire-canvas"></canvas>
            <div class="parchment burning-envelope">
              <div class="envelope-flap" style="height:36px;animation:none;"></div>
              <span style="font-size:9px;font-weight:600;letter-spacing:0.15em;text-transform:uppercase;color:rgba(120,75,20,0.7);padding-bottom:6px;">
                Sealed Wish
              </span>
              <div class="burning-edge"></div>
            </div>
          </div>
          <p style="font-family:var(--font-serif);font-style:italic;font-size:19px;color:var(--gold-200);margin-top:8px;">
            Releasing your intention into the night sky...
          </p>
        </div>
      `;
    } else if (burnPhase === 'released') {
      burnSectionHtml = `
        <div class="glass-panel burn-card">
          <div style="font-size:32px;margin-bottom:10px;">🔥</div>
          <h2 style="font-family:var(--font-display);font-size:24px;color:var(--gold-100);margin:0 0 10px;">
            Your wish has been released. Trust the journey.
          </h2>
          <p style="max-width:460px;margin:0 auto 18px;font-size:14px;color:#cbd5e1;">
            The wish was never read—honoring the quiet practice of surrender. Return tomorrow when the next night unlocks.
          </p>
          ${s.nextUnlockMs ? `<div class="badge" id="cd-badge">Next wish unlocks in ${formatCountdown(s.nextUnlockMs)}</div>` : ''}
          <div style="margin-top:18px;">
            <button type="button" id="back-bowl-btn" class="btn-secondary">Return to Bowl</button>
          </div>
        </div>
      `;
    } else {
      burnSectionHtml = `
        <div class="glass-panel burn-card">
          ${renderBowlMarkup(s.remainingCount, s.canBurnToday)}
          ${
            s.canBurnToday
              ? `
            <h2 style="font-family:var(--font-display);font-size:24px;color:var(--gold-100);margin:14px 0 8px;">
              Night ${s.burnedCount + 1} Surrender
            </h2>
            <p style="max-width:460px;margin:0 auto 20px;font-size:14px;color:#cbd5e1;">
              Draw one folded wish at random from the bowl and release it to the flame. Its contents will remain unseen.
            </p>
            <button type="button" id="burn-btn" class="gold-btn">🔥 Draw &amp; Burn One Wish</button>
          `
              : `
            <div style="margin-top:14px;">
              <div class="badge">
                🔒 ${!s.hasStarted ? `Ritual begins on ${ritual.startDate}` : 'Today’s wish has been released'}
              </div>
              <p style="max-width:440px;margin:12px auto 16px;font-size:14px;color:#cbd5e1;">
                ${!s.hasStarted ? 'Your 13 wishes are safely sealed in the bowl. Return on your start date for Night 1.' : 'Your wish has been released. Trust the journey.'}
              </p>
              ${s.nextUnlockMs ? `<div class="badge" id="cd-badge">Next wish in ${formatCountdown(s.nextUnlockMs)}</div>` : ''}
            </div>
          `
          }
        </div>
      `;
    }

    appEl.innerHTML = `
      <section>
        <div class="dash-top">
          <div class="glass-panel progress-card">
            <div class="ring-wrap">
              <svg width="140" height="140" viewBox="0 0 128 128" style="transform:rotate(-90deg);">
                <circle cx="64" cy="64" r="${r}" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="8" />
                <circle cx="64" cy="64" r="${r}" fill="none" stroke="#e5b755" stroke-width="8" stroke-linecap="round"
                  stroke-dasharray="${circ}" stroke-dashoffset="${offset}" />
              </svg>
              <div class="ring-center">
                <div class="big">${s.burnedCount}/13</div>
                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#94a3b8;">Released</div>
              </div>
            </div>
            <div class="stats-grid">
              <div class="stat-box">
                <div class="stat-label">Ritual Day</div>
                <div class="stat-val">${s.hasStarted ? `Day ${s.currentDay}` : 'Pending'}</div>
                <div style="font-size:11px;color:#94a3b8;">of 13 nights</div>
              </div>
              <div class="stat-box">
                <div class="stat-label">Wishes Remaining</div>
                <div class="stat-val">${s.remainingCount}</div>
                <div style="font-size:11px;color:#94a3b8;">${s.burnedCount} released</div>
              </div>
              <div class="countdown-bar">
                <span>${s.isFinalUnlocked ? 'Day 13 Destiny Unlocked' : s.canBurnToday ? 'Today’s wish is ready to release' : 'Next ritual countdown'}</span>
                <strong id="cd-main">${s.isFinalUnlocked ? 'Ready' : s.canBurnToday ? 'Available' : formatCountdown(s.nextUnlockMs)}</strong>
              </div>
            </div>
          </div>

          <div class="glass-panel quote-card">
            <div>
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:rgba(243,207,122,0.85);">
                Daily Contemplation
              </div>
              <blockquote>&ldquo;${s.quote.text}&rdquo;</blockquote>
            </div>
            <div style="border-top:1px solid rgba(30,41,59,0.85);padding-top:12px;display:flex;justify-content:space-between;font-size:12px;color:#94a3b8;">
              <span>— ${s.quote.author}</span>
              <span>Started ${ritual.startDate}</span>
            </div>
          </div>
        </div>

        ${burnSectionHtml}

        <div class="glass-panel calendar-card">
          <h2 style="font-family:var(--font-display);font-size:18px;color:var(--gold-100);margin:0 0 4px;">
            13-Night Ritual Calendar
          </h2>
          <p style="font-size:12px;color:#94a3b8;margin:0;">
            Twelve nights of surrender, culminating in Day 13—your own responsibility.
          </p>
          <div class="calendar-grid">${calendarHtml}</div>
        </div>

        <div class="glass-panel prefs-bar">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button type="button" id="rem-btn" class="btn-secondary">
              ${prefs.reminderEnabled ? '🔔 Daily Reminder On' : '🔕 Enable Daily Reminder'}
            </button>
            ${prefs.reminderEnabled ? `<input type="time" id="rem-time" class="time-input" value="${escapeHtml(prefs.reminderTime)}" />` : ''}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" id="reset-btn" class="btn-danger">↺ Reset Ritual</button>
          </div>
        </div>
      </section>
    `;

    wireMixButton(s.remainingCount);

    if (s.nextUnlockMs) {
      countdownTimer = setInterval(() => {
        const text = formatCountdown(s.nextUnlockMs);
        const m = document.getElementById('cd-main');
        const b = document.getElementById('cd-badge');
        if (m) m.textContent = text;
        if (b) b.textContent = `Next wish in ${text}`;
        if (Date.now() >= s.nextUnlockMs) renderDashboard();
      }, 1000);
    }

    const burnBtn = document.getElementById('burn-btn');
    if (burnBtn) {
      burnBtn.addEventListener('click', () => {
        burnPhase = 'burning';
        renderDashboard();
        const fireCanvas = document.getElementById('fire-canvas');
        const stopFire = fireCanvas ? startFireCanvas(fireCanvas) : () => {};

        setTimeout(() => {
          stopFire();
          const current = loadRitual();
          const bowlWishes = current.wishes.filter((w) => w.status === 'bowl');
          const pick = bowlWishes[randomInt(bowlWishes.length)];
          const dayNumber = current.burnHistory.length + 1;
          pick.status = 'burned';
          pick.burnedOnDay = dayNumber;
          current.burnHistory.push({ dayNumber, dateKey: getTodayKey() });
          if (current.burnHistory.length === 12) {
            const rem = current.wishes.find((w) => w.status === 'bowl');
            if (rem) current.finalWishId = rem.id;
          }
          saveRitual(current);
          burnPhase = 'released';
          renderDashboard();
        }, 3350);
      });
    }

    const backBowlBtn = document.getElementById('back-bowl-btn');
    if (backBowlBtn) {
      backBowlBtn.addEventListener('click', () => {
        burnPhase = 'idle';
        renderDashboard();
      });
    }

    const openFinalBtn = document.getElementById('open-final-btn');
    if (openFinalBtn) openFinalBtn.addEventListener('click', renderFinal);

    const remBtn = document.getElementById('rem-btn');
    remBtn.addEventListener('click', async () => {
      const next = !prefs.reminderEnabled;
      if (next && 'Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
      }
      savePrefs({ ...prefs, reminderEnabled: next });
      renderDashboard();
    });

    const remTime = document.getElementById('rem-time');
    if (remTime) {
      remTime.addEventListener('change', (e) => {
        savePrefs({ ...prefs, reminderTime: e.target.value });
      });
    }

    document.getElementById('reset-btn').addEventListener('click', () => {
      const dlg = document.getElementById('reset-dialog');
      dlg.showModal();
    });
  }

  function renderFinal() {
    clearCountdown();
    const ritual = loadRitual();
    if (!ritual) return renderWrite();
    const s = computeState(ritual);
    if (!s.isFinalUnlocked) return renderDashboard();

    const plan = ritual.actionPlan || { summary: '', steps: [] };

    appEl.innerHTML = `
      <section>
        <button type="button" id="back-dash-btn" class="btn-secondary" style="margin-bottom:18px;">
          ← Back to Dashboard
        </button>

        <div class="section-head">
          <div class="eyebrow">Day 13 — The Final Wish</div>
          <h1>Your Destiny to Fulfil</h1>
          <p style="font-family:var(--font-serif);font-style:italic;font-size:19px;color:var(--gold-100);">
            &ldquo;The universe has received your 12 wishes. This final wish belongs to you. It is your responsibility to turn it into reality.&rdquo;
          </p>
        </div>

        ${
          !unfoldedFinal
            ? `
          <button type="button" id="unfold-btn" class="parchment" style="display:block;width:100%;max-width:440px;margin:28px auto;text-align:center;cursor:pointer;border:0;">
            <div style="font-size:26px;margin-bottom:10px;">🪶</div>
            <div style="font-family:var(--font-display);font-size:20px;font-weight:600;">Tap to Unfold Your 13th Wish</div>
            <div style="font-size:12px;color:rgba(120,75,20,0.68);margin-top:6px;">The one intention that remained in the bowl</div>
          </button>
        `
            : `
          <div class="parchment final-parchment">
            <div style="font-size:11px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;color:rgba(120,75,20,0.65);margin-bottom:10px;">
              Your Final Wish
            </div>
            <p style="font-family:var(--font-serif);font-size:28px;font-weight:600;line-height:1.45;margin:0;">
              ${escapeHtml(s.finalWishText || '')}
            </p>
          </div>

          <div class="glass-panel plan-card">
            <h2 style="font-family:var(--font-display);font-size:20px;color:var(--gold-100);margin:0 0 6px;">
              Your Action Plan
            </h2>
            <p style="font-size:12px;color:#cbd5e1;margin:0 0 16px;">
              Turn this intention into grounded, steady steps over the coming year.
            </p>
            <textarea id="plan-summary" rows="3" placeholder="Why does this wish matter to you, and what mindset will guide you?">${escapeHtml(plan.summary)}</textarea>

            <form id="step-form" style="display:flex;gap:8px;margin-top:14px;">
              <input type="text" id="step-input" class="plan-input" placeholder="Add a concrete step..." />
              <button type="submit" class="btn-amber">+ Add</button>
            </form>

            <div id="steps-list" style="margin-top:12px;">
              ${plan.steps
                .map(
                  (st) => `
                <div class="step-item ${st.completed ? 'completed' : ''}">
                  <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1;">
                    <input type="checkbox" class="step-toggle" data-id="${escapeHtml(st.id)}" ${st.completed ? 'checked' : ''} />
                    <span class="txt">${escapeHtml(st.text)}</span>
                  </label>
                  <button type="button" class="btn-danger step-del" data-id="${escapeHtml(st.id)}" style="padding:4px 10px;">✕</button>
                </div>
              `
                )
                .join('')}
            </div>

            <div id="plan-saved" style="margin-top:10px;font-size:12px;color:#6ee7b7;"></div>
            <div style="display:flex;justify-content:flex-end;margin-top:16px;">
              <button type="button" id="save-plan-btn" class="gold-btn">Save Action Plan</button>
            </div>
          </div>
        `
        }
      </section>
    `;

    document.getElementById('back-dash-btn').addEventListener('click', renderDashboard);

    const unfoldBtn = document.getElementById('unfold-btn');
    if (unfoldBtn) {
      unfoldBtn.addEventListener('click', () => {
        unfoldedFinal = true;
        renderFinal();
      });
    }

    if (unfoldedFinal) {
      const summaryEl = document.getElementById('plan-summary');
      document.getElementById('step-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = document.getElementById('step-input').value.trim();
        if (!val) return;
        const cur = loadRitual();
        cur.actionPlan.summary = summaryEl.value;
        cur.actionPlan.steps.push({ id: `s-${Date.now()}`, text: val, completed: false });
        saveRitual(cur);
        renderFinal();
      });

      document.querySelectorAll('.step-toggle').forEach((cb) => {
        cb.addEventListener('change', (e) => {
          const id = e.target.dataset.id;
          const cur = loadRitual();
          cur.actionPlan.summary = summaryEl.value;
          cur.actionPlan.steps = cur.actionPlan.steps.map((st) =>
            st.id === id ? { ...st, completed: e.target.checked } : st
          );
          saveRitual(cur);
          renderFinal();
        });
      });

      document.querySelectorAll('.step-del').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          const id = e.target.dataset.id;
          const cur = loadRitual();
          cur.actionPlan.summary = summaryEl.value;
          cur.actionPlan.steps = cur.actionPlan.steps.filter((st) => st.id !== id);
          saveRitual(cur);
          renderFinal();
        });
      });

      document.getElementById('save-plan-btn').addEventListener('click', () => {
        const cur = loadRitual();
        cur.actionPlan.summary = summaryEl.value.trim();
        cur.status = 'completed';
        saveRitual(cur);
        document.getElementById('plan-saved').textContent = 'Your action plan has been saved privately.';
      });
    }
  }

  /* ---------------- Boot ---------------- */
  initSky();
  initAudio();

  document.getElementById('brand-btn').addEventListener('click', renderLanding);

  const resetDialog = document.getElementById('reset-dialog');
  resetDialog.addEventListener('close', () => {
    const val = resetDialog.returnValue;
    resetDialog.returnValue = '';
    if (val === 'confirm') {
      saveRitual(null);
      draftWishes = [];
      burnPhase = 'idle';
      unfoldedFinal = false;
      renderWrite();
    }
  });

  const existing = loadRitual();
  if (existing) {
    const s = computeState(existing);
    if (s.isFinalUnlocked) renderFinal();
    else renderDashboard();
  } else {
    renderLanding();
  }
})();
