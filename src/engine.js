// Brim engine: deterministic daily glasses, best mix, formatting and scoring.
// Works in the browser (window.BrimEngine) and in Node (module.exports).
(function (root) {
  "use strict";

  // Park-Miller generator: the same numbers in every browser.
  function rng(seed) {
    let s = (seed >>> 0) % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function shuffle(a, R) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function popcount(m) { let c = 0; while (m) { m &= m - 1; c++; } return c; }

  const NICE = [1, 1.2, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 7.5, 8, 9];
  function niceTargets(lo, hi) {
    const out = [];
    const e0 = Math.floor(Math.log10(lo)) - 1, e1 = Math.ceil(Math.log10(hi)) + 1;
    for (let e = e0; e <= e1; e++) for (const n of NICE) {
      const v = Math.round(n * Math.pow(10, e) * 1e6) / 1e6;
      if (v >= lo && v <= hi) out.push(v);
    }
    return out;
  }

  // All 4,096 subset sums of 12 values.
  function subsetSums(vals) {
    const n = vals.length, N = 1 << n, sums = new Float64Array(N);
    for (let m = 1; m < N; m++) { const lb = m & -m; sums[m] = sums[m ^ lb] + vals[31 - Math.clz32(lb)]; }
    return sums;
  }
  function bestUnder(sums, T) {
    let best = 0, mask = 0;
    for (let m = 1; m < sums.length; m++) { const s = sums[m]; if (s <= T * (1 + 1e-12) && s > best) { best = s; mask = m; } }
    return { best, mask };
  }

  // Twelve cards from across the deck: a few giants, some middling, some small fine-tuners.
  const BINS = [[0, 0.12, 2], [0.12, 0.4, 3], [0.4, 0.75, 4], [0.75, 1, 3]];
  function pickCards(sorted, R) {
    const n = sorted.length, chosen = [];
    for (const [a, b, k] of BINS) {
      const lo = Math.floor(a * n), hi = Math.max(lo + k, Math.floor(b * n));
      const pool = sorted.slice(lo, Math.min(hi, n)).filter(x => !chosen.includes(x));
      shuffle(pool, R);
      chosen.push(...pool.slice(0, k));
    }
    // Small decks can come up short after de-duplication: top up from anywhere.
    if (chosen.length < 12) chosen.push(...shuffle(sorted.filter(x => !chosen.includes(x)), R).slice(0, 12 - chosen.length));
    return chosen;
  }

  // A glass is valid when the best mix reaches 97.5% or more of the rim, with 3 to 6 cards,
  // at most one card bigger than the whole glass, and no single card that nearly fills it.
  // Whole-number decks (goals, titles, Oscars) may fill exactly to the brim.
  // One pass over the 4,096 sums finds the best mix under every candidate rim at once.
  // Ties keep the mix with the fewest cards, so "best mix" is also the simplest one.
  function evaluate(deck, vals, R) {
    const exact = !!deck.exact, fmax = exact ? 1 + 1e-9 : 0.9985, nearMax = exact ? 400 : 60;
    const N = 1 << vals.length, sums = subsetSums(vals);
    let d0 = -1, d1 = -1, total = 0;
    for (const v of vals) { total += v; if (v > d0) { d1 = d0; d0 = v; } else if (v > d1) d1 = v; }
    const Ts = niceTargets(d1 * 1.05, total * 0.62).filter(T => !(exact && T % 1));
    const m = Ts.length;
    if (!m) return null;
    const caps = Ts.map(T => T * (1 + 1e-12));
    const bMax = new Float64Array(m).fill(-1), bMask = new Int32Array(m), bK = new Int32Array(m).fill(99);
    for (let s = 1; s < N; s++) {
      const v = sums[s];
      let lo = 0, hi = m;
      while (lo < hi) { const md = (lo + hi) >> 1; if (caps[md] < v) lo = md + 1; else hi = md; }
      if (lo === m) continue;
      if (v > bMax[lo]) { bMax[lo] = v; bMask[lo] = s; bK[lo] = popcount(s); }
      else if (v === bMax[lo]) { const k = popcount(s); if (k < bK[lo]) { bMask[lo] = s; bK[lo] = k; } }
    }
    const ok = [];
    let fb = null, best = -1, mask = 0, k = 0;
    for (let j = 0; j < m; j++) {
      if (bMax[j] >= 0) { best = bMax[j]; mask = bMask[j]; k = bK[j]; }
      const T = Ts[j], f = best / T;
      if (best <= 0 || f < 0.95 || f > fmax) continue;
      const cand = { T, best, mask, f, k };
      let fair = f >= 0.975 && k >= 3 && k <= 6 && !vals.some(v => v <= T && v >= 0.93 * T);
      if (fair) {
        let near = 0;
        const lo = 0.97 * T, cap = caps[j];
        for (let s = 1; s < N; s++) { const v = sums[s]; if (v >= lo && v <= cap) near++; }
        fair = near <= nearMax;
      }
      if (fair) ok.push(cand);
      else if (k >= 2 && (!fb || f > fb.f)) fb = cand;
    }
    if (ok.length) return { ok: true, cand: ok[Math.floor(R() * ok.length)] };
    return fb ? { ok: false, cand: fb } : null;
  }
  // Decks that span huge ranges (the Sun next to tiny moons, Concorde next to New Horizons)
  // mostly deal a run of neighbouring cards, so every card in the hand matters, and sometimes
  // swap the biggest for a card from further up the deck as a trap.
  function pickHand(pool, R) {
    const n = pool.length;
    if (n <= 12) return pool.slice();
    if (pool[0].v / pool[n - 1].v <= 60 || R() < 0.25) return pickCards(pool, R);
    const M = Math.min(n, 12 + Math.floor(R() * 3)), top = Math.floor(R() * (n - M + 1));
    const hand = pickCards(pool.slice(top, top + M), R);
    if (top > 0 && R() < 0.4) hand[0] = pool[Math.floor(R() * top)];
    return hand;
  }
  // Deal from a pool of cards until a fair glass turns up, skipping any hand dealt before.
  const handKey = cards => cards.map(c => c.i).sort((x, y) => x - y).join(",");
  // A hand may share at most SHARE cards with any of the deck's last RECENT glasses.
  const SHARE = 8, RECENT = 40;
  function tooSimilar(cards, recent, mark) {
    if (!recent) return false;
    for (const c of cards) mark[c.i] = 1;
    let bad = false;
    for (let r = recent.length - 1, stop = Math.max(0, recent.length - RECENT); r >= stop && !bad; r--) {
      let s = 0;
      for (const i of recent[r]) s += mark[i];
      bad = s > SHARE;
    }
    for (const c of cards) mark[c.i] = 0;
    return bad;
  }
  function deal(deck, pool, R, tries, used, recent) {
    let fallback = null;
    const mark = recent ? new Uint8Array(deck.items.length) : null;
    for (let t = 0; t < tries; t++) {
      const cards = shuffle(pickHand(pool, R), R);
      if (used && used.has(handKey(cards))) continue;
      if (tooSimilar(cards, recent, mark)) continue;
      const r = evaluate(deck, cards.map(c => c.v), R);
      if (r && r.ok) return Object.assign(build(deck, cards, r.cand), { fair: true, f: r.cand.f });
      if (r && (!fallback || r.cand.f > fallback.cand.f)) fallback = { cards, cand: r.cand };
    }
    return fallback ? Object.assign(build(deck, fallback.cards, fallback.cand), { fair: false, f: fallback.cand.f }) : null;
  }
  const byValue = deck => deck.items.map((x, i) => ({ i, name: x[0], v: x[1] })).sort((p, q) => q.v - p.v);
  // Any glass from a deck, used for practice.
  function makeGlass(deck, seed) {
    return deal(deck, byValue(deck), rng(seed), 200);
  }
  function build(deck, cards, c) {
    const best = [];
    cards.forEach((card, j) => { if (c.mask & (1 << j)) best.push(j); });
    return { deck: deck.id, target: c.T, cards: cards.map(x => x.i), best, bestSum: c.best };
  }

  // Each day pours three glasses: a sport, a piece of history and a third glass that takes turns,
  // pop culture on even days and the wider world on odd days. That split began on day 4. Days 1
  // to 3 drew their third glass from one mixed shelf, so those three decks are fixed here.
  const SHELVES = ["sport", "history", "pop", "world"], GROUP = 3, SPLIT = 4;
  const THIRD_BEFORE_SPLIT = ["monopoly", "movies", "tv"];
  const thirdShelf = day => (day % 2 === 0 ? "pop" : "world");
  // A shelf's own days, counted from 0, and the calendar days they fall on.
  const shelfDay = (shelf, t) => (shelf === "pop" ? SPLIT + 2 * t : shelf === "world" ? SPLIT + 1 + 2 * t : t + 1);
  const shelfIndex = (shelf, day) => (shelf === "pop" ? (day - SPLIT) / 2 : shelf === "world" ? (day - SPLIT - 1) / 2 : day - 1);
  // A shelf deals its decks in cycles. A cycle takes the decks the shelf holds on its first day,
  // in a fixed order, cut into groups of three, and shuffles the order inside each group. So a deck
  // comes back after (shelf size ± 2) of the shelf's days: never sooner, never much later.
  // The fixed order puts decks new to the game first, then decks nobody has played yet, then decks
  // already dealt. A deck added later carries a "from" day: it joins the back of the order at the
  // first cycle that starts on or after that day, so adding a deck never changes a day already dealt.
  const ROTA = new Map();
  function rota(decks, shelf) {
    let r = ROTA.get(shelf);
    if (r && r.decks === decks) return r;
    const start = shelfDay(shelf, 0), dealt = new Map(), byId = (a, b) => (a.id < b.id ? -1 : 1);
    if (shelf === "pop" || shelf === "world") for (const id of THIRD_BEFORE_SPLIT) dealt.set(id, (dealt.get(id) || 0) + 1);
    const mine = decks.filter(d => d.shelf === shelf), from = d => d.from || 1;
    const band = d => (from(d) === start ? 0 : dealt.has(d.id) ? 2 : 1);
    let order = [];
    for (const b of [0, 1, 2]) {
      const list = mine.filter(d => from(d) <= start && band(d) === b).sort(byId);
      order = order.concat(shuffle(list, rng(hash(b ? `brim-shelf-${shelf}-${b}` : `brim-shelf-${shelf}`))));
    }
    const later = [...new Set(mine.filter(d => from(d) > start).map(from))].sort((a, b) => a - b);
    for (const f of later) order = order.concat(shuffle(mine.filter(d => from(d) === f).sort(byId), rng(hash(`brim-shelf-${shelf}-from-${f}`))));
    r = { decks, order, from, picks: [], count: dealt, cycle: 0 };
    ROTA.set(shelf, r);
    return r;
  }
  // The deck a shelf deals on its t-th day, and how many times that deck was dealt before.
  function shelfPick(decks, shelf, t) {
    const r = rota(decks, shelf);
    while (r.picks.length <= t) {
      const c = r.cycle++, live = r.order.filter(d => r.from(d) <= shelfDay(shelf, r.picks.length));
      if (!live.length) throw new Error(`No decks on the ${shelf} shelf`);
      for (let s = 0; s < live.length; s += GROUP) {
        for (const d of shuffle(live.slice(s, s + GROUP), rng(hash(`brim-cycle-${shelf}-${c}-${s}`)))) {
          const k = r.count.get(d.id) || 0;
          r.count.set(d.id, k + 1);
          r.picks.push({ deck: d, k });
        }
      }
    }
    return r.picks[t];
  }
  function pickDeck(decks, shelf, day) { return shelfPick(decks, shelf, shelfIndex(shelf, day)).deck; }
  // No repeats. When a deck comes back, it deals from the cards that have waited longest since
  // they were last used, letting in more recently used cards only if those can't make a fair
  // glass. It never deals a card from its previous turn, never deals the same twelve cards twice,
  // and never shares more than 8 cards with any of its last 40 glasses.
  // Turns are replayed from the first day for each deck, so every player gets the same glasses.
  const MEMO = new Map(), POOL = 20, TRIES = 40;
  function turn(deck, k) {
    let m = MEMO.get(deck.id);
    if (!m || m.items !== deck.items) { m = { items: deck.items, turns: [], used: new Set(), hands: [], last: new Array(deck.items.length).fill(-1e9) }; MEMO.set(deck.id, m); }
    const all = byValue(deck);
    while (m.turns.length <= k) {
      const a = m.turns.length, R = rng(hash(`brim-turn-${deck.id}-${a}`));
      const rested = all.filter(c => m.last[c.i] < a - 1), need = Math.min(POOL, rested.length);
      const waits = [...new Set(rested.map(c => a - m.last[c.i]))].sort((x, y) => y - x);
      let g = null, spare = null, size = 0;
      for (let w = 0; w < waits.length && !g; w++) {
        const pool = rested.filter(c => a - m.last[c.i] >= waits[w]);
        if (pool.length < need || pool.length === size) continue;
        size = pool.length;
        const got = deal(deck, pool, R, pool.length === rested.length ? TRIES * 6 : TRIES, m.used, m.hands);
        if (got && got.fair) g = got;
        else if (got && (!spare || got.f > spare.f)) spare = got;
      }
      if (!g) g = spare || deal(deck, all, R, 400, m.used, m.hands) || deal(deck, all, R, 400, m.used) || deal(deck, all, R, 400);
      g.cards.forEach(i => { m.last[i] = a; });
      m.used.add(g.cards.slice().sort((x, y) => x - y).join(","));
      m.hands.push(g.cards);
      m.turns.push(g);
    }
    return m.turns[k];
  }
  // The trivia standoff's question: four things from the glass's own deck, none of them among its
  // twelve cards, and "which is the most?" (or the least?). Seeded by key, so everyone playing the
  // same glass gets the same question. The answer beats the runner-up by at least 5%, never a near-tie.
  function standoffQuestion(deck, cards, key) {
    const r = rng(hash("brim-standoff-" + key)), most = r() < 0.65;
    const pool = deck.items.map((_, i) => i).filter((i) => !cards.includes(i));
    for (let tries = 0; tries < 500; tries++) {
      const pick = shuffle(pool.slice(), r).slice(0, 4), vs = pick.map((i) => deck.items[i][1]);
      const order = [0, 1, 2, 3].sort((a, b) => (most ? vs[b] - vs[a] : vs[a] - vs[b]));
      const lead = most ? vs[order[0]] / vs[order[1]] : vs[order[1]] / vs[order[0]];
      if (lead >= 1.05 && new Set(pick.map((i) => deck.items[i][0])).size === 4) return { ask: deck.ask[most ? 0 : 1], most, options: pick, answer: order[0] };
    }
    return null;
  }
  // The day's three glasses, in an order that changes daily.
  function dayPlan(decks, day) {
    const third = day < SPLIT ? { deck: decks.find(d => d.id === THIRD_BEFORE_SPLIT[day - 1]), k: 0 } : shelfPick(decks, thirdShelf(day), shelfIndex(thirdShelf(day), day));
    const picks = [third, shelfPick(decks, "sport", day - 1), shelfPick(decks, "history", day - 1)];
    const order = shuffle([0, 1, 2], rng(hash("brim-order-" + day)));
    return order.map(i => turn(picks[i].deck, picks[i].k));
  }

  // ------------------------------------------------------------ formatting
  function trim(n, dp) { return n.toFixed(dp).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1"); }
  function group(s) { const [i, f] = s.split("."); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + f : ""); }
  function autoDp(v) { return v < 0.1 ? 3 : v < 10 ? 2 : v < 100 ? 1 : 0; }
  function num(v, dp) { return group(trim(v, dp === "auto" || dp == null ? autoDp(Math.abs(v)) : dp)); }
  const NB = " ";
  function mmss(minutes) {
    const t = Math.round(minutes * 60), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
  }
  function usd(v) { return v >= 1e9 ? "$" + (v / 1e9).toFixed(2) + "B" : "$" + trim(v / 1e6, 1) + "M"; }
  function fmt(deck, v) {
    switch (deck.fmt) {
      case "people":
        if (v >= 1e9) return trim(v / 1e9, 2) + "B";
        if (v >= 1e7) return (v / 1e6).toFixed(1) + "M";
        if (v >= 1e6) return (v / 1e6).toFixed(2) + "M";
        if (v >= 1e4) return Math.round(v / 1e3) + "K";
        return Math.round(v).toLocaleString("en-US");
      case "usd": return usd(v);
      case "m": return num(v, 1) + NB + "m";
      case "km": return (v < 100 ? trim(v, 1) : Math.round(v).toLocaleString("en-US")) + NB + "km";
      case "count": return Math.round(v).toLocaleString("en-US");
      case "min": return mmss(v);
      default: return (deck.pre || "") + num(v, deck.dp) + (deck.sfx ? NB + unit(deck.sfx, v) : "");
    }
  }
  // "1 title", "2 titles"
  function unit(sfx, v) { return Math.abs(v - 1) < 1e-9 && /[a-z]s$/i.test(sfx) ? sfx.slice(0, -1) : sfx; }
  // Spoken form of the target, used in the glass title.
  function targetText(deck, T) {
    switch (deck.fmt) {
      case "people": return T >= 1e9 ? trim(T / 1e9, 2) + NB + "billion" : trim(T / 1e6, 2) + NB + "million";
      case "usd": return T >= 1e9 ? "$" + trim(T / 1e9, 2) + NB + "billion" : "$" + trim(T / 1e6, 0) + NB + "million";
      case "m": return Math.round(T).toLocaleString("en-US") + NB + "m";
      case "km": return Math.round(T).toLocaleString("en-US") + NB + "km";
      case "count": return Math.round(T).toLocaleString("en-US");
      default: return (deck.pre || "") + num(T, "auto");
    }
  }
  function title(deck, T) {
    // The rim and the word after it never split across lines: "300 years", "700 km/h".
    if (deck.title) return deck.title.replace("{T} ", targetText(deck, T) + NB).replace("{T}", targetText(deck, T));
    return `${deck.verb} ${targetText(deck, T)} ${deck.unit}`;
  }
  // Compact target for the readout: 25M, $2.5B, 900 m, 120 goals.
  function fmtTarget(deck, T) {
    switch (deck.fmt) {
      case "people": return T >= 1e9 ? trim(T / 1e9, 2) + "B" : trim(T / 1e6, 2) + "M";
      case "usd": return T >= 1e9 ? "$" + trim(T / 1e9, 2) + "B" : "$" + Math.round(T / 1e6) + "M";
      case "m": return Math.round(T).toLocaleString("en-US") + NB + "m";
      case "km": return Math.round(T).toLocaleString("en-US") + NB + "km";
      case "count": return Math.round(T).toLocaleString("en-US") + (deck.id === "golds" ? NB + "golds" : "");
      case "min": return mmss(T);
      default: return (deck.pre || "") + num(T, "auto") + (deck.sfx ? NB + deck.sfx : "");
    }
  }
  function ordinal(n) { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  // A short fact for a card: its own note, else its rank in the full deck.
  function fact(deck, idx) {
    const it = deck.items[idx];
    if (it[2]) return it[2];
    if (!deck.rank) return "";
    let rank = it[3];
    if (!rank) rank = deck.items.filter(x => x[1] > it[1]).length + 1;
    return rank === 1 ? (deck.id === "movies" ? "Highest-grossing film of all time" : "The " + deck.rank) : ordinal(rank) + " " + deck.rank;
  }

  function verdict(f) {
    if (f === null) return "Spilled";
    if (f >= 0.995) return "To the brim";
    if (f >= 0.97) return "Steady hand";
    if (f >= 0.9) return "Nearly there";
    if (f >= 0.75) return "Room for more";
    if (f >= 0.5) return "Playing it safe";
    return "Half measures";
  }

  const api = { rng, hash, makeGlass, dayPlan, pickDeck, thirdShelf, standoffQuestion, turn, subsetSums, bestUnder, fmt, fmtTarget, targetText, title, fact, ordinal, verdict, SHELVES, SPLIT, THIRD_BEFORE_SPLIT };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BrimEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
