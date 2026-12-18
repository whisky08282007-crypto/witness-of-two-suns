// All events, plus stress events driven by the suns and the forced collapse event.
import ancient from './ancient.js';
import classical from './classical.js';
import modern from './modern.js';
import earthChina from './earth-china.js';
import earthWorld from './earth-world.js';
import earthAsia from './earth-asia.js';
import earthAmericas from './earth-americas.js';
import earthMideastAfrica from './earth-mideast-africa.js';
import earthChina2 from './earth-china2.js';
import earthEurope from './earth-europe.js';
import earthMore from './earth-more.js';
import earthScience from './earth-science.js';
import earthLate from './earth-late.js';
import earthGaps from './earth-gaps.js';
import earthAfricaAmericas from './earth-africa-americas.js';
import earthMedieval from './earth-medieval.js';
import earthPersiaIndia from './earth-persia-india.js';
import earthEarlyModern from './earth-early-modern.js';

const watch = (text, effects, extra = {}) => ({ id: 'watch', label: 'Only watch', hint: 'Let history take its course.', text, effects, ...extra });

// Events that any era can see when the two suns put the world under stress.
const stress = [
  {
    id: 'scorching-year', era: [0, 10], title: 'The Year Without Shade', tags: ['climate', 'famine'], repeat: 6,
    req: { pressure: { heat: 0.25 } }, weightBy: { heat: 8 },
    text: '{sunB} swings close. Rivers shrink to mud, crops wither, and the old and young die in the heat.',
    choices: [
      { id: 'shelter', label: 'Lead them underground for the hottest months', hint: 'Fewer deaths.', cost: 2,
        text: 'Cellars, caves and cool tunnels save many. The habit of retreating below ground in close passes is born.',
        effects: { pop: -0.02, flags: ['deep-shelters'] } },
      { id: 'water', label: 'Reveal a hidden aquifer', hint: 'Water for the fields.', cost: 1,
        text: 'Deep wells keep some fields green.', effects: { food: 8, flags: ['irrigation'] } },
      watch('The heat kills crops and people alike.', { food: -8, pop: -0.05, stability: -4 }),
    ],
  },
  {
    id: 'endless-winter', era: [0, 10], title: 'The Endless Winter', tags: ['climate', 'famine'], repeat: 6,
    req: { pressure: { cold: 0.25 } }, weightBy: { cold: 8 },
    text: 'With {sunB} far away and {sunA} veiled, snow falls in summer. Herds freeze; granaries empty.',
    choices: [
      { id: 'store', label: 'Teach them to dry and store food for years', hint: 'Granaries.', cost: 1,
        text: 'Smoked meat, dried grain and sealed jars carry them through.', effects: { food: 8, flags: ['granaries'] } },
      { id: 'south', label: 'Guide a migration toward warmer lands', hint: 'Move, and survive.', cost: 2,
        text: 'Whole peoples move toward the warmer belt, displacing others.', effects: { pop: -0.03, cohesion: -6, food: 6 } },
      watch('Many starve before the thaw.', { food: -8, pop: -0.06, stability: -4 }),
    ],
  },
  {
    id: 'sky-fire', era: [0, 10], title: 'The Burning Sky', tags: ['sky', 'faith'], repeat: 20,
    req: { pressure: { omen: 0.35 } }, weightBy: { omen: 6 },
    text: 'The suns draw near each other and the night sky fills with curtains of green and red fire.',
    choices: [
      { id: 'study', label: 'Help a watcher record it carefully', hint: 'Knowledge from fear.', cost: 1,
        text: 'Careful records of the sky-fire will one day help others predict the suns.',
        effects: { knowledge: 5, flags: ['astronomy'] } },
      watch('Prophets declare the end of days. Some sacrifice; some riot; most simply wait.', { faith: 10, stability: -6 }),
    ],
  },
  {
    id: 'sun-cult', era: [0, 9], title: 'The Cult of the Approach', tags: ['faith', 'politics'], repeat: 35,
    req: { pressure: { omen: 0.5 } }, weightBy: { omen: 4 },
    text: 'A movement grows that worships {sunB} as a coming judge, and demands sacrifices to slow its approach.',
    choices: [
      { id: 'calm', label: 'Turn its prophet toward preparing, not sacrificing', hint: 'Faith that builds.', cost: 2,
        text: 'The prophet preaches that the faithful must build shelters and storehouses. They do.',
        effects: { faith: 6, flags: ['granaries', 'deep-shelters'], stability: 4 } },
      watch('The cult seizes temples and burns the sceptics\' books.', { faith: 14, knowledge: -6, stability: -8, flags: ['sun-fear'] }),
    ],
  },
  {
    id: 'great-tides', era: [0, 10], title: 'The Sea Comes Inland', tags: ['disaster'], repeat: 6,
    req: { pressure: { tidal: 0.3 } }, weightBy: { tidal: 8 },
    text: 'The pull of the suns raises tides higher than any in memory, and the ground shakes. Coastal towns are swept away.',
    choices: [
      { id: 'walls', label: 'Inspire them to build sea walls and move uphill', hint: 'Protect the coast.', cost: 2,
        text: 'Walls and hill towns save the next generation from the sea.', effects: { food: -4, flags: ['sea-walls'] } },
      watch('The coasts empty.', { pop: -0.1, food: -8, stability: -8 }),
    ],
  },
  {
    id: 'thinning-air', era: [0, 10], title: 'The Air Grows Thin', tags: ['disaster', 'sky'], repeat: 4,
    req: { pressure: { sky: 0.2 } }, weightBy: { sky: 10 },
    text: 'The close sun is stripping the upper air. People faint in the hills; birds fall from the sky.',
    choices: [
      { id: 'lowlands', label: 'Lead them down into the deepest valleys and caves', hint: 'Thicker air below.', cost: 2,
        text: 'The deep valleys keep their air longest. Life crowds into them.',
        effects: { pop: -0.05, flags: ['deep-shelters'], cohesion: 4 } },
      watch('The weak and the high places die first.', { pop: -0.15, health: -12, stability: -10 }),
    ],
  },
  {
    id: 'refugee-crisis', era: [2, 10], title: 'The Displaced', tags: ['migration', 'politics'], repeat: 10,
    req: { pressure: { stress: 0.35 } }, weightBy: { heat: 3, cold: 3, tidal: 3 },
    text: 'Millions flee the worst-hit lands toward {city}. Its people are afraid there is not enough for all.',
    choices: [
      { id: 'welcome', label: 'Open the gates and share', hint: 'Cohesion over comfort.', cost: 2,
        text: 'The newcomers are fed and housed. In a generation, they are simply neighbours.', effects: { food: -8, cohesion: 10, pop: 0.02 } },
      watch('The borders close. Those turned away die, or come back with weapons.', { cohesion: -12, stability: -6, pop: -0.04 }),
    ],
  },
];

