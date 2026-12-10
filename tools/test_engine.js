// Checks Brim's daily glasses: days already played never change, fair puzzles, the right
// shelves each day, and no repeats.
//   node tools/test_engine.js
const { execFileSync } = require('child_process');
const E = require('../src/engine.js');
const decks = require('../data/decks.json').decks;
const byId = Object.fromEntries(decks.map(d => [d.id, d]));
const shelfOf = d => d.shelf;
const shelfSize = sh => decks.filter(d => shelfOf(d) === sh).length;
const TURNS = 300;
let problems = 0;
const fail = (...a) => { problems++; if (problems < 25) console.log('PROBLEM', ...a); };

// 0. Days already played are dealt exactly as they were: same decks, rims and cards, same order.
const played = require('./played_days.json').days;
for (const p of played) {
  const now = E.dayPlan(decks, p.day).map(g => ({ deck: g.deck, target: g.target, cards: g.cards }));
  if (JSON.stringify(now) !== JSON.stringify(p.glasses)) fail('played day changed', p.day, JSON.stringify(now));
}
console.log(`Days already played (1 to ${played.length}): ${problems ? 'CHANGED' : 'unchanged'}`);
// The third glass: pop culture on even days and the wider world on odd days, from the split on.
const thirdShelf = day => (day < E.SPLIT ? shelfOf(byId[E.THIRD_BEFORE_SPLIT[day - 1]]) : E.thirdShelf(day));

// 1. Every deck, 300 turns in a row (years of play): fair glasses and long rests between cards.
const table = {};
for (const d of decks) {
  const n = d.items.length, last = new Array(n).fill(null), used = new Array(n).fill(0), gaps = [];
  let unfair = 0, minFill = 1, exact = 0;
  const t0 = Date.now();
  for (let k = 0; k < TURNS; k++) {
    const g = E.turn(d, k), f = g.bestSum / g.target;
    if (g.cards.length !== 12 || new Set(g.cards).size !== 12) fail('cards', d.id, k);
    if (f > 1 + 1e-9) fail('over the rim', d.id, k);
    if (g.fair === false || f < 0.975) unfair++;
    if (Math.abs(f - 1) < 1e-9) exact++;
    minFill = Math.min(minFill, f);
    for (const i of g.cards) { if (last[i] !== null) gaps.push(k - last[i]); last[i] = k; used[i]++; }
  }
  const ms = Date.now() - t0, minGap = Math.min(...gaps), meanGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  if (minGap < 2) fail('card dealt on two turns in a row', d.id);
  table[d.id] = { shelf: shelfOf(d), cards: n, unfair, exactFills: exact, minFill: minFill.toFixed(3), leastUsed: Math.min(...used), mostUsed: Math.max(...used), msPerTurn: (ms / TURNS).toFixed(2) };
}
console.table(table);

