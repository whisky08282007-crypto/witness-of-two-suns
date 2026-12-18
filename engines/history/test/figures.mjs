// Witness meddles with every historical figure; checks that resistance follows personality and is remembered.
import { createHistory, FIGURES } from '../src/history/index.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const stats = {}; let turnedFlags = 0, resistedEntries = 0;
for (const seed of [21, 22, 23, 24, 25, 26, 27, 28]) {
  const civ = createHistory({ seed, track: 'earth', unlimitedInfluence: true });
  let y = 0;
  while (civ.getState().alive && y < 30000) {
    for (const p of civ.getPending()) {
      if (!p.figure) continue;
      const c = p.choices.find((x) => !x.default);
      if (!c) continue;
      const r = civ.intervene(p.uid, c.id);
      if (!r.ok) continue;
      const s = (stats[p.figure.id] ||= { n: 0, resisted: 0 });
      s.n++; if (r.outcome.resisted) { s.resisted++; resistedEntries++; }
    }
    const i = civ.getState().era.index; const dt = i < 3 ? 20 : i < 6 ? 4 : 0.5; civ.tick(dt, {}); y += dt;
  }
  const st = civ.getState();
  turnedFlags += (st.flags || []).filter((k) => /^fig:.*:turned$/.test(k)).length;
  for (const id in st.figures) ok(st.figures[id].turned + st.figures[id].resisted > 0, 'figure record empty ' + id);
  // Resistance off: never resisted.
}
const off = createHistory({ seed: 21, track: 'earth', unlimitedInfluence: true, figureResistance: false });
let offRes = 0, y = 0;
while (off.getState().alive && y < 3000) {
  for (const p of off.getPending()) { const c = p.figure && p.choices.find((x) => !x.default); if (c) { const r = off.intervene(p.uid, c.id); if (r.ok && r.outcome.resisted) offRes++; } }
  off.tick(20, {}); y += 20;
}
ok(offRes === 0, 'resistance off still resisted');
// Correlate will (ambition+pride) with resistance rate.
const rows = Object.entries(stats).filter(([, s]) => s.n >= 3).map(([id, s]) => {
  const t = FIGURES[id].traits; return { id, will: t.ambition * 0.4 + t.pride * 0.4 + t.ruthlessness * 0.2 - t.curiosity * 0.3 - t.piety * 0.2, rate: s.resisted / s.n, n: s.n };
}).sort((a, b) => b.will - a.will);
const half = Math.floor(rows.length / 2);
const avg = (a) => a.reduce((s, r) => s + r.rate, 0) / Math.max(1, a.length);
const hi = avg(rows.slice(0, half)), lo = avg(rows.slice(half));
console.log(`figures met: ${Object.keys(stats).length}, interventions resisted: ${resistedEntries}, turned flags: ${turnedFlags}`);
console.log(`resistance rate: strong-willed half ${hi.toFixed(2)}, yielding half ${lo.toFixed(2)}`);
for (const r of rows.slice(0, 4).concat(rows.slice(-4))) console.log(`  ${r.id.padEnd(18)} will ${r.will.toFixed(2)} resisted ${(r.rate * 100).toFixed(0)}% of ${r.n}`);
ok(resistedEntries > 0, 'no figure ever resisted');
ok(turnedFlags > 0, 'no turned flags');
ok(hi > lo, 'strong-willed figures should resist more');
console.log(fails ? `${fails} failures` : 'figures ok');
process.exit(fails ? 1 : 0);
