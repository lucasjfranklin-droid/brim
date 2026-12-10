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
  // A glass won in a trivia standoff counts as full; one lost in a standoff, or never poured, as empty.
  const fillOf = (g, st) => (st.sp || st.so === "lost" || st.skip ? 0 : st.so === "won" ? 1 : total(g, st) / g.target);
  // How full a glass looks: a spill overflows, a standoff win is full, a glass shot in a standoff is empty.
  const shownLevel = (g, st) => (st.sp || st.so === "won" ? 1 : st.so === "lost" || st.skip ? 0 : total(g, st) / g.target);
  const broken = (st) => !!st.sp || st.so === "lost";
  const bestFound = (g, st) => !st.sp && !st.so && st.p.length > 0 && total(g, st) >= g.bestSum * (1 - 1e-9);
  // Today's round ended in a lost standoff: every glass scores zero.
  const dead = () => !PR && !!S && S.dead != null;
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
    let left = -1;
    s.gl.forEach((st, i) => {
      st.p = (Array.isArray(st.p) ? st.p : []).filter((j, k, a) => j >= 0 && j < 12 && a.indexOf(j) === k);
      if (!st.sv && total(PLAN[i], st) > PLAN[i].target) { st.sv = true; st.sp = true; }
      // Left in the middle of a standoff: that counts as losing it.
      if (st.duel && !st.so) { st.so = "lost"; st.pick = -2; st.sv = true; s.dead = i; delete st.duel; left = i; }
    });
    if (s.dead != null) s.gl.forEach((x) => { if (!x.sv) { x.sv = true; x.skip = true; } });
    if (!(s.cur >= 0 && s.cur <= 2)) s.cur = 0;
    const first = s.gl.findIndex((g) => !g.sv);
    if (first >= 0 && s.cur > first) s.cur = first;
    S = s;
    if (left >= 0) {   // saved now, so the loss is reported once and never worked out again
      save();
      const g = PLAN[left];
      track("standoff_lost", { mode: "daily", day: DAY, glass: left + 1, deck: g.deck, fill: Math.round(Math.min(1, total(g, S.gl[left]) / g.target) * 1000) / 1000,
        seconds: null, timed_out: false, left_page: true });
      dayOver();
    }
    if (S.gl.every((g) => g.sv) && !HIST[DAY]) record();
  }
  function dayScore() {
    const fills = [0, 1, 2].map((i) => (dead() ? 0 : fillOf(PLAN[i], S.gl[i])));
    return { fills, score: (fills[0] + fills[1] + fills[2]) / 3 * 100 };
  }
  // A brim is a glass poured to 99.5% or more. A glass a standoff filled doesn't count.
  const brimsOf = (fills) => fills.filter((f, i) => f >= 0.995 && !S.gl[i].so).length;
  function record() {
    const { fills, score } = dayScore();
    HIST[DAY] = { s: Math.round(score * 10) / 10, f: fills.map((f) => Math.round(f * 1000) / 1000), b: brimsOf(fills), m: [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length,
      w: S.gl.filter((x) => x.so === "won").length, d: dead() ? 1 : 0 };
    store.set("hist", HIST);
  }
  // A lost standoff ends the daily round: record the zero and report it.
  function dayOver() {
    const before = Object.keys(HIST).filter((k) => +k !== DAY);
    record();
    const s = stats();
    track("day_finished", { day: DAY, score: 0, brims: 0, spills: S.gl.filter((x) => x.sp).length, best_mixes: 0, standoff_death: true,
      standoffs_won: S.gl.filter((x) => x.so === "won").length, first_day: !before.length, played_yesterday: !!HIST[DAY - 1], streak: s.streak, days_played: s.played });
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
  const tierOf = (sc) => (dead() ? "Goodnight, cowboy" : tier(sc));
  function verdictOf(g, st) {
    if (st.so === "won") return { text: "Standoff won!", cls: "brim" };
    if (st.so === "lost") return { text: "Shot!", cls: "sp" };
    if (st.skip) return { text: "Never poured", cls: "sp" };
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
    function osc(type, f, t, a, peak, d, f2, to) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * 0.7);
      env(g, t, a, peak, d); o.connect(g); g.connect(to || out); o.start(t); o.stop(t + a + d + 0.05);
    }
    function noise(t, d, type, freq, q, peak, f2, to) {
      if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = nb; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
      env(g, t, 0.012, peak, d); s.connect(f); f.connect(g); g.connect(to || out); s.start(t); s.stop(t + d + 0.05);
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
      // ---- the trivia standoff
      // A galloping western tune with a whistled melody (an original one), for the countdown.
      // Returns a handle that stops it.
      western(seconds) {
        const a = A(); if (!a) return { stop() {} };
        const mus = a.createGain(); mus.gain.value = 0.9; mus.connect(out);
        const t0 = a.currentTime + 0.05, beat = 0.6, end = t0 + seconds, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
        for (let t = t0, i = 0; t < end; t += beat, i++) {   // hooves: a bass note on the beat, clip-clop between
          osc("triangle", i % 2 ? 82.41 : 110, t, 0.005, 0.24, 0.32, 0, mus);
          osc("sine", i % 2 ? 164.8 : 220, t, 0.004, 0.06, 0.18, 0, mus);
          noise(t + beat * 0.5, 0.03, "bandpass", 1900, 6, 0.1, 0, mus);
          noise(t + beat * 0.75, 0.03, "bandpass", 1350, 6, 0.08, 0, mus);
        }
        const w = a.createOscillator(), wg = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
        w.type = "sine"; lfo.frequency.value = 5.6; lg.gain.value = 8;
        lfo.connect(lg); lg.connect(w.frequency); wg.gain.value = 0.0001; w.connect(wg); wg.connect(mus);
        const tune = [[69, 2], [76, 1], [74, 1], [72, 2], [69, 2], [67, 1], [69, 1], [72, 2], [74, 4], [76, 2], [79, 1], [76, 1], [74, 2], [72, 2], [71, 2], [69, 6]];
        let t = t0 + beat * 4;
        while (t < end - 1) {
          for (const [m, b] of tune) {
            if (t > end - 0.8) break;
            w.frequency.setTargetAtTime(hz(m), t, 0.03);
            wg.gain.setTargetAtTime(0.1, t, 0.02);
            wg.gain.setTargetAtTime(0.0001, t + b * beat * 0.85, 0.05);
            t += b * beat;
          }
          t += beat * 2;
        }
        w.start(t0); lfo.start(t0); w.stop(end + 0.4); lfo.stop(end + 0.4);
        for (let k = 5; k >= 1; k--) if (end - k > t0) osc("square", 2700, end - k, 0.002, 0.05, 0.03, 0, mus);   // a pocket watch, last five seconds
        return { stop() { try { mus.gain.cancelScheduledValues(a.currentTime); mus.gain.setTargetAtTime(0.0001, a.currentTime, 0.03); setTimeout(() => mus.disconnect(), 400); } catch (e) { /* already gone */ } } };
      },
      bang() {
        const a = A(); if (!a) return;
        const t = a.currentTime;
        noise(t, 0.05, "highpass", 2500, 0.7, 0.55);
        noise(t, 0.4, "lowpass", 2600, 0.8, 0.5, 180);
        osc("sine", 150, t, 0.004, 0.55, 0.32, 40);
        noise(t + 0.15, 0.32, "lowpass", 900, 0.7, 0.09, 200);   // and its echo down the street
        noise(t + 0.32, 0.32, "lowpass", 700, 0.7, 0.045, 160);
      },
      snap() { const a = A(); if (!a) return; const t = a.currentTime; noise(t, 0.04, "highpass", 3800, 1, 0.24); osc("triangle", 760, t, 0.002, 0.09, 0.13, 220); },
      plop() { const a = A(); if (!a) return; const t = a.currentTime; osc("sine", 540, t, 0.004, 0.24, 0.16, 140); noise(t + 0.02, 0.24, "bandpass", 1200, 1.2, 0.13, 500); },
      shatter() {
        const a = A(); if (!a) return;
        const t = a.currentTime;
        noise(t, 0.36, "highpass", 3000, 0.8, 0.32, 6500);
        for (let i = 0; i < 16; i++) osc("sine", 2200 + Math.random() * 4800, t + Math.random() * 0.26, 0.002, 0.05 + Math.random() * 0.05, 0.06 + Math.random() * 0.13);
      },
      thud() { const a = A(); if (!a) return; const t = a.currentTime; osc("sine", 95, t, 0.005, 0.55, 0.5, 36); noise(t, 0.07, "highpass", 2000, 0.8, 0.28); },
      // Three slow falling whistled notes, for "Goodnight, cowboy".
      farewell() {
        const a = A(); if (!a) return;
        const t = a.currentTime + 0.05;
        [[76, 0, 0.5], [72, 0.6, 0.5], [69, 1.2, 1.4]].forEach(([m, dt, d]) => osc("sine", 440 * Math.pow(2, (m - 69) / 12), t + dt, 0.05, 0.1, d));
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

  function glassSVG(ticks, shot) {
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
      ${shot ? `<g transform="translate(120 223) scale(1.6)">${Duel.shotGlass()}</g>` : ""}
      <path class="g-edge" d="M20 10 L45 312 Q120 326 195 312 L220 10"/>
      <ellipse class="g-edge" cx="120" cy="10" rx="100" ry="7"/>`;
  }
  // A small glass icon: used in the progress row, the tab and the mat.
  function miniInner(L, sp, shot) {
    L = Math.max(0, Math.min(1, L));
    const yT = 22.6 - 19.4 * L, xl = (y) => 3.4 + (y - 3.2) / 19.4 * 1.9, xr = (y) => 16.6 - (y - 3.2) / 19.4 * 1.9;
    const f = L > 0.01 ? `<path class="mg-f" d="M${xl(yT).toFixed(2)} ${yT.toFixed(2)}L${xr(yT).toFixed(2)} ${yT.toFixed(2)}L14.7 22.6Q10 23.6 5.3 22.6Z"/>` : "";
    const over = sp ? '<path class="mg-f" d="M2.2 2.3Q10 -1.8 17.8 2.3Z"/><path class="mg-f" d="M17.9 3.2Q19.4 6.5 19.4 8.4A1.5 1.5 0 0 1 16.4 8.4Q16.4 6.5 17.9 3.2Z"/>' : "";
    const crack = shot ? '<path class="mg-x" d="M4.6 5.5 L8.6 10 L6.8 12.4 L11.6 16.6 L9.8 18.8 L13.8 22.4"/>' : "";   // a glass shot in a standoff
    return f + over + '<path class="mg-e" d="M2.4 2 L4.6 23.4 Q10 25.2 15.4 23.4 L17.6 2"/>' + crack;
  }
  const mini = (L, cls, sp, shot) => `<svg class="mg ${cls}" viewBox="0 0 20 26" aria-hidden="true">${miniInner(L, sp, shot)}</svg>`;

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
    function held(drink, surface, sleeve, shot) {
      const lq = -131, w = R(36 + 14 * (-lq / 140) - 3);
      const bubbles = [[-20, -60, 2.6], [9, -96, 2], [23, -40, 3], [-6, -114, 1.8], [-27, -96, 1.5], [14, -70, 1.7]]
        .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${surface}" opacity=".8"/>`).join("");
      const fingers = [[-8, -47, 58, 12], [-18, -60, 70, 13], [-22, -73, 74, 13], [-14, -86, 66, 13]]
        .map(([x, y, fw, fh]) => `<rect class="ch-skin" x="${x}" y="${y}" width="${fw}" height="${fh}" rx="${fh / 2}"/>`).join("");
      return `<path class="ch-gb" d="M-50 -140 L-36 -4 Q0 5 36 -4 L50 -140 Z"/>` +
        `<path style="fill:${drink}" d="M${-w} ${lq} L${w} ${lq} L33 -9 Q0 -1 -33 -9 Z"/>` +
        `<ellipse cx="0" cy="${lq}" rx="${w}" ry="3.6" style="fill:${surface}"/>${bubbles}` +
        (shot ? `<g transform="translate(0 -50)">${Duel.shotGlass()}</g>` : "") +
        `<path class="ch-base" d="M-36.8 -17 Q0 -9 36.8 -17 L36 -4 Q0 5 -36 -4 Z"/><path class="ch-hi" d="M-39 -122 L-30 -34"/>` +
        `<path class="ch-e" d="M-50 -140 L-36 -4 Q0 5 36 -4 L50 -140"/><ellipse class="ch-e" cx="0" cy="-140" rx="50" ry="4.5"/>` +
        `<g class="ch-hand"><path class="ch-skin" d="M34 -44 L68 -44 L112 260 L74 260 Z"/>` +
        `<path class="ch-sl" style="fill:${sleeve}" d="M29 32 L85 22 L150 640 L80 640 Z"/>` +
        `<rect class="ch-skin" x="28" y="-96" width="44" height="74" rx="19"/>${fingers}</g>`;
    }
    function scene(f, opts) {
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
        <g class="ch-mv-you" style="${at(YOU)}"><g transform="translate(${YOU[0]} ${YOU[1]})">${held("var(--liq)", "var(--liq-top)", "var(--counter-top)", opts.shot)}</g></g>
        <g class="ch-fx"></g>
        <text class="ch-sub" x="180" y="488" text-anchor="middle">${esc(opts.line || (f >= 0.9995 ? "Exactly to the brim" : "The best these cards can do"))}</text>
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
    function play(f, opts) {
      close(true);
      const n = document.createElement("div");
      n.className = "cheers";
      n.setAttribute("aria-hidden", "true");
      n.innerHTML = scene(f, opts || {});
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

  // ---------------------------------------------------------------- the trivia standoff
  // Once a glass is 70% full you can call a standoff. A shot holding the rest of the glass hangs from a
  // beam over a western street, and one question with four answers stands between you and it.
  // Answer right within 23 seconds and your revolver cuts the rope: the shot drops into your glass and
  // fills it. Answer wrong, or run out of time, and you hit your own glass: that ends today's round,
  // and every glass scores zero. In a practice glass it only costs that glass.
  const Duel = (() => {
    const SECS = 23, R = (n) => Math.round(n * 10) / 10;
    // Points in the scene's 360 x 470 units: where the rope hangs from the beam, where the bullet cuts
    // it, the hanging shot's rim, the base of your glass and the revolver's grip.
    const BEAM = [120, 28], CUT = 96, SHOT = 170, GLASS = [120, 448], PIVOT = [300, 462], HIT = [120, 392];
    let el = null, q = null, deck = null, info = null, raf = 0, deadline = 0, started = 0, lastSec = 0;
    let music = null, over = true, timers = [], keys = null;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const make = (tag, attrs) => {
      const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    };
    const tween = (ms, fn) => {
      const s0 = performance.now();
      const step = (now) => { const t = Math.min(1, (now - s0) / ms); fn(t); if (t < 1 && el) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const levelOf = (g, st) => total(g, st) / g.target;
    const plusTxt = (L) => "+" + (Math.ceil((1 - L) * 1000 - 1e-6) / 10).toFixed(1) + "%";
    const keyOf = (g) => (PR ? `p-${g.deck}-${g.target}-${g.cards.join(".")}` : `${DAY}-${S.cur}-${g.deck}`);
    const question = (g) => E.standoffQuestion(deckOf(g), g.cards, keyOf(g));
    // The revolver's angle so its barrel (36 units off the grip) lines up on a point, and where its muzzle is.
    const aim = (T) => {
      const vx = T[0] - PIVOT[0], vy = T[1] - PIVOT[1], d = Math.hypot(vx, vy);
      return (Math.atan2(-vy, -vx) - Math.asin(36 / d)) * 180 / Math.PI;
    };
    const muzzle = (deg) => {
      const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return [PIVOT[0] - 116 * c + 36 * s, PIVOT[1] - 116 * s - 36 * c];
    };
    const AIM = aim([BEAM[0], CUT]);
    const gunAt = (deg, dx, dy) => `translate(${PIVOT[0] + (dx || 0)}px, ${PIVOT[1] + (dy || 0)}px) rotate(${R(deg)}deg)`;

    function can(g, st) {
      if (!g || !st || st.sv || st.so || st.eye) return false;
      const L = levelOf(g, st);
      return L >= 0.7 && L < 1 - 1e-9;
    }

    // ---- drawing
    // A shot glass with its rim centred on 0,0, 38 tall.
    const shotGlass = () => `<path class="w-sg" d="M-17 0 L-13 38 L13 38 L17 0 Z"/><path style="fill:var(--liq-deep)" d="M-14.6 6 L-12.2 34 L12.2 34 L14.6 6 Z"/>` +
      `<ellipse cx="0" cy="6" rx="14.6" ry="2" style="fill:var(--liq-top)"/><path class="w-sge" d="M-17 0 L-13 38 L13 38 L17 0"/><ellipse class="w-sge" cx="0" cy="0" rx="17" ry="2.6"/>`;
    // Your glass in the scene: base centre at 0,0, 130 tall, filled to L.
    const ghw = (y) => 33 + 13 * (-y / 130);
    function liquid(L) {
      const ys = -(6 + 118 * Math.max(0, Math.min(1, L))), w = R(ghw(ys) - 3);
      return { d: `M${-w} ${R(ys)} L${w} ${R(ys)} L30 -8 Q0 -1 -30 -8 Z`, ys: R(ys), w };
    }
    function setLevel(L) {
      if (!el) return;
      const l = liquid(L), p = el.querySelector(".w-liq"), e = el.querySelector(".w-surf");
      p.setAttribute("d", l.d); e.setAttribute("cy", l.ys); e.setAttribute("rx", l.w);
    }
    function scene(L, plus) {
      const l = liquid(L);
      const town = [
        // far left and far right, for wide screens
        '<path d="M-330 330 V284 H-318 V274 H-262 V284 H-250 V330 Z"/><path d="M-246 330 V292 L-214 270 L-182 292 V330 Z"/><path d="M-178 330 V268 H-112 V330 Z"/>',
        '<path d="M-108 330 V286 H-100 V278 H-58 V286 H-50 V330 Z"/><rect class="w-win" x="-96" y="296" width="12" height="14"/><rect class="w-win" x="-72" y="296" width="12" height="14"/>',
        '<path d="M380 330 V280 H392 V270 H452 V280 H464 V330 Z"/><path d="M468 330 V296 L500 274 L532 296 V330 Z"/><path d="M536 330 V262 H602 V330 Z"/><path d="M606 330 V288 H660 V330 Z"/>',
        // water tower
        '<path d="M-38 330 L-30 262 M-2 330 L-10 262 M-34 298 H-6" class="w-leg"/><path d="M-44 262 V236 Q-20 222 4 236 V262 Z"/><path d="M-46 238 L-20 220 L6 238 Z"/>',
        // general store
        '<path d="M14 330 V276 H24 V268 H78 V276 H88 V330 Z"/><rect class="w-win" x="24" y="292" width="15" height="17"/><rect class="w-win" x="63" y="292" width="15" height="17"/><rect class="w-win" x="44" y="300" width="14" height="30"/>',
        // the saloon
        '<path d="M92 330 V262 H104 V248 H178 V262 H190 V330 Z"/><rect class="w-sign" x="106" y="251" width="70" height="15" rx="2"/><text x="141" y="262" text-anchor="middle">SALOON</text>' +
          '<rect x="90" y="289" width="102" height="5"/><rect class="w-win" x="102" y="270" width="13" height="14"/><rect class="w-win" x="167" y="270" width="13" height="14"/>' +
          '<rect class="w-win" x="128" y="304" width="12" height="18"/><rect class="w-win" x="142" y="304" width="12" height="18"/>',
        // bank
        '<path d="M194 330 V270 Q221 254 248 270 V330 Z"/><rect class="w-win" x="202" y="286" width="11" height="20"/><rect class="w-win" x="229" y="286" width="11" height="20"/>',
        // a house
        '<path d="M252 330 V288 L280 266 L308 288 V330 Z"/><rect class="w-win" x="273" y="298" width="14" height="14"/>',
        // a saguaro
        '<path d="M330 330 V282 Q330 274 337 274 Q344 274 344 282 V330 Z"/><path d="M330 306 H322 Q316 306 316 298 V290 Q316 286 320 286 Q324 286 324 290 V298 H330 Z"/><path d="M344 300 H352 Q357 300 357 292 V284 Q357 280 353 280 Q349 280 349 284 V292 H344 Z"/>',
      ].join("");
      const fingers = [[-14, -6, 36, 12], [-15, 6, 36, 12], [-11, 18, 32, 11]].map(([x, y, w, h]) => `<rect class="ch-skin" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/>`).join("");
      return `<svg class="w-scene" viewBox="0 0 360 470" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<defs><linearGradient id="wsky" gradientUnits="userSpaceOnUse" x1="0" y1="-160" x2="0" y2="330"><stop offset="0" style="stop-color:var(--w-sky1)"/><stop offset="1" style="stop-color:var(--w-sky2)"/></linearGradient></defs>
<rect x="-2000" y="-2000" width="4360" height="2340" fill="url(#wsky)"/>
<g class="w-sun"><circle cx="262" cy="214" r="96" opacity=".16"/><circle cx="262" cy="214" r="64" opacity=".3"/><circle cx="262" cy="214" r="41"/></g>
<path class="w-mesa" d="M-2000 340 V292 H-150 L-128 270 H-40 L-24 292 H14 L30 268 H118 L134 292 H196 L214 254 H318 L336 292 H520 L540 274 H640 L656 292 H2360 V340 Z"/>
<g class="w-town">${town}</g>
<rect class="w-ground" x="-2000" y="328" width="4360" height="2000"/>
<path class="w-dust" d="M-60 350 H10 M150 362 H226 M262 348 H330 M40 396 H96 M214 410 H290 M-120 380 H-40 M380 372 H460 M480 404 H560"/>
<g class="w-tumble" style="transform:translate(-150px,316px)"><circle class="w-tw" r="13"/><path class="w-tw" d="M-11 -4 Q0 -15 11 -2 Q4 9 -7 8 Q-13 0 -4 -7 Q7 -9 9 4 M-6 10 Q-12 2 -9 -8"/></g>
<g style="transform:translate(${GLASS[0]}px,${GLASS[1]}px)">
  <path class="w-wood" d="M-46 0 Q-51 52 -46 104 H46 Q51 52 46 0 Z"/><path class="w-grain" d="M-22 10 V104 M0 10 V104 M22 10 V104"/>
  <path class="w-hoop" d="M-48 24 Q0 34 48 24 M-50 66 Q0 76 50 66"/><ellipse class="w-wood2" cx="0" cy="0" rx="46" ry="9"/></g>
<g class="w-puddle" style="transform:translate(${GLASS[0]}px,${GLASS[1]}px)" opacity="0"><ellipse cx="0" cy="0" rx="40" ry="6.5" style="fill:var(--liq)"/></g>
<g class="w-glass" style="transform:translate(${GLASS[0]}px,${GLASS[1]}px)">
  <path class="ch-gb w-glassbody" d="M-46 -130 L-33 -4 Q0 4 33 -4 L46 -130 Z"/>
  <path class="w-liq" style="fill:var(--liq)" d="${l.d}"/><ellipse class="w-surf" cx="0" cy="${l.ys}" rx="${l.w}" ry="3.2" style="fill:var(--liq-top)"/>
  <g class="w-inshot" transform="translate(0 -44)" opacity="0">${shotGlass()}</g>
  <path class="ch-base" d="M-33.6 -15 Q0 -8 33.6 -15 L33 -4 Q0 4 -33 -4 Z"/><path class="ch-hi" d="M-37 -112 L-28 -30"/>
  <path class="ch-e" d="M-46 -130 L-33 -4 Q0 4 33 -4 L46 -130"/><ellipse class="ch-e" cx="0" cy="-130" rx="46" ry="4.2"/></g>
<g class="w-beam"><rect class="w-wood" x="-2000" y="-60" width="4360" height="${BEAM[1] + 60}"/><path class="w-grain" d="M-40 10 H60 M150 16 H290 M330 8 H420 M-200 16 H-90 M480 12 H600"/>
  <circle class="w-hoop" cx="${BEAM[0]}" cy="${BEAM[1] + 2}" r="5"/></g>
<g class="w-hang" style="transform:translate(${BEAM[0]}px,${BEAM[1]}px)">
  <path class="w-rope w-r1" d="M0 0V${CUT - BEAM[1]}"/><path class="w-ropet w-r1" d="M0 0V${CUT - BEAM[1]}"/>
  <g class="w-low">
    <g class="w-lowx"><path class="w-rope" d="M0 ${CUT - BEAM[1]}V${SHOT - BEAM[1] + 2}"/><path class="w-ropet" d="M0 ${CUT - BEAM[1]}V${SHOT - BEAM[1] + 2}"/>
      <path class="w-string" d="M0 ${CUT - BEAM[1] + 4} L16 ${CUT - BEAM[1] + 12}"/>
      <g transform="translate(14 ${CUT - BEAM[1] + 8}) rotate(7)"><rect class="w-tag" x="0" y="0" width="74" height="28" rx="6"/><text class="w-tagt" x="37" y="20" text-anchor="middle">${esc(plus)}</text></g></g>
    <g transform="translate(0 ${SHOT - BEAM[1]})">${shotGlass()}<path class="w-rope" d="M-17 2 Q0 8 17 2"/></g>
  </g>
</g>
<g class="w-fx"></g>
<g class="w-gun" style="transform:${gunAt(AIM)}">
  <path class="w-sleeve" d="M24 38 L60 18 L262 236 L170 300 Z"/>
  <rect class="ch-skin" x="0" y="-12" width="40" height="46" rx="15"/>
  <path class="w-grip" d="M4 -30 C22 -26 30 -8 28 16 C27 32 14 38 4 33 C-4 28 -4 8 -8 -14 Z"/><path class="w-gripl" d="M6 -14 L17 22 M13 -19 L23 14"/>
  ${fingers}
  <path class="w-tg" d="M-21 -16 Q-23 3 -8 3"/>
  <path class="w-metal" d="M-20 -46 L6 -44 L10 -29 L-4 -17 L-22 -16 Z"/><path class="w-metal2" d="M2 -41 L14 -55 L19 -51 L8 -36 Z"/>
  <rect class="w-metal" x="-48" y="-49" width="30" height="27" rx="4"/><path class="w-flute" d="M-45 -41 H-21 M-45 -30 H-21"/>
  <rect class="w-metal" x="-116" y="-42" width="70" height="12" rx="2"/><rect class="w-metal2" x="-102" y="-30" width="56" height="6" rx="2"/>
  <path class="w-metal2" d="M-112 -42 L-110 -48 L-105 -48 L-104 -42 Z"/>
  <rect class="ch-skin" x="2" y="-31" width="30" height="11" rx="5.5" transform="rotate(26 2 -31)"/>
  <g class="w-flash" opacity="0" transform="translate(-122 -36)"><path d="M0 0 L-30 -13 L-16 -3 L-44 0 L-16 3 L-30 13 Z" fill="#FFD84A"/><circle r="8" fill="#FFF8D6"/></g>
</g>
</svg>`;
    }
    function panel() {
      const opts = q.options.map((o, k) => `<button class="wq-o" type="button" data-k="${k}"><i>${k + 1}</i><span>${esc(deck.items[o][0])}</span><em></em></button>`).join("");
      return `<div class="wq"><div class="wq-in"><div class="wq-top"><b class="wq-tag">Trivia standoff</b>
        <div class="wq-clock"><svg viewBox="0 0 44 44" aria-hidden="true"><circle class="wq-ring0" cx="22" cy="22" r="19"/><circle class="wq-ring" cx="22" cy="22" r="19"/></svg><b class="wq-t">${SECS}</b></div></div>
        <p class="wq-ask" id="wqAsk">${esc(q.ask)}</p><div class="wq-opts">${opts}</div><p class="sr w-live" aria-live="assertive"></p></div></div>`;
    }
    // The small picture in the "are you sure?" panel.
    function art(plus) {
      return `<svg viewBox="0 0 260 150" aria-hidden="true"><rect class="w-wood" x="-6" y="-8" width="272" height="24" rx="3"/>
        <path class="w-rope" d="M120 16 V72"/><path class="w-ropet" d="M120 16 V72"/>
        <g transform="translate(128 34) rotate(7)"><rect class="w-tag" width="74" height="28" rx="6"/><text class="w-tagt" x="37" y="20" text-anchor="middle">${esc(plus)}</text></g>
        <g transform="translate(120 72)">${shotGlass()}</g>
        <g transform="translate(120 150) scale(.42)"><path class="ch-gb" d="M-46 -130 L-33 -4 Q0 4 33 -4 L46 -130 Z"/><path style="fill:var(--liq)" d="${liquid(0.72).d}"/>
          <path class="ch-e" d="M-46 -130 L-33 -4 Q0 4 33 -4 L46 -130"/><ellipse class="ch-e" cx="0" cy="-130" rx="46" ry="4.2"/></g></svg>`;
    }

    // ---- the flow
    function offer() {
      const g = G(), st = GS();
      if (busy || !can(g, st)) return;
      const plus = plusTxt(levelOf(g, st));
      $("#duelArt").innerHTML = art(plus);
      $("#duelP").innerHTML = `A shot of <b>${plus}</b> hangs over your glass. Answer one question within ${SECS} seconds to shoot the rope: the shot drops in and your glass is full.`;
      $("#duelW").innerHTML = PR ? "Get it wrong, or run out of time, and you hit your own glass. This practice glass is lost."
        : "Get it wrong, or run out of time, and you hit your own glass. <b>That ends today's round: all three glasses score zero.</b>";
      openDlg("dDuel");
    }
    function start() {
      const d = $("#dDuel");
      if (!d.hidden) closeDlg(d);
      const g = G(), st = GS();
      if (el || busy || !can(g, st)) return;
      q = question(g);
      if (!q) return;
      deck = deckOf(g);
      const L = levelOf(g, st);
      info = { g, st, L, plus: plusTxt(L), glass: PR ? null : S.cur + 1, practice: !!PR };
      busy = true;
      st.shot = Math.round((1 - L) * 100000) / 100000;
      if (!PR) { st.duel = 1; save(); }
      track("standoff_started", { mode: PR ? "practice" : "daily", day: PR ? null : DAY, glass: info.glass, deck: g.deck, fill: Math.round(L * 1000) / 1000 });
      build();
    }
    const announce = (t) => { const l = el && el.querySelector(".w-live"); if (l) { l.textContent = ""; setTimeout(() => (l.textContent = t), 40); } };
    function build() {
      over = false; lastSec = 0;
      const n = document.createElement("div");
      n.className = "wild";
      n.setAttribute("role", "dialog"); n.setAttribute("aria-modal", "true"); n.setAttribute("aria-labelledby", "wqAsk");
      n.innerHTML = scene(info.L, info.plus) + panel() + '<svg class="w-top" aria-hidden="true"></svg><div class="w-night" hidden></div>';
      for (const c of document.body.children) if (c.tagName !== "SCRIPT") c.setAttribute("inert", "");
      document.body.appendChild(n);
      el = n;
      n.querySelectorAll(".wq-o").forEach((b) => b.addEventListener("click", () => answer(+b.dataset.k)));
      keys = (e) => { if (over) return; const k = "1234".indexOf(e.key); if (k >= 0) { e.preventDefault(); answer(k); } };
      document.addEventListener("keydown", keys);
      music = Sound.western(SECS + 1.1);
      const moving = motionOK() && !!n.animate, wait = moving ? 820 : 120;
      if (moving) intro();
      later(() => {
        if (over) return;
        started = performance.now(); deadline = started + SECS * 1000;
        raf = requestAnimationFrame(tick);
        const b = n.querySelector(".wq-o"); if (b) b.focus({ preventScroll: true });
      }, wait);
      announce(`Trivia standoff. ${q.ask} ${q.options.map((o, k) => `${k + 1}, ${deck.items[o][0]}.`).join(" ")} You have ${SECS} seconds.`);
    }
    function intro() {
      const n = el, go = (s, kf, o) => { const x = n.querySelector(s); if (x) x.animate(kf, Object.assign({ fill: "both" }, o)); };
      n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      go(".w-sun", [{ transform: "translateY(46px)" }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.2,.8,.3,1)" });
      go(".w-town", [{ transform: "translateY(40px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 60, easing: "cubic-bezier(.2,.8,.3,1)" });
      go(".w-beam", [{ transform: "translateY(-100px)" }, { transform: "none" }], { duration: 440, delay: 120, easing: "cubic-bezier(.2,.9,.3,1.15)" });
      go(".wq", [{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 480, delay: 260, easing: "cubic-bezier(.2,.9,.3,1)" });
      go(".w-gun", [{ transform: gunAt(AIM, 150, 190) }, { transform: gunAt(AIM) }], { duration: 560, delay: 300, easing: "cubic-bezier(.2,.9,.3,1)" });
      const h = n.querySelector(".w-hang"), home = `translate(${BEAM[0]}px, ${BEAM[1]}px)`;
      h.animate([{ transform: `translate(${BEAM[0]}px, -260px) rotate(0deg)` }, { transform: `${home} rotate(6deg)` }], { duration: 560, delay: 160, easing: "cubic-bezier(.2,.9,.3,1.1)", fill: "backwards" })
        .onfinish = () => { if (el && !over) h.animate([{ transform: `${home} rotate(6deg)` }, { transform: `${home} rotate(-4deg)` }], { duration: 1500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }); };
      later(() => { if (el && !over) n.querySelector(".w-gun").animate([{ transform: gunAt(AIM - 1.2) }, { transform: gunAt(AIM + 1.2) }], { duration: 1800, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }); }, 880);
      n.querySelector(".w-tumble").animate([{ transform: "translate(-150px, 316px) rotate(0deg)" }, { transform: "translate(560px, 316px) rotate(1080deg)" }], { duration: 7000, delay: 900, iterations: Infinity, easing: "linear" });
    }
    function tick() {
      if (over || !el) return;
      const rem = Math.max(0, deadline - performance.now()), sec = Math.ceil(rem / 1000);
      el.querySelector(".wq-ring").style.strokeDashoffset = String(R(119.4 * (1 - rem / (SECS * 1000))));
      if (sec !== lastSec) {
        lastSec = sec;
        el.querySelector(".wq-t").textContent = sec;
        el.querySelector(".wq-clock").classList.toggle("low", sec <= 5);
        if (sec === 10 || sec === 5) announce(`${sec} seconds left.`);
      }
      if (rem <= 0) { answer(-1); return; }
      raf = requestAnimationFrame(tick);
    }
    function answer(k) {
      if (over || !el) return;
      over = true;
      cancelAnimationFrame(raf);
      if (music) { music.stop(); music = null; }
      const won = k === q.answer, secs = started ? Math.round((performance.now() - started) / 100) / 10 : 0, { g, st } = info;
      el.querySelectorAll(".wq-o").forEach((b, i) => {
        b.disabled = true;
        b.querySelector("em").textContent = val(deck, deck.items[q.options[i]][1]);
        b.classList.toggle("right", i === q.answer);
        b.classList.toggle("wrong", i === k && !won);
        b.classList.toggle("dim", i !== q.answer && i !== k);
      });
      el.querySelector(".wq-tag").textContent = won ? "Bullseye!" : k < 0 ? "Too slow!" : "Wrong!";
      el.querySelector(".wq").classList.add(won ? "won" : "lost");
      const right = deck.items[q.options[q.answer]][0];
      announce(won ? `Right, ${right}. You shoot the rope.` : `${k < 0 ? "Time's up." : "Wrong."} The answer was ${right}.`);
      // The outcome is saved before anything moves, so closing the page now can't undo it.
      st.so = won ? "won" : "lost"; st.pick = k; st.sv = true; delete st.duel;
      if (!PR) {
        if (!won) { S.dead = S.cur; S.gl.forEach((x) => { if (!x.sv) { x.sv = true; x.skip = true; } }); }
        save();
      }
      track(won ? "standoff_won" : "standoff_lost", { mode: PR ? "practice" : "daily", day: PR ? null : DAY, glass: info.glass, deck: g.deck,
        fill: Math.round(info.L * 1000) / 1000, seconds: secs, timed_out: k < 0 });
      if (won) win(); else lose();
    }

    // ---- right: cut the rope, the shot drops in
    function freezeGun(deg) {
      const gun = el.querySelector(".w-gun");
      gun.getAnimations().forEach((a) => a.cancel());
      gun.style.transform = gunAt(deg);
      return gun;
    }
    function fire(deg, T) {
      Sound.bang(); buzz([30, 30, 60]);
      const gun = el.querySelector(".w-gun"), m = muzzle(deg), fx = el.querySelector(".w-fx");
      if (motionOK() && gun.animate) {
        gun.animate([{ transform: gunAt(deg) }, { transform: gunAt(deg + 10, 8, 7), offset: 0.22 }, { transform: gunAt(deg) }], { duration: 360, easing: "ease-out" });
        el.querySelector(".w-flash").animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 120 });
        const line = make("path", { class: "w-tracer", d: `M${R(m[0])} ${R(m[1])}L${T[0]} ${T[1]}` });
        fx.appendChild(line);
        line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      }
    }
    function droplets(x, y, fill, n, spread, up) {
      const fx = el.querySelector(".w-fx");
      for (let i = 0; i < n; i++) {
        const drop = make("circle", { cx: x, cy: y, r: R(2.4 + Math.random() * 3) });
        drop.style.fill = fill;
        fx.appendChild(drop);
        const vx = (Math.random() - 0.5) * spread, vy = -(up * (0.6 + Math.random() * 0.6)), gr = 460;
        drop.animate([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ offset: t, opacity: t < 0.7 ? 1 : (1 - t) / 0.3,
          transform: `translate(${R(vx * t)}px, ${R(vy * t + gr * t * t / 2)}px)` })), { duration: 760, fill: "forwards" });
      }
    }
    function cutRope(moving) {
      Sound.snap();
      const h = el.querySelector(".w-hang"), home = `translate(${BEAM[0]}px, ${BEAM[1]}px)`;
      const cur = getComputedStyle(h).transform;
      h.getAnimations().forEach((a) => a.cancel());
      h.style.transform = home;
      if (!moving) { el.querySelectorAll(".w-r1").forEach((r) => r.setAttribute("d", "M0 0V30")); return; }
      if (cur && cur !== "none") h.animate([{ transform: cur }, { transform: home }], { duration: 170, easing: "ease-out" });
      const len = CUT - BEAM[1];
      tween(360, (t) => { const y = R(len - 38 * Math.sin(Math.min(1, t * 1.3) * Math.PI / 2) + 7 * Math.sin(t * Math.PI)); el.querySelectorAll(".w-r1").forEach((r) => r.setAttribute("d", `M0 0V${y}`)); });
      el.querySelector(".w-lowx").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
      el.querySelector(".w-low").animate([{ transform: "translateY(0px)" }, { transform: `translateY(${GLASS[1] - 44 - SHOT}px)` }], { duration: 430, easing: "cubic-bezier(.45,0,1,1)", fill: "forwards" });
    }
    function landShot(moving) {
      el.querySelector(".w-low").style.visibility = "hidden";
      el.querySelector(".w-inshot").setAttribute("opacity", "1");
      Sound.plop(); buzz(25);
      if (!moving) { setLevel(1); return; }
      droplets(GLASS[0], GLASS[1] - 128, "var(--liq)", 10, 120, 170);
      const L0 = info.L;
      tween(560, (t) => setLevel(L0 + (1 - L0) * (1 - Math.pow(1 - t, 3))));
      el.querySelector(".w-glass").animate([{ transform: `translate(${GLASS[0]}px, ${GLASS[1]}px)` },
        { transform: `translate(${GLASS[0]}px, ${GLASS[1]}px) scale(1.05, .95)`, offset: 0.3 }, { transform: `translate(${GLASS[0]}px, ${GLASS[1]}px)` }], { duration: 320 });
    }
    function win() {
      const moving = motionOK() && !!el.animate;
      freezeGun(AIM);
      if (!moving) {
        Sound.bang(); cutRope(false); landShot(false);
        later(finishWin, 1300);
        return;
      }
      later(() => fire(AIM, [BEAM[0], CUT]), 140);
      later(() => cutRope(true), 175);
      later(() => landShot(true), 610);
      later(finishWin, 2100);
    }
    function finishWin() {
      close(() => {
        Liquid.set(1, false); Liquid.serve(true);
        reveal(true);
        Cheers.play(1, { shot: true, line: "Shot to the brim" });
      });
    }

    // ---- wrong: you hit your own glass
    function lose() {
      const moving = motionOK() && !!el.animate, toGlass = aim(HIT);
      if (!PR) dayOver();
      const gun = freezeGun(AIM);
      if (!moving) {
        Sound.bang(); Sound.shatter();
        el.querySelector(".w-glass").style.opacity = "0";
        el.querySelector(".w-puddle").setAttribute("opacity", "1");
        later(night, 700);
        return;
      }
      gun.animate([{ transform: gunAt(AIM) }, { transform: gunAt(toGlass - 6, -4, 4), offset: 0.75 }, { transform: gunAt(toGlass) }], { duration: 240, easing: "cubic-bezier(.5,0,.7,1)", fill: "forwards" });
      later(() => { gun.getAnimations().forEach((a) => a.cancel()); gun.style.transform = gunAt(toGlass); fire(toGlass, HIT); }, 250);
      later(shatter, 285);
      later(shardFly, 430);
      later(night, 1180);
    }
    function shatter() {
      if (!el) return;
      Sound.shatter();
      el.querySelector(".w-glass").style.opacity = "0";
      const pud = el.querySelector(".w-puddle"), at = `translate(${GLASS[0]}px, ${GLASS[1]}px)`;
      pud.setAttribute("opacity", "1");
      pud.animate([{ transform: `${at} scale(.2, 1)` }, { transform: `${at} scale(1, 1)` }], { duration: 420, easing: "ease-out", fill: "forwards" });
      const fx = el.querySelector(".w-fx"), tri = () => { const a = () => R((Math.random() - 0.5) * 20); return `M${a()} ${a()}L${a()} ${a()}L${a()} ${a()}Z`; };
      for (let i = 0; i < 13; i++) {
        const x0 = GLASS[0] + (Math.random() - 0.5) * 84, y0 = GLASS[1] - 16 - Math.random() * 108;
        const p = make("path", { class: "w-shard", d: tri() });
        fx.appendChild(p);
        const vx = (x0 - GLASS[0]) * 4.5 + (Math.random() - 0.5) * 120, vy = -(90 + Math.random() * 190), gr = 540, rot = (Math.random() - 0.5) * 900;
        p.animate([0, 0.25, 0.5, 0.75, 1].map((t) => ({ offset: t, opacity: t < 0.7 ? 1 : (1 - t) / 0.3,
          transform: `translate(${R(x0 + vx * t)}px, ${R(y0 + vy * t + gr * t * t / 2)}px) rotate(${R(rot * t)}deg)` })), { duration: 840, fill: "forwards" });
      }
      droplets(GLASS[0], GLASS[1] - 70, "var(--liq)", 14, 170, 180);
    }
    // One shard flies straight at you and cracks the screen.
    function shardFly() {
      if (!el) return;
      const top = el.querySelector(".w-top"), W = el.clientWidth, H = el.clientHeight;
      top.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const r = el.querySelector(".w-glassbody").getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height * 0.45;
      const sh = make("path", { class: "w-bigshard", d: "M0 -34 L24 6 L-4 30 L-20 2 Z" });
      top.appendChild(sh);
      sh.animate([{ transform: `translate(${R(x0)}px, ${R(y0)}px) scale(.35) rotate(0deg)` }, { transform: `translate(${R(W / 2)}px, ${R(H * 0.42)}px) scale(9) rotate(170deg)` }],
        { duration: 380, easing: "cubic-bezier(.55,0,1,.6)", fill: "forwards" }).onfinish = () => impact(W, H);
    }
    function impact(W, H) {
      if (!el) return;
      const top = el.querySelector(".w-top"), cx = W / 2, cy = H * 0.42;
      Sound.thud(); buzz([80, 40, 140]);
      top.querySelectorAll(".w-bigshard").forEach((x) => x.remove());
      let d = "";
      for (let i = 0; i < 11; i++) {
        let a = (i / 11) * Math.PI * 2 + Math.random() * 0.4, x = cx, y = cy;
        const len = Math.max(W, H) * (0.35 + Math.random() * 0.4);
        d += `M${R(x)} ${R(y)}`;
        for (let k = 0; k < 5; k++) { a += (Math.random() - 0.5) * 0.6; x += Math.cos(a) * len / 5; y += Math.sin(a) * len / 5; d += `L${R(x)} ${R(y)}`; }
      }
      for (let i = 0; i < 9; i++) { const a0 = (i / 9) * Math.PI * 2, a1 = a0 + 0.62, rr = 24 + Math.random() * 12; d += `M${R(cx + rr * Math.cos(a0))} ${R(cy + rr * Math.sin(a0))}L${R(cx + rr * Math.cos(a1))} ${R(cy + rr * Math.sin(a1))}`; }
      top.insertAdjacentHTML("beforeend", `<path class="w-crack0" d="${d}"/><path class="w-crack" d="${d}"/><rect class="w-flashw" x="0" y="0" width="${W}" height="${H}"/>`);
      top.querySelector(".w-flashw").animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 280, fill: "forwards" });
      el.animate([{ transform: "none" }, { transform: "translate(-10px, 6px)" }, { transform: "translate(8px, -6px)" }, { transform: "translate(-4px, 3px)" }, { transform: "none" }], { duration: 320 });
    }
    function night() {
      if (!el) return;
      const nb = el.querySelector(".w-night");
      nb.hidden = false;
      nb.innerHTML = `<div class="w-nightin"><h2>Goodnight, cowboy.</h2><p>${info.practice ? "You lost the standoff, and this practice glass with it." : `You lost the standoff on glass ${info.glass}. Today's round is over.`}</p>` +
        `<button class="btn" type="button">${info.practice ? "Back to the bar" : "See your tab"}</button></div>`;
      const go = nb.querySelector("button");
      go.addEventListener("click", () => close(() => { if (info.practice) { showGame(); setupGlass(false); } else showTab(true); }, true));
      if (motionOK() && nb.animate) {
        nb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1100, easing: "ease-in", fill: "both" });
        nb.querySelector(".w-nightin").animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 1000, fill: "both", easing: "ease-out" });
        later(() => Sound.farewell(), 1150);
        later(() => go.focus({ preventScroll: true }), 1700);
      } else { Sound.farewell(); go.focus({ preventScroll: true }); }
      announce(`Goodnight, cowboy. ${info.practice ? "This practice glass is lost." : "Today's round is over."}`);
    }
    function close(after, now) {
      if (!el) { if (after) after(); return; }
      const n = el;
      el = null; over = true;
      timers.forEach(clearTimeout); timers = [];
      cancelAnimationFrame(raf);
      if (music) { music.stop(); music = null; }
      document.removeEventListener("keydown", keys);
      for (const c of document.body.children) c.removeAttribute("inert");
      busy = false;
      const done = () => { n.remove(); if (after) after(); };
      if (now || !motionOK() || !n.animate) { done(); return; }
      n.style.pointerEvents = "none";
      n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-in", fill: "forwards" }).onfinish = done;
    }
    return { can, offer, start, question, shotGlass };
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
      el.innerHTML = mini(shownLevel(g, st), "cur" + (broken(st) ? " sp" : ""), !!st.sp, st.so === "lost") + "<span>Practice glass, just for fun</span>";
      return;
    }
    el.innerHTML = [0, 1, 2].map((i) => {
      const g = PLAN[i], st = S.gl[i];
      return mini(shownLevel(g, st), (broken(st) ? "sp " : "") + (i === S.cur ? "cur" : st.sv && !st.skip ? "done" : "todo"), !!st.sp, st.so === "lost");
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
    $("#tot").textContent = hide ? "?" : st.p.length ? E.fmt(d, st.so === "won" ? g.target : tot) : "0";
    $("#tot").classList.toggle("sp", over || broken(st));
    $("#of").innerHTML = "of <b>" + esc(E.fmtTarget(d, g.target)) + "</b>";
    const pct = $("#pct");
    pct.classList.toggle("sp", broken(st) || over);
    pct.textContent = st.so === "won" ? "100.0% full" : st.so === "lost" ? "Shot in a standoff" : st.sp ? "Spilled over the rim" : over ? "Over the rim!"
      : hide ? (st.p.length ? "Pouring by eye" : "Empty glass") : !st.p.length ? "Empty glass" : pctTxt(L) + " full";
    let msg;
    if (!st.sv) {
      if (over) msg = "That's more than the glass holds.";
      else if (!st.p.length) msg = "Tap a card to pour it in. Serve when you're happy.";
      else if (hide) msg = "The numbers stay hidden until you serve.";
      else msg = `Room for <b>${esc(E.fmt(d, g.target - tot))}</b> more.`;
    } else if (st.so) {
      const qq = Duel.question(g), right = qq ? deckOf(g).items[qq.options[qq.answer]][0] : "";
      msg = st.so === "won" ? `A shot of <b>+${(st.shot * 100).toFixed(1)}%</b> from the standoff filled it.` : `You hit your own glass. The answer was <b>${esc(right)}</b>.`;
    } else if (bestFound(g, st)) msg = "<b>That's the best possible mix.</b>";
    else msg = `Green dots mark the best mix: <b>${pctTxt(g.bestSum / g.target)}</b>.`;
    $("#last").innerHTML = msg;
    const act = $("#act");
    if (!st.sv) { act.innerHTML = ICON_SERVE + "<span>Serve</span>"; act.disabled = !st.p.length || busy; }
    else { act.disabled = busy; act.innerHTML = "<span>" + (PR ? "Pour another" : S.cur < 2 ? "Next glass" : "See your tab") + "</span>"; }
    $("#act2").hidden = !(PR && st.sv);
    const duel = $("#duel");
    duel.hidden = !Duel.can(g, st); duel.disabled = busy;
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
    $("#gsvg").innerHTML = glassSVG(!(st.eye && !st.sv), st.so === "won");
    $("#ttl").textContent = E.title(d, g.target);
    $("#foot").innerHTML = `Numbers: <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.source)}</a>.`;
    renderProg(); buildCards(deal); renderRead();
    showStamp(st.sv ? verdictOf(g, st) : null, false);
    Liquid.set(shownLevel(g, st), !!st.sp);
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
    $("#gsvg").innerHTML = glassSVG(true, st.so === "won");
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
      const f = fillOf(g, st);
      track("glass_served", { mode: PR ? "practice" : "daily", day: PR ? null : DAY, glass: PR ? null : S.cur + 1, deck: g.deck,
        fill: Math.round(f * 1000) / 1000, best_possible: Math.round(g.bestSum / g.target * 1000) / 1000, spilled: !!st.sp,
        brim: f >= 0.995 && !st.so, best_found: bestFound(g, st), cards_poured: st.p.length, pour_by_eye: !!st.eye, standoff: st.so || null });
    }
    if (!PR && S.gl.every((x) => x.sv)) {
      const before = Object.keys(HIST).filter((k) => +k !== DAY);
      record();
      if (animate) {
        const { fills, score } = dayScore(), s = stats();
        track("day_finished", { day: DAY, score: Math.round(score * 10) / 10, brims: brimsOf(fills),
          spills: S.gl.filter((x) => x.sp).length, best_mixes: [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length,
          standoff_death: false, standoffs_won: S.gl.filter((x) => x.so === "won").length, first_day: !before.length, played_yesterday: !!HIST[DAY - 1], streak: s.streak, days_played: s.played });
      }
    }
    say(`${v.text.replace("!", ".")} ${broken(st) ? "This glass scores zero." : pctTxt(fillOf(g, st)) + " full."} ${st.so ? "" : bestFound(g, st) ? "You found the best possible mix." : "The best possible mix reached " + pctTxt(g.bestSum / g.target) + "."}`);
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
    if (dead()) { showTab(true); return; }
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
    const glasses = [0, 1, 2].map((i) => `<g transform="translate(${112 + i * 34} 186) scale(1.5)"${S.gl[i].skip ? ' opacity=".42"' : ""}>${miniInner(shownLevel(PLAN[i], S.gl[i]), !!S.gl[i].sp, S.gl[i].so === "lost").replace(/class="mg-f"/g, `class="mg-f${broken(S.gl[i]) ? " c-sp" : ""}"`)}</g>`).join("");
    return `<svg viewBox="0 0 320 320" aria-hidden="true">
      <path class="c-mat" d="${scallop(160, 160, 151, 30, 4)}"/>
      <circle class="c-ring" cx="160" cy="160" r="121"/>
      <path id="cpath" d="M24 160 A136 136 0 1 1 296 160 A136 136 0 1 1 24 160" fill="none"/>
      <text class="c-arc"><textPath href="#cpath" textLength="846" lengthAdjust="spacing">${esc(ring + ring)}</textPath></text>
      <text class="c-logo" x="160" y="98" text-anchor="middle">Brim</text>
      <text class="c-score" x="160" y="166" text-anchor="middle">${score.toFixed(1)}%</text>
      <g class="mg">${glasses}</g>
      <text class="c-tier" x="160" y="252" text-anchor="middle">${esc(tierOf(score))}</text></svg>`;
  }
  // The shared result: one bar per glass showing how full it got, with no card names or numbers
  // that would spoil the day. Yellow fills, white is empty space, red is a spill;
  // ✨ marks a glass filled to the brim and 🎯 one where the best possible mix was found.
  function glassBar(i, f) {
    const st = S.gl[i];
    if (st.skip) return "⬛".repeat(10) + " never poured";
    if (st.sp) return "🟥".repeat(10) + " spilled";
    if (st.so === "won") return "🟨".repeat(10) + " 100.0% 🤠 won a standoff";
    if (st.so === "lost") {
      const L = Math.min(1, total(PLAN[i], st) / PLAN[i].target), n = Math.min(9, Math.floor(L * 10 + 1e-9));
      return "🟨".repeat(n) + "⬜".repeat(10 - n) + " " + pctTxt(L) + " 💀 lost a standoff";
    }
    const full = f >= 0.995 ? 10 : Math.min(9, Math.floor(f * 10 + 1e-9));
    const marks = (f >= 0.995 ? " ✨" : "") + (bestFound(PLAN[i], S.gl[i]) ? " 🎯" : "");
    return "🟨".repeat(full) + "⬜".repeat(10 - full) + " " + pctTxt(f) + marks;
  }
  function shareText() {
    const { score } = dayScore(), streak = stats().streak;
    return [`Brim No. ${DAY}: ${score.toFixed(1)}%${dead() ? " 💀" : ""}`, ...[0, 1, 2].map((i) => glassBar(i, fillOf(PLAN[i], S.gl[i]))),
      dead() ? "Goodnight, cowboy." : "", streak >= 2 ? `🔥 ${streak}-day streak` : "", SHARE_URL].filter(Boolean).join("\n");
  }
  function tickNext() {
    const now = new Date(), nx = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((nx - now) / 1000)), p = (n) => String(n).padStart(2, "0");
    const el = $("#nextBrim");
    if (el) el.innerHTML = `New glasses in <b>${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}</b>`;
  }
  function renderTab(drop) {
    const { fills, score } = dayScore();
    const brims = brimsOf(fills), spills = S.gl.filter((x) => x.sp).length;
    const wins = S.gl.filter((x) => x.so === "won").length;
    const bests = [0, 1, 2].filter((i) => bestFound(PLAN[i], S.gl[i])).length;
    const co = $("#coaster");
    co.innerHTML = coasterSVG(score, fills);
    co.setAttribute("aria-label", `Brim number ${DAY}: ${score.toFixed(1)} percent. ${tierOf(score)}.`);
    co.classList.remove("drop");
    if (drop && motionOK()) { void co.offsetWidth; co.classList.add("drop"); }
    $("#tabT").textContent = tierOf(score) + ".";
    const bits = [];
    if (brims) bits.push(brims === 1 ? "one glass to the brim" : `${words[brims]} glasses to the brim`);
    if (bests) bits.push(bests === 1 ? "one perfect mix" : `${words[bests]} perfect mixes`);
    if (spills) bits.push(spills === 1 ? "one spill" : `${words[spills]} spills`);
    if (wins) bits.push(wins === 1 ? "one standoff won" : `${words[wins]} standoffs won`);
    $("#tabP").textContent = dead() ? `You lost a trivia standoff on glass ${S.dead + 1}, so today's round is over and every glass scores zero.`
      : `You averaged ${score.toFixed(1)}% across three glasses${bits.length ? ", with " + listAnd(bits) : ""}.`;
    $("#bCopyT").textContent = !IN_FRAME && COARSE && navigator.share ? "Share result" : "Copy result";
    $("#copied").textContent = "";
    tickNext();
    $("#rows").innerHTML = [0, 1, 2].map((i) => {
      const g = PLAN[i], st = S.gl[i], d = deckOf(g), f = fillOf(g, st), best = new Set(g.best), bad = broken(st) || !!st.skip;
      const culprit = st.sp ? st.p[st.p.length - 1] : -1;
      const items = st.p.map((j) => {
        const idx = g.cards[j], it = d.items[idx], fact = E.fact(d, idx);
        return `<li class="${j === culprit ? "sp" : best.has(j) ? "x" : ""}"><b>${esc(it[0])}</b><em>${esc(val(d, it[1]))}</em>${fact ? `<small>${esc(fact)}</small>` : ""}</li>`;
      }).join("");
      const names = g.best.map((j) => d.items[g.cards[j]][0]);
      const shot = st.so === "won" ? `<li class="x"><b>A shot from the standoff</b><em>+${(st.shot * 100).toFixed(1)}%</em></li>` : "";
      let bm = bestFound(g, st) ? "<b>You poured the best possible mix.</b>" : `Best mix: <b>${esc(listAnd(names))}</b>, ${pctTxt(g.bestSum / g.target)}.`;
      if (st.skip) bm = "Never poured: the round ended before this glass.";
      else if (st.so) {
        const qq = Duel.question(g), right = qq ? d.items[qq.options[qq.answer]][0] : "";
        bm = st.so === "won" ? `Standoff won. ${esc(qq ? qq.ask : "")} <b>${esc(right)}</b>.`
          : `Standoff lost. ${esc(qq ? qq.ask : "")} The answer was <b>${esc(right)}</b>${st.pick === -1 ? " (time ran out)" : st.pick === -2 ? " (you left in the middle)" : ""}.`;
      }
      return `<article class="row">${mini(shownLevel(g, st), st.skip ? "todo" : bad ? "sp" : "done", !!st.sp, st.so === "lost")}<h3>${esc(E.title(d, g.target))}</h3><div class="sc${bad ? " sp" : ""}">${st.skip ? "–" : bad ? "0%" : pctTxt(f)}</div><div class="vd">${esc(verdictOf(g, st).text.replace("!", ""))}</div><ul>${items}${shot}</ul><p class="bm">${bm}</p></article>`;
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
    x.font = "400 80px Shrikhand"; x.fillText(tierOf(score), W / 2, 640);
    const CT = 1030;
    x.fillStyle = "#3B2580"; x.fillRect(0, CT, W, 34);
    x.fillStyle = "#21104A"; x.fillRect(0, CT + 34, W, H - CT - 34);
    const xs = [212, 540, 868];
    for (let i = 0; i < 3; i++) {
      const st = S.gl[i], bad = broken(st) || !!st.skip;
      paintGlass(x, xs[i], CT + 24, 0.84, shownLevel(PLAN[i], st), !!st.sp, P);
      x.font = "800 62px Figtree"; x.fillStyle = bad ? "#FF8A7D" : "#FFF7D6";
      x.fillText(st.skip ? "Never poured" : st.so === "lost" ? "Shot" : st.sp ? "Spilled" : pctTxt(fillOf(PLAN[i], st)), xs[i], CT + 150);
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
    $("#duel").addEventListener("click", Duel.offer);
    $("#duelGo").addEventListener("click", Duel.start);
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
