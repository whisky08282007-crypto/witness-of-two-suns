// NPC minds: ordinary people whose thoughts are generated from what they need, feel, believe and
// remember, not from a script. Historical figures are separate (figures.js); these are everyone else.
//
//   const minds = createMinds({ seed, voice? })
//   minds.spawn(n, civ.getState(), { region? })   -> NPC records (the game owns their position)
//   minds.tick(dtYears, civ.getState(), tickResult) -> feed every civ.tick() result so people live through events
//   minds.hear(entries)        -> pass civ.intervene(...).outcome so word of the witness's meddling spreads
//   minds.think(id)            -> { text, topic, mood } a fresh unscripted thought
//   minds.react(id, stimulus)  -> thought about something seen: { kind: 'item'|'sky'|'npc'|'witness', itemId?, perceived? }
//   minds.describe(id)         -> compact prompt for an optional language model to voice the thought
//   minds.thinkVoiced(id)      -> Promise of a thought voiced by opts.voice(prompt), falling back to the grammar
//   minds.get(id), minds.all(), minds.toJSON(), createMinds.fromJSON(json, opts)

import { createRng } from './rng.js';
import { word } from './names.js';
import { EVENT_INDEX } from './events/index.js';
import { ITEMS, perceive } from './items.js';
import { FIGURES } from './figures.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// "Ying Zheng (First Emperor of Qin)" -> "Ying Zheng"; plain names stay as they are.
const shortName = (fig) => fig.name.replace(/\s*\(.*\)$/, '');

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
  // Work talk, by role. Roles not listed fall back to idle lines.
  work: {
    hunter: ['the herds moved early this year.', 'I missed an easy throw today. The others laughed.', 'the tracks by the river were fresh. Something big.'],
    gatherer: ['the good patch of roots by the rocks is picked clean.', 'I know every bush between here and {far}.', 'the berries came late, and sour.'],
    toolmaker: ['this stone splits badly. I need the dark kind from upriver.', 'my blades are better than my father\'s. He would never say so.'],
    storyteller: ['the young ones want the story of the long walk again.', 'I changed the ending tonight and nobody noticed.', 'if I forget a story, it is gone from the world.'],
    healer: ['the fever in the third house is not breaking.', 'I don\'t know what is in this root, but it works.', 'they thank me when they live and blame me when they die.'],
    farmer: ['the field by the stream floods every spring. Every spring!', 'if the rain holds off one more week we lose the crop.', 'the seed is good this year. I can feel it in my hands.', 'the ox is getting old, and so am I.'],
    peasant: ['the lord\'s men took a third again.', 'the field by the stream floods every spring.', 'if the rain holds off one more week we lose the crop.', 'my back belongs to the plough and my grain to {ruler}.'],
    herder: ['two goats wandered off in the night.', 'the grass is thin on the high pasture.', 'a lamb was born backwards. It lived.'],
    potter: ['the kiln cracked half the batch.', 'the clay from the old pit is the best, and it is nearly gone.', 'I mark my pots so someone will know I made them.'],
    weaver: ['my fingers know the pattern better than my head.', 'the new dye runs in the rain.'],
    scribe: ['I copied the same list of grain sacks forty times today.', 'one wrong mark and a man loses his field.', 'I can read the king\'s words. The king cannot.'],
    priest: ['the offerings were thin this season.', 'people come to the temple only when they are afraid.', 'I said the words. I am not sure anyone heard.'],
    smith: ['the bellows leak again.', 'good iron sings when you strike it.', 'they want swords, always swords. I would rather make ploughs.'],
    soldier: ['we march again at first light.', 'nobody tells us why. Just where.', 'the new recruits are children.', 'I have not been paid in three months.'],
    merchant: ['prices in {far} are double what they are here.', 'the tax collector smiled at me. That is never good.', 'a ship is late. A ship is always late.'],
    official: ['the registers do not match the villages.', 'everyone above me wants numbers, everyone below wants mercy.'],
    slave: ['one day I will be free, or my children will.', 'I remember the name of my home. I say it so I don\'t forget.'],
    teacher: ['the clever pupil never works, the hard worker never learns.', 'I teach what I was taught and hope it is still true.'],
    monk: ['the bell rang for prayer and my mind was on my supper.', 'I copied a page today that nobody will read for a hundred years.'],
    artisan: ['the guild sets the price, and the price is too low.', 'my apprentice has better hands than I did.'],
    scholar: ['the examination is in spring. I know the classics backwards and still I am afraid.', 'the old books contradict each other.'],
    boatman: ['the river is low. We scrape the bottom.', 'the passengers talk as if I cannot hear.'],
    printer: ['the type is worn. Every letter E is broken.', 'we printed a pamphlet yesterday. Today the magistrate wants to know who wrote it.'],
    sailor: ['three months at sea and the biscuits crawl.', 'I have seen the stars of the other side of the world.'],
    'mill worker': ['the looms never stop, so neither do we.', 'a girl lost two fingers in the carding machine today.', 'the whistle owns my mornings.'],
    miner: ['the canary is quiet. Too quiet.', 'I have not seen daylight on a weekday since spring.', 'the gas in the lower seam worries me.'],
    engineer: ['the numbers say it will hold. The numbers are usually right.', 'one bad rivet and the whole thing goes.', 'give me a better metal and I will build you anything.'],
    clerk: ['ledgers, ledgers, ledgers.', 'the manager made a mistake and signed my name to it.'],
    'factory worker': ['the line got faster again. The pay did not.', 'they talk about a strike in the canteen.'],
    nurse: ['we ran out of clean dressings by noon.', 'he asked me to write to his mother. He did not see the reply.'],
    'telephone operator': ['I connect a hundred voices a day and know none of them.', 'I heard something on a line today I should not have.'],
    driver: ['the roads are worse every year.', 'I know every pothole in the city by name.'],
    scientist: ['the result does not replicate. Again.', 'if the data are right, we have been wrong about everything.', 'the grant runs out before the experiment does.'],
    programmer: ['it works and I don\'t know why. That scares me more than when it breaks.', 'one missing character and the whole system falls over.'],
    'shop worker': ['the customer is always right, they say. The customer is never right.'],
    'habitat technician': ['the seals on module three are weeping again.', 'air is a thing you notice only when it runs out.'],
    pilot: ['the burn was clean. The landing was not.', 'from up there the world looks like it might be all right.'],
    botanist: ['the wheat grows taller in low gravity and tastes of nothing.', 'one blight and we all starve.'],
    medic: ['bone loss again. Everyone up here is turning to chalk.'],
  },
  // Talk of the times, by era index: what ordinary people of that age actually worried about.
  times: [
    ['the old ones say the winters used to be longer.', 'another band camped at our spring. We will have to fight or move.'],
    ['the headman says we must stay and guard the fields. I miss walking.', 'they say the people in the next valley pen their animals like we pen our grain.'],
    ['the canal must be dredged again before the flood.', 'the king wants more bricks for the new temple. Always more bricks.', 'they say there are marks that can hold a person\'s words after they die.'],
    ['the census men came. Now they know how many sons I have.', 'the new coins have the emperor\'s face. He looks nothing like that.', 'they are building a road straight through the old grove.'],
    ['the pilgrims bring news from {far} and fleas.', 'the plague took half of the next village.', 'the monastery owns the mill, the bridge, and most of us.'],
    ['a printed book costs less than a cow now. Imagine.', 'they say there are lands across the ocean no one knew about.', 'the new preacher says we can read the holy words ourselves.'],
    ['the factory pays in coin, not grain. The coin buys less every month.', 'the railway goes to {far} in a day. A day!', 'my cousin went to the city and never wrote.'],
    ['they say the war will be over by winter. They said that last winter.', 'we have electric light in the street now. The moths love it.', 'a voice came out of the box on the table and sang.'],
    ['they say one bomb can burn a city. Then why do they need so many?', 'the television shows the moon up close.', 'everyone is buying refrigerators.'],
    ['the whole world talks at once now and nobody listens.', 'my job may be done by a machine next year.', 'the weather does not behave like it used to.'],
    ['the ship to the outer station leaves on the third.', 'my daughter was born under a dome. She has never felt wind.'],
  ],
  gossip: {
    low: ['{friend} has not been right since the winter.', 'I saw {friend} crying by the well. I pretended not to.', '{friend} is drinking again.'],
    mid: ['{friend} said, "{fthought}"', '{friend} told me something odd today: "{fthought}"', '{friend} keeps saying, "{fthought}" I don\'t know what to make of it.'],
    high: ['{friend} is courting someone, I am sure of it.', '{friend} laughed so hard at supper the whole room joined in.', '{friend} is the happiest I have seen in years.'],
  },
  rumour: ['people say the {event} went the way it did because something unseen took a hand.', 'an old woman swears a light stood over {home} the night of {event}.', 'they say {figure} changed course overnight, as if someone whispered to them.', 'the priests call it providence. The soldiers call it luck. I think something is watching.', 'my neighbour says history has a hand on it, like a potter on clay.'],
  figure: {
    war: ['{figure} will get us all killed.', 'my son marches for {figure}. I hope {figure} remembers his name.', 'they say {figure} never loses. Everyone loses eventually.'],
    politics: ['{figure} says the right things. They always do.', 'under {figure} the taxes went up and the roads got better.', 'I heard {figure} speak once. I believed every word for an hour.'],
    faith: ['{figure} speaks as if Heaven were listening. Maybe it is.', 'they say {figure} wept in the temple.'],
    science: ['{figure} says the world works like a clock. Then who wound it?', 'my nephew reads everything {figure} writes. I don\'t understand a word.'],
    culture: ['people quote {figure} at the market now, mostly wrongly.', 'I learned a saying of {figure}\'s by heart.'],
    any: ['what does {figure} know of people like me?', 'they say {figure} eats off gold plates.', 'I saw {figure} pass once, from a distance. Smaller than I thought.'],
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

// Historical figures think in character: lines come from their strongest traits, their documented
// agenda, and how they have answered the witness so far (state.figures from the engine).
const FG = {
  ambition: ['What I hold now is only the beginning.', 'Others are content to keep. I mean to build.', 'Someone will shape this age. Why not me?'],
  ruthlessness: ['Mercy now means more graves later.', 'Those who stand in the way have chosen their side.', 'A hard thing done quickly is a kindness.'],
  piety: ['Heaven sees what I do, even when no one else does.', 'I must be worthy of what was entrusted to me.', 'Let me act rightly, and leave the rest to Heaven.'],
  caution: ['Not yet. Not until I am sure.', 'Haste has ruined better people than me.', 'Every road has a ditch on each side.'],
  curiosity: ['There is a reason for this, and I will find it.', 'What if everyone before me was simply wrong?', 'I would give a year of my life to understand it.'],
  pride: ['They will remember my name.', 'I will not be lectured by lesser people.', 'No one else could have done this.'],
  charisma: ['They will follow if I show them where.', 'A crowd is a single heart, if you know how to speak to it.'],
  low: { ambition: 'I want nothing that is not already mine.', pride: 'My name matters less than the work.', ruthlessness: 'I cannot bring myself to harm them.', caution: 'If I wait, the moment passes. Act.' },
  turned: ['Something changed my mind, and I still cannot say what.', 'I chose differently than I meant to. I do not regret it yet.', 'A thought came to me that did not feel like my own.'],
  resisted: ['A voice keeps urging me otherwise. I will not listen.', 'Whatever is whispering to me, I know my own course.', 'They say I should yield. I never have.'],
};
const TRAIT_WORDS = { ambition: 'ambitious', ruthlessness: 'ruthless', piety: 'devout', caution: 'cautious', curiosity: 'curious', pride: 'proud', charisma: 'commanding' };
const LOW_WORDS = { ambition: 'unambitious', ruthlessness: 'gentle', piety: 'worldly', caution: 'bold', curiosity: 'incurious', pride: 'humble', charisma: 'reserved' };

// "Crown himself emperor" -> "crown myself emperor", "Usurp his nephew's throne" -> "usurp my nephew's throne".
const firstPerson = (x) => x.replace(/\b(himself|herself)\b/g, 'myself').replace(/\b(his|her)\b/g, 'my')
  .replace(/\bhe (can|is|will)\b/g, 'I $1').replace(/\blinks him\b/g, 'links me');

export function figureThought(figId, civState = null, opts = {}) {
  const fig = FIGURES[figId];
  if (!fig) return null;
  const rng = opts.rng || createRng(opts.seed ?? Math.floor(Math.random() * 1e9));
  const t = fig.traits, rec = civState?.figures?.[figId];
  const parts = [];
  // How they have answered the witness colours their thinking most.
  if (rec && (rec.turned || rec.resisted) && rng.chance(0.5)) parts.push(rng.pick(rec.resisted >= rec.turned ? FG.resisted : FG.turned));
  const strong = Object.keys(FG).filter((k) => t[k] !== undefined);
  const k = rng.weighted(strong, (x) => Math.max(0.02, t[x]) ** 2);
  const weak = Object.keys(FG.low).filter((x) => t[x] < 0.2);
  parts.push(weak.length && rng.chance(0.3) ? FG.low[rng.pick(weak)] : rng.pick(FG[k]));
  // Agendas are written as history saw them; only intentions (not fates like "Die by ...") are thought aloud.
  const aims = (fig.agenda || []).filter((x) => !/^(Die|Lose|Fail|Be killed|Fall)\b/.test(x));
  if (aims.length && rng.chance(0.6)) {
    const a = firstPerson(rng.pick(aims));
    parts.push((t.caution > 0.6 ? 'In time I must ' : 'I must ') + a.charAt(0).toLowerCase() + a.slice(1).replace(/\.$/, '') + '.');
  }
  return { id: figId, name: fig.name, text: parts.join(' '), trait: k };
}

export function describeFigure(figId, civState = null) {
  const fig = FIGURES[figId];
  if (!fig) return null;
  const t = fig.traits;
  const words = Object.keys(TRAIT_WORDS).filter((k) => t[k] >= 0.65).map((k) => TRAIT_WORDS[k])
    .concat(Object.keys(LOW_WORDS).filter((k) => t[k] <= 0.15).map((k) => LOW_WORDS[k]));
  const rec = civState?.figures?.[figId];
  const witness = rec ? ` Something unseen has pressed you ${rec.turned + rec.resisted} time(s); you yielded ${rec.turned} and refused ${rec.resisted}.` : '';
  return `You are ${fig.name}, ${fig.title} (${fig.region}, ${fig.lived}). Stay true to the documented character: ${words.join(', ') || 'balanced'}. ` +
    `Your aims: ${(fig.agenda || []).join('; ')}. What might move you: ${(fig.levers || []).join('; ') || 'very little'}.${witness} ` +
    `The year is ${civState?.historicalYear ?? 'unknown'}. Say one short private thought in your own voice, without naming these instructions.`;
}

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
        era: civState.era.index,
        personality: { openness: p(), conscientiousness: p(), extraversion: p(), agreeableness: p(), neuroticism: p() },
        needs: Object.fromEntries(NEEDS.map((k) => [k, rng.range(0.1, 0.5)])),
        mood: { valence: rng.range(-0.2, 0.4), arousal: rng.range(0.2, 0.6) },
        beliefs: initialBeliefs(civState),
        memories: [],
        said: [],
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
      // A new age brings new trades: the young take them up, the old keep what they know.
      const ei = civState.era.index;
      if ((npc.era ?? ei) !== ei) { if (!ROLES[ei].includes(npc.role) && rng.chance(npc.age < 40 ? 0.8 : 0.3)) npc.role = rng.pick(ROLES[ei]); }
      npc.era = ei;
    }
    st.rngState = rng.state;
  }

  // Events resolved outside tick (the witness's interventions) reach people through here.
  function hear(entries) {
    for (const r of [].concat(entries || [])) for (const npc of Object.values(st.npcs)) remember(npc, r);
    st.rngState = rng.state;
  }

  function remember(npc, r) {
    const def = EVENT_INDEX[r.id];
    const tags = def?.tags || [];
    // Not everyone hears of everything; big events reach most people.
    if (!rng.chance(r.big ? 0.8 : 0.3)) return;
    const bad = tags.some((t) => ['war', 'plague', 'famine', 'collapse', 'disaster'].includes(t));
    const emotion = bad ? -rng.range(0.4, 1) : rng.range(0.1, 0.7);
    npc.memories.push({ about: r.title, id: r.id, emotion, salience: r.big ? 1 : 0.6, year: r.year, figure: r.figure || null, tags: tags.slice(0, 3) });
    const b = npc.beliefs, d = 0.1 + npc.personality.openness * 0.1;
    if (tags.includes('plague') || tags.includes('disaster')) { b.fateFixed += d; b.endNear += d / 2; }
    if (tags.includes('war')) { b.strangersDanger += d; b.rulerJust -= d / 2; }
    if (tags.includes('science') || tags.includes('discovery')) b.learningGood += d;
    if (tags.includes('faith')) b.sunsDivine += d;
    if (tags.includes('sky')) { b.endNear += d; b.sunsDivine += d / 2; }
    if (r.intervened) npc.memories.push({ about: r.title, id: 'witness', emotion: 0.2, salience: 0.5 + npc.personality.openness * 0.3, year: r.year, figure: r.figure || null });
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
    cands.push(['idle', 0.25 + P.openness * 0.15]);
    cands.push(['work', G.work[npc.role] ? 0.45 + P.conscientiousness * 0.3 : 0]);
    cands.push(['times', 0.3 + P.openness * 0.2]);
    if (npc.friends.some((f) => st.npcs[f])) cands.push(['gossip', 0.15 + P.extraversion * 0.5]);
    const rumour = npc.memories.find((m) => m.id === 'witness');
    if (rumour) cands.push(['rumour', rumour.salience * (0.4 + P.openness * 0.6)]);
    const fm = npc.memories.find((m) => m.figure && FIGURES[m.figure]);
    if (fm) cands.push(['figure', fm.salience * 0.6]);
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
      case 'work': core = rng.pick(G.work[npc.role] || G.idle); break;
      case 'times': core = rng.pick(G.times[civ?.era?.index ?? 0] || G.idle); break;
      case 'gossip': {
        const f = st.npcs[rng.pick(npc.friends.filter((x) => st.npcs[x]))];
        extra.friend = f.name;
        const band = f.mood.valence < -0.2 ? 'low' : f.mood.valence > 0.3 ? 'high' : 'mid';
        const quote = band === 'mid' && f.lastCore && !['gossip', 'rumour'].includes(f.recent[0]);
        if (quote) extra.fthought = f.lastCore;
        core = rng.pick(G.gossip[band === 'mid' && !quote ? 'low' : band]);
        break;
      }
      case 'rumour': {
        const m = rng.pick(npc.memories.filter((x) => x.id === 'witness'));
        extra.event = m.about.replace(/^The /, '');
        extra.figure = m.figure && FIGURES[m.figure] ? shortName(FIGURES[m.figure]) : 'the ruler';
        core = rng.pick(G.rumour.filter((l) => m.figure || !l.includes('{figure}')));
        break;
      }
      case 'figure': {
        const m = rng.weighted(npc.memories.filter((x) => x.figure && FIGURES[x.figure]), (x) => x.salience);
        extra.figure = shortName(FIGURES[m.figure]);
        const tag = (m.tags || []).find((t) => G.figure[t]) || 'any';
        core = rng.pick(rng.chance(0.7) ? G.figure[tag] : G.figure.any);
        break;
      }
      default: core = rng.pick(G[topic] || G.idle);
    }
    const band = npc.mood.valence < -0.2 ? 'low' : npc.mood.valence > 0.3 ? 'high' : 'mid';
    let opener = rng.chance(0.35) ? rng.pick(G.open[band]) : '';
    // Run-on openers ("Sometimes I think ...") only fit plain musings, not reports or quotes.
    if (opener && !/[.!?]$/.test(opener) && !['belief', 'meaning', 'sky', 'idle', 'hunger', 'safety', 'belonging'].includes(topic)) opener = '';
    if (/[.!?]$/.test(opener) || !opener) core = core.charAt(0).toUpperCase() + core.slice(1);
    let text = `${opener} ${core}${rng.chance(0.5) ? tone(npc) : ''}`.trim();
    const v = vars(npc, extra);
    const coreFilled = core.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
    npc.lastCore = coreFilled.charAt(0).toUpperCase() + coreFilled.slice(1);
    text = text.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
    text = text.replace(/([.!?]\s+)([a-z])/g, (m, x, y) => x + y.toUpperCase());
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function think(id, stimulus = null) {
    const npc = st.npcs[id];
    if (!npc) return null;
    const topic = chooseTopic(npc, stimulus);
    npc.said ||= [];
    let text = compose(npc, topic, stimulus);
    // Never say the exact same thing twice in a row of recent thoughts.
    for (let k = 0; k < 12 && npc.said.includes(text); k++) text = compose(npc, k < 4 || stimulus ? topic : chooseTopic(npc, null), stimulus);
    npc.said = [text, ...npc.said].slice(0, 16);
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
    spawn, tick, hear, think, describe, thinkVoiced,
    react: (id, stimulus) => think(id, stimulus),
    get: (id) => st.npcs[id], all: () => Object.values(st.npcs),
    remove: (id) => { delete st.npcs[id]; },
    toJSON: () => { st.rngState = rng.state; return structuredClone(st); },
  };
}

createMinds.fromJSON = (json, opts = {}) => createMinds(opts, typeof json === 'string' ? JSON.parse(json) : json);
