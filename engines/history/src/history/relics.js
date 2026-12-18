// Relics: one item the witness carries from a fallen civilization into the next.
// Ids match the game's src/relics.js. How a relic lands depends on its "gap":
// how many eras ahead of the receiving civilization it is.
//   gap <= 0  : ordinary, a curiosity
//   gap 1..2  : can be reverse-engineered
//   gap 3..4  : partly understood, mostly inspires
//   gap >= 5  : incomprehensible, likely worshipped
//
// The `item` block is for the 3D interaction system: physical properties and verbs.

const seen = (...levels) => (gap) => levels[Math.max(0, Math.min(levels.length - 1, Math.floor((gap + 1) / 2)))];

export const RELICS = {
  chart: {
    id: 'chart', name: 'Star chart', era: 5, pace: 0.6, blurb: 'A chart of both suns\' paths across a century.',
    seenAs: seen('an old sky map', 'a map of the heavens drawn by a god', 'a sacred tapestry of the two suns'),
    unlocks: [{ flag: 'astronomy' }, { flag: 'orbital-science', era: 4 }, { flag: 'navigation', era: 3 }],
    tagWeights: { sky: 1.5, science: 1.3 },
    item: { material: 'vellum', massKg: 0.3, size: [0.8, 0.6, 0.002], durability: 0.3, verbs: ['unroll', 'read', 'copy', 'burn', 'hang'], fragile: true },
  },
  blade: {
    id: 'blade', name: 'Steel blade', era: 4, pace: 0.8, weapon: true, blurb: 'A forged steel sword, sharper than any bronze.',
    seenAs: seen('a fine sword', 'a blade that never dulls', 'a sliver of a fallen star'),
    unlocks: [{ flag: 'iron', era: 1 }, { flag: 'metallurgy', era: 2 }],
    tagWeights: { war: 1.6 },
    item: { material: 'steel', massKg: 1.2, size: [0.9, 0.05, 0.01], durability: 0.95, verbs: ['wield', 'strike', 'cut', 'study', 'melt', 'bury'], edge: true },
  },
  scroll: {
    id: 'scroll', name: 'Scroll of letters', era: 2, pace: 0.7, blurb: 'An alphabet with a primer, written to be learnt.',
    seenAs: seen('a written scroll', 'marks that seem to speak', 'patterns of power'),
    unlocks: [{ flag: 'proto-writing' }, { flag: 'writing', era: 0 }],
    tagWeights: { culture: 1.3, science: 1.2 },
    item: { material: 'papyrus', massKg: 0.2, size: [0.3, 0.05, 0.05], durability: 0.25, verbs: ['unroll', 'read', 'copy', 'burn'], fragile: true },
  },
  book: {
    id: 'book', name: 'Encyclopedia', era: 5, pace: 1.0, blurb: 'A printed compendium of science, medicine and engineering.',
    seenAs: seen('a heavy book', 'a book of impossible knowledge', 'a sacred object covered in tiny marks'),
    unlocks: [{ flag: 'writing', era: 1 }, { flag: 'mathematics', era: 2 }, { flag: 'printing', era: 3 }, { flag: 'germ-theory', era: 3 }, { flag: 'scientific-method', era: 3 }],
    tagWeights: { science: 1.6, discovery: 1.4, faith: 1.2 },
    item: { material: 'paper', massKg: 2.5, size: [0.3, 0.22, 0.08], durability: 0.4, verbs: ['open', 'read', 'copy', 'burn', 'hide'], fragile: false },
  },
  vaccine: {
    id: 'vaccine', name: 'Vaccine kit', era: 8, pace: 0.4, blurb: 'Sealed vials, needles and a culture of weakened disease.',
    seenAs: seen('a medicine kit', 'vials of healing water', 'glass tears of a god'),
    unlocks: [{ flag: 'hygiene' }, { flag: 'germ-theory', era: 3 }, { flag: 'vaccines', era: 5 }],
    tagWeights: { plague: 0.5, health: 1.4 },
    lifespanBeats: 30,
    item: { material: 'glass', massKg: 0.8, size: [0.25, 0.15, 0.1], durability: 0.2, verbs: ['open', 'inject', 'study', 'break'], charges: 50, fragile: true },
  },
  rifle: {
    id: 'rifle', name: 'Rifle', era: 6, pace: 0.8, weapon: true, blurb: 'A bolt-action rifle and a box of cartridges.',
    seenAs: seen('a firearm', 'a thunder-staff', 'a weapon of the gods'),
    unlocks: [{ flag: 'gunpowder', era: 3 }, { flag: 'metallurgy', era: 2 }],
    tagWeights: { war: 2.0, politics: 1.3 },
    item: { material: 'steel/wood', massKg: 4, size: [1.1, 0.07, 0.2], durability: 0.85, verbs: ['wield', 'aim', 'fire', 'reload', 'study', 'dismantle'], ammo: 60, loud: true },
  },
  engine: {
    id: 'engine', name: 'Steam engine model', era: 6, pace: 1.0, blurb: 'A working brass model of a steam engine.',
    seenAs: seen('a steam engine', 'a breathing brass beast', 'an idol that breathes'),
    unlocks: [{ flag: 'metallurgy', era: 2 }, { flag: 'steam', era: 3 }],
    tagWeights: { discovery: 1.5, industry: 1.5 },
    item: { material: 'brass', massKg: 6, size: [0.4, 0.3, 0.3], durability: 0.8, verbs: ['fuel', 'run', 'study', 'dismantle'], fuel: 'wood/coal' },
  },
  computer: {
    id: 'computer', name: 'Laptop computer', era: 9, pace: 0.5, blurb: 'A solar-charged laptop full of books, maps and lessons.',
    seenAs: seen('a computer', 'a glowing tablet that speaks', 'a window into a god\'s mind'),
    unlocks: [{ flag: 'mathematics', era: 2 }, { flag: 'scientific-method', era: 4 }, { flag: 'electricity', era: 5 }, { flag: 'computers', era: 7 }],
    tagWeights: { science: 1.8, discovery: 1.5, faith: 1.3 },
    lifespanBeats: 60,
    item: { material: 'aluminium/glass', massKg: 1.8, size: [0.35, 0.24, 0.02], durability: 0.5, verbs: ['open', 'power on', 'read', 'charge in sunlight', 'dismantle'], battery: 1, needsLight: true },
  },
  forecast: {
    id: 'forecast', name: 'Orbital forecast', era: 9, pace: 0.3, blurb: 'Printed predictions of the suns\' approaches for 2,000 years.',
    seenAs: seen('a forecast', 'a book of the suns\' future', 'a prophecy written in numbers'),
    unlocks: [{ flag: 'astronomy' }, { flag: 'doom-known', era: 6 }, { flag: 'orbital-science', era: 4 }],
    tagWeights: { sky: 2, climate: 1.2 },
    item: { material: 'paper', massKg: 1, size: [0.3, 0.21, 0.04], durability: 0.4, verbs: ['open', 'read', 'copy', 'hide'], fragile: false },
  },
};

