// Adapter: exposes this engine through the game's W2S.history contract (see the game's DESIGN.md),
// so it can replace src/history.js without touching main.js.
//
// The civ stays a plain object with the fields main.js reads (n, name, K, pop in millions, stab, res,
// rate, year, flags, done, acts, log, relic, ...). The engine lives on a hidden property and its full
// state is mirrored into civ.hist, so a civ that went through JSON can be revived.

import { createHistory } from './engine.js';
import { ERAS } from './eras.js';
import { figureThought } from './minds.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Knowledge 0..100 <-> Earth year, same table as the game's v1 history.js so eraOf/earthYear agree.
const YM = [[0, -10500], [1, -10000], [5, -4500], [10, -3200], [14, -1754], [18, -1177], [22, -500], [26, -48], [30, 476], [36, 1347], [42, 1440], [46, 1492], [52, 1633], [58, 1760], [64, 1789], [68, 1914], [72, 1939], [76, 1945], [80, 1962], [84, 1969], [88, 1995], [92, 2025], [96, 2080], [100, 2150]];
function earthYear(K) { for (let i = 1; i < YM.length; i++) if (K <= YM[i][0]) { const [a, ya] = YM[i - 1], [b, yb] = YM[i]; return ya + (yb - ya) * (K - a) / (b - a); } return 2150; }
function kOfYear(y) { for (let i = 1; i < YM.length; i++) if (y <= YM[i][1]) { const [a, ya] = YM[i - 1], [b, yb] = YM[i]; return clamp(a + (b - a) * (y - ya) / (yb - ya), 0, 100); } return 100; }
function slope(K) { for (let i = 1; i < YM.length; i++) if (K < YM[i][0]) { const [a, ya] = YM[i - 1], [b, yb] = YM[i]; return (yb - ya) / (b - a); } return 15; }
const fmtY = (y) => { y = Math.round(y); return y < 0 ? `${(-y).toLocaleString()} BCE` : `${y} CE`; };
const eraOf = (K) => { const y = earthYear(K); const e = ERAS.find((x) => y < x.dates[1]) || ERAS[ERAS.length - 1]; return e.name; };
const severity = (f) => clamp(f < 0.55 ? (0.55 - f) / 0.4 : f > 1.9 ? (f - 1.9) / 2.2 : 0, 0, 2);
const MITIGATING = ['irrigation', 'granaries', 'deep-shelters', 'sealed-domes', 'sunshade', 'sea-walls', 'climate-science', 'green-revolution', 'fusion-power'];
const SKY = { hot: 'scorching-year', cold: 'endless-winter', fire: 'sky-fire', tides: 'great-tides', strip: 'thinning-air' };

const engines = new WeakMap();
function eng(c) {
  let h = engines.get(c);
  if (!h) {
    h = c.hist ? createHistory.fromJSON(c.hist) : createHistory({ seed: (c.n * 7919 + 17) >>> 0 });
    engines.set(c, h);
  }
  return h;
}

function sync(c) {
  const h = eng(c), s = h.getState();
  c.name = s.names.people;
  c.K = kOfYear(s.historicalYear);
  c.pop = s.population / 1e6;
  c.peak = Math.max(c.peak || 0, c.pop);
  c.stab = s.stats.stability;
  c.res = clamp(10 + 10 * MITIGATING.filter((f) => s.flags.includes(f)).length + (c.resBonus || 0), 0, 100);
  c.hy = s.historicalYear;
  c.era = s.era.name;
  c.stats = s.stats;
  for (const f of s.flags) c.flags[f] = 1;
  c.hist = h.toJSON();
}

function makeCiv(n, opts = {}) {
  const c = { n, name: '', K: 0, pop: 0, peak: 0, stab: 50, res: 10, rate: 1, year: 0, flags: {}, done: [], acts: [], log: [], lastCol: -99, infT: 0, relic: null, resBonus: 0 };
  engines.set(c, createHistory({ seed: opts.seed ?? ((n * 7919 + Date.now()) >>> 0), track: opts.track || 'earth', unlimitedInfluence: true }));
  sync(c);
  return c;
}

// env = { flux, severity, t, atm? (0..1 atmosphere left), tempC? }
function tickCiv(c, env, dt) {
  const h = eng(c);
  if (c.relic && !h.getState().relics.length) h.introduceRelic(c.relic);
  const s0 = h.getState();
  const e = ERAS[s0.era.index];
  const calendarPerUnit = slope(c.K) * 0.17;                        // years per sim unit, as in v1
  const dtYears = Math.max(0, dt * calendarPerUnit * e.typicalYears / (e.dates[1] - e.dates[0]));
  const flux = env.flux ?? 1;
  const sev = env.severity ?? severity(flux);
  const tempAnomaly = env.tempC !== undefined ? env.tempC - 15 : (flux < 1 ? -1 : 1) * sev * 6;
  const r = h.tick(dtYears, {
    // The game's flux has a wide comfortable band (severity 0 between 0.55 and 1.9), so stress comes from severity.
    insolation: 1 + (flux < 1 ? -1 : 1) * sev * 0.3, tempAnomaly,
    atmosphereLoss: env.atm !== undefined ? 1 - env.atm : 0,
    proximityStress: flux > 1 ? clamp(sev / 1.5, 0, 1) : 0,
  });
  c.year += dt * calendarPerUnit;
  sync(c);
  lastCiv = c;
  // Events that resolved without the witness (single-outcome events, or windows that closed).
  for (const x of r.resolved) if (!x.intervened) c.log.unshift({ y: c.year, text: `<b>${esc(x.title)}.</b> ${esc(x.text)}`, cls: '' });
  if (c.log.length > 80) c.log.length = 80;
  if (r.ended || !h.getState().alive) {
    const cause = h.getState().endCause;
    return cause === 'exodus' ? 'departed' : cause === 'extinction' || cause === 'self-destruction' ? 'silent' : 'silent';
  }
  if (r.eraChanged?.direction === 'back') { c.lastCol = env.t; return 'collapse'; }
  return null;
}