// Forced by the engine when stability and food or cohesion crash.
const collapse = {
  id: 'collapse', era: [1, 10], title: 'The Center Cannot Hold', tags: ['collapse', 'war'], chained: true, big: true, repeat: 1,
  text: 'Hunger, rebellion and civil war tear the {people} apart. Granaries are looted and the record-keepers flee.',
  choices: [
    { id: 'hold', label: 'Raise up {leader}, a leader who can hold it together', hint: 'Avert a dark age.', cost: 4,
      outcomes: [
        { w: 2, scale: { cohesion: 0.03 }, text: '{leader} restores order, sometimes harshly. The crisis passes.', effects: { stability: 25, cohesion: 10, food: 10, newLeader: true } },
        { w: 1, text: 'Even {leader} cannot stop it. A dark age begins.', effects: { regress: 1, stability: 20, pop: -0.2, knowledge: -10 } },
      ] },
    { id: 'preserve', label: 'Hide the knowledge where it will be found again', hint: 'A shorter dark age.', cost: 2,
      text: 'The dark age comes, but in a sealed vault the essentials of learning survive.',
      effects: { regress: 1, stability: 25, pop: -0.2, knowledge: -4, progress: 0.4 } },
    watch('Cities empty. Writing and skills are lost. The {people} begin again, poorer and fewer.', null, {
      outcomes: [
        { w: 1, text: 'Cities empty. Writing and skills are lost. The {people} begin again, poorer and fewer.', effects: { regress: 1, stability: 25, cohesion: 10, pop: -0.3, knowledge: -15 } },
        { w: 1, scale: { knowledge: 0.02 }, text: 'Years of chaos, then a hard-won peace. Much is lost, but not the knowledge of how to rebuild.', effects: { stability: 25, cohesion: 8, pop: -0.2, knowledge: -6, progress: -0.2 } },
      ] }),
  ],
};

// Real-history events come first so that milestones are checked in chronological order.
const earth = [...earthChina, ...earthWorld, ...earthAsia, ...earthAmericas, ...earthMideastAfrica, ...earthChina2, ...earthEurope, ...earthMore, ...earthScience, ...earthLate, ...earthGaps, ...earthAfricaAmericas, ...earthMedieval, ...earthPersiaIndia, ...earthEarlyModern].sort((a, b) => (a.date ?? 0) - (b.date ?? 0));
export const EVENTS = [...earth, ...ancient, ...classical, ...modern, ...stress, collapse];
export const TRACK = earth; // real-history events in date order
export const EVENT_INDEX = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
