// NPC minds: ordinary people whose thoughts are generated from what they need, feel, believe and
// remember, not from a script. Historical figures are separate (figures.js); these are everyone else.
//
//   const minds = createMinds({ seed, voice? })
//   minds.spawn(n, civ.getState(), { region? })   -> NPC records (the game owns their position)
//   minds.tick(dtYears, civ.getState(), tickResult) -> feed every civ.tick() result so people live through events
//   minds.think(id)            -> { text, topic, mood } a fresh unscripted thought
//   minds.react(id, stimulus)  -> thought about something seen: { kind: 'item'|'sky'|'npc'|'witness', itemId?, perceived? }
//   minds.describe(id)         -> compact prompt for an optional language model to voice the thought
//   minds.thinkVoiced(id)      -> Promise of a thought voiced by opts.voice(prompt), falling back to the grammar
//   minds.get(id), minds.all(), minds.toJSON(), createMinds.fromJSON(json, opts)

import { createRng } from './rng.js';
import { word } from './names.js';
import { EVENT_INDEX } from './events/index.js';
import { ITEMS, perceive } from './items.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const ROLES = [
  ['hunter', 'gatherer', 'toolmaker', 'storyteller', 'healer'],
  ['farmer', 'herder', 'potter', 'weaver', 'healer'],
  ['farmer', 'scribe', 'priest', 'smith', 'soldier', 'merchant', 'potter'],
  ['farmer', 'soldier', 'scribe', 'merchant', 'smith', 'official', 'slave', 'teacher'],
  ['peasant', 'monk', 'soldier', 'merchant', 'artisan', 'scholar', 'boatman'],
  ['peasant', 'printer', 'sailor', 'merchant', 'artisan', 'scholar', 'soldier'],
  ['mill worker', 'miner', 'engineer', 'clerk', 'farmer', 'soldier', 'teacher'],
  ['factory worker', 'clerk', 'nurse', 'soldier', 'engineer', 'telephone operator', 'farmer'],
  ['engineer', 'clerk', 'nurse', 'teacher', 'driver', 'scientist', 'farmer'],
  ['programmer', 'nurse', 'teacher', 'driver', 'scientist', 'shop worker', 'farmer'],
  ['habitat technician', 'pilot', 'botanist', 'medic', 'teacher', 'engineer'],
];

// Era vocabulary: the same worry sounds different in each age.
const LEX = [
  { food: ['meat', 'roots', 'marrow', 'berries'], home: 'the cave', ruler: 'the elders', learned: 'the old ones', god: 'the spirits', money: 'shells', far: 'the lands beyond the hills' },
  { food: ['grain', 'goat milk', 'beans', 'porridge'], home: 'the hut', ruler: 'the headman', learned: 'the elders', god: 'the earth mother', money: 'grain', far: 'the next valley' },
  { food: ['bread', 'barley', 'dates', 'fish'], home: 'my house by the canal', ruler: 'the king', learned: 'the scribes', god: 'the temple gods', money: 'silver', far: 'the other cities' },
  { food: ['millet', 'bread', 'olives', 'rice'], home: 'my village', ruler: 'the emperor', learned: 'the philosophers', god: 'Heaven', money: 'coins', far: 'the frontier' },
  { food: ['bread', 'rice', 'turnips', 'salted fish'], home: 'the village', ruler: 'the lord', learned: 'the monks', god: 'God', money: 'coppers', far: 'the next province' },
  { food: ['bread', 'potatoes', 'rice', 'pickled cabbage'], home: 'my lodgings', ruler: 'the crown', learned: 'the scholars', god: 'God', money: 'silver', far: 'the lands over the sea' },
  { food: ['bread', 'potatoes', 'tea', 'cheap gin'], home: 'the tenement', ruler: 'the government', learned: 'the professors', god: 'God', money: 'wages', far: 'the colonies' },
  { food: ['tinned meat', 'bread', 'soup', 'rice'], home: 'the flat', ruler: 'the government', learned: 'the experts', god: 'God', money: 'wages', far: 'the front' },
  { food: ['canned beans', 'rice', 'bread', 'coffee'], home: 'the apartment', ruler: 'the government', learned: 'the scientists', god: 'God', money: 'my salary', far: 'the other bloc' },
  { food: ['noodles', 'takeaway', 'coffee', 'rice'], home: 'my flat', ruler: 'the politicians', learned: 'the scientists', god: 'the universe', money: 'my savings', far: 'the other side of the world' },
  { food: ['algae bread', 'hydroponic greens', 'protein paste', 'coffee'], home: 'my module', ruler: 'the council', learned: 'the engineers', god: 'whatever is out there', money: 'credits', far: 'the habitats' },
];

