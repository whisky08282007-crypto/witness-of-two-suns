// Lets a few people live through the real-history track and prints what they think.
import { createHistory, createMinds } from '../src/history/index.js';
const civ = createHistory({ seed: 5 });
const minds = createMinds({ seed: 9 });
minds.spawn(4, civ.getState());
let y = 0, shown = 0;
while (civ.getState().alive && y < 30000 && shown < 8) {
  const s = civ.getState(); const dt = s.era.index < 3 ? 20 : s.era.index < 6 ? 4 : 0.5;
  const r = civ.tick(dt, { proximityStress: Math.max(0, Math.sin(y / 400)) * 0.6 });
  minds.tick(dt, civ.getState(), r);
  if (r.eraChanged) {
    const st = civ.getState(); shown++;
    console.log(`\n== ${st.era.name}, ${st.historicalYear} ==`);
    minds.spawn(1, st);
    for (const n of minds.all().slice(-3)) console.log(`${n.name} (${n.role}): ${minds.think(n.id).text}`);
  }
  y += dt;
}
const n = minds.all()[minds.all().length - 1];
console.log('\nreacts to a rifle:', minds.react(n.id, { kind: 'item', itemId: 'bolt-rifle' }).text);
console.log('\nLLM prompt:', minds.describe(n.id));
