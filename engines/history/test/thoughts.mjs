// Thought variety: ordinary people over a whole run, and historical figures in character.
import { createHistory, createMinds, figureThought, describeFigure, FIGURES } from '../src/history/index.js';
import { createRng } from '../src/history/rng.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const civ = createHistory({ seed: 31, track: 'earth', unlimitedInfluence: true });
const minds = createMinds({ seed: 32 });
minds.spawn(6, civ.getState());
const topics = {}, texts = [], byNpc = {};
let ticks = 0, y = 0, repeatsInRow = 0, unfilled = 0;
while (civ.getState().alive && y < 30000) {
  // Meddle sometimes, so rumours of the witness can spread.
  for (const p of civ.getPending()) { const c = p.choices.find((x) => !x.default); if (c && (p.uid % 3 === 0)) { const r = civ.intervene(p.uid, c.id); if (r.ok) minds.hear(r.outcome); } }
  const s = civ.getState(); const dt = s.era.index < 3 ? 20 : s.era.index < 6 ? 4 : 0.5;
  const r = civ.tick(dt, {});
  minds.tick(dt, civ.getState(), r);
  if (r.eraChanged) minds.spawn(2, civ.getState());
  if (++ticks % 12 === 0) for (const n of minds.all()) {
    const th = minds.think(n.id);
    topics[th.topic] = (topics[th.topic] || 0) + 1; texts.push(th.text);
    if (/\{\w+\}/.test(th.text)) { unfilled++; if (unfilled < 3) console.log('unfilled:', th.text); }
    const prev = (byNpc[n.id] ||= []);
    if (prev.slice(-8).includes(th.text)) repeatsInRow++;
    prev.push(th.text);
  }
  y += dt;
}
const distinct = new Set(texts).size;
console.log('topics:', JSON.stringify(topics));
console.log(`thoughts: ${texts.length}, distinct: ${distinct} (${(distinct / texts.length * 100).toFixed(0)}%), repeats within 8: ${repeatsInRow}`);
for (const t of ['work', 'times', 'gossip', 'rumour', 'figure', 'memory']) ok(topics[t] > 0, 'topic never used: ' + t);
ok(unfilled === 0, 'unfilled template slots');
ok(repeatsInRow <= texts.length * 0.001, 'NPC repeated a recent thought');
ok(distinct > 2000 || distinct / texts.length > 0.5, 'too little variety');
// Figures in character.
const st = civ.getState();
const rng = createRng(5);
for (const id of ['qin-shi-huang', 'laozi', 'napoleon', 'darwin']) {
  const a = figureThought(id, st, { rng }), b = figureThought(id, st, { rng });
  console.log(`${FIGURES[id].name}: ${a.text}`);
  ok(a.text.length > 10 && b, 'figure thought empty ' + id);
}
// Ruthless figures should voice ruthlessness far more often than gentle ones.
const count = (id) => { let n = 0; for (let i = 0; i < 300; i++) if (figureThought(id, null, { rng }).trait === 'ruthlessness') n++; return n; };
const qin = count('qin-shi-huang'), lao = count('laozi');
console.log(`ruthless thoughts per 300: Qin ${qin}, Laozi ${lao}`);
ok(qin > lao * 3, 'traits should drive figure thoughts');
const prompt = describeFigure('qin-shi-huang', st);
console.log('figure prompt:', prompt);
ok(/proud|ambitious|ruthless/.test(prompt), 'prompt should name strong traits');
ok(figureThought('nobody') === null, 'unknown figure should be null');
// Save and restore minds keeps the no-repeat memory.
const j = minds.toJSON(); const m2 = createMinds.fromJSON(JSON.stringify(j), { seed: 32 });
ok(m2.all().length === minds.all().length && Array.isArray(m2.all()[0].said), 'minds restore');
console.log(fails ? `${fails} failures` : 'thoughts ok');
process.exit(fails ? 1 : 0);
