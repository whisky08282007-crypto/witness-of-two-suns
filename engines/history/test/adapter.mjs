// Drives the plain-script build the way the game's main.js does.
import '../dist/history-plain.js';
const H = globalThis.W2S.history;
const c = H.makeCiv(1, { seed: 5 });
let musings = 0, t = 0, opened = 0, inf = 4, ended = null, collapses = 0;
for (let step = 0; step < 200000 && !ended; step++) {
  const flux = 1 + 0.6 * Math.sin(t / 900);
  const r = H.tickCiv(c, { flux, severity: H.severity(flux), t }, 0.5);
  t += 0.5;
  if (r === 'collapse') collapses++; else if (r) { ended = r; break; }
  if (step % 3000 === 0) { const sk = H.skyEvent(flux > 1.3 ? 'hot' : 'cold'); if (sk) { H.choicesFor(c, sk); H.choose(c, sk, sk._p.choices.length - 1, inf); } }
  let ev;
  while ((ev = H.nextEvent(c))) {
    const ch = H.choicesFor(c, ev); opened++;
    if (ev.figure) { if (!ev.musing) throw new Error('figure event without musing'); if (musings++ < 2) console.log(`  ${ev.figure.name} thinks: ${ev.musing}`); }
    const i = ch.findIndex((x) => x.label.endsWith('(as it happened)'));
    const res = H.choose(c, H.findEvent(ev.id), i >= 0 ? i : ch.length - 1, inf);
    if (!res) throw new Error('choose failed');
    if (opened <= 3 || ev.title === 'Sarajevo') console.log(`${H.fmtY(c.hy)} | ${H.eraOf(c.K)} | ${ev.title} [${ev.echo}] -> ${res.text.slice(0, 70)}`);
  }
}
console.log({ ended, opened, collapses, year: Math.round(c.year), K: c.K.toFixed(1), era: H.eraOf(c.K), pop: c.pop.toFixed(1), stab: c.stab.toFixed(0), res: c.res, logs: c.log.length });
const revived = JSON.parse(JSON.stringify(c));
H.tickCiv(revived, { flux: 1, severity: 0, t }, 1);
console.log('figure musings:', musings);
console.log('revived from JSON ok:', revived.name === c.name);
const tl = H.engineOf(c).getTimeline();
console.log(tl.filter((x) => x.id.startsWith('regress:') || x.id === 'collapse' || x.id.startsWith('era:')).map((x) => `${x.id}${x.outcome ? '/' + x.outcome : ''}`).join(' '));
