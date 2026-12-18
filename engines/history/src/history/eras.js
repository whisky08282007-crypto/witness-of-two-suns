// The eras a civilization climbs through, loosely modeled on human history.
//
// typicalYears: how long the era lasts under calm conditions with average stats.
// eventRate:    expected events per year (before stress multipliers).
// window:       years the witness has to act on an event before it resolves by default.
// capacity:     carrying capacity (people) at average food and health.
// growth:       intrinsic yearly population growth rate.
// gate:         flag that must be set before the civilization can leave this era;
//               if progress is full and the flag is missing, gateEvent is forced.

export const ERAS = [
  {
    id: 'wandering', name: 'The Wandering', index: 0,
    blurb: 'Small bands follow herds and seasons beneath two suns, with fire, stone and story.',
    typicalYears: 8000, eventRate: 1 / 380, window: 200, capacity: 2e5, growth: 0.002,
    gate: 'agriculture', gateEvent: 'wild-grain',
  },
  {
    id: 'first-fields', name: 'First Fields', index: 1,
    blurb: 'Seeds are saved, animals tamed, and the first villages put down roots.',
    typicalYears: 3000, eventRate: 1 / 190, window: 80, capacity: 3e6, growth: 0.004,
  },
  {
    id: 'river-cities', name: 'River Cities', index: 2,
    blurb: 'Walls, temples, bronze and the first marks pressed into clay.',
    typicalYears: 1500, eventRate: 1 / 95, window: 40, capacity: 2e7, growth: 0.005,
    gate: 'writing', gateEvent: 'first-script',
  },
  {
    id: 'iron-empire', name: 'Iron and Empire', index: 3,
    blurb: 'Iron, roads, coins and philosophers; empires rise to the edge of the known world.',
    typicalYears: 1000, eventRate: 1 / 70, window: 25, capacity: 8e7, growth: 0.005,
  },
  {
    id: 'faith-fealty', name: 'Faith and Fealty', index: 4,
    blurb: 'Lords and temples hold a fractured world together; plague and horde test it.',
    typicalYears: 800, eventRate: 1 / 60, window: 20, capacity: 1.5e8, growth: 0.004,
  },
  {
    id: 'rebirth', name: 'The Rebirth', index: 5,
    blurb: 'Presses, lenses and ships; old certainties about the two suns begin to crack.',
    typicalYears: 300, eventRate: 1 / 25, window: 10, capacity: 4e8, growth: 0.006,
    gate: 'printing', gateEvent: 'printing-press',
  },
  {
    id: 'engines', name: 'Age of Engines', index: 6,
    blurb: 'Coal, steam and factories; cities swell and smoke rises.',
    typicalYears: 150, eventRate: 1 / 12, window: 5, capacity: 1.2e9, growth: 0.01,
  },
  {
    id: 'wires', name: 'Age of Wires', index: 7,
    blurb: 'Electric light, radio and flight, and wars fought by whole nations.',
    typicalYears: 70, eventRate: 1 / 6, window: 3, capacity: 2.5e9, growth: 0.012,
  },
  {
    id: 'atomic', name: 'The Atomic Age', index: 8,
    blurb: 'The power of the atom, a world holding its breath, and the first rockets.',
    typicalYears: 45, eventRate: 1 / 4, window: 2, capacity: 5e9, growth: 0.018,
  },
  {
    id: 'information', name: 'The Information Age', index: 9,
    blurb: 'Machines that think in numbers; the whole world wired into one conversation.',
    typicalYears: 45, eventRate: 1 / 3.5, window: 2, capacity: 8e9, growth: 0.011,
  },
  {
    id: 'space', name: 'The Space Age', index: 10,
    blurb: 'Habitats in orbit, and the question of whether to leave the two suns behind.',
    typicalYears: 150, eventRate: 1 / 10, window: 3, capacity: 1e10, growth: 0.006,
  },
];

export const STAT_KEYS = ['food', 'health', 'stability', 'knowledge', 'cohesion', 'faith', 'ecology'];

export const STAT_INFO = {
  food: 'How well fed the people are. Low food means famine and unrest.',
  health: 'Disease and medicine. Low health slows growth and invites plague.',
  stability: 'Order and legitimacy of rule. Very low stability risks collapse.',
  knowledge: 'Learning, records and science. Drives the pace of progress.',
  cohesion: 'How united the peoples of the world are. Low cohesion breeds war.',
  faith: 'Strength of belief and ritual. Comforts in hard times, resists change.',
  ecology: 'Health of land, water and air. Industry wears it down.',
};
