/* Brim: the game screen, the end-of-day tab, dialogs, sound and the liquid. */
(function () {
  "use strict";
  const E = window.BrimEngine;
  const $ = (s) => document.querySelector(s);
  const DECKS = JSON.parse($("#decks").textContent).decks;
  const DECK = {};
  DECKS.forEach((d) => (DECK[d.id] = d));

  // ---------------------------------------------------------------- config
  const CONFIG = Object.assign({ epoch: [2026, 11, 6], plusUrl: "", plusText: "", shareUrl: "" }, window.BRIM_CONFIG || {});
  const EPOCH = new Date(CONFIG.epoch[0], CONFIG.epoch[1], CONFIG.epoch[2]);
  const HOST = location.hostname || "";
  const LOCAL = !HOST || location.protocol === "file:" || /claude|anthropic|localhost|127\.0\.0\.1/.test(HOST);
  // Anonymous, cookieless analytics on the website (PostHog loads only there). Never sends card choices
  // as personal data, never identifies anyone, and does nothing in builds without PostHog.
  function track(event, props) {
    try { if (window.posthog && typeof window.posthog.capture === "function") window.posthog.capture(event, props || {}); } catch (e) { /* analytics must never break the game */ }
  }
  const SHARE_URL = CONFIG.shareUrl || (LOCAL ? "" : (location.host + location.pathname).replace(/index\.html$/, "").replace(/\/$/, ""));
  const IN_FRAME = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const COARSE = matchMedia("(pointer: coarse)").matches;
  const motionOK = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const store = {
    get(k, d) { try { const v = localStorage.getItem("brim:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("brim:" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  const SET = Object.assign({ sound: true, buzz: true, eye: false }, store.get("set", {}));

  // ---------------------------------------------------------------- helpers
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pctTxt = (f) => (Math.floor(f * 1000 + 1e-6) / 10).toFixed(1) + "%";
  const val = (d, v) => E.fmt(d, v) + (d.fmt === "count" ? (v === 1 ? " gold" : " golds") : "");
  const words = ["zero", "one", "two", "three"];
  const listAnd = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
  const ICON_SERVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l-1.6 17.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8z"/><path d="M6.7 10h10.6"/></svg>';
  function say(t) { const l = $("#live"); l.textContent = ""; setTimeout(() => (l.textContent = t), 40); }

  function dayNum(now) {
    now = now || new Date();
    const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(1, Math.round((a - EPOCH) / 864e5) + 1);
  }
  const dateOf = (n) => new Date(EPOCH.getFullYear(), EPOCH.getMonth(), EPOCH.getDate() + n - 1);
  const longDate = (n) => dateOf(n).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  // ---------------------------------------------------------------- state
  let DAY = 1, PLAN = [], SIG = "", S = null, PR = null, HIST = store.get("hist", {}), busy = false;
  const deckOf = (g) => DECK[g.deck];
  const total = (g, st) => st.p.reduce((a, j) => a + deckOf(g).items[g.cards[j]][1], 0);
  const fillOf = (g, st) => (st.sp ? 0 : total(g, st) / g.target);
  const bestFound = (g, st) => !st.sp && st.p.length > 0 && total(g, st) >= g.bestSum * (1 - 1e-9);
  const G = () => (PR ? PR.glass : PLAN[S.cur]);
  const GS = () => (PR ? PR.st : S.gl[S.cur]);
  const fresh = () => ({ day: DAY, sig: SIG, cur: 0, gl: [0, 1, 2].map(() => ({ p: [], sv: false, sp: false, eye: false })) });
  const save = () => store.set("day:" + DAY, S);

  function loadDay(hot) {
    DAY = dayNum();
    PLAN = E.dayPlan(DECKS, DAY);
    SIG = PLAN.map((g) => g.deck + ":" + g.target).join("|");
    let s = hot && hot.S && hot.S.day === DAY ? hot.S : store.get("day:" + DAY, null);
    if (!s || s.sig !== SIG || !Array.isArray(s.gl) || s.gl.length !== 3) s = fresh();
    s.gl.forEach((st, i) => {
      st.p = (Array.isArray(st.p) ? st.p : []).filter((j, k, a) => j >= 0 && j < 12 && a.indexOf(j) === k);
      if (!st.sv && total(PLAN[i], st) > PLAN[i].target) { st.sv = true; st.sp = true; }
    });
    if (!(s.cur >= 0 && s.cur <= 2)) s.cur = 0;
    const first = s.gl.findIndex((g) => !g.sv);
    if (first >= 0 && s.cur > first) s.cur = first;
    S = s;
    const done = S.gl.every((g) => g.sv);
    if (done && !HIST[DAY]) record();
  }
  function dayScore() {
    const fills = [0, 1, 2].map((i) => fillOf(PLAN[i], S.gl[i]));
    return { fills, score: (fills[0] + fills[1] + fills[2]) / 3 * 100 };
  }
  function record() {
    const { fills, score } = dayScore();
    HIST[DAY] = { s: Math.round(score * 10) / 10, f: fills.map((f) => Math.round(f * 1000) / 1000), b: fills.filter((f) => f >= 0.995).length, m: [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length };
    store.set("hist", HIST);
  }
  function stats() {
    const days = Object.keys(HIST).map(Number).sort((a, b) => a - b);
    const played = days.length;
    const avg = played ? days.reduce((a, d) => a + HIST[d].s, 0) / played : 0;
    const brims = days.reduce((a, d) => a + (HIST[d].b || 0), 0);
    let streak = 0, d = HIST[DAY] ? DAY : DAY - 1;
    while (HIST[d]) { streak++; d--; }
    let best = 0, run = 0, prev = null;
    for (const x of days) { run = prev !== null && x === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; }
    return { played, avg, brims, streak, best, days };
  }
  const tier = (sc) => (sc >= 99 ? "Top shelf" : sc >= 95 ? "Steady hands" : sc >= 85 ? "Good pour" : sc >= 60 ? "A bit wobbly" : "Mop's in the corner");
  function verdictOf(g, st) {
    if (st.sp) return { text: "Spilled!", cls: "sp" };
    const f = total(g, st) / g.target;
    if (f >= 0.995) return { text: "To the brim!", cls: "brim" };
    return bestFound(g, st) ? { text: "Best possible!", cls: "brim" } : { text: E.verdict(f), cls: "ok" };
  }

  // ---------------------------------------------------------------- sound
  const Sound = (() => {
    let ac = null, out = null, nb = null;
    function A() {
      if (!SET.sound) return null;
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ac = new C(); } catch (e) { return null; }
        out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
      }
      if (ac.state === "suspended") ac.resume();
      return ac;
    }
    function env(g, t, a, peak, d) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    }
    function osc(type, f, t, a, peak, d, f2) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * 0.7);
      env(g, t, a, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05);
    }
    function noise(t, d, type, freq, q, peak, f2) {
      if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = nb; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
      env(g, t, 0.012, peak, d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.05);
    }
    return {
      // Glugs rise in pitch as the glass fills, like a real glass under a tap.
      glug(L0, L1) {
        const a = A(); if (!a) return;
        const t = a.currentTime + 0.1, n = 4, hi = Math.min(L1, 1.02);
        for (let i = 0; i < n; i++) {
          const L = Math.max(0, L0 + (hi - L0) * (i + 0.6) / n), f = 150 + 720 * Math.pow(L, 1.5);
          osc("sine", f * 0.78, t + i * 0.13, 0.006, 0.26, 0.11, f * 1.3);
        }
        noise(t, 0.6, "bandpass", 500 + 1000 * Math.min(1, L1), 0.9, 0.045);
      },
      splash() {
        const a = A(); if (!a) return;
        const t = a.currentTime;
        noise(t, 0.9, "lowpass", 2600, 0.6, 0.32, 260);
        noise(t + 0.05, 0.5, "bandpass", 1400, 1.2, 0.12, 500);
        [0, 0.09, 0.2].forEach((dt, i) => osc("sine", 520 - i * 90, t + dt, 0.004, 0.1, 0.12, 300 - i * 40));
      },
      clink() {
        const a = A(); if (!a) return;
        const t = a.currentTime;
        [[2637, 0.2, 0.9], [3951, 0.1, 0.7], [5588, 0.05, 0.45]].forEach(([f, p, d]) => osc("sine", f, t, 0.003, p, d));
        noise(t, 0.05, "highpass", 5200, 0.7, 0.09);
      },
      // Three glasses touching, a hair apart, then the chime.
      cheers() {
        const a = A(); if (!a) return;
        const t = a.currentTime;
        [[0, 1], [0.05, 1.19], [0.11, 0.89]].forEach(([dt, k]) => {
          [[2637, 0.17, 0.85], [3951, 0.08, 0.6], [5588, 0.04, 0.4]].forEach(([f, p, d]) => osc("sine", f * k, t + dt, 0.003, p, d));
          noise(t + dt, 0.05, "highpass", 5200, 0.7, 0.07);
        });
        [1047, 1319, 1568, 2093].forEach((f, i) => osc("triangle", f, t + 0.3 + i * 0.085, 0.005, 0.12, 0.55));
      },
      chime() {
        const a = A(); if (!a) return;
        const t = a.currentTime + 0.14;
        [1047, 1319, 1568, 2093].forEach((f, i) => osc("triangle", f, t + i * 0.085, 0.005, 0.14, 0.55));
      },
      tick() { const a = A(); if (!a) return; osc("sine", 880, a.currentTime, 0.003, 0.05, 0.05); },
    };
  })();
  const buzz = (p) => { if (SET.buzz && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* unsupported */ } } };

  // ---------------------------------------------------------------- glass geometry (SVG viewBox units, 240 x 322)
  const GEO = { cx: 120, top: 10, bot: 286, thw: 94, bhw: 66 };
  const hw = (y) => GEO.thw + (GEO.bhw - GEO.thw) * (y - GEO.top) / (GEO.bot - GEO.top);
  const yOf = (L) => GEO.bot - (GEO.bot - GEO.top) * L;

  function glassSVG(ticks) {
    let t = "";
    if (ticks) {
      for (let k = 1; k < 8; k++) {
        const y = yOf(k / 8), xr = GEO.cx + hw(y) - 9, major = k % 2 === 0, xl = xr - (major ? 18 : 9);
        t += `<path class="g-tick" d="M${xl.toFixed(1)} ${y.toFixed(1)}H${xr.toFixed(1)}"/>`;
        if (major) t += `<text class="g-lab" x="${(xl - 6).toFixed(1)}" y="${(y + 5.5).toFixed(1)}" text-anchor="end">${{ 2: "¼", 4: "½", 6: "¾" }[k]}</text>`;
      }
    }
    return `<path class="g-body" d="M20 10 L45 312 Q120 326 195 312 L220 10 Z"/>
      <path class="g-base" d="M46 290 Q120 304 194 290 L195 312 Q120 326 45 312 Z"/>
      <path class="g-thin" d="M26 12 L54 286 Q120 298 186 286 L214 12"/>
      <path class="g-hi" d="M38 42 L55 250"/><path class="g-hi s" d="M33 22 L34.5 31"/>${t}
      <path class="g-edge" d="M20 10 L45 312 Q120 326 195 312 L220 10"/>
      <ellipse class="g-edge" cx="120" cy="10" rx="100" ry="7"/>`;
  }
  // A small glass icon: used in the progress row, the tab and the mat.
  function miniInner(L, sp) {
    L = Math.max(0, Math.min(1, L));
    const yT = 22.6 - 19.4 * L, xl = (y) => 3.4 + (y - 3.2) / 19.4 * 1.9, xr = (y) => 16.6 - (y - 3.2) / 19.4 * 1.9;
    const f = L > 0.01 ? `<path class="mg-f" d="M${xl(yT).toFixed(2)} ${yT.toFixed(2)}L${xr(yT).toFixed(2)} ${yT.toFixed(2)}L14.7 22.6Q10 23.6 5.3 22.6Z"/>` : "";
    const over = sp ? '<path class="mg-f" d="M2.2 2.3Q10 -1.8 17.8 2.3Z"/><path class="mg-f" d="M17.9 3.2Q19.4 6.5 19.4 8.4A1.5 1.5 0 0 1 16.4 8.4Q16.4 6.5 17.9 3.2Z"/>' : "";
    return f + over + '<path class="mg-e" d="M2.4 2 L4.6 23.4 Q10 25.2 15.4 23.4 L17.6 2"/>';
  }
  const mini = (L, cls, sp) => `<svg class="mg ${cls}" viewBox="0 0 20 26" aria-hidden="true">${miniInner(L, sp)}</svg>`;

  // ---------------------------------------------------------------- the liquid
  const Liquid = (() => {
    const cv = $("#cv"), box = $("#gbox"), x = cv.getContext("2d");
    const MX = 80, MT = 96, MB = 24, VW = 240, VH = 322;
    let sc = 1, dpr = 1, C = {}, on = false, raf = 0, last = 0, clock = 0;
    let level = 0, vel = 0, goal = 0, from = 0, to = 0, tp0 = 0, tp1 = 0;
    let wave = 0.12, tilt = 0, tiltV = 0, stream = null, bubbles = [], drops = [];
    let spilled = false, spillT = -1, spillCb = null, sparkT = -1, blobs = [];

    function rgba(h, a) {
      h = (h || "#000").replace("#", "");
      if (h.length === 3) h = h.split("").map((c) => c + c).join("");
      const n = parseInt(h, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }
    function colors() {
      const cs = getComputedStyle(document.documentElement), g = (n) => cs.getPropertyValue(n).trim();
      C = { top: g("--liq-top"), liq: g("--liq"), deep: g("--liq-deep"), foam: g("--foam"), ink: g("--ink") };
    }
    function size() {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      sc = w / VW; dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = (VW + 2 * MX) * sc, ch = (VH + MT + MB) * sc;
      cv.style.left = -MX * sc + "px"; cv.style.top = -MT * sc + "px";
      cv.style.width = cw + "px"; cv.style.height = ch + "px";
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
      box.style.setProperty("--st", Math.max(15, Math.min(30, w * 0.112)).toFixed(1) + "px");
      draw(performance.now());
    }
    function bubble(n) {
      for (let i = 0; i < (n || 1); i++) {
        const y = GEO.bot - Math.random() * 8, w = hw(y) - 10;
        bubbles.push({ x: GEO.cx + (Math.random() * 2 - 1) * w, y, r: 0.9 + Math.random() * 2.2, v: 24 + Math.random() * 52, ph: Math.random() * 6 });
      }
    }
    const surf = (px, ys) => ys + Math.sin(px * 0.075 + clock * 6.2) * 2.6 * wave + Math.sin(px * 0.16 - clock * 9.1) * 1.1 * wave + tilt * (px - GEO.cx) * 0.06;

    function step(now) {
      const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
      last = now; clock += dt;
      if (tp1) {
        const k = Math.min(1, Math.max(0, (now - tp0) / (tp1 - tp0)));
        goal = from + (to - from) * (1 - (1 - k) * (1 - k));
        if (k >= 1) tp1 = 0;
      }
      vel += ((goal - level) * 95 - vel * 15) * dt;
      level += vel * dt;
      if (level < 0) { level = 0; vel = 0; }
      if (spilled && spillT === -1 && level >= 1) fireSpill(now);
      wave = 0.12 + (wave - 0.12) * Math.exp(-dt * 1.5);
      tiltV += (-tilt * 38 - tiltV * 2.4) * dt; tilt += tiltV * dt;
      if (level > 0.04 && Math.random() < dt * (2.5 + 16 * Math.max(0, wave - 0.12))) bubble(1);
      const ys = yOf(Math.min(level, 1));
      for (const b of bubbles) { b.y -= b.v * dt; b.x += Math.sin(clock * 3 + b.ph) * 0.25; }
      bubbles = bubbles.filter((b) => b.y > ys + 2.5);
      if (stream && now - stream.t0 > 140 && now - stream.t0 < stream.dur && Math.random() < 0.6) {
        drops.push({ x: stream.x + (Math.random() - 0.5) * 7, y: ys - 1, vx: (Math.random() - 0.5) * 95, vy: -80 - Math.random() * 120, r: 1.1 + Math.random() * 1.7, life: 0.7 });
      }
      for (const d of drops) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
      drops = drops.filter((d) => d.life > 0 && !(d.vy > 0 && d.y > ys + 1));
    }
    function fireSpill(now) {
      spillT = motionOK() ? now : -2;
      tiltV += 3; wave = Math.min(1.6, wave + 0.9);
      blobs = [0, 1, 2, 3, 4, 5].map(() => ({ a: Math.random() * Math.PI * 2, r: 4 + Math.random() * 7, k: 0.75 + Math.random() * 0.3 }));
      if (spillCb) { const f = spillCb; spillCb = null; f(); }
    }
    function cavity() {
      x.beginPath(); x.moveTo(26, 10);
      x.ellipse(120, 10, 94, 6.6, 0, Math.PI, Math.PI * 2, false);
      x.lineTo(186, 286); x.quadraticCurveTo(120, 298, 54, 286); x.closePath();
    }
    function drawBody(ys) {
      x.save(); cavity(); x.clip();
      x.beginPath(); x.moveTo(0, surf(0, ys));
      for (let px = 6; px <= 240; px += 6) x.lineTo(px, surf(px, ys));
      x.lineTo(240, 330); x.lineTo(0, 330); x.closePath();
      const gr = x.createLinearGradient(0, ys - 8, 0, 298);
      gr.addColorStop(0, C.liq); gr.addColorStop(1, C.deep);
      x.fillStyle = gr; x.fill();
      const sh = x.createLinearGradient(26, 0, 214, 0);
      sh.addColorStop(0, "rgba(0,0,0,.2)"); sh.addColorStop(0.2, "rgba(0,0,0,0)");
      sh.addColorStop(0.62, "rgba(255,255,255,.07)"); sh.addColorStop(1, "rgba(0,0,0,.18)");
      x.fillStyle = sh; x.fill();
      x.fillStyle = "rgba(255,255,255,.5)";
      for (const b of bubbles) { x.beginPath(); x.arc(b.x, b.y, b.r, 0, Math.PI * 2); x.fill(); }
      const rx = hw(ys), ry = rx * 0.07;
      x.beginPath();
      for (let i = 0; i <= 48; i++) {
        const t = (i / 48) * Math.PI * 2, px = 120 + rx * Math.cos(t), py = surf(px, ys) + ry * Math.sin(t);
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath(); x.fillStyle = C.top; x.fill();
      x.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = Math.PI + (i / 24) * Math.PI, px = 120 + rx * Math.cos(t), py = surf(px, ys) + ry * Math.sin(t);
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.strokeStyle = C.foam; x.lineWidth = 2.2; x.stroke();
      x.restore();
    }
    function progress(now, ms) { return spillT === -2 ? 1 : Math.min(1, (now - spillT) / ms); }
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    function drawPuddle(now) {
      const q = ease(progress(now, 1700)), rx = 78 + 96 * q, ry = 5 + 4 * q;
      x.fillStyle = C.liq;
      x.beginPath(); x.ellipse(120, 319, rx, ry, 0, 0, Math.PI * 2); x.fill();
      for (const b of blobs) {
        x.beginPath();
        x.ellipse(120 + Math.cos(b.a) * rx * b.k, 319 + Math.sin(b.a) * ry * b.k, b.r * (0.4 + 0.6 * q), b.r * 0.45 * (0.4 + 0.6 * q), 0, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = rgba(C.top, 0.6);
      x.beginPath(); x.ellipse(120 - rx * 0.22, 318, rx * 0.5, ry * 0.42, 0, 0, Math.PI * 2); x.fill();
    }
    function drawOverflow(now) {
      const p = ease(progress(now, 1150)), bob = Math.sin(clock * 5) * 0.8;
      x.fillStyle = C.top;
      x.beginPath();
      x.ellipse(120, 10, 101.5, 7 + 6 * Math.min(1, p * 3) + bob, 0, Math.PI, Math.PI * 2, false);
      x.ellipse(120, 10, 101.5, 7.5, 0, 0, Math.PI, false);
      x.closePath(); x.fill();
      x.strokeStyle = C.liq; x.lineCap = "round"; x.lineJoin = "round";
      const side = (x0, x1, k) => {
        const y = 12 + 296 * p * k, xx = x0 + (x1 - x0) * ((y - 12) / 300);
        x.lineWidth = 6.5; x.beginPath(); x.moveTo(x0, 12); x.lineTo(xx, y); x.stroke();
        x.fillStyle = C.liq; x.beginPath(); x.arc(xx, y + 2, 4.4, 0, Math.PI * 2); x.fill();
      };
      side(17.5, 42.5, 1); side(222.5, 197.5, 0.94);
      [[66, 0.72, 4.4], [122, 0.9, 5.2], [170, 0.58, 3.8]].forEach(([px, k, w]) => {
        const y = 17 + 270 * p * k;
        x.lineWidth = w; x.globalAlpha = 0.92; x.beginPath(); x.moveTo(px, 16); x.lineTo(px + Math.sin(y * 0.05) * 1.5, y); x.stroke();
        x.beginPath(); x.arc(px + Math.sin(y * 0.05) * 1.5, y + 1.5, w * 0.78, 0, Math.PI * 2); x.fill();
        x.globalAlpha = 1;
      });
    }
    function drawStream(now, ys) {
      const e = now - stream.t0, D = stream.dur;
      if (e > D + 240) { stream = null; return; }
      const top = -MT, hk = Math.min(1, e / 140), tk = Math.max(0, (e - D) / 240);
      const y0 = top + (ys - top) * tk * tk, y1 = top + (ys + 3 - top) * hk;
      if (y1 - y0 < 1) return;
      const N = 24, L = [], R = [];
      for (let i = 0; i <= N; i++) {
        const yy = y0 + ((y1 - y0) * i) / N, k = (yy - top) / (ys - top);
        const w = 4.8 - 1.8 * k + Math.sin(yy * 0.21 - now * 0.03) * 0.6;
        const cx = stream.x + Math.sin(yy * 0.045 + now * 0.011) * 1.4;
        L.push([cx - w, yy]); R.push([cx + w, yy]);
      }
      x.beginPath();
      L.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      for (let i = R.length - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]);
      x.closePath();
      const g = x.createLinearGradient(0, top, 0, top + 80);
      g.addColorStop(0, rgba(C.liq, 0)); g.addColorStop(1, rgba(C.liq, 1));
      x.fillStyle = g; x.fill();
      x.beginPath();
      L.forEach((p, i) => (i ? x.lineTo(p[0] + 2.3, p[1]) : x.moveTo(p[0] + 2.3, p[1])));
      const g2 = x.createLinearGradient(0, top, 0, top + 80);
      g2.addColorStop(0, rgba(C.top, 0)); g2.addColorStop(1, rgba(C.top, 0.75));
      x.strokeStyle = g2; x.lineWidth = 1.5; x.stroke();
    }
    function star(px, py, r) {
      x.beginPath(); x.moveTo(px, py - r);
      x.quadraticCurveTo(px, py, px + r, py); x.quadraticCurveTo(px, py, px, py + r);
      x.quadraticCurveTo(px, py, px - r, py); x.quadraticCurveTo(px, py, px, py - r);
      x.fill();
    }
    function drawSparkle(now) {
      const e = (now - sparkT) / 1900;
      if (e > 1) { sparkT = -1; return; }
      x.fillStyle = C.ink;
      [[30, -14, 1, 0], [206, -22, 0.85, 0.12], [118, -44, 1.2, 0.05], [70, -34, 0.6, 0.22], [170, -6, 0.7, 0.3], [232, 30, 0.55, 0.18]].forEach(([px, py, s, d]) => {
        const k = Math.min(1, Math.max(0, (e - d) * 1.7));
        if (k <= 0 || k >= 1) return;
        star(px, py - k * 10, 17 * s * Math.sin(k * Math.PI));
      });
    }
    function draw(now) {
      if (!cv.width) return;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      const k = dpr * sc;
      x.setTransform(k, 0, 0, k, MX * k, MT * k);
      const over = spilled && spillT !== -1;
      if (over) drawPuddle(now);
      const Lv = spilled ? Math.min(level, 1) : Math.min(level, 0.997);
      if (Lv > 0.003) drawBody(yOf(Lv));
      if (over) drawOverflow(now);
      x.fillStyle = C.liq;
      for (const d of drops) { x.beginPath(); x.arc(d.x, d.y, d.r, 0, Math.PI * 2); x.fill(); }
      if (stream) drawStream(now, yOf(Lv));
      if (sparkT >= 0) drawSparkle(now);
    }
    function loop(now) {
      raf = 0;
      if (!on) return;
      step(now); draw(now);
      raf = requestAnimationFrame(loop);
    }
    return {
      init() {
        colors(); size();
        if (window.ResizeObserver) new ResizeObserver(() => { size(); fitTot(); }).observe(box);
        else addEventListener("resize", () => { size(); fitTot(); fitNames(); });
        const mq = matchMedia("(prefers-color-scheme: dark)");
        const re = () => { colors(); draw(performance.now()); };
        if (mq.addEventListener) mq.addEventListener("change", re); else if (mq.addListener) mq.addListener(re);
        new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        document.addEventListener("visibilitychange", () => { if (document.hidden) this.stop(); else if (!$("#game").hidden) this.start(); });
      },
      start() { if (on) return; on = true; last = performance.now(); size(); if (!raf) raf = requestAnimationFrame(loop); },
      stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      set(L, sp) {
        level = goal = from = to = sp ? 1.05 : L; vel = 0; tp1 = 0;
        stream = null; drops = []; bubbles = []; spillCb = null; sparkT = -1; wave = 0.12; tilt = tiltV = 0;
        spilled = !!sp; spillT = sp ? -2 : -1;
        if (sp) blobs = [0, 1, 2, 3, 4].map((i) => ({ a: i * 1.3 + 0.4, r: 4 + (i % 3) * 2.5, k: 0.8 + (i % 2) * 0.15 }));
        if (L > 0.05 && !sp) bubble(6);
        draw(performance.now());
      },
      pour(L0, L1, spill, cb) {
        const now = performance.now();
        from = goal; to = spill ? 1.05 : L1;
        tp0 = now + 130; tp1 = tp0 + 560 + 280 * Math.min(1, Math.abs(to - L0) * 1.6);
        stream = motionOK() ? { t0: now, dur: tp1 - now - 30, x: 104 + Math.random() * 26 } : null;
        wave = Math.min(1.4, wave + 0.75);
        tiltV += (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random());
        bubble(14);
        spilled = !!spill; spillCb = spill ? cb : null;
        if (!motionOK()) { level = goal = to; vel = 0; tp1 = 0; }
        if (spill) setTimeout(() => { if (spillCb) { level = goal = 1.05; fireSpill(-2); spillT = -2; draw(performance.now()); } }, tp1 - now + 900);
        if (!on) draw(now);
      },
      serve(brim) {
        tiltV += 2.4; wave = Math.min(1.3, wave + 0.55);
        if (brim && motionOK()) sparkT = performance.now();
      },
    };
  })();

  // ---------------------------------------------------------------- cheers
  // The best mix the cards allow gets a toast: a hand comes up and lifts your glass off the counter,
  // and two more glasses swing in from the sides to clink it. Tap or press a key to skip it.
  const Cheers = (() => {
    const R = (n) => Math.round(n * 10) / 10;
    // Where each glass's base ends up, in the scene's 360 x 520 units, when the three rims touch.
    const YOU = [180, 270], LEFT = [40.2, 252.7], RIGHT = [319.8, 252.7];
    const CLINK = 1110, CLOSE = 2750;
    let el = null, timers = [], onKey = null, onHide = null;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const make = (tag, attrs) => {
      const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    };
    // A full glass with its base centre at 0,0, 140 tall, held by a hand that reaches in from the right.
    function held(drink, surface, sleeve) {
      const lq = -131, w = R(36 + 14 * (-lq / 140) - 3);
      const bubbles = [[-20, -60, 2.6], [9, -96, 2], [23, -40, 3], [-6, -114, 1.8], [-27, -96, 1.5], [14, -70, 1.7]]
        .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${surface}" opacity=".8"/>`).join("");
      const fingers = [[-8, -47, 58, 12], [-18, -60, 70, 13], [-22, -73, 74, 13], [-14, -86, 66, 13]]
        .map(([x, y, fw, fh]) => `<rect class="ch-skin" x="${x}" y="${y}" width="${fw}" height="${fh}" rx="${fh / 2}"/>`).join("");
      return `<path class="ch-gb" d="M-50 -140 L-36 -4 Q0 5 36 -4 L50 -140 Z"/>` +
        `<path style="fill:${drink}" d="M${-w} ${lq} L${w} ${lq} L33 -9 Q0 -1 -33 -9 Z"/>` +
        `<ellipse cx="0" cy="${lq}" rx="${w}" ry="3.6" style="fill:${surface}"/>${bubbles}` +
        `<path class="ch-base" d="M-36.8 -17 Q0 -9 36.8 -17 L36 -4 Q0 5 -36 -4 Z"/><path class="ch-hi" d="M-39 -122 L-30 -34"/>` +
        `<path class="ch-e" d="M-50 -140 L-36 -4 Q0 5 36 -4 L50 -140"/><ellipse class="ch-e" cx="0" cy="-140" rx="50" ry="4.5"/>` +
        `<g class="ch-hand"><path class="ch-skin" d="M34 -44 L68 -44 L112 260 L74 260 Z"/>` +
        `<path class="ch-sl" style="fill:${sleeve}" d="M29 32 L85 22 L150 640 L80 640 Z"/>` +
        `<rect class="ch-skin" x="28" y="-96" width="44" height="74" rx="19"/>${fingers}</g>`;
    }
    function scene(f) {
      const ray = (i) => {
        const a0 = (i / 14) * 2 * Math.PI, a1 = a0 + 0.19, X = (a) => R(180 + 1500 * Math.cos(a)), Y = (a) => R(140 + 1500 * Math.sin(a));
        return `M180 140L${X(a0)} ${Y(a0)}L${X(a1)} ${Y(a1)}Z`;
      };
      const stars = [[52, 66, 16], [308, 50, 20], [24, 200, 11], [336, 206, 13], [98, 8, 10], [272, 112, 12]]
        .map(([x, y, r]) => `<g transform="translate(${x} ${y}) scale(${r})"><path class="ch-star" d="M0 -1Q0 0 1 0Q0 0 0 1Q0 0 -1 0Q0 0 0 -1Z"/></g>`).join("");
      const at = (p) => `transform-origin:${p[0]}px ${p[1]}px`;
      return `<svg viewBox="0 0 360 520" preserveAspectRatio="xMidYMax meet">
        <path class="ch-ray ch-rays" style="transform-origin:180px 140px" d="${Array.from({ length: 14 }, (_, i) => ray(i)).join("")}"/>
        <rect class="ch-bar" x="-2000" y="430" width="4360" height="2000"/><rect class="ch-bar-top" x="-2000" y="430" width="4360" height="7"/>
        <g class="ch-mv-a" style="${at(LEFT)}"><g transform="translate(${LEFT[0]} ${LEFT[1]}) rotate(18) scale(-1 1)">${held("#4BE3A3", "#C6F6DE", "#EE3524")}</g></g>
        <g class="ch-mv-b" style="${at(RIGHT)}"><g transform="translate(${RIGHT[0]} ${RIGHT[1]}) rotate(-18)">${held("#FF8A7D", "#FFD3CC", "#2F6FED")}</g></g>
        <g class="ch-mv-you" style="${at(YOU)}"><g transform="translate(${YOU[0]} ${YOU[1]})">${held("var(--liq)", "var(--liq-top)", "var(--counter-top)")}</g></g>
        <g class="ch-fx"></g>
        <text class="ch-sub" x="180" y="488" text-anchor="middle">${f >= 0.9995 ? "Exactly to the brim" : "The best these cards can do"}</text>
        <g transform="translate(180 62) rotate(-6)"><g class="ch-lab">
          <rect class="ch-lab-sh" x="-112" y="-31" width="224" height="70" rx="22"/>
          <rect class="ch-lab-bg" x="-112" y="-37" width="224" height="70" rx="22"/>
          <text x="0" y="13" text-anchor="middle">Cheers!</text></g></g>
        ${stars}
      </svg>`;
    }
    // The moment the rims touch: a jolt, a clink, spray from the glasses and lines where they meet.
    function clink() {
      const n = el;
      if (!n) return;
      Sound.cheers(); buzz([18, 50, 28]);
      [[".ch-mv-you", "translateY(-4px) rotate(1.5deg)"], [".ch-mv-a", "translate(-9px, 2px) rotate(-4deg)"], [".ch-mv-b", "translate(9px, 2px) rotate(4deg)"]]
        .forEach(([s, t]) => n.querySelector(s).animate([{ transform: "none" }, { transform: t, offset: 0.35 }, { transform: "none" }], { duration: 380, easing: "ease-out" }));
      const fx = n.querySelector(".ch-fx");
      for (const [cx, cy, a0, a1] of [[131, 135, -172, -78], [229, 135, -102, -8]]) {
        for (let i = 0; i < 4; i++) {
          const a = (a0 + (a1 - a0) * i / 3) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
          const line = make("path", { class: "ch-burst", d: `M${R(cx + c * 15)} ${R(cy + s * 15)}L${R(cx + c * 31)} ${R(cy + s * 31)}` });
          fx.appendChild(line);
          line.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translate(${R(c * 16)}px, ${R(s * 16)}px)` }], { duration: 440, easing: "ease-out", fill: "forwards" });
        }
      }
      [["#4BE3A3", 131, 135, -1], ["var(--liq)", 180, 131, 0], ["#FF8A7D", 229, 135, 1]].forEach(([fill, x0, y0, side]) => {
        for (let i = 0; i < 7; i++) {
          const drop = make("circle", { cx: x0, cy: y0, r: R(2.8 + Math.random() * 3.2) });
          drop.style.fill = fill;
          fx.appendChild(drop);
          const vx = (Math.random() - 0.5) * 150 + side * 50, vy = -(120 + Math.random() * 150), g = 440;
          drop.animate([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ offset: t, opacity: t < 0.7 ? 1 : (1 - t) / 0.3,
            transform: `translate(${R(vx * t)}px, ${R(vy * t + g * t * t / 2)}px)` })), { duration: 780, fill: "forwards" });
        }
      });
    }
    function play(f) {
      close(true);
      const n = document.createElement("div");
      n.className = "cheers";
      n.setAttribute("aria-hidden", "true");
      n.innerHTML = scene(f);
      document.body.appendChild(n);
      el = n;
      n.addEventListener("click", () => close());
      onKey = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); } close(); };
      onHide = () => { if (document.hidden) close(true); };
      document.addEventListener("keydown", onKey, true);
      document.addEventListener("visibilitychange", onHide);
      if (!motionOK() || !n.animate) {  // a still picture of the toast, with no movement
        Sound.cheers(); buzz([18, 50, 28]);
        later(() => close(), 2200);
        return;
      }
      const go = (s, frames, ms, o) => { const x = n.querySelector(s); if (x) x.animate(frames, Object.assign({ duration: ms, fill: "both" }, o)); };
      n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
      // Your hand comes up from below and takes hold of the glass on the counter...
      go(".ch-mv-you .ch-hand", [{ transform: "translateY(270px)", easing: "cubic-bezier(.2,.75,.3,1)" },
        { transform: "translateY(-5px)", offset: 0.82 }, { transform: "none" }], 520, { delay: 120 });
      // ...lifts it, and the other two swing in to meet it.
      go(".ch-mv-you", [{ transform: "translateY(160px)" }, { transform: "translateY(160px)", offset: 0.54 },
        { transform: "translateY(166px)", offset: 0.6, easing: "cubic-bezier(.25,.9,.35,1)" },
        { transform: "translateY(-8px) rotate(-2deg)", offset: 0.92 }, { transform: "none" }], CLINK);
      for (const [s, k] of [[".ch-mv-a", -1], [".ch-mv-b", 1]]) {
        go(s, [{ transform: `translate(${250 * k}px, 90px) rotate(${10 * k}deg)` },
          { transform: `translate(${250 * k}px, 90px) rotate(${10 * k}deg)`, offset: 0.36, easing: "cubic-bezier(.2,.8,.3,1)" },
          { transform: `translate(${26 * k}px, 4px) rotate(${6 * k}deg)`, offset: 0.8, easing: "cubic-bezier(.6,0,.9,.5)" },
          { transform: "none" }], CLINK);
      }
      // After the clink: light behind the glasses, the sign, the sparkles and a line on the counter.
      go(".ch-rays", [{ opacity: 0, transform: "rotate(-10deg)" }, { opacity: 1, transform: "rotate(0deg)", offset: 0.14 },
        { opacity: 1, transform: "rotate(16deg)" }], 1900, { delay: CLINK - 40, easing: "linear" });
      go(".ch-lab", [{ opacity: 0, transform: "scale(2)" }, { opacity: 1, transform: "none" }], 460, { delay: CLINK + 60, easing: "cubic-bezier(.2,1.6,.4,1)" });
      go(".ch-sub", [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 360, { delay: CLINK + 260, easing: "ease-out" });
      n.querySelectorAll(".ch-star").forEach((s, i) => s.animate([{ transform: "scale(0)" }, { transform: "scale(1)", offset: 0.4 }, { transform: "scale(0)" }],
        { duration: 900, delay: CLINK + 80 + i * 110, fill: "both", easing: "ease-out" }));
      later(clink, CLINK);
      later(() => close(), CLOSE);
    }
    function close(now) {
      if (!el) return;
      const n = el;
      el = null;
      timers.forEach(clearTimeout); timers = [];
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onHide);
      if (now || !n.animate) { n.remove(); return; }
      n.style.pointerEvents = "none";
      n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: motionOK() ? 260 : 120, easing: "ease-in", fill: "forwards" }).onfinish = () => n.remove();
    }
    return { play, close };
  })();

  // ---------------------------------------------------------------- game screen
  function fitTot() {
    const el = $("#tot");
    if (!el || !el.offsetParent) return;
    el.style.fontSize = "";
    const max = el.parentElement.clientWidth;
    let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
    while (el.scrollWidth > max + 1 && fs > 18 && n++ < 40) { fs -= 2; el.style.fontSize = fs + "px"; }
  }
  function renderProg() {
    const el = $("#prog");
    if (PR) {
      const g = PR.glass, st = PR.st;
      el.innerHTML = mini(st.sp ? 1 : total(g, st) / g.target, "cur" + (st.sp ? " sp" : ""), st.sp) + "<span>Practice glass, just for fun</span>";
      return;
    }
    el.innerHTML = [0, 1, 2].map((i) => {
      const g = PLAN[i], st = S.gl[i];
      return mini(st.sp ? 1 : total(g, st) / g.target, (st.sp ? "sp " : "") + (i === S.cur ? "cur" : st.sv ? "done" : "todo"), st.sp);
    }).join("") + `<span>Glass ${S.cur + 1} of 3</span>`;
  }
  function buildCards(deal) {
    const g = G(), d = deckOf(g), sh = $("#shelf");
    sh.innerHTML = "";
    g.cards.forEach((idx, j) => {
      const name = d.items[idx][0], b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.dataset.j = j;
      b.innerHTML = `<span class="nm">${esc(name)}</span><span class="vl"></span>`;
      if (deal && motionOK()) { b.classList.add("deal"); b.style.animationDelay = j * 30 + "ms"; }
      sh.appendChild(b);
    });
    updateCards();
    fitNames();
  }
  // Shrink a card's name until its longest word fits on one line and the whole name fits the card,
  // so "Thunderstruck" never breaks in the middle of the word.
  const SIZES = ["", "l", "xl", "xxl"], measure = document.createElement("canvas").getContext("2d");
  function fitNames() {
    for (const b of $("#shelf").children) {
      const nm = b.querySelector(".nm");
      if (!nm || b.classList.contains("in") || b.classList.contains("rev") || b.classList.contains("trap")) continue;
      const words = nm.textContent.split(/\s+/);
      for (let k = 0; k < SIZES.length; k++) {
        b.classList.remove("l", "xl", "xxl");
        if (SIZES[k]) b.classList.add(SIZES[k]);
        const cs = getComputedStyle(nm), bs = getComputedStyle(b);
        measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const room = b.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
        const widest = Math.max(...words.map((w) => measure.measureText(w).width));
        if (widest <= room + 0.5 && nm.scrollHeight <= nm.clientHeight + 1) break;
      }
    }
  }
  function updateCards() {
    const g = G(), st = GS(), d = deckOf(g), hide = st.eye && !st.sv, best = new Set(g.best);
    const culprit = st.sp ? st.p[st.p.length - 1] : -1;
    for (const b of $("#shelf").children) {
      const j = +b.dataset.j, it = d.items[g.cards[j]], isIn = st.p.includes(j), show = (isIn && !hide) || st.sv;
      b.classList.toggle("in", isIn && j !== culprit);
      b.classList.toggle("trap", j === culprit);
      b.classList.toggle("rev", !!st.sv && !isIn);
      b.classList.toggle("best", !!st.sv && best.has(j));
      const txt = show ? val(d, it[1]) : "";
      b.querySelector(".vl").textContent = txt;
      b.classList.toggle("v2", txt.length >= 11 && txt.length < 13);
      b.classList.toggle("v3", txt.length >= 13);
      b.disabled = !!st.sv || isIn || busy;
      b.title = it[0];
      b.setAttribute("aria-label", it[0] + (show ? ", " + val(d, it[1]) : "") + (isIn ? ", poured" : "") + (st.sv && best.has(j) ? ", part of the best mix" : ""));
    }
  }
  function renderRead() {
    const g = G(), st = GS(), d = deckOf(g), tot = total(g, st), L = tot / g.target, hide = st.eye && !st.sv;
    const over = !st.sv && tot > g.target;
    $("#tot").textContent = hide ? "?" : st.p.length ? E.fmt(d, tot) : "0";
    $("#tot").classList.toggle("sp", over || !!st.sp);
    $("#of").innerHTML = "of <b>" + esc(E.fmtTarget(d, g.target)) + "</b>";
    const pct = $("#pct");
    pct.classList.toggle("sp", !!st.sp || over);
    pct.textContent = st.sp ? "Spilled over the rim" : over ? "Over the rim!" : hide ? (st.p.length ? "Pouring by eye" : "Empty glass") : !st.p.length ? "Empty glass" : pctTxt(L) + " full";
    let msg;
    if (!st.sv) {
      if (over) msg = "That's more than the glass holds.";
      else if (!st.p.length) msg = "Tap a card to pour it in. Serve when you're happy.";
      else if (hide) msg = "The numbers stay hidden until you serve.";
      else msg = `Room for <b>${esc(E.fmt(d, g.target - tot))}</b> more.`;
    } else if (bestFound(g, st)) msg = "<b>That's the best possible mix.</b>";
    else msg = `Green dots mark the best mix: <b>${pctTxt(g.bestSum / g.target)}</b>.`;
    $("#last").innerHTML = msg;
    const act = $("#act");
    if (!st.sv) { act.innerHTML = ICON_SERVE + "<span>Serve</span>"; act.disabled = !st.p.length || busy; }
    else { act.disabled = busy; act.innerHTML = "<span>" + (PR ? "Pour another" : S.cur < 2 ? "Next glass" : "See your tab") + "</span>"; }
    $("#act2").hidden = !(PR && st.sv);
    $("#game").classList.toggle("served", !!st.sv);
    fitTot();
  }
  function showStamp(v, animate) {
    const el = $("#stamp");
    el.className = "stamp";
    if (!v) { el.textContent = ""; return; }
    el.textContent = v.text;
    el.classList.add(v.cls);
    if (!animate) el.classList.add("still");
    void el.offsetWidth;
    el.classList.add("on");
  }
  function jolt(cls) {
    const b = $("#gbox");
    if (!motionOK()) return;
    b.classList.remove("shake", "hop"); void b.offsetWidth; b.classList.add(cls);
    setTimeout(() => b.classList.remove(cls), 700);
  }
  function setupGlass(deal) {
    const g = G(), st = GS(), d = deckOf(g);
    if (!st.p.length && !st.sv) st.eye = !!SET.eye;
    $("#dayno").textContent = "No. " + DAY;
    $("#gsvg").innerHTML = glassSVG(!(st.eye && !st.sv));
    $("#ttl").textContent = E.title(d, g.target);
    $("#foot").innerHTML = `Numbers: <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.source)}</a>.`;
    renderProg(); buildCards(deal); renderRead();
    showStamp(st.sv ? verdictOf(g, st) : null, false);
    Liquid.set(st.sp ? 1 : total(g, st) / g.target, st.sp);
  }

  function pour(j) {
    const g = G(), st = GS();
    if (busy || st.sv || st.p.includes(j)) return;
    const d = deckOf(g), it = d.items[g.cards[j]];
    const before = total(g, st), after = before + it[1], L0 = before / g.target, L1 = after / g.target;
    const spill = after > g.target * (1 + 1e-12);
    if (!PR && S.gl.every((x) => !x.p.length)) {
      const days = Object.keys(HIST).filter((k) => +k !== DAY);
      track("day_started", { day: DAY, first_day: !days.length, played_yesterday: !!HIST[DAY - 1] });
    }
    st.p.push(j);
    if (!PR) save();
    if (spill) busy = true;
    Liquid.pour(L0, L1, spill, () => spilled());
    Sound.glug(L0, L1);
    buzz(12);
    const b = $(`#shelf [data-j="${j}"]`);
    if (b && motionOK() && b.animate) {
      b.disabled = true;
      b.animate([{ transform: "perspective(600px) rotateY(0)" }, { transform: "perspective(600px) rotateY(90deg)" }], { duration: 150, easing: "ease-in" }).onfinish = () => {
        updateCards();
        b.animate([{ transform: "perspective(600px) rotateY(-90deg)" }, { transform: "perspective(600px) rotateY(0)" }], { duration: 260, easing: "cubic-bezier(.2,1.5,.45,1)" });
      };
    } else updateCards();
    renderRead(); renderProg();
    say(st.eye ? `${it[0]} poured.` : `${it[0]}: ${val(d, it[1])}. ${spill ? "That's over the rim." : pctTxt(L1) + " full."}`);
  }
  function spilled() {
    const st = GS();
    st.sv = true; st.sp = true; busy = false;
    if (!PR) save();
    Sound.splash(); buzz([40, 30, 70]); jolt("shake");
    reveal(true);
  }
  function serve() {
    const g = G(), st = GS();
    if (busy || st.sv || !st.p.length) return;
    st.sv = true;
    if (!PR) save();
    const f = total(g, st) / g.target, best = bestFound(g, st);
    Sound.clink(); buzz(20);
    if (f >= 0.995 && !best) { setTimeout(() => Sound.chime(), 150); buzz([20, 60, 20]); }
    Liquid.serve(f >= 0.995);
    jolt("hop");
    reveal(true);
    if (best) Cheers.play(f);
  }
  function reveal(animate) {
    const g = G(), st = GS(), v = verdictOf(g, st);
    $("#gsvg").innerHTML = glassSVG(true);
    showStamp(v, animate);
    updateCards(); renderRead(); renderProg();
    // Every card you didn't pour turns over, one after another.
    if (animate && motionOK()) {
      let k = 0;
      for (const c of $("#shelf").children) {
        if (st.p.includes(+c.dataset.j) || !c.animate) continue;
        c.animate([{ transform: "perspective(600px) rotateY(90deg)" }, { transform: "perspective(600px) rotateY(0)" }],
          { duration: 360, delay: 260 + k++ * 55, easing: "cubic-bezier(.2,1.35,.45,1)", fill: "backwards" });
      }
    }
    if (animate) {
      const f = st.sp ? 0 : total(g, st) / g.target;
      track("glass_served", { mode: PR ? "practice" : "daily", day: PR ? null : DAY, glass: PR ? null : S.cur + 1, deck: g.deck,
        fill: Math.round(f * 1000) / 1000, best_possible: Math.round(g.bestSum / g.target * 1000) / 1000, spilled: !!st.sp,
        brim: f >= 0.995, best_found: bestFound(g, st), cards_poured: st.p.length, pour_by_eye: !!st.eye });
    }
    if (!PR && S.gl.every((x) => x.sv)) {
      const before = Object.keys(HIST).filter((k) => +k !== DAY);
      record();
      if (animate) {
        const { fills, score } = dayScore(), s = stats();
        track("day_finished", { day: DAY, score: Math.round(score * 10) / 10, brims: fills.filter((x) => x >= 0.995).length,
          spills: S.gl.filter((x) => x.sp).length, best_mixes: [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length,
          first_day: !before.length, played_yesterday: !!HIST[DAY - 1], streak: s.streak, days_played: s.played });
      }
    }
    say(`${v.text.replace("!", ".")} ${st.sp ? "This glass scores zero." : pctTxt(total(g, st) / g.target) + " full."} ${bestFound(g, st) ? "You found the best possible mix." : "The best possible mix reached " + pctTxt(g.bestSum / g.target) + "."}`);
  }
  function slide(dir, done) {
    const b = $("#gbox");
    if (!motionOK() || !b.animate) { done(); return; }
    if (dir < 0) {
      b.animate([{ transform: "none" }, { transform: "translateX(-115vw) rotate(-7deg)" }], { duration: 400, easing: "cubic-bezier(.55,0,.8,.25)", fill: "forwards" }).onfinish = done;
    } else {
      const a = b.animate([{ transform: "translateX(95vw) rotate(5deg)" }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.16,1.12,.3,1)" });
      a.onfinish = () => { b.getAnimations().forEach((x) => x.cancel()); done(); };
    }
  }
  function next() {
    const st = GS();
    if (busy || !st.sv) return;
    if (PR) { newPractice(); return; }
    if (S.cur < 2) {
      busy = true; renderRead();
      slide(-1, () => {
        S.cur++; save();
        setupGlass(true);
        busy = true;
        slide(1, () => { busy = false; updateCards(); renderRead(); });
      });
    } else showTab(true);
  }
  function newPractice() {
    let glass = null;
    for (let i = 0; i < 6 && !glass; i++) {
      try { glass = E.makeGlass(DECKS[Math.floor(Math.random() * DECKS.length)], (Math.random() * 2147483000 + 1) >>> 0); } catch (e) { glass = null; }
    }
    if (!glass) return;
    track("practice_started", { deck: glass.deck });
    PR = { glass, st: { p: [], sv: false, sp: false, eye: !!SET.eye } };
    showGame(); setupGlass(true);
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- the tab
  function scallop(cx, cy, r, n, a) {
    let d = "";
    for (let i = 0; i <= n * 10; i++) {
      const t = (i / (n * 10)) * Math.PI * 2, rr = r + a * Math.cos(n * t);
      d += (i ? "L" : "M") + (cx + rr * Math.cos(t)).toFixed(1) + " " + (cy + rr * Math.sin(t)).toFixed(1);
    }
    return d + "Z";
  }
  function coasterSVG(score, fills) {
    const ring = `BRIM ✦ NO. ${DAY} ✦ ${longDate(DAY).toUpperCase()} ✦ `;
    const glasses = [0, 1, 2].map((i) => `<g transform="translate(${112 + i * 34} 186) scale(1.5)">${miniInner(S.gl[i].sp ? 1 : fills[i], S.gl[i].sp).replace(/class="mg-f"/g, `class="mg-f${S.gl[i].sp ? " c-sp" : ""}"`)}</g>`).join("");
    return `<svg viewBox="0 0 320 320" aria-hidden="true">
      <path class="c-mat" d="${scallop(160, 160, 151, 30, 4)}"/>
      <circle class="c-ring" cx="160" cy="160" r="121"/>
      <path id="cpath" d="M24 160 A136 136 0 1 1 296 160 A136 136 0 1 1 24 160" fill="none"/>
      <text class="c-arc"><textPath href="#cpath" textLength="846" lengthAdjust="spacing">${esc(ring + ring)}</textPath></text>
      <text class="c-logo" x="160" y="98" text-anchor="middle">Brim</text>
      <text class="c-score" x="160" y="166" text-anchor="middle">${score.toFixed(1)}%</text>
      <g class="mg">${glasses}</g>
      <text class="c-tier" x="160" y="252" text-anchor="middle">${esc(tier(score))}</text></svg>`;
  }
  // The shared result: one bar per glass showing how full it got, with no card names or numbers
  // that would spoil the day. Yellow fills, white is empty space, red is a spill;
  // ✨ marks a glass filled to the brim and 🎯 one where the best possible mix was found.
  function glassBar(i, f) {
    if (S.gl[i].sp) return "🟥".repeat(10) + " spilled";
    const full = f >= 0.995 ? 10 : Math.min(9, Math.floor(f * 10 + 1e-9));
    const marks = (f >= 0.995 ? " ✨" : "") + (bestFound(PLAN[i], S.gl[i]) ? " 🎯" : "");
    return "🟨".repeat(full) + "⬜".repeat(10 - full) + " " + pctTxt(f) + marks;
  }
  function shareText() {
    const { fills, score } = dayScore(), streak = stats().streak;
    return [`Brim No. ${DAY}: ${score.toFixed(1)}%`, ...[0, 1, 2].map((i) => glassBar(i, fills[i])),
      streak >= 2 ? `🔥 ${streak}-day streak` : "", SHARE_URL].filter(Boolean).join("\n");
  }
  function tickNext() {
    const now = new Date(), nx = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((nx - now) / 1000)), p = (n) => String(n).padStart(2, "0");
    const el = $("#nextBrim");
    if (el) el.innerHTML = `New glasses in <b>${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}</b>`;
  }
  function renderTab(drop) {
    const { fills, score } = dayScore();
    const brims = fills.filter((f) => f >= 0.995).length, spills = S.gl.filter((x) => x.sp).length;
    const bests = [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length;
    const co = $("#coaster");
    co.innerHTML = coasterSVG(score, fills);
    co.setAttribute("aria-label", `Brim number ${DAY}: ${score.toFixed(1)} percent. ${tier(score)}.`);
    co.classList.remove("drop");
    if (drop && motionOK()) { void co.offsetWidth; co.classList.add("drop"); }
    $("#tabT").textContent = tier(score) + ".";
    const bits = [];
    if (brims) bits.push(brims === 1 ? "one glass to the brim" : `${words[brims]} glasses to the brim`);
    if (bests) bits.push(bests === 1 ? "one perfect mix" : `${words[bests]} perfect mixes`);
    if (spills) bits.push(spills === 1 ? "one spill" : `${words[spills]} spills`);
    $("#tabP").textContent = `You averaged ${score.toFixed(1)}% across three glasses${bits.length ? ", with " + listAnd(bits) : ""}.`;
    $("#bCopyT").textContent = !IN_FRAME && COARSE && navigator.share ? "Share result" : "Copy result";
    $("#copied").textContent = "";
    tickNext();
    $("#rows").innerHTML = [0, 1, 2].map((i) => {
      const g = PLAN[i], st = S.gl[i], d = deckOf(g), f = fillOf(g, st), best = new Set(g.best);
      const culprit = st.sp ? st.p[st.p.length - 1] : -1;
      const items = st.p.map((j) => {
        const idx = g.cards[j], it = d.items[idx], fact = E.fact(d, idx);
        return `<li class="${j === culprit ? "sp" : best.has(j) ? "x" : ""}"><b>${esc(it[0])}</b><em>${esc(val(d, it[1]))}</em>${fact ? `<small>${esc(fact)}</small>` : ""}</li>`;
      }).join("");
      const names = g.best.map((j) => d.items[g.cards[j]][0]);
      const bm = bestFound(g, st) ? "<b>You poured the best possible mix.</b>" : `Best mix: <b>${esc(listAnd(names))}</b>, ${pctTxt(g.bestSum / g.target)}.`;
      return `<article class="row">${mini(st.sp ? 1 : f, st.sp ? "sp" : "done", st.sp)}<h3>${esc(E.title(d, g.target))}</h3><div class="sc${st.sp ? " sp" : ""}">${st.sp ? "0%" : pctTxt(f)}</div><div class="vd">${esc(verdictOf(g, st).text.replace("!", ""))}</div><ul>${items}</ul><p class="bm">${bm}</p></article>`;
    }).join("");
    const s = stats();
    $("#stat4").innerHTML = [[s.played, "Played"], [s.avg.toFixed(1), "Average"], [s.streak, "Streak"], [s.brims, "Brims"]].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join("");
    if (CONFIG.plusUrl) $("#plusP").innerHTML = esc(CONFIG.plusText || "Practice glasses are free. Brim+ adds the full archive and new decks.") + ` <a href="${esc(CONFIG.plusUrl)}">Brim+</a>`;
    const used = [...new Set(PLAN.map((g) => g.deck))].map((id) => DECK[id]);
    $("#srcs").innerHTML = "Numbers today: " + used.map((d) => `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.source)}</a>`).join("; ") + ".";
    prepShare();
  }
  function showGame() {
    $("#tab").hidden = true; $("#game").hidden = false;
    Liquid.start();
  }
  function showTab(drop) {
    PR = null; busy = false;
    $("#dayno").textContent = "No. " + DAY;
    $("#game").hidden = true; $("#tab").hidden = false;
    Liquid.stop();
    renderTab(drop);
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- sharing
  let SHARE = null;
  function paintGlass(x, cx, baseY, s, L, sp, P) {
    x.save(); x.translate(cx - 120 * s, baseY - 322 * s); x.scale(s, s);
    x.lineJoin = "round"; x.lineCap = "round";
    if (sp) {
      x.fillStyle = P.liq;
      x.beginPath(); x.ellipse(120, 319, 165, 9, 0, 0, Math.PI * 2); x.fill();
    }
    x.beginPath(); x.moveTo(20, 10); x.lineTo(45, 312); x.quadraticCurveTo(120, 326, 195, 312); x.lineTo(220, 10); x.closePath();
    x.fillStyle = "rgba(255,255,255,.3)"; x.fill();
    const ys = yOf(Math.min(1, L));
    if (L > 0.003) {
      x.save();
      x.beginPath(); x.moveTo(26, 10); x.ellipse(120, 10, 94, 6.6, 0, Math.PI, Math.PI * 2); x.lineTo(186, 286); x.quadraticCurveTo(120, 298, 54, 286); x.closePath(); x.clip();
      const g = x.createLinearGradient(0, ys, 0, 298); g.addColorStop(0, P.liq); g.addColorStop(1, P.deep);
      x.fillStyle = g; x.fillRect(0, ys, 240, 310);
      const rx = hw(ys); x.beginPath(); x.ellipse(120, ys, rx, rx * 0.07, 0, 0, Math.PI * 2); x.fillStyle = P.top; x.fill();
      x.restore();
    }
    if (sp) {
      x.fillStyle = P.top;
      x.beginPath(); x.ellipse(120, 10, 101.5, 13, 0, Math.PI, Math.PI * 2); x.ellipse(120, 10, 101.5, 7.5, 0, 0, Math.PI); x.closePath(); x.fill();
      x.strokeStyle = P.liq; x.fillStyle = P.liq; x.lineWidth = 7;
      [[17.5, 12, 42.5, 308], [222.5, 12, 198.5, 290]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.beginPath(); x.arc(c, d + 2, 4.8, 0, Math.PI * 2); x.fill(); });
      x.lineWidth = 5; [[70, 200], [126, 250]].forEach(([px, y]) => { x.beginPath(); x.moveTo(px, 16); x.lineTo(px, y); x.stroke(); x.beginPath(); x.arc(px, y + 2, 4, 0, Math.PI * 2); x.fill(); });
    }
    x.beginPath(); x.moveTo(46, 290); x.quadraticCurveTo(120, 304, 194, 290); x.lineTo(195, 312); x.quadraticCurveTo(120, 326, 45, 312); x.closePath();
    x.fillStyle = "rgba(255,255,255,.5)"; x.fill();
    x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 9; x.beginPath(); x.moveTo(38, 42); x.lineTo(55, 250); x.stroke();
    x.strokeStyle = P.edge; x.lineWidth = 5.5;
    x.beginPath(); x.moveTo(20, 10); x.lineTo(45, 312); x.quadraticCurveTo(120, 326, 195, 312); x.lineTo(220, 10); x.stroke();
    x.beginPath(); x.ellipse(120, 10, 100, 7, 0, 0, Math.PI * 2); x.stroke();
    x.restore();
  }
  async function drawShare() {
    try { await Promise.all(["400 80px Shrikhand", "800 80px Figtree", "600 30px Figtree"].map((f) => document.fonts.load(f))); } catch (e) { /* fall back */ }
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d"), { fills, score } = dayScore();
    const P = { liq: "#5B2EF0", deep: "#3410B8", top: "#A891FF", edge: "#21104A" };
    x.fillStyle = "#FFD43B"; x.fillRect(0, 0, W, H);
    x.textBaseline = "alphabetic";
    x.fillStyle = "#21104A"; x.textAlign = "left"; x.font = "400 100px Shrikhand";
    x.fillText("Brim", 76, 178);
    const lw = x.measureText("Brim").width;
    x.fillStyle = "#5A4A8F"; x.font = "800 46px Figtree"; x.fillText("No. " + DAY, 76 + lw + 26, 170);
    x.textAlign = "right"; x.font = "600 34px Figtree"; x.fillText(longDate(DAY), W - 76, 168);
    x.textAlign = "center"; x.fillStyle = "#21104A";
    x.font = "800 250px Figtree"; x.fillText(score.toFixed(1) + "%", W / 2, 520);
    x.font = "400 80px Shrikhand"; x.fillText(tier(score), W / 2, 640);
    const CT = 1030;
    x.fillStyle = "#3B2580"; x.fillRect(0, CT, W, 34);
    x.fillStyle = "#21104A"; x.fillRect(0, CT + 34, W, H - CT - 34);
    const xs = [212, 540, 868];
    for (let i = 0; i < 3; i++) {
      const sp = S.gl[i].sp;
      paintGlass(x, xs[i], CT + 24, 0.84, sp ? 1 : fills[i], sp, P);
      x.font = "800 62px Figtree"; x.fillStyle = sp ? "#FF8A7D" : "#FFF7D6";
      x.fillText(sp ? "Spilled" : pctTxt(fills[i]), xs[i], CT + 150);
      x.font = "600 32px Figtree"; x.fillStyle = "#BBB0E6";
      x.fillText(deckOf(PLAN[i]).name, xs[i], CT + 198);
    }
    x.font = "700 34px Figtree"; x.fillStyle = "#FFF7D6";
    x.fillText(SHARE_URL ? "Can you pour closer? " + SHARE_URL : "Can you pour closer?", W / 2, H - 52);
    return c;
  }
  function prepShare() {
    SHARE = null;
    const day = DAY;
    drawShare().then((c) => {
      const url = c.toDataURL("image/png");
      c.toBlob((blob) => { if (day === DAY) SHARE = { url, blob, file: blob ? new File([blob], `brim-${day}.png`, { type: "image/png" }) : null }; }, "image/png");
    }).catch(() => {});
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* fall through */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  async function onCopy() {
    const t = shareText();
    if (!IN_FRAME && COARSE && navigator.share) {
      try { await navigator.share({ text: t }); track("result_shared", { day: DAY, method: "share_sheet" }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const ok = await copyText(t);
    if (ok) track("result_shared", { day: DAY, method: "copy" });
    $("#copied").textContent = ok ? "Copied. Paste it into any chat." : "Couldn't copy here. Press and hold your score to copy it instead.";
    Sound.tick();
  }
  async function onImage() {
    if (!SHARE) { $("#copied").textContent = "Pouring your picture…"; setTimeout(() => { $("#copied").textContent = ""; if (SHARE) onImage(); }, 500); return; }
    if (!IN_FRAME && COARSE && SHARE.file && navigator.canShare && navigator.canShare({ files: [SHARE.file] })) {
      try { await navigator.share({ files: [SHARE.file], text: shareText() }); track("result_shared", { day: DAY, method: "picture_share_sheet" }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    $("#imgwrap").innerHTML = `<img alt="Your Brim number ${DAY} result as a picture" src="${SHARE.url}" width="1080" height="1350">`;
    $("#copiedImg").textContent = "";
    openDlg("dImg");
  }
  async function onCopyImg() {
    let ok = false;
    try {
      if (SHARE && SHARE.blob && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": SHARE.blob })]); ok = true;
      }
    } catch (e) { ok = false; }
    if (ok) track("result_shared", { day: DAY, method: "picture_copy" });
    $("#copiedImg").textContent = ok ? "Copied. Paste it into a chat or story." : "Copying pictures isn't allowed here. Press and hold the picture to save it.";
  }

  // ---------------------------------------------------------------- dialogs
  let lastFocus = null;
  const openD = () => [...document.querySelectorAll(".dlg")].find((d) => !d.hidden);
  function openDlg(id) {
    if (id === "dStats") renderStats();
    if (id === "dSet") syncToggles();
    lastFocus = document.activeElement;
    const d = $("#" + id);
    d.hidden = false;
    document.body.style.overflow = "hidden";
    const f = d.querySelector("[data-first]") || d.querySelector("button");
    if (f) f.focus({ preventScroll: true });
  }
  function closeDlg(d) {
    d.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function syncToggles() {
    $("#tSound").setAttribute("aria-checked", String(!!SET.sound));
    $("#tBuzz").setAttribute("aria-checked", String(!!SET.buzz));
    $("#tEye").setAttribute("aria-checked", String(!!SET.eye));
  }
  function matSVG(day, sc) {
    const col = sc >= 99 ? "var(--dot)" : sc >= 95 ? "var(--pour)" : sc >= 85 ? "var(--ink2)" : "var(--spill)";
    return `<svg viewBox="0 0 46 46" role="img" aria-label="Number ${day}: ${sc.toFixed(1)} percent"><path class="m-mat" d="${scallop(23, 23, 21, 14, 1.2)}"/><circle class="m-ring" cx="23" cy="23" r="15.5" style="stroke:${col}"/><text class="m-txt" x="23" y="27" text-anchor="middle">${day}</text></svg>`;
  }
  function renderStats() {
    const s = stats();
    $("#st4").innerHTML = [[s.played, "Played"], [s.played ? s.avg.toFixed(1) : "0", "Average"], [s.streak, "Streak"], [s.best, "Best streak"]].map(([b, t]) => `<div><b>${b}</b><span>${t}</span></div>`).join("");
    if (!s.played) { $("#statsBody").innerHTML = '<p class="empty">Finish today\'s three glasses to start your record. Come back each day to build a streak.</p>'; return; }
    const B = [["98% and up", 98, 1e9], ["95 to 98%", 95, 98], ["90 to 95%", 90, 95], ["80 to 90%", 80, 90], ["60 to 80%", 60, 80], ["Under 60%", -1, 60]];
    const counts = B.map((b) => s.days.filter((d) => HIST[d].s >= b[1] && HIST[d].s < b[2]).length);
    const mx = Math.max(1, ...counts), today = HIST[DAY];
    const dist = B.map((b, i) => `<div class="${counts[i] ? "has" : ""}${today && today.s >= b[1] && today.s < b[2] ? " me" : ""}"><span>${b[0]}</span><i style="width:${Math.max(4, (counts[i] / mx) * 100)}%"></i><em>${counts[i]}</em></div>`).join("");
    const mats = s.days.slice(-30).reverse().map((d) => matSVG(d, HIST[d].s)).join("");
    $("#statsBody").innerHTML = `<h3 class="sub2">Daily scores</h3><div class="dist">${dist}</div><h3 class="sub2">Your mats</h3><div class="mats">${mats}</div><p class="empty">${s.brims === 1 ? "One glass" : s.brims + " glasses"} poured to the brim so far.</p>`;
  }

  // ---------------------------------------------------------------- wiring
  function bind() {
    $("#shelf").addEventListener("click", (e) => { const b = e.target.closest(".card"); if (b && !b.disabled) pour(+b.dataset.j); });
    $("#act").addEventListener("click", () => { const st = GS(); if (st.sv) next(); else serve(); });
    $("#act2").addEventListener("click", () => showTab(false));
    $("#home").addEventListener("click", (e) => {
      e.preventDefault();
      if (S.gl.every((g) => g.sv)) showTab(false);
      else window.scrollTo({ top: 0, behavior: motionOK() ? "smooth" : "auto" });
    });
    $("#bHow").addEventListener("click", () => openDlg("dHow"));
    $("#bStats").addEventListener("click", () => openDlg("dStats"));
    $("#bSet").addEventListener("click", () => openDlg("dSet"));
    $("#bCopy").addEventListener("click", onCopy);
    $("#bImg").addEventListener("click", onImage);
    $("#bCopyImg").addEventListener("click", onCopyImg);
    $("#bPractice").addEventListener("click", newPractice);
    [["tSound", "sound"], ["tBuzz", "buzz"], ["tEye", "eye"]].forEach(([id, k]) => {
      $("#" + id).addEventListener("click", () => {
        SET[k] = !SET[k]; store.set("set", SET); syncToggles();
        if (k === "sound" && SET.sound) Sound.tick();
        if (k === "buzz" && SET.buzz) buzz(15);
      });
    });
    document.querySelectorAll(".dlg").forEach((d) => {
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) closeDlg(d); });
    });
    document.addEventListener("keydown", (e) => {
      const d = openD();
      if (!d) return;
      if (e.key === "Escape") { e.preventDefault(); closeDlg(d); return; }
      if (e.key === "Tab") {
        const f = [...d.querySelectorAll("button, a[href]")].filter((el) => !el.disabled && el.offsetParent !== null);
        if (!f.length) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    setInterval(() => {
      if (!$("#tab").hidden) tickNext();
      if (dayNum() !== DAY) {
        const st = S.gl[S.cur];
        if (!$("#tab").hidden || (!PR && !st.p.length && !S.gl.some((g) => g.sv))) { HIST = store.get("hist", HIST); loadDay(null); PR = null; showGame(); setupGlass(true); }
      }
    }, 1000);
  }

  function start(hot) {
    hot = hot || {};
    if (CONFIG.site && $("#setFoot")) $("#setFoot").hidden = false;
    loadDay(hot);
    Liquid.init();
    bind();
    PR = hot.PR && hot.PR.glass ? hot.PR : null;
    if (PR || !S.gl.every((g) => g.sv)) { showGame(); setupGlass(!hot.S); }
    else showTab(!hot.S);
    if (!store.get("seen", false) && !hot.S) { store.set("seen", true); openDlg("dHow"); }
    document.fonts?.ready?.then(fitNames);
  }
  window.claude?.hot?.snapshot?.(() => ({ S, PR }));
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
})();
