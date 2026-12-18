import { createHistory, createArchive, EVENTS } from '../src/history/index.js';
const archive = createArchive();
function run(seed, envFn, relic, pickFn) {
  const civ = createHistory({ seed, track: process.env.TRACK || 'earth' });
  if (relic) civ.introduceRelic(relic);
  let y = 0, n = 0;
  while (civ.getState().alive && y < 30000) {
    const s = civ.getState();
    const dt = Math.max(0.25, s.era.index < 3 ? 20 : s.era.index < 6 ? 5 : 1);
    const r = civ.tick(dt, envFn(y));
    n += r.events.length;
    if (pickFn) for (const p of civ.getPending()) pickFn(civ, p);
    y += dt;
  }
  const s = civ.getState();
  const rec = s.alive ? civ.end('test-stop') : civ.archiveRecord();
  archive.add(rec);
  console.log(`seed ${seed} relic ${relic||'-'}: ${s.era.name} year ${s.year} pop ${s.population} events ${n} cause ${rec.cause} relics ${JSON.stringify(s.relics)}`);
  return civ;
}
const calm = () => ({});
const harsh = (y) => ({ tempAnomaly: 6 * Math.sin(y / 700), proximityStress: Math.max(0, Math.sin(y / 300)), tidalStress: 0.2 });
for (const s of [1, 2, 3]) run(s, calm);
for (const s of [4, 5]) run(s, harsh);
const c = run(6, calm, 'rifle', (civ, p) => civ.intervene(p.uid, p.choices[0].id));
run(7, calm, 'computer');
run(8, calm, 'book', (civ, p) => civ.intervene(p.uid, p.choices[0].id));
// Determinism + serialization
const a = createHistory({ seed: 42 }); a.tick(3000, {});
const b = createHistory.fromJSON(JSON.parse(JSON.stringify(a.toJSON())));
a.tick(3000, {}); b.tick(3000, {});
console.log('deterministic after restore:', JSON.stringify(a.getState()) === JSON.stringify(b.getState()));
console.log('events:', EVENTS.length, 'sample timeline:');
for (const t of c.getTimeline().slice(0, 12)) console.log(' ', t.year, t.title, '->', t.choiceLabel || '', '|', (t.text||'').slice(0, 80));
