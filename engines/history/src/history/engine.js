// History engine: runs one civilization from the Wandering to the Space Age (or its end).
// See README.md for the public API. Everything here is deterministic for a given seed,
// sequence of tick() calls, env values and interventions.

import { createRng } from './rng.js';
import { makeNames, leaderName, fill } from './names.js';
import { ERAS, STAT_KEYS } from './eras.js';
import { EVENTS, EVENT_INDEX, TRACK } from './events/index.js';
import { RELICS, relicEventsFor } from './relics.js';
import { FIGURES } from './figures.js';
import { ITEMS, perceive } from './items.js';

const MAX_PENDING = 4;
const MAX_INFLUENCE = 10;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Flags that soften environmental stress. Multipliers apply to the matching pressure's harm.
const MITIGATION = {
  heat: { irrigation: 0.85, granaries: 0.85, 'climate-science': 0.85, 'green-revolution': 0.75, sunshade: 0.4 },
  cold: { granaries: 0.85, 'deep-shelters': 0.7, 'green-revolution': 0.75, 'fusion-power': 0.6 },
  tidal: { 'sea-walls': 0.6, 'deep-shelters': 0.8 },
  sky: { 'deep-shelters': 0.6, 'sealed-domes': 0.35 },
};

export function createHistory(opts = {}) {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = createRng(seed);
  const names = { ...makeNames(rng), ...(opts.names || {}) };
  const state = {
    version: 1,
    track: opts.track ?? 'earth', // 'earth' = real-history track with real figures; 'myth' = generic events only
    seed,
    names,
    leader: leaderName(rng),
    startYear: opts.startYear ?? 0,
    year: opts.startYear ?? 0,
    eraIndex: 0,
    progress: 0,
    population: 3000,
    stats: { food: 55, health: 45, stability: 40, knowledge: 10, cohesion: 50, faith: 40, ecology: 85 },
    flags: {},            // flag -> year set
    fired: {},            // event id -> last year fired
    pending: [],          // events awaiting the witness
    scheduled: [],        // { id, at, from }
    mods: [],             // ongoing effects { id, label, until, perBeat, pressure, pace }
    timeline: [],         // resolved events, newest last
    influence: opts.influence ?? 3,
    unlimitedInfluence: !!opts.unlimitedInfluence,
    alive: true,
    endCause: null,
    endYear: null,
    peakEra: 0,
    peakPopulation: 3000,
    interventions: 0,
    relics: [],           // { id, year, eraAtArrival, status }
    figures: {},          // figure id -> { turned, resisted } (how they have answered the witness)
    figureResistance: opts.figureResistance ?? true,
    trackCursor: 0,       // next index into TRACK (real-history events in date order)
    unlocked: {},         // chained track events unlocked by an earlier choice
    lastEnv: {},
    uid: 0,
    rngState: 0,
  };
  return wrap(state, rng, opts);
}

createHistory.fromJSON = function fromJSON(json, opts = {}) {
  const state = typeof json === 'string' ? JSON.parse(json) : structuredClone(json);
  const rng = createRng(1);
  rng.state = state.rngState;
  return wrap(state, rng, opts);
};