const BELIEFS = ['sunsDivine', 'rulerJust', 'endNear', 'learningGood', 'strangersDanger', 'fateFixed'];
const NEEDS = ['hunger', 'safety', 'warmth', 'rest', 'belonging', 'meaning'];

// Thought grammar. Each topic has openers (by mood), cores (by subject) and closers (by personality).
// Slots: {food} {home} {ruler} {learned} {god} {money} {far} {sunA} {sunB} {name} {friend} {event} {item} {role}
const G = {
  open: {
    low: ['Another long day.', 'Hm.', 'I can\'t sleep.', 'Nobody says it, but'],
    mid: ['Hm.', 'Well.', 'Sometimes I think'],
    high: ['What a morning.', 'Ha.', 'I feel good today, and still'],
  },
  hunger: ['when did I last eat {food}?', 'the children ask for {food} and I lie to them.', 'my belly has a voice of its own today.', 'if I had some {money} I would buy {food}, all of it.', 'the store of {food} is lower than they say.'],
  safety: ['the roads are not safe any more.', 'I sleep with something sharp near the door.', 'someone was taken last night, and {ruler} did nothing.', 'every stranger looks like a thief to me now.'],
  warmth: ['the cold gets into the bones of {home}.', 'it is too hot to work, too hot to sleep.', '{sunB} is cruel this season.', 'we burned the last of the wood.'],
  rest: ['my hands ache from work.', 'one more day like this and I\'ll drop.', 'I dreamt I was sleeping, and woke up tired.'],
  belonging: ['nobody in {home} talks to me any more.', 'I miss {friend}.', 'I wish I had someone to share {food} with.', 'everyone here has a family but me.'],
  meaning: ['what is all this for?', 'does {god} even see us?', 'I want to make something that outlasts me.', 'my grandmother knew why we live. I have forgotten.'],
  memory: ['I still remember {event}.', 'since {event}, nothing has been the same.', 'they say {event} was meant to be. I don\'t believe it.', 'my father spoke of {event} until the day he died.', 'I dream about {event}.'],
  sky: ['{sunA} and {sunB} are too close. It feels wrong.', 'the sky burned again last night.', 'if {sunB} comes any nearer, what will be left of us?', 'my grandmother said the suns would dance. Now I see what she meant.', 'the light is strange today, like the world is holding its breath.'],
  belief: {
    sunsDivine: ['the suns are watching us, I know it.', 'maybe the suns are just fire, and nobody is listening.'],
    rulerJust: ['{ruler} will see us right.', '{ruler} cares nothing for people like me.'],
    endNear: ['the end is coming, and soon.', 'people always say the end is coming. It never does.'],
    learningGood: ['I want my children to learn what {learned} know.', 'too much learning makes people proud and useless.'],
    strangersDanger: ['strangers bring sickness and knives.', 'the newcomers are not so different from us.'],
    fateFixed: ['what will be, will be.', 'we can change things if we try.'],
  },
  idle: ['I should fix the roof.', 'that bird has the same song every morning.', 'what is {far} really like?', 'one day I\'ll see {far}.', 'as a {role}, I have seen enough to know people never change.', 'I like the smell of rain.', 'maybe tomorrow will be better.', 'my knee says it\'ll rain.'],
  item: {
    familiar: ['a {item}. Useful. I could use one.', 'that {item} has seen better days.'],
    advanced: ['what is this {item}? I think I could work out how it\'s made.', 'a {item}! I\'ve heard of such things, but never seen one.'],
    wondrous: ['this {item} can\'t be made by human hands.', 'I\'m afraid to touch the {item}, and afraid not to.'],
    divine: ['the {item} is a gift from {god}. I must kneel.', 'a thing from the sky. A sign. A sign of what?'],
  },
  witness: ['someone is watching us. I feel it.', 'there is a presence here that is not of this world.', 'I have the oddest feeling of being seen.'],
  close: {
    neurotic: [' I can\'t bear it.', ' What if it gets worse?', ''],
    agreeable: [' I hope the others are all right.', ' We\'ll manage, together.', ''],
    extravert: [' I must tell someone.', ' I\'ll ask around.', ''],
    open: [' Strange, isn\'t it?', ' I want to understand.', ''],
    stoic: ['', '', ' So it goes.'],
  },
};