// 2. Ten years of days: one glass per shelf, decks back at steady intervals, card gaps in real days,
//    no hand ever dealt twice, and no glass sharing more than 8 cards with its deck's last 40 glasses.
const seen = new Map(), deckLast = new Map(), deckGaps = {}, cardGaps = {}, hands = new Set(), recent = {};
let worst = { days: Infinity }, repeats = 0, maxShared = 0, unfairDays = 0;
for (let day = 1; day <= 3650; day++) {
  const plan = E.dayPlan(decks, day);
  const shelves = plan.map(g => shelfOf(byId[g.deck])).sort().join(',');
  const want = ['sport', 'history', thirdShelf(day)].sort().join(',');
  if (shelves !== want) fail('shelves', day, shelves, 'expected', want);
  for (const g of plan) {
    const key = g.deck + ':' + g.cards.slice().sort((a, b) => a - b).join(',');
    if (hands.has(key)) { repeats++; fail('hand dealt twice', key); }
    hands.add(key);
    if (g.fair === false) unfairDays++;
    const mine = new Set(g.cards), r = (recent[g.deck] = recent[g.deck] || []);
    for (const old of r.slice(-40)) { let n = 0; for (const i of old) n += mine.has(i); maxShared = Math.max(maxShared, n); }
    r.push(g.cards);
    const dl = deckLast.get(g.deck);
    if (dl !== undefined) (deckGaps[g.deck] = deckGaps[g.deck] || []).push(day - dl);
    deckLast.set(g.deck, day);
    for (const i of g.cards) {
      const key = g.deck + ':' + i, l = seen.get(key);
      if (l !== undefined) {
        (cardGaps[g.deck] = cardGaps[g.deck] || []).push(day - l);
        if (day - l < worst.days) worst = { days: day - l, card: byId[g.deck].items[i][0], deck: g.deck, day };
      }
      seen.set(key, day);
    }
  }
}
const rows = {};
for (const d of decks) {
  const dg = deckGaps[d.id], cg = cardGaps[d.id];
  rows[d.id] = { shelf: shelfOf(d), cards: d.items.length, deckBackAfterDays: `${Math.min(...dg)}-${Math.max(...dg)}`, cardSoonestDays: Math.min(...cg), cardTypicalDays: Math.round(cg.reduce((a, b) => a + b, 0) / cg.length) };
  if (Math.min(...dg) < 2) fail('deck on two days running', d.id);
}
console.table(rows);
const allCards = decks.reduce((a, d) => a + d.items.length, 0);
if (maxShared > 8) fail('glass too close to a recent one', maxShared);
console.log(`Ten years: ${hands.size} glasses, ${repeats} hands dealt twice, at most ${maxShared} of 12 cards shared with a deck's last 40 glasses, ${unfairDays} below the fairness bar`);
console.log(`Soonest any card came back: ${worst.days} days (${worst.card}, ${worst.deck}, day ${worst.day})`);
console.log(`Cards dealt at least once: ${seen.size} of ${allCards}`);

// 3. Cold start: how long a fresh page takes to work out a far-off day.
for (const day of [1, 365, 1461, 3650]) {
  const ms = execFileSync(process.execPath, ['-e', `const E=require(${JSON.stringify(require.resolve('../src/engine.js'))}),D=require(${JSON.stringify(require.resolve('../data/decks.json'))}).decks;const t=Date.now();E.dayPlan(D,${day});console.log(Date.now()-t)`]).toString().trim();
  console.log(`Day ${day}: worked out from scratch in ${ms} ms`);
}
console.log(`Decks: ${decks.length} (${E.SHELVES.map(sh => `${sh} ${shelfSize(sh)}`).join(', ')})`);
// The trivia standoff: a question for every glass, four different things off the table, a clear answer.
{
  let asked = 0, mostQ = 0;
  const seen = new Map();
  for (let day = 1; day <= 3650; day++) {
    E.dayPlan(decks, day).forEach((g, i) => {
      const d = byId[g.deck], q = E.standoffQuestion(d, g.cards, `${day}-${i}-${g.deck}`);
      if (!q) { fail('no standoff question', day, g.deck); return; }
      asked++; if (q.most) mostQ++;
      if (!d.ask || d.ask.length !== 2) fail('deck without standoff wording', d.id);
      if (q.options.length !== 4 || new Set(q.options).size !== 4) fail('standoff options', day, g.deck, q.options);
      if (q.options.some((o) => g.cards.includes(o))) fail('standoff shows a card on the table', day, g.deck);
      const vs = q.options.map((o) => d.items[o][1]), best = vs[q.answer];
      const others = vs.filter((_, k) => k !== q.answer);
      if (q.most ? !others.every((v) => best >= v * 1.05) : !others.every((v) => v >= best * 1.05)) fail('standoff answer not clear', day, g.deck, vs);
      const sig = g.deck + ':' + [...q.options].sort((a, b) => a - b).join(',');
      seen.set(sig, (seen.get(sig) || 0) + 1);
    });
  }
  const repeats = [...seen.values()].filter((n) => n > 1).length;
  console.log(`Standoff questions: ${asked} over ten years (${Math.round(mostQ / asked * 100)}% ask for the most); same four options twice: ${repeats}`);
}
console.log(problems ? `${problems} PROBLEMS` : 'No problems.');
