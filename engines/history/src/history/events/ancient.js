// Events of the Wandering (0), First Fields (1) and River Cities (2).
// Inspired by real prehistory and early antiquity, with original names and details.

const watch = (text, effects, extra = {}) => ({ id: 'watch', label: 'Only watch', hint: 'Let history take its course.', text, effects, ...extra });

export default [
  // ---------------- The Wandering ----------------
  {
    id: 'taming-fire', era: [0, 0], title: 'Keepers of the Flame', tags: ['discovery'], weight: 3, big: true,
    text: 'Lightning sets the dry grass burning. A band of the {people} edges closer to the flames instead of fleeing.',
    choices: [
      { id: 'ember', label: 'Guide a child to carry an ember home', hint: 'Fire tamed early.', cost: 1,
        text: 'An ember in a hollow bone becomes the first hearth. Meat is cooked, nights grow shorter, wolves keep their distance.',
        effects: { flags: ['fire'], health: 8, knowledge: 6, progress: 0.06 } },
      watch('The flames die out. It will be generations before the {people} learn to keep fire, but they do learn.',
        { flags: ['fire'], knowledge: 2 }),
    ],
  },
  {
    id: 'cave-paintings', era: [0, 0], title: 'Hands on the Stone', tags: ['culture'], req: { flags: ['fire'] },
    text: 'By firelight, someone presses an ochre-stained hand against a cave wall, then paints two suns above it.',
    choices: [
      { id: 'inspire', label: 'Show them how to paint the herds', hint: 'Art as memory.', cost: 1,
        text: 'The cave fills with running herds and hunting songs. Knowledge now outlives the one who knew it.',
        effects: { knowledge: 6, cohesion: 5, faith: 4, flags: ['art'] } },
      watch('The hand fades in the damp, but the idea of making marks remains.', { faith: 2, flags: ['art'] }),
    ],
  },
  {
    id: 'first-burial', era: [0, 0], title: 'The First Grave', tags: ['faith'],
    text: 'A respected elder dies. Instead of leaving the body, the band buries it with flowers and a carved bone, facing {sunA}.',
    choices: [
      { id: 'afterlife', label: 'Let them glimpse something beyond', hint: 'Faith deepens.', cost: 1,
        text: 'The {people} come to believe the dead walk toward {sunA}. Grief has a shape now, and so does hope.',
        effects: { faith: 12, cohesion: 6, flags: ['ritual'] } },
      watch('The band mourns, and moves on with the herds.', { faith: 4, flags: ['ritual'] }),
    ],
  },
  {
    id: 'megafauna', era: [0, 1], title: 'The Last Giants', tags: ['ecology'], repeat: 60,
    text: 'The great shaggy beasts that fed the {people} for a thousand winters are growing scarce. Hunters push them harder each season.',
    choices: [
      { id: 'restraint', label: 'Teach the hunters to spare the young', hint: 'Slower, sustainable hunting.', cost: 2,
        text: 'A taboo forms against killing calves. The herds thin but survive, and so do the old ways a while longer.',
        effects: { ecology: 10, food: -4, faith: 3 } },
      { id: 'hunt', label: 'Show them the pit trap', hint: 'Feast now, pay later.', cost: 1,
        text: 'Pit traps bring a season of plenty. Within a few lifetimes the giants are gone forever.',
        effects: { food: 10, ecology: -15, pop: 0.05, next: [{ id: 'hungry-years', inBeats: [2, 6], p: 0.7 }] } },
      watch('The giants dwindle and vanish. The {people} learn to hunt smaller game, and to gather more.',
        { ecology: -8, food: -6, knowledge: 2 }),
    ],
  },
  {
    id: 'hungry-years', era: [0, 1], title: 'The Hungry Years', tags: ['famine'], chained: true,
    text: 'With the great herds gone, children go to sleep hungry. Bands fight over what game remains.',
    choices: [
      { id: 'roots', label: 'Lead the gatherers to new roots and seeds', hint: 'A push toward farming.', cost: 1,
        text: 'The women and men who gather learn which seeds keep through winter. The hunger eases, and something new begins.',
        effects: { food: 10, knowledge: 5, progress: 0.08 } },
      watch('Many die. Those who live are the ones who learned to eat anything.', { pop: -0.2, food: 4, cohesion: -6 }),
    ],
  },
  {
    id: 'great-migration', era: [0, 1], title: 'The Long Walk', tags: ['migration'], repeat: 40, weightBy: { cold: 5, heat: 4 },
    text: 'The land that fed the {people} is failing. Elders speak of green country beyond the mountains, toward {sunB}.',
    choices: [
      { id: 'lead', label: 'Show them the pass through the mountains', hint: 'A safer crossing.', cost: 2,
        text: 'They cross before the snows. In the new valleys there is game, water and room to grow.',
        effects: { food: 12, pop: 0.05, cohesion: 4, knowledge: 3 } },
      { id: 'stay', label: 'Help them endure where they are', hint: 'Hold on to home.', cost: 1,
        text: 'They dig deeper shelters and learn to store food. The land stays hard, but they stay.',
        effects: { food: 4, stability: 5, flags: ['storage'] } },
      watch('Half the bands walk, half stay. Both are thinned; both remember the split in their songs.',
        { pop: -0.12, cohesion: -8, knowledge: 2 }),
    ],
  },
  {
    id: 'great-flood', era: [0, 2], title: 'The Waters Rise', tags: ['disaster'], weightBy: { tidal: 6, heat: 2 },
    text: 'Ice melts in the far hills and the low valleys drown. Whole camps of the {people} are swept away in a single night.',
    choices: [
      { id: 'warn', label: 'Send a dream of rising water to a seer', hint: 'Some will flee in time.', cost: 2,
        text: 'A seer wakes screaming of water. Those who believed her climbed the hills and lived. Her name is sung for ages.',
        effects: { pop: -0.04, faith: 10, cohesion: 4 } },
      watch('The flood takes many. The survivors tell the story until it becomes the oldest story they have.',
        { pop: -0.15, faith: 6, stability: -6 }),
    ],
  },
  {
    id: 'better-blades', era: [0, 0], title: 'The Thin Blade', tags: ['discovery'],
    text: 'A flint-knapper discovers that striking the stone just so yields long, thin blades, sharper than any before.',
    choices: [
      { id: 'teach', label: 'Help the craft spread between bands', hint: 'Trade and skill.', cost: 1,
        text: 'Blades travel from band to band along with shells and stories. The first trade routes are walked.',
        effects: { knowledge: 6, cohesion: 5, food: 4, progress: 0.05, flags: ['trade'] } },
      watch('The technique stays within one family for generations.', { knowledge: 2 }),
    ],
  },
  {
    id: 'two-suns-myth', era: [0, 1], title: 'Why There Are Two', tags: ['faith', 'sky'], weightBy: { omen: 4 },
    text: 'Around the fire, a storyteller explains why {sunA} and {sunB} chase each other across the sky.',
    choices: [
      { id: 'siblings', label: 'Let the story be of siblings', hint: 'A gentle faith.', cost: 1,
        text: 'The suns become siblings who quarrel and reconcile. The {people} learn to forgive the hard years.',
        effects: { faith: 6, cohesion: 8, stability: 4 } },
      { id: 'hunters', label: 'Let the story be of hunter and prey', hint: 'A fearful faith.', cost: 1,
        text: 'The younger sun is said to hunt the elder. When they draw close, the {people} make offerings, sometimes of blood.',
        effects: { faith: 12, cohesion: -4, flags: ['sun-fear'] } },
      watch('Many stories are told. None wins.', { faith: 3 }),
    ],
  },
  {
    id: 'wild-grain', era: [0, 0], title: 'Seeds That Return', tags: ['discovery', 'gate'], chained: true, big: true,
    text: 'Where the gatherers dropped wild grain last year, new stalks are growing. A woman of the {people} notices.',
    choices: [
      { id: 'plant', label: 'Help her understand what she sees', hint: 'Farming begins now.', cost: 1,
        text: 'She saves the fattest seeds and plants them by the river. The age of wandering is ending.',
        effects: { flags: ['agriculture'], food: 8, knowledge: 6 } },
      { id: 'watch', label: 'Only watch', hint: 'They may or may not notice.',
        outcomes: [
          { w: 3, scale: { knowledge: 0.01 }, text: 'She notices, and remembers, and tries again. Farming begins.', effects: { flags: ['agriculture'], food: 4 } },
          { w: 1, text: 'The band moves on before harvest. The secret waits for another season.', effects: { progress: -0.08 } },
        ] },
    ],
  },

  // ---------------- First Fields ----------------
  {
    id: 'taming-beasts', era: [1, 1], title: 'The Beasts That Stayed', tags: ['discovery'], weight: 2,
    text: 'Wild goats and woolly grazers begin lingering near the {people}\'s fields, eating the stubble.',
    choices: [
      { id: 'herd', label: 'Teach the young to pen and breed them', hint: 'Milk, wool, plough.', cost: 1,
        text: 'Herds become wealth. Milk feeds children through lean months; oxen pull the first ploughs.',
        effects: { food: 12, knowledge: 4, progress: 0.06, flags: ['herding'], next: [{ id: 'herd-sickness', inBeats: [5, 20], p: 0.5 }] } },
      watch('Some animals are kept, most are hunted. Herding comes slowly.', { food: 4, flags: ['herding'] }),
    ],
  },
  {
    id: 'herd-sickness', era: [1, 3], title: 'Sickness from the Pens', tags: ['plague'], chained: true,
    text: 'A fever passes from the animals to the people who sleep beside them. Villages empty.',
    choices: [
      { id: 'separate', label: 'Inspire a healer to keep beasts and people apart', hint: 'Early hygiene.', cost: 2,
        text: 'The healer\'s rule is mocked, then followed. The fever burns out sooner.',
        effects: { pop: -0.04, health: 6, knowledge: 3, flags: ['hygiene'] } },
      watch('The fever kills one in five. The survivors carry a resistance into their grandchildren.', { pop: -0.2, health: -8 }),
    ],
  },
  {
    id: 'first-walls', era: [1, 1], title: 'The Walled Village', tags: ['war', 'building'],
    text: 'Raiders have burned two villages this year. At {city}, the people begin to raise a wall of mud brick and stone.',
    choices: [
      { id: 'tower', label: 'Show them how to build a watchtower', hint: 'Safety and order.', cost: 1,
        text: 'The wall and its tower hold. {city} becomes a refuge, and then a town.',
        effects: { stability: 10, pop: 0.05, flags: ['walls'], progress: 0.05 } },
      { id: 'parley', label: 'Make the raiders and villagers meet', hint: 'Trade instead of war.', cost: 2,
        text: 'Raiders and farmers share a meal and a bargain: grain for hides and protection. The bargain mostly holds.',
        effects: { cohesion: 12, stability: 4, flags: ['trade'] } },
      watch('The wall rises slowly. The raiders come once more before it is finished.', { pop: -0.05, stability: 3, flags: ['walls'] }),
    ],
  },
  {
    id: 'crop-blight', era: [1, 4], title: 'Black Rot in the Fields', tags: ['famine'], repeat: 15, weightBy: { heat: 3, cold: 2 },
    text: 'A black rot spreads through the grain of the {people}. The stores will not last the year.',
    choices: [
      { id: 'mixed', label: 'Lead them to plant many crops, not one', hint: 'Resilient farming.', cost: 2,
        text: 'Fields of beans and roots carry them through. From then on, no village trusts a single crop.',
        effects: { food: 8, knowledge: 3, flags: ['crop-rotation'] } },
      { id: 'pray', label: 'Steer them to share their stores', hint: 'Shared hardship.', cost: 1,
        text: 'The villages pool their grain. Everyone is hungry, few starve.',
        effects: { food: -6, cohesion: 8, stability: 4 } },
      watch('Famine follows the rot. The weak die, and the strong remember who hoarded.', { food: -15, pop: -0.1, stability: -8 }),
    ],
  },
  {
    id: 'irrigation', era: [1, 2], title: 'Water to the Fields', tags: ['discovery', 'building'], weightBy: { heat: 3 },
    text: 'The river floods in spring and dries in summer. Farmers at {city} argue about digging channels to carry it inland.',
    choices: [
      { id: 'dig', label: 'Show them how to level and dig', hint: 'Guards against drought.', cost: 1,
        text: 'Canals stretch out from the river. Harvests double, and someone has to decide who gets the water.',
        effects: { food: 14, stability: 4, flags: ['irrigation'], progress: 0.06, next: [{ id: 'priest-kings', inBeats: [2, 8], p: 0.6 }] } },
      watch('A few ditches are dug. The great canals come later, if at all.', { food: 4 }),
    ],
  },
  {
    id: 'priest-kings', era: [1, 2], title: 'The Keeper of the Water', tags: ['politics', 'faith'],
    text: 'At {city}, the priest who reads the suns to time the floods now also decides who gets the water. {leader} claims the right to rule.',
    choices: [
      { id: 'council', label: 'Raise up a council of elders beside {leader}', hint: 'Shared power.', cost: 2,
        text: 'The council checks {leader}\'s greed. Decisions are slower and fairer.',
        effects: { stability: 6, cohesion: 6, flags: ['council'] } },
      { id: 'crown', label: 'Let {leader} take a crown', hint: 'Strong, unchecked rule.', cost: 1,
        text: '{leader} becomes the first king of {city}, and the sons of {leader} after.',
        effects: { stability: 12, cohesion: -4, faith: 6, flags: ['kingship'] } },
      watch('{leader} rules in all but name, and passes power to a chosen heir.', { stability: 6, flags: ['kingship'], newLeader: true }),
    ],
  },
  {
    id: 'pottery-tallies', era: [1, 1], title: 'Tokens of Clay', tags: ['discovery'],
    text: 'Traders at {city} keep count of grain with small clay tokens sealed inside clay envelopes.',
    choices: [
      { id: 'marks', label: 'Suggest pressing the tokens\' shapes into the outside', hint: 'The seed of writing.', cost: 1,
        text: 'Marks on the envelope replace the tokens inside. Without knowing it, the traders have begun to write.',
        effects: { knowledge: 8, progress: 0.05, flags: ['proto-writing'] } },
      watch('The tokens serve well enough.', { knowledge: 2 }),
    ],
  },
  {
    id: 'herders-farmers', era: [1, 2], title: 'Field and Pasture', tags: ['war'], repeat: 30,
    text: 'Herders from the hills drive their flocks across the farmers\' fields. Blood is spilled at the boundary stones.',
    choices: [
      { id: 'peace', label: 'Help them mark shared grazing seasons', hint: 'A lasting treaty.', cost: 2,
        text: 'A pact is cut into a boundary stone. Herders graze the stubble after harvest, and both sides prosper.',
        effects: { cohesion: 10, food: 6, stability: 4 } },
      watch('The feud lasts generations, and the songs of both sides call the other murderers.', { cohesion: -10, pop: -0.03, stability: -4 }),
    ],
  },
  {
    id: 'sun-calendar', era: [1, 2], title: 'Reading the Two Suns', tags: ['science', 'sky'], weightBy: { omen: 2 },
    text: 'Sky-watchers at {city} line up standing stones to track where {sunA} and {sunB} rise, hoping to predict the seasons.',
    choices: [
      { id: 'pattern', label: 'Help them see the cycle in the chaos', hint: 'Astronomy is born.', cost: 2,
        text: 'The watchers learn that no cycle holds for long; {sunB} wanders. They begin recording everything, and the records are the beginning of science.',
        effects: { knowledge: 10, progress: 0.05, flags: ['astronomy'] } },
      watch('The stones fail to predict the hard years. The watchers are blamed, and replaced by diviners.', { faith: 6, knowledge: -2 }),
    ],
  },

  // ---------------- River Cities ----------------
  {
    id: 'first-script', era: [1, 2], title: 'Marks That Speak', tags: ['discovery', 'gate'], chained: true, big: true,
    text: 'A scribe at {city} realises that marks can stand for sounds, not just things. Any word can now be written.',
    choices: [
      { id: 'school', label: 'Help the scribe teach others', hint: 'Writing spreads.', cost: 1,
        text: 'A school for scribes opens beside the temple. Laws, prayers and debts are written down; memory becomes permanent.',
        effects: { flags: ['writing'], knowledge: 12, stability: 4 } },
      { id: 'watch', label: 'Only watch', hint: 'Writing may be kept secret by priests.',
        outcomes: [
          { w: 3, scale: { knowledge: 0.01 }, text: 'The idea spreads from city to city.', effects: { flags: ['writing'], knowledge: 6 } },
          { w: 1, text: 'The priests keep the secret to themselves for another century.', effects: { flags: ['writing'], knowledge: 2, progress: -0.1, faith: 4 } },
        ] },
    ],
  },
  {
    id: 'law-code', notTrack: ['earth'], era: [2, 3], title: 'The Laws on the Pillar', tags: ['politics'], req: { flags: ['writing'] },
    text: '{leader} of {city} orders the laws carved on a black stone pillar in the market so that no judge can change them.',
    choices: [
      { id: 'mercy', label: 'Whisper mercy into the laws', hint: 'Fair law.', cost: 2,
        text: 'The laws protect widows, orphans and debtors as well as the rich. People begin to trust the courts.',
        effects: { stability: 10, cohesion: 8, flags: ['law'] } },
      { id: 'harsh', label: 'Let the laws be an eye for an eye', hint: 'Order through fear.', cost: 1,
        text: 'The laws are harsh and equal only for equals. Crime falls, and so does trust.',
        effects: { stability: 12, cohesion: -6, flags: ['law'] } },
      watch('The pillar stands in the market for a thousand years.', { stability: 6, flags: ['law'] }),
    ],
  },
  {
    id: 'bronze', era: [2, 2], title: 'Copper and Tin', tags: ['discovery', 'war'], weight: 2,
    text: 'Smiths at {city} find that copper melted with a little tin makes a metal harder than either.',
    choices: [
      { id: 'tools', label: 'Steer them toward ploughs and tools', hint: 'Prosperity.', cost: 1,
        text: 'Bronze ploughs and sickles make the fields richer. Trade in tin links distant peoples.',
        effects: { food: 10, knowledge: 4, progress: 0.07, flags: ['bronze', 'trade'] } },
      { id: 'weapons', label: 'Let them make swords', hint: 'Conquest.', cost: 1,
        text: 'Bronze swords and chariots make {city} the terror of its neighbours.',
        effects: { stability: 6, cohesion: -10, progress: 0.05, flags: ['bronze'], next: [{ id: 'chariot-empire', inBeats: [3, 10], p: 0.7 }] } },
      watch('Bronze comes into use for both tools and war.', { progress: 0.04, flags: ['bronze'] }),
    ],
  },
  {
    id: 'chariot-empire', era: [2, 3], title: 'The First Empire', tags: ['war', 'politics'], big: true, chained: true, weight: 1,
    text: '{leader} of {city} has conquered every city on the river. Now the armies turn toward {rival}.',
    choices: [
      { id: 'stop', label: 'Turn {leader}\'s heart to peace', hint: 'An empire of law, not war.', cost: 3,
        text: '{leader} halts at the border and builds roads and granaries instead. The empire lasts centuries.',
        effects: { stability: 12, cohesion: 8, food: 6, flags: ['empire', 'granaries', 'roads'] } },
      watch('{rival} is crushed and its people enslaved. The empire is vast, proud and brittle.',
        { stability: 6, cohesion: -14, pop: -0.05, flags: ['empire', 'slavery'], newLeader: true }),
    ],
  },
  {
    id: 'great-monument', era: [2, 3], title: 'A Mountain Made by Hands', tags: ['building', 'faith'],
    text: '{leader} commands a monument that will be seen from a day\'s walk away, aligned to where {sunB} rises.',
    choices: [
      { id: 'paid', label: 'Make it built by paid labourers in the flood season', hint: 'Pride, not chains.', cost: 2,
        text: 'Farmers idle in the flood season are paid in bread and beer. They are proud of what they build.',
        effects: { faith: 8, cohesion: 8, knowledge: 4, food: -4 } },
      { id: 'cancel', label: 'Turn the effort to granaries', hint: 'Food over glory.', cost: 1,
        text: 'The stone goes into storehouses instead. Nobody remembers {leader}, but nobody starves.',
        effects: { food: 10, faith: -4, flags: ['granaries'] } },
      watch('The monument rises over twenty years. Thousands die building it.', { faith: 10, pop: -0.02, food: -6, knowledge: 3 }),
    ],
  },
  {
    id: 'sea-peoples', notTrack: ['earth'], era: [2, 3], title: 'Raiders from the Sea', tags: ['war', 'collapse'], big: true, weightBy: { heat: 3, cold: 3, tidal: 3 },
    statWeight: { cohesion: -1 },
    text: 'Drought has driven whole peoples onto the sea. Their ships appear without warning, and the coastal cities of the {people} burn one after another.',
    choices: [
      { id: 'alliance', label: 'Bind the cities into an alliance', hint: 'Hold together.', cost: 3,
        outcomes: [
          { w: 2, scale: { cohesion: 0.03 }, text: 'The cities fight as one and drive the raiders off. Many of the raiders settle and become neighbours.', effects: { cohesion: 10, stability: 6, pop: -0.04 } },
          { w: 1, text: 'The alliance breaks at the first defeat. The coast is lost, but the heartland holds.', effects: { pop: -0.1, stability: -8 } },
        ] },
      { id: 'welcome', label: 'Open the gates to the refugees among them', hint: 'Absorb them.', cost: 2,
        text: 'Refugees are settled on empty land. They bring new skills, and old grudges fade in a generation.',
        effects: { pop: 0.06, cohesion: 6, knowledge: 4, food: -6 } },
      watch('City after city falls. Trade collapses, palaces burn, and writing is nearly forgotten.',
        { pop: -0.25, stability: -20, knowledge: -12, food: -10, next: [{ id: 'collapse', inBeats: [1, 3], p: 0.5 }] }),
    ],
  },
  {
    id: 'river-shift', era: [2, 4], title: 'The River Moves', tags: ['disaster'], weightBy: { heat: 3, tidal: 4 },
    text: 'After years of silt and drought, the great river abandons its bed. {city} is left beside a dry channel.',
    choices: [
      { id: 'move', label: 'Guide them to build a new city by the new river', hint: 'Hard, but saves the people.', cost: 2,
        text: 'A new {city} rises beside the water. The old one becomes a ruin of whispering temples.',
        effects: { food: -4, stability: 4, cohesion: 4 } },
      watch('{city} dwindles over a generation. Its people scatter.', { pop: -0.1, stability: -10, food: -8 }),
    ],
  },
  {
    id: 'early-plague', era: [2, 3], title: 'The Crowded Fever', tags: ['plague'], repeat: 20, statWeight: { health: -1 },
    text: 'In the packed streets of {city} a fever spreads. Bodies are left in the alleys.',
    choices: [
      { id: 'quarantine', label: 'Give a physician the idea of isolation', hint: 'Fewer deaths.', cost: 2,
        text: 'Sick houses outside the walls slow the fever. The physician\'s rules become sacred law.',
        effects: { pop: -0.04, health: 6, flags: ['hygiene'] } },
      watch('The fever burns through the city.', { pop: -0.15, health: -10, stability: -6 },
        { outcomes: [
          { w: 1, text: 'The fever burns through the city.', effects: { pop: -0.15, health: -10, stability: -6 } },
          { w: 0.1, ifFlag: { hygiene: 25 }, text: 'Old rules of cleanliness blunt the fever.', effects: { pop: -0.05, health: -4 } },
        ] }),
    ],
  },
];
