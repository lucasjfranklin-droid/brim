// Records the glasses of every day that has begun somewhere in the world in tools/played_days.json.
// tools/test_engine.js (and so every deploy) then fails if a change would deal any of them differently.
// Run it before changing the engine or the decks:
//   node tools/record_days.js        days up to the latest one that has begun anywhere
//   node tools/record_days.js 12     days 1 to 12
// It only adds days. To accept a deliberate change to a recorded day (say, a corrected number in
// a deck that was dealt that day), delete that day's line from the file and run it again.
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js');
const decks = require('../data/decks.json').decks;
const { launchDate } = require('../config.json');
const file = path.join(__dirname, 'played_days.json');

// Each player's day starts at their own midnight, and the first places to reach a new date are on
// UTC+14, so a day has begun somewhere once it is past midnight there.
const [y, m, d] = launchDate.split('-').map(Number);
const there = new Date(Date.now() + 14 * 3600e3);
const begun = Math.round((Date.UTC(there.getUTCFullYear(), there.getUTCMonth(), there.getUTCDate()) - Date.UTC(y, m - 1, d)) / 864e5) + 1;
const last = +process.argv[2] || begun;

const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
const days = new Map(saved.days.map(x => [x.day, x]));
for (let day = 1; day <= last; day++) {
  if (!days.has(day)) days.set(day, { day, glasses: E.dayPlan(decks, day).map(g => ({ deck: g.deck, target: g.target, cards: g.cards })) });
}
const list = [...days.values()].sort((a, b) => a.day - b.day);
fs.writeFileSync(file, `{\n "note": ${JSON.stringify(saved.note)},\n "days": [\n${list.map(x => '  ' + JSON.stringify(x)).join(',\n')}\n ]\n}\n`);
console.log(`tools/played_days.json holds days 1 to ${list.length} (latest day begun anywhere: ${begun})`);