// Builds the relic's event chain for a given gap. Effects get stronger with smaller gaps.
export function relicEventsFor(id, gap) {
  const r = RELICS[id];
  const g = Math.max(0, gap);
  const studyOK = Math.max(0.05, 1 - g * 0.18);
  const found = {
    id: `relic-${id}-found`, relic: true, big: true, title: 'A Thing Out of Time', tags: ['relic'],
    text: 'Among the {people}, someone finds {relicSeen}. Nothing like it has ever been made here.',
    choices: [
      { id: 'study', label: 'Guide the cleverest to study it', hint: g >= 5 ? 'Very far beyond them.' : 'Learn from it.', cost: 1,
        outcomes: [
          { w: studyOK, scale: { knowledge: 0.02 }, text: 'Slowly, piece by piece, they come to understand the {relic}.', effects: { knowledge: 8, relicStatus: 'understood' } },
          { w: 1 - studyOK, text: 'They cannot fathom it, but it fires their curiosity.', effects: { knowledge: 4, faith: 4, relicStatus: 'revered' } },
        ] },
      ...(r.weapon ? [{ id: 'wield', label: 'Put it in a chieftain\'s hands', hint: 'Power and conquest.', cost: 1,
        text: 'With the {relic}, {leader} is unbeatable in battle. Rivals submit or die.', effects: { stability: 10, cohesion: -8, relicStatus: 'wielded' } }] : []),
      { id: 'hide', label: 'Bury it until they are ready', hint: 'It waits.', cost: 1,
        text: 'The {relic} is buried. A future age may dig it up.', effects: { relicStatus: 'buried', next: [] } },
      { id: 'watch', label: 'Only watch', hint: 'See what they make of it.',
        outcomes: [
          { w: studyOK * 0.6, text: 'Craftsmen take the {relic} apart and learn.', effects: { knowledge: 4, relicStatus: 'understood' } },
          { w: 1, text: 'The {relic} becomes a holy object, kept in a shrine.', effects: { faith: 10, relicStatus: 'revered' } },
        ] },
    ],
  };
  const events = { found };
  events.copied = {
    id: `relic-${id}-copied`, relic: true, after: 'understood', title: 'Copies of the {relic}', tags: ['relic', 'discovery'],
    text: 'Workshops of the {people} make their first crude copies of the {relic}. The world is changing faster than it should.',
    choices: [
      { id: 'share', label: 'Let the knowledge spread freely', hint: 'Faster progress for all.', cost: 1,
        text: 'The secret spreads. Neighbours catch up; trade booms.', effects: { progress: 0.2, cohesion: 6 } },
      { id: 'watch', label: 'Only watch', text: 'One city hoards the secret and grows mighty.', effects: { progress: 0.12, cohesion: -6, stability: 4 } },
    ],
  };
  events.cult = {
    id: `relic-${id}-cult`, relic: true, after: 'revered', title: 'Keepers of the {relic}', tags: ['relic', 'faith'],
    text: 'A priesthood guards the {relic}. Pilgrims come from far away to see it.',
    choices: [
      { id: 'teach', label: 'Reveal its meaning to a young priest', hint: 'Faith becomes learning.', cost: 2,
        outcomes: [
          { w: studyOK + 0.2, text: 'The young priest understands, and the temple becomes a school.', effects: { knowledge: 10, relicStatus: 'understood' } },
          { w: 0.5, text: 'The priest is called a heretic. The cult grows stricter.', effects: { faith: 6, stability: -4 } },
        ] },
      { id: 'watch', label: 'Only watch', text: 'The cult grows rich and powerful.', effects: { faith: 10, cohesion: 4, knowledge: -2 } },
    ],
  };
  if (r.weapon) events.conquest = {
    id: `relic-${id}-conquest`, relic: true, after: 'wielded', big: true, title: 'The Conqueror with the {relic}', tags: ['relic', 'war'],
    text: '{leader} has used the {relic} to conquer every neighbour. An empire is forming centuries too early.',
    choices: [
      { id: 'rule', label: 'Turn {leader} to just rule', hint: 'An early, stable empire.', cost: 2,
        text: 'The conquered are given law and roads. The early empire endures.', effects: { stability: 12, cohesion: 6, flags: ['empire', 'roads'] } },
      { id: 'watch', label: 'Only watch', text: 'The conquest is brutal, and when {leader} dies the empire tears itself apart.',
        effects: { pop: -0.08, cohesion: -12, flags: ['empire'], newLeader: true } },
    ],
  };
  if (r.lifespanBeats) events.failing = {
    id: `relic-${id}-failing`, relic: true, after: 'understood', inBeats: [r.lifespanBeats * 0.7, r.lifespanBeats], title: 'The {relic} Fails', tags: ['relic'],
    text: 'The {relic} is wearing out. Soon it will be useless.',
    choices: [
      { id: 'record', label: 'Have scholars record everything first', hint: 'Keep what it taught.', cost: 1,
        text: 'Everything it could teach is written down before it dies.', effects: { knowledge: 6, relicStatus: 'lost' } },
      { id: 'watch', label: 'Only watch', text: 'The {relic} goes dark, and much of what it held goes with it.', effects: { relicStatus: 'lost' } },
    ],
  };
  // Map lookup by kind and by event id.
  const out = {};
  for (const k in events) { out[k] = events[k]; out[events[k].id] = events[k]; }
  return out;
}
