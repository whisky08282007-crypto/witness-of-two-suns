// Events of Iron and Empire (3), Faith and Fealty (4) and the Rebirth (5).

const watch = (text, effects, extra = {}) => ({ id: 'watch', label: 'Only watch', hint: 'Let history take its course.', text, effects, ...extra });

export default [
  // ---------------- Iron and Empire ----------------
  {
    id: 'iron', era: [3, 3], title: 'The Black Metal', tags: ['discovery', 'war'], weight: 2,
    text: 'In the hill country, smiths learn to smelt iron from red earth. It is cheaper than bronze, and anyone can have it.',
    choices: [
      { id: 'farmers', label: 'Put iron in the hands of farmers', hint: 'Cheap tools for all.', cost: 1,
        text: 'Iron axes clear forests and iron ploughs break heavy soil. Villages multiply.',
        effects: { food: 10, pop: 0.06, progress: 0.06, ecology: -5, flags: ['iron'] } },
      watch('Iron spreads first through armies, then through everything.', { progress: 0.05, cohesion: -4, flags: ['iron'] }),
    ],
  },
  {
    id: 'philosophers', era: [3, 4], title: 'The Questioners', tags: ['science', 'culture'], req: { flags: ['writing'] },
    text: 'In the porches of {city}, teachers ask what the world is made of and why {sunB} wanders. The young flock to them.',
    choices: [
      { id: 'protect', label: 'Shield the teachers from the angry priests', hint: 'Reason takes root.', cost: 2,
        text: 'The schools flourish. Their arguments about number, matter and justice are copied for a thousand years.',
        effects: { knowledge: 14, faith: -6, progress: 0.08, flags: ['philosophy', 'mathematics'] } },
      watch('The boldest teacher is made to drink poison for corrupting the young. His students write down everything he said.',
        { knowledge: 8, stability: -3, flags: ['philosophy'] }),
    ],
  },
  {
    id: 'republic', notTrack: ['earth'], era: [3, 4], title: 'Republic or Crown', tags: ['politics'], big: true,
    text: 'The people of {city} have driven out their last king. Now the great families argue: should citizens elect their leaders, or should one strong hand rule?',
    choices: [
      { id: 'republic', label: 'Tilt them toward a republic', hint: 'Slower, freer.', cost: 2,
        text: 'Citizens vote, magistrates serve one year, and no one man may hold the army for long. It works, mostly.',
        effects: { stability: 4, cohesion: 6, knowledge: 4, flags: ['republic'], next: [{ id: 'general-crosses', inBeats: [8, 30], p: 0.6 }] } },
      { id: 'crown', label: 'Tilt them toward one strong ruler', hint: 'Order, conquest.', cost: 1,
        text: 'A general is crowned. Roads, aqueducts and legions follow.',
        effects: { stability: 10, cohesion: -4, flags: ['empire', 'roads'], newLeader: true } },
      watch('A republic is declared. It lasts until someone with an army decides it should not.',
        { stability: 2, flags: ['republic'], next: [{ id: 'general-crosses', inBeats: [5, 20], p: 0.85 }] }),
    ],
  },
  {
    id: 'general-crosses', notTrack: ['earth'], era: [3, 4], title: 'The General at the River', tags: ['politics', 'war'], chained: true, big: true,
    text: 'A victorious general, {leader}, is ordered to disband the army. Instead, the army marches on {city}.',
    choices: [
      { id: 'stop', label: 'Make {leader} hesitate at the river', hint: 'Save the republic.', cost: 3,
        text: '{leader} turns back and retires to a farm. The republic survives, and the story becomes a lesson to every soldier after.',
        effects: { stability: 8, cohesion: 8, flags: ['civilian-rule'] } },
      watch('{leader} takes {city} and becomes ruler for life. The republic is dead; the empire is born.',
        { stability: 4, cohesion: -6, flags: ['empire'], unflag: ['republic'], newLeader: true }),
    ],
  },
  {
    id: 'great-library', era: [3, 4], title: 'The House of Scrolls', tags: ['science', 'culture'], req: { flags: ['writing'] },
    text: 'At {city} stands a library holding a copy of every scroll in the world. War now reaches its gates, and the docks beside it are burning.',
    choices: [
      { id: 'save', label: 'Turn the wind before the fire reaches it', hint: 'Knowledge preserved.', cost: 3,
        text: 'The fire dies at the library steps. Its scrolls survive, and centuries later a rebirth of learning will begin in its halls.',
        effects: { knowledge: 10, flags: ['library-saved'] } },
      { id: 'copy', label: 'Inspire scholars to copy and scatter the scrolls', hint: 'Partial rescue.', cost: 2,
        text: 'Scholars carry copies to distant temples. Half is lost, half survives in scattered hands.',
        effects: { knowledge: 4, cohesion: 3, flags: ['scattered-scrolls'] } },
      watch('The library burns. Works of geometry, medicine and history vanish forever.',
        { knowledge: -14, progress: -0.15, flags: ['library-lost'] }),
    ],
  },
  {
    id: 'prophet', era: [3, 4], title: 'A Voice in the Desert', tags: ['faith'], big: true, weightBy: { omen: 3, heat: 1 },
    text: 'A wandering teacher preaches that {sunA} and {sunB} are servants of a single unseen god, and that all people are equal before it.',
    choices: [
      { id: 'compassion', label: 'Let the message be of mercy', hint: 'A unifying faith.', cost: 2,
        text: 'The new faith spreads among slaves and the poor, then among kings. It teaches charity, and sometimes it practices it.',
        effects: { faith: 14, cohesion: 10, stability: 4, flags: ['great-faith'] } },
      { id: 'zeal', label: 'Let the message be of purity', hint: 'A zealous faith.', cost: 1,
        text: 'The faith spreads by fervour and by sword. Unbelievers are converted or driven out.',
        effects: { faith: 18, cohesion: -8, stability: 6, flags: ['great-faith', 'zealotry'] } },
      watch('The teacher is executed. The followers do not stop preaching.', { faith: 10, flags: ['great-faith'] }),
    ],
  },
  {
    id: 'silk-road', era: [3, 5], title: 'The Long Road', tags: ['trade'],
    text: 'Caravans now link the {people} to lands so distant their names are legends. Silk, spice, ideas and sickness all travel the road.',
    choices: [
      { id: 'ideas', label: 'Make sure ideas travel with the goods', hint: 'Knowledge from abroad.', cost: 1,
        text: 'Numbers, paper and new crops arrive along the road.',
        effects: { knowledge: 8, food: 4, progress: 0.05, flags: ['trade', 'paper'] } },
      watch('The road brings wealth, and every few generations a plague.', { food: 4, flags: ['trade'], next: [{ id: 'great-plague', inBeats: [10, 40], p: 0.3 }] }),
    ],
  },
  {
    id: 'coinage', era: [3, 3], title: 'Stamped Metal', tags: ['discovery'],
    text: 'A king of a small trading people stamps lumps of electrum with a lion\'s head and declares them money.',
    choices: [
      { id: 'adopt', label: 'Spread the idea to {city}', hint: 'Markets grow.', cost: 1,
        text: 'Coins make markets easy. Merchants, soldiers and tax collectors all become richer and busier.',
        effects: { food: 6, stability: 4, progress: 0.05, flags: ['money'] } },
      watch('Coins spread on their own; everyone wants them.', { progress: 0.03, flags: ['money'] }),
    ],
  },
  {
    id: 'aqueducts', era: [3, 4], title: 'Rivers on Arches', tags: ['building'], req: { anyFlag: ['empire', 'republic'] },
    text: 'Engineers propose carrying clean mountain water to {city} on stone arches.',
    choices: [
      { id: 'build', label: 'Help the engineers get the gradient right', hint: 'Clean water.', cost: 1,
        text: 'Clean water flows into fountains and baths. Fevers decline.',
        effects: { health: 12, stability: 4, flags: ['aqueducts', 'hygiene'] } },
      watch('The aqueduct is built after several collapses.', { health: 6, flags: ['aqueducts'] }),
    ],
  },
  {
    id: 'fall-of-empire', notTrack: ['earth'], era: [3, 4], title: 'The Gates Give Way', tags: ['war', 'collapse'], big: true, req: { flags: ['empire'] },
    weightBy: { cold: 4, heat: 3 }, statWeight: { stability: -1.5, cohesion: -1 },
    text: 'Taxes are crushing, the legions are hired foreigners, and the frontier peoples, pushed by a hard climate, are pouring across the border. The empire of {city} is failing.',
    choices: [
      { id: 'reform', label: 'Inspire a ruler to settle the newcomers as citizens', hint: 'Absorb and endure.', cost: 3,
        outcomes: [
          { w: 2, scale: { stability: 0.03 }, text: 'The newcomers become farmers and soldiers of the empire. It changes, but it survives.', effects: { pop: 0.05, cohesion: 6, stability: -4 } },
          { w: 1, text: 'The reform comes too late. The empire splits in two; one half survives.', effects: { stability: -12, pop: -0.1 } },
        ] },
      { id: 'monks', label: 'Save the books, if not the empire', hint: 'Preserve knowledge through the dark.', cost: 2,
        text: 'The empire falls, but in remote monasteries the old books are copied by candlelight.',
        effects: { stability: -15, pop: -0.15, flags: ['monasteries'], knowledge: -4 } },
      watch('The capital is sacked. Roads crumble, cities shrink, and the old learning is forgotten.',
        { stability: -20, pop: -0.2, knowledge: -12, unflag: ['empire'], next: [{ id: 'collapse', inBeats: [1, 4], p: 0.4 }] }),
    ],
  },

  // ---------------- Faith and Fealty ----------------
  {
    id: 'great-plague', notTrack: ['earth'], era: [3, 6], title: 'The Great Dying', tags: ['plague'], big: true, statWeight: { health: -1 }, req: { anyFlag: ['trade'] },
    weightBy: { heat: 1 },
    text: 'Ships from the eastern ports carry fleas, and the fleas carry death. In a few years a third of the {people} are dead.',
    choices: [
      { id: 'quarantine', label: 'Guide the port of {city} to hold ships for forty days', hint: 'Fewer dead.', cost: 2,
        outcomes: [
          { w: 1, text: 'The quarantine saves {city} and is copied everywhere. Still, one in ten dies.', effects: { pop: -0.1, health: 4, flags: ['quarantine'] } },
          { w: 0.1, ifFlag: { 'germ-theory': 30 }, text: 'Healers who understand contagion stop the plague at the docks.', effects: { pop: -0.03, health: 6, flags: ['quarantine'] } },
        ] },
      { id: 'scapegoat', label: 'Stop the mobs blaming strangers', hint: 'Spare the outcasts.', cost: 1,
        text: 'The killings of outsiders are halted. The plague is no smaller, but the shame is less.',
        effects: { pop: -0.3, cohesion: 6, health: -10 } },
      watch('The plague kills one in three. Fields go untended; wages rise for the survivors; the old order is shaken.',
        { pop: -0.33, health: -12, stability: -10, faith: -6, progress: 0.04 }, {
          outcomes: [
            { w: 1, text: 'The plague kills one in three. Fields go untended; wages rise for the survivors; the old order is shaken.', effects: { pop: -0.33, health: -12, stability: -10, faith: -6, progress: 0.04 } },
            { w: 0.05, ifFlag: { 'germ-theory': 40 }, text: 'Healers who know of invisible seeds of disease isolate the sick. The plague is cruel, but brief.', effects: { pop: -0.08, health: -4 } },
          ] }),
    ],
  },
  {
    id: 'holy-war', era: [4, 4], title: 'The Holy War', tags: ['war', 'faith'], big: true, req: { flags: ['great-faith'] },
    statWeight: { faith: 1 },
    text: 'The high priest calls the faithful to seize the holy city from the {rival}. Knights sell their lands to march.',
    choices: [
      { id: 'share', label: 'Steer the leaders toward a shared holy city', hint: 'Peace between faiths.', cost: 3,
        text: 'A treaty opens the holy city to pilgrims of both faiths. Merchants follow pilgrims; ideas follow merchants.',
        effects: { cohesion: 12, knowledge: 6, faith: -2 } },
      watch('Two centuries of war. Kingdoms are bled dry, but returning soldiers bring back books, spices and new ideas.',
        { cohesion: -14, pop: -0.06, knowledge: 5, faith: 6 }),
    ],
  },
  {
    id: 'steppe-horde', notTrack: ['earth'], era: [4, 5], title: 'Riders from the Grass Sea', tags: ['war', 'collapse'], big: true, weightBy: { cold: 2, heat: 2 },
    text: 'A khan has united the horse peoples of the steppe. City after city that refuses tribute is razed to the ground.',
    choices: [
      { id: 'submit', label: 'Counsel {city} to open its gates', hint: 'Survive under a new master.', cost: 1,
        text: '{city} pays tribute and is spared. Under the khans, the roads are safe from end to end, and trade flourishes.',
        effects: { stability: -6, food: -6, knowledge: 6, flags: ['trade'] } },
      { id: 'storm', label: 'Raise a storm that wrecks the invasion fleet', hint: 'A miracle.', cost: 4,
        text: 'A great storm scatters the horde\'s ships. The {people} call it the divine wind.',
        effects: { faith: 14, stability: 8, cohesion: 6 } },
      watch('The horde sweeps through. Libraries burn, canals are wrecked, and a great city is left empty.',
        { pop: -0.18, knowledge: -8, stability: -12, food: -10 }),
    ],
  },
  {
    id: 'monasteries', era: [4, 4], title: 'The Copyists', tags: ['science', 'faith'],
    text: 'In a cold monastery, monks spend their lives copying the few old books that survived.',
    choices: [
      { id: 'more', label: 'Lead a monk to a lost cache of ancient texts', hint: 'Recover the past.', cost: 2,
        outcomes: [
          { w: 1, text: 'A cache of old treatises on geometry and medicine is recovered.', effects: { knowledge: 10, progress: 0.06, flags: ['monasteries'] } },
          { w: 0.1, ifFlag: { 'library-saved': 20, 'scattered-scrolls': 8 }, text: 'Whole shelves of the old library are found intact. Scholars weep over them.', effects: { knowledge: 18, progress: 0.15, flags: ['monasteries'] } },
        ] },
      watch('The monks copy, decorate and preserve what little they have.', { knowledge: 3, faith: 3, flags: ['monasteries'] }),
    ],
  },
  {
    id: 'cathedral', era: [4, 4], title: 'A House for the Light', tags: ['building', 'faith'],
    text: 'The town of {city} begins a cathedral that will take a hundred years to finish. Its windows will face {sunA} at dawn.',
    choices: [
      { id: 'engineering', label: 'Show the masons the flying buttress', hint: 'Engineering leaps.', cost: 1,
        text: 'The walls rise impossibly high and thin. Masons carry the secret of the arches from town to town.',
        effects: { knowledge: 6, faith: 8, cohesion: 4 } },
      watch('The cathedral rises, stone by stone, generation by generation.', { faith: 6, food: -3 }),
    ],
  },
  {
    id: 'peasant-revolt', era: [4, 6], title: 'The Peasants Rise', tags: ['politics', 'war'], repeat: 15, statWeight: { food: -1.5, stability: -1 },
    text: 'A new tax on every head, after years of hunger, is the last straw. Peasants march on {city} with scythes and torches.',
    choices: [
      { id: 'listen', label: 'Make {leader} meet them and listen', hint: 'Reform.', cost: 2,
        text: '{leader} abolishes the tax and frees the serfs on royal lands. The lords are furious; the people are loyal.',
        effects: { stability: 8, cohesion: 6, food: 4, flags: ['reform'] } },
      watch('The revolt is crushed and its leaders hanged. But the lords learn they cannot tax forever.',
        { stability: -8, pop: -0.03, cohesion: -6 }),
    ],
  },
  {
    id: 'little-ice', era: [4, 6], title: 'The Long Winters', tags: ['famine', 'climate'], weightBy: { cold: 8 }, req: { pressure: { cold: 0.15 } }, repeat: 10,
    text: '{sunB} has drifted far, and {sunA} seems weaker. Rivers freeze solid, harvests fail, and glaciers swallow farms.',
    choices: [
      { id: 'crops', label: 'Bring a hardy tuber from distant lands', hint: 'Food that survives the cold.', cost: 2,
        text: 'The ugly new root grows where wheat freezes. It saves millions.',
        effects: { food: 14, pop: 0.03, flags: ['hardy-crops'] } },
      watch('Hunger stalks the cold years. Witches are blamed and burned.', { food: -12, pop: -0.08, stability: -6, faith: 6, next: [{ id: 'witch-panic', inBeats: [1, 4], p: 0.5 }] }),
    ],
  },
  {
    id: 'witch-panic', era: [4, 5], title: 'The Burnings', tags: ['faith', 'politics'], chained: true,
    text: 'In hungry villages, neighbours accuse neighbours of cursing the weather. Pyres are built.',
    choices: [
      { id: 'reason', label: 'Give a judge the courage to demand evidence', hint: 'Reason prevails.', cost: 2,
        text: 'The judge\'s ruling ends the trials in the province, and it is cited for centuries.',
        effects: { stability: 4, knowledge: 4, cohesion: 6 } },
      watch('Thousands die before the panic burns itself out.', { cohesion: -8, pop: -0.01, knowledge: -3 }),
    ],
  },
  {
    id: 'heresy-trial', era: [4, 5], title: 'The Heretic', tags: ['faith', 'science'], req: { flags: ['great-faith'] },
    text: 'A priest translates the holy book into the common tongue so that anyone may read it. The high council calls it heresy.',
    choices: [
      { id: 'protect', label: 'Hide the priest among friendly princes', hint: 'A schism, and freedom of thought.', cost: 2,
        text: 'The translation spreads. The faith splits; wars follow; but people learn to read for themselves.',
        effects: { knowledge: 10, faith: -4, cohesion: -8, flags: ['schism', 'literacy'] } },
      watch('The priest burns, but copies of the translation are already in circulation.', { knowledge: 4, faith: 2, flags: ['schism'] }),
    ],
  },

  // ---------------- The Rebirth ----------------
  {
    id: 'printing-press', era: [4, 5], title: 'Letters of Metal', tags: ['discovery', 'gate'], chained: true, big: true,
    text: 'A goldsmith in {city} casts movable letters in metal and adapts a wine press to print with them.',
    choices: [
      { id: 'spread', label: 'Help printing spread beyond the guild', hint: 'Books for everyone.', cost: 1,
        text: 'Within fifty years, millions of books exist. No idea can be burned out of existence again.',
        effects: { flags: ['printing', 'literacy'], knowledge: 14, stability: -4 } },
      { id: 'watch', label: 'Only watch', hint: 'The printer may go bankrupt.',
        outcomes: [
          { w: 2, scale: { knowledge: 0.02 }, text: 'The goldsmith goes bankrupt, but the presses spread anyway.', effects: { flags: ['printing'], knowledge: 8 } },
          { w: 1, text: 'The guild of scribes has the press smashed. It will be invented again.', effects: { progress: -0.08 } },
        ] },
    ],
  },
  {
    id: 'two-sun-model', era: [5, 5], title: 'The Shape of the Heavens', tags: ['science', 'faith', 'sky'], big: true, req: { min: { knowledge: 30 } },
    text: 'An astronomer of {city} publishes a model in which the world circles {sunA}, and {sunA} and {sunB} circle each other, unpredictably. The priests say the heavens are perfect and ordered.',
    choices: [
      { id: 'proof', label: 'Grant her a perfect observation that cannot be denied', hint: 'Science wins.', cost: 3,
        text: 'Her prediction of an eclipse comes true to the hour. The priests quietly revise their teachings.',
        effects: { knowledge: 14, faith: -10, progress: 0.1, flags: ['orbital-science', 'scientific-method'] } },
      { id: 'recant', label: 'Help her survive the trial', hint: 'Keep her alive to keep working.', cost: 1,
        text: 'She recants in public and continues her work in private. Her students carry it abroad.',
        effects: { knowledge: 6, flags: ['orbital-science'] } },
      watch('She is tried and imprisoned. Her book is banned, and becomes the most read book in the land.',
        { knowledge: 6, faith: -4, stability: -4, flags: ['orbital-science'] }),
    ],
  },
  {
    id: 'voyages', notTrack: ['earth'], era: [5, 5], title: 'Beyond the Western Sea', tags: ['exploration', 'war'], big: true,
    text: 'Captains of the {people} with new ships and compasses reach a continent no one knew existed. It is full of people.',
    choices: [
      { id: 'trade', label: 'Make the first meeting one of trade', hint: 'Exchange, not conquest.', cost: 3,
        text: 'Gifts are exchanged on the beach. New crops cross the sea both ways. Disease still travels, but swords mostly stay sheathed.',
        effects: { food: 12, knowledge: 8, cohesion: 6, pop: 0.04, flags: ['new-world', 'navigation'] } },
      { id: 'vaccinate', label: 'Spare the far peoples from the sickness the sailors carry', hint: 'Stop the great dying.', cost: 4,
        text: 'By some miracle the sailors\' fevers do not cross. The far peoples meet the {people} as equals.',
        effects: { cohesion: 10, knowledge: 6, flags: ['new-world', 'navigation'] } },
      watch('Conquest and plague empty the new continent. Its silver floods home, and its crops feed millions.',
        { food: 14, cohesion: -12, stability: 4, pop: 0.06, flags: ['new-world', 'navigation', 'colonies'] }),
    ],
  },
  {
    id: 'lens-grinders', era: [5, 5], title: 'Glass That Sees', tags: ['science', 'discovery'],
    text: 'A spectacle-maker of {city} puts two lenses in a tube and sees the far bell tower as if it were next door.',
    choices: [
      { id: 'sky', label: 'Point the tube at {sunB}\'s path', hint: 'Astronomy leaps.', cost: 1,
        text: 'Through the tube, the wandering sun shows spots and flares. Its orbit can now be measured.',
        effects: { knowledge: 8, progress: 0.05, flags: ['optics', 'astronomy'] } },
      { id: 'small', label: 'Point it at a drop of water', hint: 'The microscope.', cost: 1,
        text: 'The drop is full of tiny swimming creatures. Some physicians start to wonder.',
        effects: { knowledge: 8, health: 4, flags: ['optics', 'microscope'] } },
      watch('The tube is a toy for the rich, and a tool for generals.', { knowledge: 3, flags: ['optics'] }),
    ],
  },
  {
    id: 'academy', era: [5, 6], title: 'The Society of the Curious', tags: ['science'], req: { min: { knowledge: 35 } },
    text: 'Gentlemen and women of {city} found a society to share experiments, with one rule: take nobody\'s word for it.',
    choices: [
      { id: 'open', label: 'Open its doors to craftsmen and the poor', hint: 'Science for all.', cost: 1,
        text: 'Instrument-makers and dyers join the philosophers. Practical invention explodes.',
        effects: { knowledge: 12, progress: 0.1, flags: ['scientific-method'] } },
      watch('The society thrives among the wealthy.', { knowledge: 6, flags: ['scientific-method'] }),
    ],
  },
  {
    id: 'religious-wars', era: [5, 5], title: 'Thirty Years of Fire', tags: ['war', 'faith'], big: true, req: { flags: ['schism'] },
    text: 'The faith has split, and princes of both halves go to war. Mercenaries ravage the land.',
    choices: [
      { id: 'peace', label: 'Bring the princes to a peace that lets each land choose', hint: 'Tolerance.', cost: 3,
        text: 'The peace treaty enshrines that rulers may not force faith on neighbours. The idea of sovereign states is born.',
        effects: { stability: 10, cohesion: 8, faith: -6, flags: ['tolerance'] } },
      watch('A third of the heartland\'s people die before exhaustion brings peace.', { pop: -0.15, stability: -12, cohesion: -10, food: -8 }),
    ],
  },
  {
    id: 'colonial-wealth', era: [5, 6], title: 'Sugar and Chains', tags: ['trade', 'politics'], req: { flags: ['new-world'] },
    text: 'Plantations across the sea grow sugar and cotton, worked by people taken in chains. The wealth builds palaces at home.',
    choices: [
      { id: 'abolish', label: 'Kindle the conscience of a powerful merchant', hint: 'Early abolition.', cost: 3,
        text: 'A campaign of pamphlets and boycotts outlaws the trade a century earlier than it might have been.',
        effects: { cohesion: 12, food: -4, stability: -2, flags: ['abolition'] } },
      watch('The trade grows for two centuries. Its wealth fuels the coming engines; its wounds never fully heal.',
        { food: 6, progress: 0.05, cohesion: -12, flags: ['slavery'] }),
    ],
  },
];