function wrap(state, rng, opts) {
  const listeners = {};
  const emit = (type, payload) => (listeners[type] || []).forEach((cb) => cb(payload));
  let out = null; // collects results during a tick

  const era = () => ERAS[state.eraIndex];
  const beat = () => era().typicalYears / 100; // years per "beat" (1% of an era)
  const vars = () => ({ ...state.names, leader: state.leader, year: Math.round(state.year), era: era().name });
  const has = (f) => state.flags[f] !== undefined;

  // ---------- pressures (environmental stress, 0..1) ----------
  function pressures(env) {
    const t = env.tempAnomaly ?? 0;
    const ins = env.insolation ?? 1;
    const p = {
      heat: clamp(Math.max(0, t) / 10 + Math.max(0, ins - 1) * 1.5, 0, 1),
      cold: clamp(Math.max(0, -t) / 10 + Math.max(0, 1 - ins) * 1.5, 0, 1),
      tidal: clamp(env.tidalStress ?? 0, 0, 1),
      sky: clamp(env.atmosphereLoss ?? 0, 0, 1),
      omen: clamp(env.proximityStress ?? 0, 0, 1),
    };
    for (const m of state.mods) {
      if (!m.pressure) continue;
      for (const k in m.pressure) p[k] = clamp((p[k] || 0) + m.pressure[k], 0, 1);
    }
    p.stress = Math.max(p.heat, p.cold, p.tidal, p.sky * 1.2, p.omen * 0.5);
    return p;
  }

  function mitigated(kind) {
    let m = 1;
    for (const f in MITIGATION[kind]) if (has(f)) m *= MITIGATION[kind][f];
    return m;
  }

  // ---------- effects ----------
  function addStat(k, v) { state.stats[k] = clamp(state.stats[k] + v, 0, 100); }

  function applyEffects(fx, ctx = {}) {
    if (!fx) return;
    for (const k of STAT_KEYS) if (fx[k]) addStat(k, fx[k]);
    if (fx.pop) state.population = Math.max(0, state.population * (1 + fx.pop));
    if (fx.progress) { state.progress = Math.max(0, state.progress + fx.progress); clampToHistory(); }
    if (fx.influence) state.influence = clamp(state.influence + fx.influence, 0, MAX_INFLUENCE);
    for (const f of fx.flags || []) if (!has(f)) state.flags[f] = state.year;
    for (const f of fx.unflag || []) delete state.flags[f];
    for (const m of fx.mods || []) {
      state.mods = state.mods.filter((x) => x.id !== m.id);
      state.mods.push({ ...m, until: state.year + (m.beats ?? 10) * beat(), from: ctx.eventId });
    }
    for (const id of fx.endMods || []) state.mods = state.mods.filter((x) => x.id !== id);
    for (const n of fx.next || []) {
      const nd = EVENT_INDEX[n.id];
      if (nd?.track && nd.date !== undefined) { if (n.p === undefined || rng.chance(n.p)) state.unlocked[n.id] = true; continue; }
      if (n.p !== undefined && !rng.chance(n.p)) continue;
      const [a, b] = n.inBeats || [1, 5];
      state.scheduled.push({ id: n.id, at: state.year + rng.range(a, b) * beat(), from: ctx.eventId });
    }
    if (fx.newLeader) state.leader = leaderName(rng);
    if (fx.regress) regress(fx.regress, ctx.eventId);
    if (fx.end) endCiv(fx.end, ctx.text);
  }

  // ---------- events ----------
  function eligible(def, p, { forced = false } = {}) {
    if (def.relic) return false; // relic events are only fired through the relic system
    if (def.track && def.track !== state.track) return false;
    if (def.track && !forced) return false; // track events fire only through the chronology cursor
    if (def.notTrack && def.notTrack.includes(state.track)) return false;
    const [lo, hi] = def.era || [0, ERAS.length - 1];
    // Real-history events are timed by the chronology cursor, so their era range is not checked.
    if (!def.track && (state.eraIndex < lo || state.eraIndex > (hi ?? lo))) return false;
    if (def.chained && !forced) return false;
    const last = state.fired[def.id];
    if (last !== undefined) {
      if (!def.repeat) return false;
      if (state.year - last < def.repeat * beat()) return false;
    }
    if (state.pending.some((e) => e.id === def.id)) return false;
    const r = def.req;
    if (r) {
      if (r.flags && !r.flags.every(has)) return false;
      if (r.not && r.not.some(has)) return false;
      if (r.anyFlag && !r.anyFlag.some(has)) return false;
      if (r.min) for (const k in r.min) if ((k === 'pop' ? state.population : state.stats[k]) < r.min[k]) return false;
      if (r.max) for (const k in r.max) if ((k === 'pop' ? state.population : state.stats[k]) > r.max[k]) return false;
      if (r.pressure) for (const k in r.pressure) if ((p[k] || 0) < r.pressure[k]) return false;
      if (r.relic && !state.relics.some((x) => x.status !== 'lost')) return false;
    }
    return true;
  }

  function weightOf(def, p) {
    let w = def.weight ?? 1;
    if (def.weightBy) for (const k in def.weightBy) w *= 1 + def.weightBy[k] * (p[k] || 0);
    if (def.statWeight) for (const k in def.statWeight) w *= Math.max(0.1, 1 + def.statWeight[k] * (state.stats[k] - 50) / 50);
    // Relics shift what kinds of events happen.
    for (const r of state.relics) {
      if (r.status === 'lost') continue;
      const rd = RELICS[r.id];
      for (const tag of def.tags || []) if (rd.tagWeights?.[tag]) w *= rd.tagWeights[tag];
    }
    return w;
  }

  function choiceAvailable(c) {
    const n = c.needs;
    if (!n) return true;
    if (n.flags && !n.flags.every(has)) return false;
    if (n.not && n.not.some(has)) return false;
    if (n.anyFlag && !n.anyFlag.some(has)) return false;
    if (n.min) for (const k in n.min) if (state.stats[k] < n.min[k]) return false;
    return true;
  }

  function fire(def, source = 'random', extra = {}) {
    const v = { ...vars(), ...(extra.vars || {}) };
    const fig = def.figure ? FIGURES[def.figure] : null;
    if (fig) { v.figure = fig.name; v.figureTitle = fig.title; }
    const choices = def.choices.filter(choiceAvailable);
    const defaultId = def.default || choices[choices.length - 1].id;
    const inst = {
      uid: ++state.uid,
      id: def.id,
      title: fill(def.title, v),
      text: fill(def.text, v),
      big: !!def.big,
      tags: def.tags || [],
      era: era().id,
      year: state.year,
      deadline: state.year + (def.window ?? (def.track ? era().window / 4 : era().window)),
      source,
      vars: v,
      relic: extra.relic,
      date: def.date,
      figure: fig ? { id: fig.id, name: fig.name, title: fig.title, traits: fig.traits, agenda: fig.agenda } : null,
      defaultChoice: defaultId,
      choices: choices.map((c) => ({
        id: c.id,
        label: fill(c.label, v),
        hint: fill(c.hint || '', v),
        cost: c.cost || 0,
        default: c.id === defaultId,
      })),
    };
    state.fired[def.id] = state.year;
    const pub = publicEvent(inst);
    out && out.events.push(pub);
    emit('event', pub);
    if (choices.length === 1) {
      resolve(inst, choices[0].id, false);
      return inst;
    }
    state.pending.push(inst);
    while (state.pending.length > MAX_PENDING) {
      const oldest = state.pending[0];
      resolve(oldest, oldest.defaultChoice, false);
    }
    return inst;
  }

  function defFor(inst) {
    if (inst.relic) return relicEventsFor(inst.relic.id, inst.relic.gap)[inst.id];
    return EVENT_INDEX[inst.id];
  }

  function resolve(inst, choiceId, byWitness) {
    state.pending = state.pending.filter((e) => e.uid !== inst.uid);
    const def = defFor(inst);
    let choice = def.choices.find((c) => c.id === choiceId) || def.choices.find((c) => c.id === inst.defaultChoice);
    // Historical figures can resist the witness, by personality. Choices with their own weighted outcomes
    // already model this; for the rest, a proud, ambitious figure may simply refuse to be moved.
    let resisted = false;
    if (inst.figure && byWitness && state.figureResistance && choice.id !== inst.defaultChoice && !choice.outcomes) {
      const t = inst.figure.traits, rec = (state.figures[inst.figure.id] ||= { turned: 0, resisted: 0 });
      const will = t.ambition * 0.4 + t.pride * 0.4 + t.ruthlessness * 0.2;
      const open = t.curiosity * 0.3 + t.piety * 0.2;
      const pr = clamp(will - open - 0.1 - 0.08 * (choice.cost || 0) - 0.15 * rec.turned + 0.1 * rec.resisted, 0.03, 0.6);
      if (rng.chance(pr)) {
        resisted = true;
        rec.resisted++;
        choice = def.choices.find((c) => c.id === inst.defaultChoice);
      } else {
        rec.turned++;
        if (!has('fig:' + inst.figure.id + ':turned')) state.flags['fig:' + inst.figure.id + ':turned'] = state.year;
      }
    }
    let text = choice.text;
    let fx = choice.effects;
    let outcomeId = choice.id;
    if (choice.outcomes) {
      const o = rng.weighted(choice.outcomes, (o) => outcomeWeight(o, inst));
      text = o.text ?? text;
      fx = o.effects;
      if (o.id) outcomeId = o.id;
    }
    if (resisted) { text = `{figure} will not be moved. ${text}`; outcomeId = 'resisted'; }
    const v = inst.vars;
    const filled = fill(text, v);
    applyEffects(fx, { eventId: inst.id, text: filled });
    if (inst.relic && choice.relicStatus) setRelicStatus(inst.relic.id, choice.relicStatus);
    if (inst.relic && fx?.relicStatus) setRelicStatus(inst.relic.id, fx.relicStatus);
    if (byWitness) state.interventions++;
    else state.influence = clamp(state.influence + 0.6, 0, MAX_INFLUENCE);
    const entry = {
      year: Math.round(state.year),
      firedYear: Math.round(inst.year),
      era: inst.era,
      id: inst.id,
      title: inst.title,
      choice: choice.id,
      choiceLabel: fill(choice.label, v),
      outcome: outcomeId,
      text: filled,
      intervened: byWitness,
      big: inst.big,
      date: inst.date,
      figure: inst.figure?.id,
      resisted,
    };
    state.timeline.push(entry);
    out && out.resolved.push(entry);
    emit('resolved', entry);
    return entry;
  }

  function outcomeWeight(o, inst) {
    let w = o.w ?? 1;
    // Personality of the historical figure involved: trait 0..1, coefficient scales the swing.
    if (o.trait && inst?.figure) for (const k in o.trait) w *= Math.max(0.05, 1 + o.trait[k] * ((inst.figure.traits[k] ?? 0.5) - 0.5) * 2);
    if (o.scale) for (const k in o.scale) w *= Math.max(0.05, 1 + o.scale[k] * (state.stats[k] - 50));
    if (o.ifFlag) for (const f in o.ifFlag) if (has(f)) w *= o.ifFlag[f];
    if (o.ifPressure && state._p) for (const k in o.ifPressure) w *= 1 + o.ifPressure[k] * (state._p[k] || 0);
    return w;
  }

  // ---------- relics (items carried over from a fallen civilization) ----------
  function introduceRelic(id, { delayBeats = [0.5, 3] } = {}) {
    const rd = RELICS[id];
    if (!rd) throw new Error(`Unknown relic: ${id}`);
    const gap = rd.era - state.eraIndex;
    state.relics.push({ id, year: state.year, eraAtArrival: state.eraIndex, gap, status: 'unfound' });
    state.scheduled.push({ relic: id, kind: 'found', at: state.year + rng.range(...delayBeats) * beat() });
    return { id, name: rd.name, gap };
  }

  function setRelicStatus(id, status) {
    const r = state.relics.find((x) => x.id === id);
    if (!r) return;
    r.status = status;
    r.statusYear = state.year;
    const rd = RELICS[id];
    if (status === 'understood') {
      applyEffects({ flags: (rd.unlocks || []).filter((u) => (u.era ?? 0) <= state.eraIndex + 3).map((u) => u.flag || u) });
    }
    if (status === 'understood' || status === 'wielded' || status === 'revered') {
      const next = relicEventsFor(id, r.gap);
      for (const evId in next) {
        const ev = next[evId];
        if (evId === ev.id && ev.after === status) state.scheduled.push({ relic: id, kind: evId, at: state.year + rng.range(...(ev.inBeats || [3, 15])) * beat() });
      }
    }
  }

  function fireRelicEvent(relicId, kind) {
    const r = state.relics.find((x) => x.id === relicId);
    if (!r || r.status === 'lost') return;
    r.gap = RELICS[relicId].era - state.eraIndex;
    const defs = relicEventsFor(relicId, r.gap);
    const def = defs[kind];
    if (!def) return;
    if (def.whenStatus && !def.whenStatus.includes(r.status)) return;
    const rd = RELICS[relicId];
    fire(def, 'relic', { relic: { id: relicId, gap: r.gap }, vars: { relic: rd.name, relicSeen: rd.seenAs(r.gap) } });
  }

  function relicPace() {
    // An understood relic speeds progress while the civilization is behind the relic's era.
    let bonus = 0;
    for (const r of state.relics) {
      if (r.status !== 'understood') continue;
      const rd = RELICS[r.id];
      const gap = rd.era - state.eraIndex;
      if (gap > 0) bonus += Math.min(0.6, 0.12 * gap) * (rd.pace ?? 1);
    }
    return bonus;
  }

  // The calendar waits for history: progress may not run past the next real event that is still to come.
  function clampToHistory() {
    if (state.track === 'myth' || state.trackCursor >= TRACK.length) return;
    const [a, b] = era().dates;
    const limit = TRACK[state.trackCursor].date + (b - a) * 0.01;
    if (limit < b) state.progress = Math.min(state.progress, Math.max(0, (limit - a) / (b - a)));
  }

  // Calendar year on the real-history track, from era and progress.
  function histYear() {
    const [a, b] = era().dates;
    return a + (b - a) * Math.min(1, state.progress);
  }

  // ---------- era changes, collapse, end ----------
  function advanceEra() {
    if (state.eraIndex >= ERAS.length - 1) return;
    const from = era();
    state.eraIndex++;
    state.progress = 0;
    state.peakEra = Math.max(state.peakEra, state.eraIndex);
    const e = era();
    const payload = { year: Math.round(state.year), from: from.id, to: e.id, name: e.name, index: e.index, direction: 'forward' };
    state.timeline.push({ year: Math.round(state.year), era: e.id, id: 'era:' + e.id, title: `${state.names.people} enter ${e.name}`, text: e.blurb, big: true, intervened: false });
    out && (out.eraChanged = payload);
    emit('era', payload);
  }

  function regress(n, cause) {
    const from = era();
    state.eraIndex = Math.max(0, state.eraIndex - n);
    state.progress = 0.4;
    const e = era();
    const payload = { year: Math.round(state.year), from: from.id, to: e.id, name: e.name, index: e.index, direction: 'back', cause };
    state.timeline.push({ year: Math.round(state.year), era: e.id, id: 'regress:' + e.id, title: `${state.names.people} fall back into ${e.name}`, text: 'Much that was known is forgotten.', big: true, intervened: false });
    out && (out.eraChanged = payload);
    emit('era', payload);
    emit('collapse', payload);
  }

  function endCiv(cause, text) {
    if (!state.alive) return;
    state.alive = false;
    state.endCause = cause;
    state.endYear = state.year;
    for (const inst of [...state.pending]) state.pending = state.pending.filter((e) => e !== inst);
    const rec = archiveRecord();
    if (out) out.ended = rec;
    emit('end', rec);
  }

  function archiveRecord() {
    const big = state.timeline.filter((t) => t.big || t.intervened);
    return {
      name: state.names.people,
      names: state.names,
      seed: state.seed,
      startYear: state.startYear,
      endYear: Math.round(state.endYear ?? state.year),
      span: Math.round((state.endYear ?? state.year) - state.startYear),
      reachedEra: era().id,
      peakEra: ERAS[state.peakEra].id,
      peakEraIndex: state.peakEra,
      peakEraName: ERAS[state.peakEra].name,
      peakPopulation: Math.round(state.peakPopulation),
      finalPopulation: Math.round(state.population),
      cause: state.endCause,
      epitaph: epitaph(),
      interventions: state.interventions,
      relics: state.relics.map((r) => ({ id: r.id, status: r.status })),
      highlights: big.slice(-40),
      timelineLength: state.timeline.length,
      carryOptions: relicsFor(state.peakEra),
    };
  }

  function epitaph() {
    const n = state.names.people;
    const e = ERAS[state.peakEra].name;
    switch (state.endCause) {
      case 'collision': return `The ${n} saw their suns meet. They had reached ${e}.`;
      case 'atmosphere-stripped': return `The ${n} watched their sky bleed away into the light of ${state.names.sunB}. They had reached ${e}.`;
      case 'extinction': return `The last of the ${n} died quietly, in ${era().name}.`;
      case 'self-destruction': return `The ${n} ended themselves with fire of their own making, in ${era().name}.`;
      case 'exodus': return `The ${n} left their two suns behind. Somewhere, they may still be travelling.`;
      default: return `The story of the ${n} ends in ${era().name}.`;
    }
  }

  // ---------- simulation step ----------
  function step(h, env) {
    const p = pressures(env);
    state._p = p;
    const b = beat();
    const db = h / b; // beats elapsed

    // Ongoing modifiers.
    for (const m of state.mods) {
      if (m.perBeat) for (const k in m.perBeat) {
        if (k === 'pop') state.population *= Math.max(0, 1 + m.perBeat.pop * db);
        else if (k === 'progress') state.progress = Math.max(0, state.progress + m.perBeat.progress * db);
        else addStat(k, m.perBeat[k] * db);
      }
    }
    state.mods = state.mods.filter((m) => m.until > state.year);

    // Environment harm.
    // People adapt to hardship they live with: long exposure softens harm (up to 45%), and fades in calm times.
    state.adapt = clamp((state.adapt || 0) + (p.stress > 0.15 ? 0.012 * p.stress : -0.004) * db, 0, 0.45);
    const ad = 1 - state.adapt;
    const heat = p.heat * mitigated('heat') * ad, cold = p.cold * mitigated('cold') * ad;
    const tidal = p.tidal * mitigated('tidal') * ad, sky = p.sky * mitigated('sky');
    addStat('food', -(heat * 4 + cold * 4 + tidal * 1.5 + sky * 8) * db);
    addStat('health', -(heat * 2 + cold * 1.5 + sky * 5) * db);
    addStat('stability', -(Math.max(heat, cold, tidal) * 2.5 + p.omen * 1 + sky * 4) * db);
    addStat('faith', (p.omen * 1.5 + Math.max(heat, cold) * 1) * db);
    addStat('ecology', -(heat * 1 + tidal * 1) * db);

    // Drift toward era baselines (recovery).
    const i = state.eraIndex;
    const base = {
      food: 55, health: 40 + i * 4, stability: 50, knowledge: 15 + i * 7, cohesion: 50,
      faith: Math.max(20, 60 - Math.max(0, i - 4) * 5), ecology: i < 6 ? 80 : Math.max(25, 80 - (i - 5) * 9),
    };
    for (const k of STAT_KEYS) addStat(k, (base[k] - state.stats[k]) * Math.min(0.6, 0.08 * db));

    // Population (logistic) plus famine and suffocation deaths.
    const e = era();
    const K = e.capacity * (0.3 + state.stats.food / 70) * (0.5 + state.stats.health / 100) * (1 - sky * 0.9);
    const r = e.growth * (0.5 + state.stats.health / 100);
    const P = state.population;
    state.population = Math.max(0, P + r * P * (1 - P / Math.max(1, K)) * h);
    if (state.stats.food < 20) state.population *= Math.max(0, 1 - ((20 - state.stats.food) / 20) * 0.03 * db);
    if (sky > 0.3) state.population *= Math.max(0, 1 - (sky - 0.3) ** 2 * 0.15 * db);
    state.peakPopulation = Math.max(state.peakPopulation, state.population);

    // Progress through the era.
    const s = state.stats;
    let pace = 1 + (s.knowledge - base.knowledge) / 60 + (s.stability - 50) / 150 + (s.cohesion - 50) / 300 - Math.max(0, s.faith - 70) / 200;
    pace = clamp(pace, 0.2, 3) * (1 - 0.4 * p.stress) + relicPace();
    for (const m of state.mods) if (m.pace) pace *= m.pace;
    state.progress += (h / e.typicalYears) * Math.max(0.35, pace);

    // Scheduled follow-ups and relic events.
    const due = state.scheduled.filter((x) => x.at <= state.year);
    state.scheduled = state.scheduled.filter((x) => x.at > state.year);
    for (const d of due) {
      if (!state.alive) break;
      if (d.relic) { fireRelicEvent(d.relic, d.kind); continue; }
      const def = EVENT_INDEX[d.id];
      if (def && eligible(def, p, { forced: true })) fire(def, 'cascade');
    }

    // Real-history chronology: fire every track event whose date has been reached, in order.
    if (state.track !== 'myth') {
      const hy = histYear();
      const tol = (era().dates[1] - era().dates[0]) * 0.01;
      while (state.alive && state.trackCursor < TRACK.length && TRACK[state.trackCursor].date <= hy) {
        // Wait while a track event is open, so its outcome can unlock or block the next ones; but history
        // doesn't wait forever: once the next dated event is overdue, the open one resolves as recorded.
        const open = state.pending.filter((x) => x.source === 'history');
        if (open.length) {
          if (TRACK[state.trackCursor].date + tol > hy) break;
          for (const inst of open) resolve(inst, inst.defaultChoice, false);
        }
        const def = TRACK[state.trackCursor++];
        if (def.track !== state.track || state.fired[def.id] !== undefined) continue;
        if (def.chained && !state.unlocked[def.id]) continue;
        if (eligible(def, p, { forced: true })) fire(def, 'history');
      }
    }

    clampToHistory();

    // Random events.
    if (state.alive) {
      const lambda = e.eventRate * h * (1 + 2 * p.stress);
      const n = rng.poisson(lambda);
      for (let k = 0; k < n && state.alive; k++) {
        const pool = EVENTS.filter((d) => eligible(d, p));
        const def = rng.weighted(pool, (d) => weightOf(d, p));
        if (def) fire(def, 'random');
      }
    }

    // The witness's window closes.
    for (const inst of [...state.pending]) if (state.alive && inst.deadline <= state.year) resolve(inst, inst.defaultChoice, false);

    if (!state.alive) return;

    // Collapse and extinction.
    if (state.population < 40) return endCiv('extinction');
    const collapseRisk = s.stability < 10 && (s.food < 15 || s.cohesion < 12);
    if (collapseRisk && !state.pending.some((x) => x.id === 'collapse')) {
      const last = state.fired.collapse;
      if (last === undefined || state.year - last > 8 * b) fire(EVENT_INDEX.collapse, 'forced');
    }

    // Era advance (with gate events).
    if (state.progress >= 1) {
      // Milestones: real-history events that must play out before this era can end (in data order).
      const ms = EVENTS.find((d) => d.milestone && !d.track && (d.era?.[1] ?? d.era?.[0]) === state.eraIndex && state.fired[d.id] === undefined && eligible(d, p, { forced: true }));
      if (ms) {
        if (!state.pending.some((x) => x.id === ms.id)) fire(ms, 'milestone');
        state.progress = Math.min(state.progress, 1.2);
        return;
      }
      if (e.gate && !has(e.gate)) {
        if (!state.pending.some((x) => x.id === e.gateEvent) && !state.scheduled.some((x) => x.id === e.gateEvent)) {
          const g = EVENT_INDEX[e.gateEvent];
          const last = state.fired[g.id];
          if (last === undefined || state.year - last > 4 * b) fire(g, 'gate');
        }
        state.progress = Math.min(state.progress, 1.2);
      } else if (state.eraIndex < ERAS.length - 1) {
        advanceEra();
      } else if (!has('ark-ready-fired')) {
        state.flags['ark-ready-fired'] = state.year;
        fire(EVENT_INDEX['ark-ready'], 'gate');
      }
    }
  }

  // ---------- public API ----------
  const api = {
    tick(dtYears, env = {}) {
      out = { events: [], resolved: [], eraChanged: null, ended: null };
      if (!state.alive || !(dtYears > 0)) { const r = out; out = null; return r; }
      state.lastEnv = env;
      if (env.collision) endCiv('collision');
      else if ((env.atmosphereLoss ?? 0) >= 1) endCiv('atmosphere-stripped');
      let remaining = dtYears;
      while (remaining > 1e-9 && state.alive) {
        const maxStep = Math.max(0.05, Math.min(era().window / 4, beat()));
        const h = Math.min(remaining, maxStep);
        state.year += h;
        remaining -= h;
        step(h, env);
      }
      state.rngState = rng.state;
      const r = out; out = null;
      return r;
    },

    getState() {
      const e = era();
      return {
        year: Math.round(state.year),
        age: Math.round(state.year - state.startYear),
        historicalYear: Math.round(histYear()), // calendar year on the real-history track (negative = BCE)
        track: state.track,
        names: { ...state.names },
        leader: state.leader,
        era: { id: e.id, name: e.name, index: e.index, blurb: e.blurb, progress: Math.min(1, state.progress) },
        population: Math.round(state.population),
        stats: { ...state.stats },
        flags: Object.keys(state.flags),
        mods: state.mods.map((m) => ({ id: m.id, label: m.label, until: Math.round(m.until) })),
        pressures: { ...(state._p || pressures({})) },
        influence: state.unlimitedInfluence ? Infinity : Math.round(state.influence * 10) / 10,
        figures: { ...state.figures },
        relics: state.relics.map((r) => ({ id: r.id, name: RELICS[r.id].name, status: r.status })),
        alive: state.alive,
        endCause: state.endCause,
      };
    },

    getPending() { return state.pending.map(publicEvent); },
    getTimeline() { return state.timeline.slice(); },

    intervene(uid, choiceId) {
      const inst = state.pending.find((e) => e.uid === uid);
      if (!inst) return { ok: false, reason: 'not-pending' };
      const c = inst.choices.find((x) => x.id === choiceId);
      if (!c) return { ok: false, reason: 'no-such-choice' };
      if (!state.unlimitedInfluence && c.cost > state.influence) return { ok: false, reason: 'not-enough-influence' };
      if (!state.unlimitedInfluence) state.influence -= c.cost;
      out = { events: [], resolved: [], eraChanged: null, ended: null };
      const entry = resolve(inst, choiceId, !c.default);
      const r = out; out = null;
      state.rngState = rng.state;
      return { ok: true, outcome: entry, followUps: r };
    },

    introduceRelic,

    // Apply an effect object directly (small nudges from the game's own actions). Same shape as event effects.
    applyNudge(fx) {
      out = { events: [], resolved: [], eraChanged: null, ended: null };
      applyEffects(fx, { eventId: 'nudge' });
      const r = out; out = null;
      state.rngState = rng.state;
      return r;
    },

    // Fire a specific event now (e.g. a sky crisis detected by the physics side). Returns the pending event.
    trigger(id) {
      const def = EVENT_INDEX[id];
      if (!def || !state.alive) return null;
      out = { events: [], resolved: [], eraChanged: null, ended: null };
      const inst = fire(def, 'external');
      out = null;
      state.rngState = rng.state;
      return state.pending.some((e) => e.uid === inst.uid) ? publicEvent(inst) : null;
    },

    // The witness (or an NPC) uses or shows an item. Effects depend on how anachronistic it is.
    useItem(itemId, verb) {
      const it = ITEMS[itemId];
      if (!it || !state.alive) return { ok: false };
      const how = perceive(itemId, state.eraIndex);
      const base = it.onUse?.[verb] || {};
      const fx = { ...base };
      const learned = [];
      if (how === 'advanced' || how === 'familiar') {
        const chance = how === 'familiar' ? 0.5 : clamp(0.15 + state.stats.knowledge / 200, 0, 0.6);
        for (const f of it.teaches || []) if (!has(f) && (it.needs || []).every(has) && rng.chance(chance)) learned.push(f);
        if (how === 'advanced') for (const k in base) fx[k] = base[k] * 1.5;
      } else {
        fx.faith = (fx.faith || 0) + (how === 'divine' ? 5 : 3);
        fx.knowledge = (fx.knowledge || 0) + (how === 'wondrous' ? 2 : 0);
      }
      fx.flags = learned;
      applyEffects(fx, { eventId: 'item:' + itemId });
      state.rngState = rng.state;
      return { ok: true, perceived: how, learned, effects: fx };
    },
    end(cause = 'unknown') {
      out = { events: [], resolved: [], eraChanged: null, ended: null };
      endCiv(cause);
      const r = out.ended || archiveRecord(); out = null;
      return r;
    },
    archiveRecord,

    on(type, cb) { (listeners[type] ||= []).push(cb); return () => api.off(type, cb); },
    off(type, cb) { listeners[type] = (listeners[type] || []).filter((x) => x !== cb); },

    toJSON() { state.rngState = rng.state; const s = { ...state }; delete s._p; return structuredClone(s); },
  };
  return api;
}

function publicEvent(inst) {
  return {
    uid: inst.uid, id: inst.id, date: inst.date, figure: inst.figure, title: inst.title, text: inst.text, big: inst.big, tags: inst.tags,
    era: inst.era, year: Math.round(inst.year), deadline: Math.round(inst.deadline * 10) / 10,
    choices: inst.choices.map((c) => ({ ...c })), defaultChoice: inst.defaultChoice,
  };
}

// Which relics a civilization that peaked at eraIndex could pass on.
export function relicsFor(eraIndex) {
  return Object.values(RELICS).filter((r) => r.era <= eraIndex).map((r) => ({ id: r.id, name: r.name, era: r.era, blurb: r.blurb }));
}