export function createMinds(opts = {}, restore = null) {
  const rng = createRng(opts.seed ?? 7);
  const st = restore ? structuredClone(restore) : { uid: 0, npcs: {}, rngState: 0 };
  if (restore) rng.state = st.rngState;
  let civ = null; // latest civ state

  const lex = () => LEX[civ?.era?.index ?? 0];

  function spawn(n, civState, { region } = {}) {
    civ = civState;
    const out = [];
    for (let i = 0; i < n; i++) {
      const id = 'npc' + ++st.uid;
      const p = () => clamp(rng.range(0, 1) * 0.6 + rng.range(0, 1) * 0.4, 0, 1);
      const npc = {
        id, name: word(rng, 2, 3), age: rng.int(16, 70), region: region || null,
        role: rng.pick(ROLES[civState.era.index]),
        personality: { openness: p(), conscientiousness: p(), extraversion: p(), agreeableness: p(), neuroticism: p() },
        needs: Object.fromEntries(NEEDS.map((k) => [k, rng.range(0.1, 0.5)])),
        mood: { valence: rng.range(-0.2, 0.4), arousal: rng.range(0.2, 0.6) },
        beliefs: initialBeliefs(civState),
        memories: [],
        friends: [],
        recent: [],
        lastThought: null,
      };
      st.npcs[id] = npc;
      out.push(npc);
    }
    // A few friendships so belonging has faces.
    const ids = Object.keys(st.npcs);
    for (const npc of out) for (let k = 0; k < 2 && ids.length > 1; k++) { const f = rng.pick(ids); if (f !== npc.id && !npc.friends.includes(f)) npc.friends.push(f); }
    st.rngState = rng.state;
    return out;
  }

  function initialBeliefs(c) {
    const s = c.stats, i = c.era.index;
    const j = () => rng.range(-0.25, 0.25);
    return {
      sunsDivine: clamp((s.faith - 40) / 50 - i * 0.06 + j(), -1, 1),
      rulerJust: clamp((s.stability - 45) / 50 + j(), -1, 1),
      endNear: clamp((c.pressures?.omen ?? 0) * 1.5 - 0.3 + j(), -1, 1),
      learningGood: clamp((s.knowledge - 30) / 50 + j(), -1, 1),
      strangersDanger: clamp((50 - s.cohesion) / 50 + j(), -1, 1),
      fateFixed: clamp((s.faith - 50) / 60 - i * 0.04 + j(), -1, 1),
    };
  }

  // People live through history: needs follow the civilization's stats, events become memories.
  function tick(dt, civState, tickResult) {
    civ = civState;
    const s = civState.stats, pr = civState.pressures || {};
    const target = {
      hunger: clamp(1 - s.food / 70, 0, 1), safety: clamp(1 - s.stability / 70, 0, 1),
      warmth: clamp(Math.max(pr.heat || 0, pr.cold || 0) * 1.2, 0, 1), rest: 0.3,
      belonging: clamp(1 - s.cohesion / 80, 0, 1), meaning: clamp(0.6 - s.faith / 200 - s.knowledge / 300, 0, 1),
    };
    const resolved = tickResult?.resolved || [];
    for (const npc of Object.values(st.npcs)) {
      for (const k of NEEDS) npc.needs[k] = clamp(npc.needs[k] + (target[k] + rng.range(-0.1, 0.1) - npc.needs[k]) * 0.3, 0, 1);
      const pain = NEEDS.reduce((a, k) => a + npc.needs[k], 0) / NEEDS.length;
      npc.mood.valence = clamp(npc.mood.valence * 0.7 + (0.4 - pain) * 0.6 - npc.personality.neuroticism * 0.1 + rng.range(-0.1, 0.1), -1, 1);
      npc.mood.arousal = clamp(npc.mood.arousal * 0.7 + (pr.omen || 0) * 0.3 + rng.range(-0.05, 0.1), 0, 1);
      for (const m of npc.memories) m.salience *= Math.pow(0.97, Math.max(1, dt));
      npc.memories = npc.memories.filter((m) => m.salience > 0.05).slice(-12);
      for (const r of resolved) remember(npc, r);
      npc.age += dt;
    }
    st.rngState = rng.state;
  }

  function remember(npc, r) {
    const def = EVENT_INDEX[r.id];
    const tags = def?.tags || [];
    // Not everyone hears of everything; big events reach most people.
    if (!rng.chance(r.big ? 0.8 : 0.3)) return;
    const bad = tags.some((t) => ['war', 'plague', 'famine', 'collapse', 'disaster'].includes(t));
    const emotion = bad ? -rng.range(0.4, 1) : rng.range(0.1, 0.7);
    npc.memories.push({ about: r.title, id: r.id, emotion, salience: r.big ? 1 : 0.6, year: r.year });
    const b = npc.beliefs, d = 0.1 + npc.personality.openness * 0.1;
    if (tags.includes('plague') || tags.includes('disaster')) { b.fateFixed += d; b.endNear += d / 2; }
    if (tags.includes('war')) { b.strangersDanger += d; b.rulerJust -= d / 2; }
    if (tags.includes('science') || tags.includes('discovery')) b.learningGood += d;
    if (tags.includes('faith')) b.sunsDivine += d;
    if (tags.includes('sky')) { b.endNear += d; b.sunsDivine += d / 2; }
    if (r.intervened) npc.memories.push({ about: 'the feeling that something unseen took a hand', id: 'witness', emotion: 0.2, salience: 0.5, year: r.year });
    for (const k of BELIEFS) b[k] = clamp(b[k], -1, 1);
  }

  function vars(npc, extra = {}) {
    const L = lex();
    const friend = npc.friends.length ? st.npcs[rng.pick(npc.friends)]?.name : 'my brother';
    return { food: rng.pick(L.food), home: L.home, ruler: L.ruler, learned: L.learned, god: L.god, money: L.money, far: L.far,
      sunA: civ?.names?.sunA || 'the bright sun', sunB: civ?.names?.sunB || 'the other sun', name: npc.name, friend, role: npc.role, ...extra };
  }

  function chooseTopic(npc, stimulus) {
    if (stimulus) return stimulus.kind;
    const pr = civ?.pressures || {};
    const P = npc.personality;
    const cands = [];
    for (const k of NEEDS) cands.push([k, npc.needs[k] ** 2 * (k === 'meaning' ? 0.8 + P.openness : 1.5)]);
    const top = npc.memories.reduce((a, m) => (m.salience > (a?.salience || 0) ? m : a), null);
    if (top) cands.push(['memory', top.salience * (0.5 + Math.abs(top.emotion)) * (0.6 + P.neuroticism)]);
    cands.push(['sky', (pr.omen || 0) * 1.5 + (pr.heat || 0) * 0.5]);
    cands.push(['belief', 0.35 + P.openness * 0.3]);
    cands.push(['idle', 0.35 + P.openness * 0.2]);
    // Don't dwell on the same topic forever.
    const w = cands.map(([k, v]) => [k, v * (npc.recent.includes(k) ? 0.35 : 1)]);
    return rng.weighted(w, (x) => x[1])[0];
  }

  function tone(npc) {
    const P = npc.personality;
    const best = [['neurotic', P.neuroticism], ['agreeable', P.agreeableness], ['extravert', P.extraversion], ['open', P.openness], ['stoic', 1 - P.neuroticism]]
      .sort((a, b) => b[1] - a[1])[0][0];
    return rng.pick(G.close[best]);
  }

  function compose(npc, topic, stimulus) {
    let core, extra = {};
    switch (topic) {
      case 'memory': {
        const m = rng.weighted(npc.memories, (x) => x.salience);
        extra.event = m ? m.about.replace(/^The /, 'the ') : 'the old days';
        core = rng.pick(G.memory);
        break;
      }
      case 'belief': {
        const k = rng.weighted(BELIEFS, (b) => 0.2 + Math.abs(npc.beliefs[b]));
        core = G.belief[k][npc.beliefs[k] >= 0 ? 0 : 1];
        break;
      }
      case 'item': {
        const it = ITEMS[stimulus.itemId];
        const how = stimulus.perceived || (it ? perceive(it.id, civ?.era?.index ?? 0) : 'familiar');
        extra.item = it ? it.name.toLowerCase() : 'thing';
        core = rng.pick(G.item[how]);
        break;
      }
      case 'witness': core = rng.pick(G.witness); break;
      default: core = rng.pick(G[topic] || G.idle);
    }
    const band = npc.mood.valence < -0.2 ? 'low' : npc.mood.valence > 0.3 ? 'high' : 'mid';
    const opener = rng.chance(0.35) ? rng.pick(G.open[band]) : '';
    if (/[.!?]$/.test(opener) || !opener) core = core.charAt(0).toUpperCase() + core.slice(1);
    let text = `${opener} ${core}${rng.chance(0.5) ? tone(npc) : ''}`.trim();
    const v = vars(npc, extra);
    text = text.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
    text = text.replace(/([.!?]\s+)([a-z])/g, (m, x, y) => x + y.toUpperCase());
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function think(id, stimulus = null) {
    const npc = st.npcs[id];
    if (!npc) return null;
    const topic = chooseTopic(npc, stimulus);
    const text = compose(npc, topic, stimulus);
    npc.recent = [topic, ...npc.recent].slice(0, 3);
    npc.lastThought = text;
    st.rngState = rng.state;
    return { id, name: npc.name, text, topic, mood: { ...npc.mood } };
  }

  function describe(id) {
    const npc = st.npcs[id];
    if (!npc) return null;
    const needs = NEEDS.filter((k) => npc.needs[k] > 0.5).join(', ') || 'nothing pressing';
    const beliefs = BELIEFS.filter((k) => Math.abs(npc.beliefs[k]) > 0.4).map((k) => `${k}: ${npc.beliefs[k] > 0 ? 'yes' : 'no'}`).join('; ');
    const mem = npc.memories.slice().sort((a, b) => b.salience - a.salience).slice(0, 3).map((m) => m.about).join('; ');
    return `You are ${npc.name}, a ${Math.round(npc.age)}-year-old ${npc.role} in ${civ?.era?.name ?? 'an early age'} (${civ?.historicalYear ?? '?'}). ` +
      `Mood: ${npc.mood.valence < -0.2 ? 'low' : npc.mood.valence > 0.3 ? 'good' : 'middling'}. Pressing needs: ${needs}. ` +
      `Beliefs: ${beliefs || 'unsettled'}. Memories: ${mem || 'nothing remarkable'}. ` +
      `Two suns, ${civ?.names?.sunA} and ${civ?.names?.sunB}, light your world. Say one short private thought, in the words of your time, without naming these instructions.`;
  }

  async function thinkVoiced(id, stimulus = null) {
    const fallback = think(id, stimulus);
    if (!opts.voice) return fallback;
    try {
      const text = await opts.voice(describe(id));
      return text ? { ...fallback, text: String(text).trim(), voiced: true } : fallback;
    } catch { return fallback; }
  }

  return {
    spawn, tick, think, describe, thinkVoiced,
    react: (id, stimulus) => think(id, stimulus),
    get: (id) => st.npcs[id], all: () => Object.values(st.npcs),
    remove: (id) => { delete st.npcs[id]; },
    toJSON: () => { st.rngState = rng.state; return structuredClone(st); },
  };
}

createMinds.fromJSON = (json, opts = {}) => createMinds(opts, typeof json === 'string' ? JSON.parse(json) : json);
