// Plays the real-history track with no interventions and checks it unfolds in order.
import { createHistory, EVENTS } from '../src/history/index.js';
const earthIds = new Set(EVENTS.filter((e) => e.track === 'earth').map((e) => e.id));
for (const seed of [11, 12, 13, 14, 15, 16]) {
  const civ = createHistory({ seed, track: 'earth' });
  let maxLag = 0, lagAt = '';
  civ.on('event', (e) => { if (e.date !== undefined) { const lag = civ.getState().historicalYear - e.date; if (lag > maxLag) { maxLag = lag; lagAt = e.id; } } });
  let y = 0;
  while (civ.getState().alive && y < 30000) { const i = civ.getState().era.index; const dt = i < 3 ? 20 : i < 6 ? 4 : 0.5; civ.tick(dt, {}); y += dt; }
  const tl = civ.getTimeline().filter((t) => earthIds.has(t.id));
  let inversions = 0; for (let k = 1; k < tl.length; k++) if (tl[k].date < tl[k - 1].date) inversions++;
  const s = civ.getState();
  console.log(`seed ${seed}: ${tl.length}/${earthIds.size} real events fired, ${inversions} out of date order, ended ${s.era.name} ${s.endCause || ''}, max lag ${maxLag} years (${lagAt})`);
  if (seed === 11) for (const t of tl) console.log('  ', t.date, t.title, '|', t.choice);
  const missing = [...earthIds].filter((id) => !tl.some((t) => t.id === id));
  console.log('   missing:', missing.join(', '));
}
