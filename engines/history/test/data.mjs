// Data integrity: every real event has a date, source and valid figure; every follow-up id exists.
import { EVENTS, EVENT_INDEX, FIGURES } from '../src/history/index.js';
let bad = 0;
const err = (m) => { bad++; console.log('ERR', m); };
const ids = new Set();
for (const e of EVENTS) {
  if (ids.has(e.id)) err(`duplicate id ${e.id}`); ids.add(e.id);
  if (e.track === 'earth') {
    if (e.date === undefined) err(`${e.id} has no date`);
    if (!e.source) err(`${e.id} has no source`);
    if (!e.choices.some((c) => c.id === 'history')) err(`${e.id} has no as-recorded choice`);
  }
  if (e.figure && !FIGURES[e.figure]) err(`${e.id} figure ${e.figure} missing`);
  for (const c of e.choices) {
    const fxs = [c.effects, ...(c.outcomes || []).map((o) => o.effects)];
    for (const fx of fxs) for (const n of fx?.next || []) if (!EVENT_INDEX[n.id]) err(`${e.id} -> missing next ${n.id}`);
  }
}
const earth = EVENTS.filter((e) => e.track === 'earth');
// Checked and distinct (same people, different moments).
const DISTINCT = new Set(['pi-harsha/cn2-xuanzang', 'me-baghdad-1258/md-ain-jalut', 'w-constantinople/lt-mehmed', 'am-lincoln-emancipation/w-lincoln']);
// Likely duplicates: two real events within 3 years that share a distinctive capitalised name.
const names = (e) => new Set(((e.title + ' ' + e.text).match(/\b[A-Z][a-z]{4,}\b/g) || []).filter((w) => !['There', 'Their', 'These', 'After', 'Within', 'Under', 'Heaven', 'Great', 'First', 'Emperor', 'King', 'Empire'].includes(w)));
for (let i = 0; i < earth.length; i++) for (let j = i + 1; j < earth.length; j++) {
  const a = earth[i], b = earth[j];
  if (Math.abs(a.date - b.date) > 3) continue;
  const na = names(a), shared = [...names(b)].filter((w) => na.has(w));
  if (shared.length >= 2 && !DISTINCT.has(a.id + '/' + b.id) && !DISTINCT.has(b.id + '/' + a.id)) err(`possible duplicate: ${a.id} / ${b.id} (${shared.join(', ')})`);
}
console.log(`${EVENTS.length} events, ${earth.length} real-history, ${Object.keys(FIGURES).length} figures, ${bad} problems`);
process.exit(bad ? 1 : 0);