function toGameEvent(c, p) {
  if (!p) return null;
  const echo = p.date !== undefined ? `${fmtY(p.date)}${p.figure ? ' · ' + p.figure.name : ''}` : (p.tags.includes('climate') || p.tags.includes('sky') ? '' : 'An echo of human history');
  return { id: 'h:' + p.uid, uid: p.uid, title: p.title, echo, big: p.big, sky: p.tags.includes('climate') || p.tags.includes('sky'), figure: p.figure,
    // A private thought of the figure involved, in character; panels may show it as an aside.
    musing: p.figure ? figureThought(p.figure.id, eng(c).getState(), { seed: p.uid * 7919 + 1 })?.text ?? null : null,
    text: () => esc(p.text), _p: p };
}

// Which events open a decision panel. 'key' = real-history track events and big events; the rest
// play out as recorded and go to the chronicle. 'major' = only big events and relics (fewer interruptions).
// 'all' = every event. Set with gameHistory.setModal().
let modal = 'key';
const isKey = (p) => p.date !== undefined || p.big || p.tags.includes('relic');

function nextEvent(c) {
  const h = eng(c);
  for (const p of h.getPending()) {
    if (modal === 'all' || (modal === 'key' && isKey(p)) || (modal === 'major' && (p.big || p.tags.includes('relic')))) return toGameEvent(c, p);
    const r = h.intervene(p.uid, p.defaultChoice);
    if (r.ok) c.log.unshift({ y: c.year, text: `<b>${esc(p.title)}.</b> ${esc(r.outcome.text)}`, cls: '' });
  }
  sync(c);
  const p = h.getPending()[0];
  return p ? toGameEvent(c, p) : null;
}

function findEvent(id) {
  // Events are per civ; main.js only looks up the one on screen, which is the first pending one.
  return lastShown && lastShown.id === id ? lastShown : null;
}
let lastShown = null;

function choicesFor(c, ev) {
  lastShown = ev;
  return ev._p.choices.map((ch) => ({ label: ch.default ? `${ch.label} (as it happened)` : ch.label, cost: ch.cost, note: ch.hint, id: ch.id }));
}

function choose(c, ev, i, influence) {
  const ch = ev._p.choices[i];
  if (!ch || ch.cost > influence) return null;
  const before = { ...eng(c).getState().stats }, popBefore = c.pop;
  const r = eng(c).intervene(ev.uid, ch.id);
  if (!r.ok) return null;
  sync(c);
  const bad = c.pop < popBefore * 0.95 || c.stab < before.stability - 8;
  c.done.push('h' + r.outcome.firedYear + r.outcome.id);
  if (ch.cost > 0) c.acts.push(`${ch.label} (${ev.title.toLowerCase()})`);
  return { text: r.outcome.text, bad, cost: ch.cost, title: ev.title, label: ch.label, resisted: !!r.outcome.resisted };
}

// main.js calls skyEvent(k) without the civ, so it applies to the civ ticked most recently.
let lastCiv = null;
function skyEvent(k) {
  return lastCiv ? skyFor(lastCiv, k) : null;
}

function skyFor(c, k) {
  const p = eng(c).trigger(SKY[k] || 'scorching-year');
  return toGameEvent(c, p);
}

// The v1 effect shape: K (knowledge points), pop (multiplier), stab, res, rate (multiplier), flag.
function fx(c, o) {
  if (!o) return;
  const h = eng(c);
  const eff = {};
  if (o.K) { eff.progress = o.K / 9; eff.knowledge = o.K * 2; }
  if (o.pop) eff.pop = o.pop - 1;
  if (o.stab) eff.stability = o.stab;
  if (o.res) c.resBonus = (c.resBonus || 0) + o.res;
  if (o.rate) eff.mods = [{ id: 'nudge-rate', label: 'Quickened learning', beats: 30, pace: o.rate }];
  if (o.flag) eff.flags = [].concat(o.flag);
  h.applyNudge(eff);
  sync(c);
}

export const gameHistory = { setModal: (m) => { modal = m; }, earthYear, fmtY, eraOf, fx, makeCiv, tickCiv, severity, nextEvent, choicesFor, skyEvent, skyFor, findEvent, choose, esc, engineOf: eng, EVENTS: [], SKY };
