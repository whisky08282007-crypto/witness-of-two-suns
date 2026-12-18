// relics.js — carrying one item from a dead civilization into the next one.
// When a civilization ends, the witness may pick one relic it had reached (minK <= its knowledge).
// The next civilization finds it early in its history. Effects use the same shape as event effects,
// and every relic sets the flag 'relic_<id>' so events in history.js can branch on it.
// Exposes W2S.relics. See DESIGN.md.
(function (W2S) {
  const R = (id, name, minK, text, found, eff) => ({ id, name, minK, text, found, eff });
  const RELICS = [
    R('chart', 'A star chart', 5, 'Stone tablets mapping how the two suns pull on each other.',
      'Herders find carved tablets in a cave. The priests who learn to read them can tell when the sky will turn.', { res: 20, flag: 'astronomy' }),
    R('blade', 'A bronze blade', 14, 'A sword far harder than anything a stone-age people can make.',
      'A chieftain digs up a blade no one can match. He becomes the first king.', { stab: 10, pop: 1.2, K: 2 }),
    R('scroll', 'A library scroll', 26, 'Mathematics and philosophy from a civilization that had both.',
      'A sealed jar holds a scroll of numbers and arguments. Scholars spend generations decoding it.', { K: 5, rate: 1.05, flag: 'reason' }),
    R('book', 'A printed book', 42, 'A cheap, mass-produced encyclopedia of everything known.',
      'An encyclopedia appears in a monastery, in a language no one speaks. Once deciphered, it changes everything.', { K: 9, rate: 1.06, flag: 'literacy' }),
    R('vaccine', 'A vial of vaccine', 52, 'Medicine, and the idea of germs, carried across the ages.',
      'A healer finds a glass vial and the notes beside it. Plagues will meet a prepared people.', { pop: 1.3, flag: 'germs' }),
    R('rifle', 'A rifle', 58, 'A repeating rifle and a box of ammunition.',
      'A warlord finds a weapon that kills from a distance. He conquers his neighbors, and his people learn to fear and copy it.', { K: 3, stab: -12, pop: 0.9, flag: 'gunpowder' }),
    R('engine', 'A steam engine', 60, 'Working machinery and the drawings to rebuild it.',
      'Farmers find a rusted machine of pipes and wheels. Tinkerers rebuild it centuries early.', { K: 6, rate: 1.1, flag: 'carbon' }),
    R('computer', 'A computer', 86, 'A solar-powered computer holding a library of science.',
      'A glowing slab speaks in pictures. Some worship it; others learn from it faster than any people should.', { K: 14, rate: 1.12, stab: -10 }),
    R('forecast', 'An orbit forecast', 84, 'Precise predictions of where both suns will be for the next ten thousand years.',
      'Astronomers inherit a table of the suns\' future. They know when to dig in and when to flee.', { res: 35, flag: ['astronomy', 'forecast'] }),
  ];
  const available = K => RELICS.filter(r => K >= r.minK);
  const get = id => RELICS.find(r => r.id === id) || null;
  // Apply a relic to a fresh civ. Returns the "found" text for the chronicle.
  function apply(civ, id) {
    const r = get(id); if (!r) return null;
    civ.relic = id;
    W2S.history.fx(civ, r.eff);
    civ.flags['relic_' + id] = 1;
    return r.found;
  }
  W2S.relics = { RELICS, available, get, apply };
})(window.W2S = window.W2S || {});
