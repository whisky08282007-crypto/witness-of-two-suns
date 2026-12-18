// Events of the Age of Engines (6), Wires (7), Atomic (8), Information (9) and Space (10).

const watch = (text, effects, extra = {}) => ({ id: 'watch', label: 'Only watch', hint: 'Let history take its course.', text, effects, ...extra });

export default [
  // ---------------- Age of Engines ----------------
  {
    id: 'steam', notTrack: ['earth'], era: [5, 6], title: 'The Breathing Engine', tags: ['discovery'], big: true, req: { min: { knowledge: 40 } },
    text: 'An instrument-maker of {city} improves a clumsy mine pump until it can turn a wheel. Coal can now do the work of a thousand horses.',
    choices: [
      { id: 'clean', label: 'Plant the idea of smoke filters early', hint: 'Industry with less ruin.', cost: 2,
        text: 'The engines spread, and city councils demand they burn clean. Progress is a little slower and the air a lot better.',
        effects: { progress: 0.08, knowledge: 6, ecology: 4, flags: ['steam'] } },
      watch('The engines spread to every mine and mill. The sky over {city} turns brown.', { progress: 0.12, knowledge: 6, ecology: -8, flags: ['steam'] }),
    ],
  },
  {
    id: 'revolution', notTrack: ['earth'], era: [5, 7], title: 'Liberty or the Guillotine', tags: ['politics', 'war'], big: true, statWeight: { food: -1, stability: -1.5 },
    text: 'Bread prices have tripled and the crown is bankrupt. The people of {city} storm the old fortress-prison. The king of the {people} is arrested.',
    choices: [
      { id: 'moderate', label: 'Keep the moderates in charge', hint: 'A constitution without a terror.', cost: 3,
        text: 'A written constitution, a parliament, and rights for every citizen. The king keeps his head, and a ceremonial crown.',
        effects: { stability: 6, cohesion: 8, knowledge: 4, flags: ['rights', 'democracy'] } },
      watch('The revolution devours its own children. After the terror comes a general who crowns himself emperor and sets the continent at war.',
        { stability: -12, pop: -0.03, cohesion: -8, flags: ['rights'], newLeader: true, next: [{ id: 'emperor-wars', inBeats: [1, 5], p: 0.8 }] }),
    ],
  },
  {
    id: 'emperor-wars', notTrack: ['earth'], era: [5, 7], title: 'The Emperor\'s Wars', tags: ['war'], chained: true,
    text: 'The new emperor {leader} marches across the continent, spreading new laws and old violence.',
    choices: [
      { id: 'winter', label: 'Send the army into an early winter', hint: 'End it sooner.', cost: 2,
        text: 'The grand army freezes on the steppe. The emperor falls, but his law code survives everywhere he went.',
        effects: { pop: -0.02, stability: 6, flags: ['law'] } },
      watch('Twenty years of war across the continent.', { pop: -0.05, cohesion: -8, progress: 0.03 }),
    ],
  },
  {
    id: 'factories', era: [6, 6], title: 'Children in the Mills', tags: ['politics', 'industry'],
    text: 'In the textile mills of {city}, children work fourteen hours a day beside the machines.',
    choices: [
      { id: 'laws', label: 'Move a reformer to expose the mills', hint: 'Labour laws and schools.', cost: 2,
        text: 'Child labour is banned and schools are built instead. A generation later, these children become engineers.',
        effects: { health: 6, knowledge: 10, cohesion: 6, progress: 0.04, flags: ['labour-laws', 'mass-education'] } },
      watch('The mills grind on. The workers organise in secret.', { health: -6, cohesion: -6, progress: 0.06, next: [{ id: 'workers-rising', inBeats: [4, 15], p: 0.6 }] }),
    ],
  },
  {
    id: 'workers-rising', era: [6, 8], title: 'The Red Banner', tags: ['politics', 'war'], chained: true, big: true,
    text: 'A thinker has written that the workers will inherit the world. Now the workers of {city} have seized the factories.',
    choices: [
      { id: 'compromise', label: 'Push the owners to concede pensions and votes', hint: 'Social reform.', cost: 3,
        text: 'Unions win the vote, pensions and an eight-hour day. The revolution never comes, because it is no longer needed.',
        effects: { stability: 10, cohesion: 8, flags: ['welfare'] } },
      watch('The revolution wins in one great country and becomes a dictatorship of its own.',
        { stability: -10, cohesion: -12, flags: ['ideological-split'] }),
    ],
  },
  {
    id: 'germ-theory', notTrack: ['earth'], era: [6, 6], title: 'The Invisible Killers', tags: ['science', 'health'], req: { min: { knowledge: 45 } },
    text: 'A chemist of {city} proves that tiny living things, not bad air, cause disease. Few doctors believe him.',
    choices: [
      { id: 'convince', label: 'Let a dramatic demonstration convince them', hint: 'Hygiene revolution.', cost: 2,
        text: 'Surgeons wash their hands; cities build sewers. Deaths in childbirth fall by half.',
        effects: { health: 16, pop: 0.05, flags: ['germ-theory', 'hygiene'] } },
      watch('The idea wins slowly, one funeral at a time.', { health: 6, flags: ['germ-theory'] }),
    ],
  },
  {
    id: 'railways', era: [6, 6], title: 'Iron Roads', tags: ['discovery', 'trade'], req: { flags: ['steam'] },
    text: 'A steam engine on rails pulls thirty wagons from the mines to the port of {city}. Investors go mad for railways.',
    choices: [
      { id: 'plan', label: 'Help them build a planned network', hint: 'Steady growth.', cost: 1,
        text: 'Railways link the whole land. Food moves where it is needed; famines become rare.',
        effects: { food: 10, cohesion: 8, progress: 0.06, flags: ['railways'] } },
      watch('A railway mania, a crash, and then the railways anyway.', { stability: -4, food: 6, progress: 0.05, flags: ['railways'] }),
    ],
  },
  {
    id: 'potato-famine', era: [5, 7], title: 'The Rotting Crop', tags: ['famine'], repeat: 12, weightBy: { heat: 2, cold: 3 }, req: { flags: ['colonies'] },
    text: 'A blight destroys the staple crop of a poor province of the {people}. Its landlords keep exporting grain.',
    choices: [
      { id: 'relief', label: 'Shame the government into stopping exports', hint: 'Relief.', cost: 2,
        text: 'The grain stays, soup kitchens open, and the province survives, angry but alive.',
        effects: { food: 6, cohesion: 4, stability: 2 } },
      watch('A million die and a million emigrate. The grievance lasts for centuries.', { pop: -0.04, cohesion: -10, stability: -4 }),
    ],
  },
  {
    id: 'origin-of-life', notTrack: ['earth'], era: [6, 7], title: 'The Book of Change', tags: ['science', 'faith'], req: { min: { knowledge: 50 } },
    text: 'A naturalist returns from a long voyage with a theory: all living things, the {people} included, slowly changed from simpler forms.',
    choices: [
      { id: 'publish', label: 'Give him the courage to publish now', hint: 'Biology is born.', cost: 1,
        text: 'The book scandalises the churches and transforms every science of life.',
        effects: { knowledge: 10, faith: -8, health: 4, flags: ['evolution'] } },
      watch('He waits twenty years, until a rival forces his hand.', { knowledge: 6, faith: -4, flags: ['evolution'] }),
    ],
  },
  {
    id: 'smog', era: [6, 8], title: 'The Killing Fog', tags: ['ecology', 'health'], req: { max: { ecology: 55 } }, repeat: 15,
    text: 'A thick yellow fog settles over {city} for five days. Thousands choke to death.',
    choices: [
      { id: 'clean-air', label: 'Spur a clean air law', hint: 'Cleaner cities.', cost: 2,
        text: 'Coal fires are banned in the city. Within a decade, the sky over {city} is blue again.',
        effects: { ecology: 12, health: 6, flags: ['clean-air'] } },
      watch('The fog returns every winter.', { health: -8, ecology: -4, pop: -0.01 }),
    ],
  },

  // ---------------- Age of Wires ----------------
  {
    id: 'electricity', notTrack: ['earth'], era: [6, 7], title: 'Lightning in a Wire', tags: ['discovery'], big: true, req: { min: { knowledge: 50 } },
    text: 'Inventors light a whole street of {city} with electric lamps. Night retreats.',
    choices: [
      { id: 'alternating', label: 'Back the inventor of alternating current', hint: 'Power for everyone.', cost: 1,
        text: 'Power lines cross the country. Every farm gets light, and every factory a motor.',
        effects: { progress: 0.12, knowledge: 8, food: 4, flags: ['electricity'] } },
      watch('A bitter war of currents slows things down, but the lights come on.', { progress: 0.08, flags: ['electricity'] }),
    ],
  },
  {
    id: 'great-war', notTrack: ['earth'], era: [7, 7], title: 'The War to End Wars', tags: ['war'], big: true, statWeight: { cohesion: -1.5 },
    text: 'An heir to an old throne is shot in a provincial town. Treaties pull nation after nation into a war fought with machine guns, gas and trenches.',
    choices: [
      { id: 'missed', label: 'Make the assassin miss', hint: 'Prevent the war.', cost: 4,
        outcomes: [
          { w: 1, text: 'The heir lives. The great powers step back from the brink, for now.', effects: { cohesion: 4, stability: 4 } },
          { w: 1, scale: { cohesion: -0.03 }, text: 'The heir lives, but the alliances were a loaded gun; war comes two years later anyway.', effects: { pop: -0.03, cohesion: -10, stability: -8, next: [{ id: 'second-war', inBeats: [15, 30], p: 0.6 }] } },
        ] },
      { id: 'truce', label: 'Turn a winter truce in the trenches into a peace', hint: 'End it early.', cost: 3,
        text: 'Soldiers who played football between the lines refuse to fight again. The generals have no choice but to negotiate.',
        effects: { pop: -0.01, cohesion: 6, stability: -4 } },
      watch('Four years. Ten million dead. Empires fall, and a vindictive peace plants the seeds of the next war.',
        { pop: -0.04, cohesion: -12, stability: -10, progress: 0.05, flags: ['vengeful-peace'], next: [{ id: 'second-war', inBeats: [20, 35], p: 0.85 }, { id: 'flu-pandemic', inBeats: [0.5, 2], p: 0.7 }] }),
    ],
  },
  {
    id: 'flu-pandemic', notTrack: ['earth'], era: [7, 7], title: 'The Influenza', tags: ['plague'], chained: true, weight: 1,
    text: 'A strain of influenza spreads with returning soldiers and kills the young and healthy.',
    choices: [
      { id: 'masks', label: 'Persuade {city} to close its halls and wear masks', hint: 'Fewer dead.', cost: 2,
        text: 'The cities that close early bury far fewer.',
        effects: { pop: -0.01, health: 4 } },
      watch('More die of influenza than of the war.', { pop: -0.03, health: -10 }),
    ],
  },
  {
    id: 'radio', notTrack: ['earth'], era: [7, 7], title: 'Voices on the Air', tags: ['discovery', 'culture'],
    text: 'Radio sets appear in every home. A single voice can now speak to the whole nation at once.',
    choices: [
      { id: 'free', label: 'Keep the airwaves free and varied', hint: 'Many voices.', cost: 1,
        text: 'Music, news and argument fill the air. People feel part of one nation.',
        effects: { cohesion: 8, knowledge: 4, flags: ['radio'] } },
      watch('The radio becomes the voice of whoever controls it.', { cohesion: 2, flags: ['radio', 'propaganda'] }),
    ],
  },
  {
    id: 'flight', notTrack: ['earth'], era: [7, 7], title: 'Wings', tags: ['discovery'],
    text: 'Two bicycle makers fly a powered machine for twelve seconds across a windy beach.',
    choices: [
      { id: 'mail', label: 'Turn early flight to mail and medicine', hint: 'Connected world.', cost: 1,
        text: 'Air mail and flying doctors connect distant towns.',
        effects: { cohesion: 6, health: 2, progress: 0.05, flags: ['flight'] } },
      watch('Within ten years, aircraft are dropping bombs.', { progress: 0.06, flags: ['flight'] }),
    ],
  },
  {
    id: 'crash', era: [7, 9], title: 'Black Tuesday', tags: ['economy'], repeat: 20, statWeight: { stability: -1 },
    text: 'The stock exchange of {city} collapses in a day. Banks fail, factories close, and one in four workers loses their job.',
    choices: [
      { id: 'spend', label: 'Inspire the government to build its way out', hint: 'Public works.', cost: 2,
        text: 'Dams, roads and schools put millions back to work.',
        effects: { stability: 6, food: 2, flags: ['welfare'] } },
      watch('A decade of depression. Desperate people listen to desperate men.', { stability: -14, food: -8, cohesion: -8, next: [{ id: 'strongman', inBeats: [2, 10], p: 0.6 }] }),
    ],
  },
  {
    id: 'strongman', notTrack: ['earth'], era: [7, 8], title: 'The Man on the Balcony', tags: ['politics', 'war'], big: true, req: { flags: ['radio'] },
    statWeight: { stability: -1, cohesion: -1 },
    text: 'In a humiliated nation, a failed painter turned orator, {leader}, promises to restore its glory and blames a minority for every ill.',
    choices: [
      { id: 'expose', label: 'Leak his plans to the press before the election', hint: 'Stop him early.', cost: 3,
        outcomes: [
          { w: 2, text: '{leader} loses the election and fades into obscurity.', effects: { stability: 4, cohesion: 6 } },
          { w: 1, ifFlag: { 'vengeful-peace': 2 }, text: 'Nobody believes the leak. {leader} wins anyway.', effects: { stability: -6, flags: ['dictatorship'], next: [{ id: 'second-war', inBeats: [3, 8], p: 0.9 }] } },
        ] },
      watch('{leader} takes power legally and dismantles democracy in months.', { stability: 6, cohesion: -14, flags: ['dictatorship'], next: [{ id: 'second-war', inBeats: [3, 8], p: 0.9 }] }),
    ],
  },
  {
    id: 'second-war', notTrack: ['earth'], era: [7, 8], title: 'The Second Great War', tags: ['war'], big: true, chained: true,
    text: 'Tanks roll across borders in the name of {leader}. The war will cover the whole world and kill tens of millions.',
    choices: [
      { id: 'codes', label: 'Help the defenders break the enemy\'s codes', hint: 'Shorter war.', cost: 3,
        text: 'Mathematicians break the codes; the war ends two years sooner. One of them designs the first thinking machine.',
        effects: { pop: -0.03, knowledge: 8, cohesion: -6, progress: 0.06, flags: ['computing-theory'] } },
      { id: 'camps', label: 'Expose the camps to the world early', hint: 'Save the persecuted.', cost: 3,
        text: 'Photos of the camps shock neutral nations into action. Millions are saved.',
        effects: { pop: -0.04, cohesion: 6 } },
      watch('Six years of total war. Cities burned, peoples murdered. At the end, a new weapon is used.',
        { pop: -0.06, cohesion: -14, stability: -10, progress: 0.08, next: [{ id: 'fission', inBeats: [0, 2], p: 0.8 }] }),
    ],
  },
  {
    id: 'vaccines', era: [7, 8], title: 'The Needle', tags: ['science', 'health'], req: { flags: ['germ-theory'] },
    text: 'A doctor develops a vaccine against the crippling disease that fills hospital wards with children.',
    choices: [
      { id: 'free', label: 'Have her refuse to patent it', hint: 'Cheap for everyone.', cost: 1,
        text: '"Could you patent the sun?" she asks. The disease is all but eradicated within a generation.',
        effects: { health: 14, pop: 0.04, flags: ['vaccines'] } },
      watch('The vaccine spreads slowly, rich countries first.', { health: 8, flags: ['vaccines'] }),
    ],
  },

  // ---------------- Atomic Age ----------------
  {
    id: 'fission', era: [7, 8], title: 'Splitting the Atom', tags: ['discovery', 'war'], big: true, req: { min: { knowledge: 55 } },
    text: 'Physicists of the {people} discover that heavy atoms can be split, releasing unimaginable energy. Governments take notice.',
    choices: [
      { id: 'power', label: 'Guide the physicists to share it openly, as power not bombs', hint: 'No arms race.', cost: 4,
        outcomes: [
          { w: 1, scale: { cohesion: 0.03 }, text: 'An international agreement forbids atomic weapons. Reactors light cities instead.', effects: { progress: 0.1, flags: ['atomic-power', 'arms-treaty'] } },
          { w: 1, text: 'The secret leaks to a paranoid state, which builds the bomb anyway.', effects: { progress: 0.06, flags: ['atomic-power', 'nukes'] } },
        ] },
      watch('The bomb is built and used. A new age of fear begins.', { progress: 0.1, pop: -0.002, flags: ['nukes', 'atomic-power'], next: [{ id: 'standoff', inBeats: [5, 30], p: 0.8 }] }),
    ],
  },
  {
    id: 'standoff', era: [8, 9], title: 'Thirteen Days', tags: ['war'], big: true, req: { flags: ['nukes'] },
    text: 'Missiles have been placed on an island close to a rival capital. A blockade is declared. Submarines lurk with armed torpedoes, and one captain believes war has begun.',
    choices: [
      { id: 'veto', label: 'Give one officer the courage to refuse to fire', hint: 'Avert the apocalypse.', cost: 3,
        text: 'The submarine\'s second officer refuses to authorise the launch. Days later the leaders agree to withdraw. The world never learns how close it came.',
        effects: { stability: 4, cohesion: 6, flags: ['hotline'] } },
      watch('The world holds its breath.', null, {
        outcomes: [
          { w: 6, scale: { cohesion: 0.02, stability: 0.02 }, text: 'At the last moment, both sides back down.', effects: { stability: -4, flags: ['hotline'] } },
          { w: 1, text: 'A torpedo is fired. Then the missiles. In an afternoon, every great city is ash, and the winter that follows lasts for years.',
            effects: { pop: -0.6, stability: -40, food: -40, health: -30, knowledge: -25, ecology: -30, regress: 2, mods: [{ id: 'atomic-winter', label: 'Atomic winter', beats: 40, pressure: { cold: 0.6, sky: 0.1 }, perBeat: { health: -1 } }], next: [{ id: 'last-war-aftermath', inBeats: [1, 3] }] } },
          { w: 0.3, text: 'Every missile is fired. Nothing is left that could be called the {people}.', effects: { pop: -0.999, end: 'self-destruction' } },
        ] }),
    ],
  },
  {
    id: 'last-war-aftermath', era: [0, 10], title: 'After the Fire', tags: ['collapse'], chained: true,
    text: 'Survivors crawl out of shelters into a grey world. {sunA} is a dim disc behind the ash.',
    choices: [
      { id: 'libraries', label: 'Lead survivors to a sealed library', hint: 'Keep the knowledge.', cost: 2,
        text: 'Deep beneath a mountain, a library of the old world survives. The survivors guard it like a temple.',
        effects: { knowledge: 15, progress: 0.3, faith: 6 } },
      watch('The survivors forget more each generation.', { knowledge: -10 }),
    ],
  },
  {
    id: 'satellite', era: [8, 8], title: 'A New Star', tags: ['discovery', 'space'], big: true,
    text: 'A metal sphere the size of a ball, beeping on the radio, now circles the world. It is the first object of the {people} beyond the sky.',
    choices: [
      { id: 'science', label: 'Turn the space race toward science', hint: 'Watch the suns from orbit.', cost: 2,
        text: 'Observatories in orbit watch {sunA} and {sunB} without the blur of air. The orbits are measured as never before.',
        effects: { knowledge: 10, progress: 0.06, flags: ['rocketry', 'orbital-science'] } },
      watch('The race to orbit is a race of missiles.', { progress: 0.06, cohesion: -4, flags: ['rocketry'] }),
    ],
  },
  {
    id: 'green-revolution', era: [8, 9], title: 'The Hungry Billions', tags: ['famine', 'science'], weightBy: { heat: 3 }, statWeight: { food: -1 },
    text: 'Population is soaring and experts predict mass starvation within a decade.',
    choices: [
      { id: 'wheat', label: 'Help an agronomist breed dwarf wheat', hint: 'Avert famine.', cost: 2,
        text: 'New grains, fertiliser and irrigation triple yields. The famine never comes.',
        effects: { food: 20, pop: 0.06, ecology: -6, flags: ['green-revolution'] } },
      watch('Some regions starve; others are saved by new seeds.', { food: 8, pop: -0.02, flags: ['green-revolution'] }),
    ],
  },
  {
    id: 'civil-rights', era: [8, 9], title: 'The March', tags: ['politics'],
    text: 'Hundreds of thousands march on the capital of the {people} to demand equal rights for all citizens.',
    choices: [
      { id: 'win', label: 'Let the speech reach every home', hint: 'Rights won faster.', cost: 2,
        text: 'A preacher\'s dream is broadcast everywhere. Laws change within the year.',
        effects: { cohesion: 14, stability: 4, flags: ['civil-rights'] } },
      watch('Rights are won, slowly and at great cost.', { cohesion: 6, stability: -4, flags: ['civil-rights'] }),
    ],
  },
  {
    id: 'meltdown', era: [8, 9], title: 'The Reactor Fire', tags: ['disaster', 'ecology'], req: { flags: ['atomic-power'] },
    text: 'A test at a reactor near a provincial town goes wrong. The core is exposed and burning.',
    choices: [
      { id: 'evacuate', label: 'Warn the operators before the test', hint: 'Prevent it.', cost: 2,
        text: 'An engineer stops the test. The flaw is fixed in every reactor.',
        effects: { stability: 2, flags: ['safe-reactors'] } },
      watch('A region becomes uninhabitable for centuries. Trust in atomic power collapses.', { ecology: -12, health: -6, stability: -6, unflag: ['atomic-power'] }),
    ],
  },
  {
    id: 'moon-landing', era: [8, 9], title: 'Footprints on Another World', tags: ['space'], big: true, req: { flags: ['rocketry'] },
    text: 'A crew of the {people} lands on a barren world that circles near theirs. Billions watch.',
    choices: [
      { id: 'stay', label: 'Inspire them to keep going, not stop', hint: 'A base, then more.', cost: 2,
        text: 'A permanent base follows the first footprints. Space becomes a place, not a race.',
        effects: { knowledge: 8, cohesion: 8, progress: 0.08, flags: ['off-world'] } },
      watch('After a few visits, the funding is cut.', { cohesion: 6 }),
    ],
  },

  // ---------------- Information Age ----------------
  {
    id: 'computers', era: [8, 9], title: 'Thinking Machines', tags: ['discovery'], big: true, req: { min: { knowledge: 60 } },
    text: 'Machines that once filled rooms now fit on a desk, and then in a pocket.',
    choices: [
      { id: 'open', label: 'Inspire a culture of open, shared code', hint: 'Knowledge for all.', cost: 1,
        text: 'Software is shared freely. A child anywhere can learn to program.',
        effects: { knowledge: 12, progress: 0.1, flags: ['computers', 'open-source'] } },
      watch('Computers spread, owned by a few great companies.', { knowledge: 8, progress: 0.1, flags: ['computers'] }),
    ],
  },
  {
    id: 'network', era: [9, 9], title: 'The Web', tags: ['culture'], req: { flags: ['computers'] },
    text: 'Computers across the world are linked into one network. Anyone can publish anything to everyone.',
    choices: [
      { id: 'trust', label: 'Build in ways to tell truth from lies', hint: 'Resists misinformation.', cost: 2,
        text: 'Signed sources and public archives make the network a library rather than a riot.',
        effects: { knowledge: 10, cohesion: 6, flags: ['network', 'trusted-net'] } },
      watch('The network becomes the greatest library and the greatest rumour mill ever made.', { knowledge: 8, cohesion: -6, flags: ['network'], next: [{ id: 'misinformation', inBeats: [5, 20], p: 0.6 }] }),
    ],
  },
  {
    id: 'misinformation', era: [9, 10], title: 'Nobody Believes Anything', tags: ['politics'], chained: true,
    text: 'The network is drowning in lies. Half the {people} believe the suns\' approach is a hoax; the other half believe the end is tomorrow.',
    choices: [
      { id: 'literacy', label: 'Seed a movement for media literacy', hint: 'Restore trust.', cost: 2,
        text: 'Slowly, people learn to check sources. Trust returns, not entirely.',
        effects: { cohesion: 8, stability: 4 } },
      watch('Trust collapses. Every crisis now becomes a war of stories.', { cohesion: -12, stability: -8 }),
    ],
  },
  {
    id: 'climate-warning', era: [8, 9], title: 'The Warming', tags: ['ecology', 'science', 'climate'], req: { max: { ecology: 60 } },
    text: 'Scientists warn that the smoke of industry is trapping heat. Sea levels are rising.',
    choices: [
      { id: 'act', label: 'Build the political will to act now', hint: 'Avoid self-made heat.', cost: 3,
        text: 'A global treaty switches the world to clean power within a generation.',
        effects: { ecology: 14, progress: -0.03, flags: ['climate-science', 'clean-energy'], endMods: ['greenhouse'] } },
      watch('Talks, delays and half-measures. The world warms.', { ecology: -10, flags: ['climate-science'], mods: [{ id: 'greenhouse', label: 'Greenhouse warming', beats: 60, pressure: { heat: 0.15 } }] }),
    ],
  },
  {
    id: 'pandemic', era: [9, 10], title: 'The New Virus', tags: ['plague'], statWeight: { health: -1 }, repeat: 25,
    text: 'A new virus jumps from animals to people in a crowded market and spreads around the world in weeks.',
    choices: [
      { id: 'fast-vaccine', label: 'Give the researchers a lucky break', hint: 'Vaccine in months.', cost: 2,
        text: 'A vaccine is ready within a year. Most of the world is spared the worst.',
        effects: { pop: -0.003, health: 4, knowledge: 4 } },
      watch('Lockdowns, fear and millions of deaths.', { pop: -0.01, health: -8, stability: -6, cohesion: -6 }, {
        outcomes: [
          { w: 1, text: 'Lockdowns, fear and millions of deaths.', effects: { pop: -0.01, health: -8, stability: -6, cohesion: -6 } },
          { w: 0.2, ifFlag: { vaccines: 5 }, text: 'Vaccines arrive fast. It is bad, but brief.', effects: { pop: -0.004, health: -3 } },
        ] }),
    ],
  },
  {
    id: 'gene-editing', era: [9, 10], title: 'Rewriting Life', tags: ['science', 'health'], req: { flags: ['computers'] },
    text: 'A cheap tool for editing genes is discovered. It could cure inherited diseases, or design children.',
    choices: [
      { id: 'cure', label: 'Steer it toward curing disease', hint: 'Cures with limits.', cost: 2,
        text: 'Inherited diseases begin to vanish. Hardier crops are designed for the harsh years ahead.',
        effects: { health: 12, food: 8, flags: ['gene-editing', 'hardy-crops'] } },
      watch('The rich design their children. The poor can\'t afford a cure.', { health: 6, cohesion: -8, flags: ['gene-editing'] }),
    ],
  },
  {
    id: 'artificial-minds', era: [9, 10], title: 'The Machine That Talks', tags: ['science', 'politics'], big: true, req: { flags: ['computers', 'network'] },
    text: 'Programs trained on everything the {people} have ever written begin to reason, write and invent.',
    choices: [
      { id: 'careful', label: 'Make its builders careful and humble', hint: 'Safe, shared benefit.', cost: 3,
        text: 'The new minds are tested, understood and shared. They speed up every science, including the study of the suns.',
        effects: { knowledge: 14, progress: 0.15, stability: 4, flags: ['thinking-machines'] } },
      watch('An arms race between companies and nations. Wonders and harms arrive together.',
        { knowledge: 10, progress: 0.15, stability: -8, cohesion: -6, flags: ['thinking-machines'] }),
    ],
  },
  {
    id: 'the-reckoning', era: [8, 10], title: 'The Reckoning', tags: ['science', 'sky'], big: true, req: { flags: ['orbital-science', 'computers'] },
    weightBy: { omen: 4 }, weight: 2,
    text: 'Computing the paths of {sunA} and {sunB} far into the future, astronomers find what the oldest myths feared: one day the suns will come too close, and the world will not survive it.',
    choices: [
      { id: 'tell', label: 'Help them tell the world, plainly', hint: 'Truth, then purpose.', cost: 2,
        outcomes: [
          { w: 2, scale: { cohesion: 0.03 }, text: 'After panic comes purpose. The {people} begin to prepare: shelters, sunshades, and ships.', effects: { stability: -6, cohesion: 10, flags: ['doom-known'], progress: 0.05 } },
          { w: 1, text: 'Panic, cults and riots. It takes a decade for reason to return.', effects: { stability: -16, faith: 12, flags: ['doom-known'] } },
        ] },
      { id: 'hide', label: 'Let the governments keep it secret', hint: 'Calm now, chaos later.', cost: 1,
        text: 'Only a few know. They quietly begin building shelters for themselves.',
        effects: { flags: ['doom-known', 'doom-secret', 'deep-shelters'] } },
      watch('The finding is published in a journal, and the world reacts in every way at once.', { stability: -10, faith: 6, flags: ['doom-known'] }),
    ],
  },

  // ---------------- Space Age ----------------
  {
    id: 'orbital-habitats', era: [10, 10], title: 'Cities in the Sky', tags: ['space', 'building'], weight: 2,
    text: 'The first rotating habitat is completed in orbit. Ten thousand people will live there.',
    choices: [
      { id: 'everyone', label: 'Make passage open to all, by lottery', hint: 'Fairness.', cost: 2,
        text: 'Anyone may win a place. The habitats become a shared hope.',
        effects: { cohesion: 10, progress: 0.08, flags: ['habitats'] } },
      watch('Only the rich can go.', { cohesion: -8, progress: 0.08, flags: ['habitats'] }),
    ],
  },
  {
    id: 'sunshade', era: [9, 10], title: 'A Parasol for the World', tags: ['space', 'climate'], big: true, req: { flags: ['rocketry'] }, weightBy: { heat: 6 },
    text: 'Engineers propose a vast shade of thin mirrors between the world and {sunB}, to blunt its heat during close passes.',
    choices: [
      { id: 'build', label: 'Give the engineers the breakthrough they need', hint: 'Heat harm sharply reduced.', cost: 3,
        text: 'The shade unfolds, a dark lace across the sky. The close passes become bearable.',
        effects: { flags: ['sunshade'], stability: 6, progress: 0.05 } },
      watch('A small prototype is launched. The full shade will take decades.', { progress: 0.02, next: [{ id: 'sunshade', inBeats: [5, 15], p: 0.5 }] }),
    ],
  },
  {
    id: 'sealed-domes', era: [9, 10], title: 'Under Glass', tags: ['building', 'climate'], weightBy: { sky: 10 }, req: { flags: ['doom-known'] },
    text: 'With the air thinning during close passes, cities of the {people} debate building sealed domes.',
    choices: [
      { id: 'build', label: 'Help the domes go up in time', hint: 'Survive a thinning sky.', cost: 3,
        text: 'Great domes cover the cities. Inside, people breathe; outside, the world fades.',
        effects: { flags: ['sealed-domes', 'deep-shelters'], stability: 4, food: -6 } },
      watch('A few domes are built, for those who can pay.', { flags: ['deep-shelters'], cohesion: -10 }),
    ],
  },
  {
    id: 'fusion', era: [9, 10], title: 'A Sun in a Bottle', tags: ['discovery'], req: { min: { knowledge: 70 } },
    text: 'A reactor fuses hydrogen and produces more energy than it consumes. Power without smoke, without limit.',
    choices: [
      { id: 'share', label: 'Make sure every nation gets it', hint: 'Abundance.', cost: 2,
        text: 'Cheap power ends scarcity of water and light. Even in the coldest years, greenhouses glow.',
        effects: { food: 10, ecology: 10, progress: 0.1, cohesion: 6, flags: ['fusion-power'] } },
      watch('The rich nations get it first.', { progress: 0.1, cohesion: -4, flags: ['fusion-power'] }),
    ],
  },
  {
    id: 'ark-debate', era: [10, 10], title: 'Who Goes?', tags: ['politics', 'space'], big: true, req: { flags: ['doom-known'] },
    text: 'An ark ship to another star is possible. It could carry a hundred thousand of the {people}. There are billions.',
    choices: [
      { id: 'lottery', label: 'Lead them to choose by lottery', hint: 'Fair, accepted.', cost: 2,
        text: 'A lottery chooses the voyagers. Those left behind help build the ship anyway.',
        effects: { cohesion: 10, stability: 4, flags: ['ark-planned'] } },
      watch('The powerful secure the berths. Riots follow, then a grudging plan.', { cohesion: -14, stability: -10, flags: ['ark-planned'] }),
    ],
  },
  {
    id: 'ark-ready', era: [10, 10], title: 'The Ark', tags: ['space'], chained: true, big: true,
    text: 'The ark is finished. Its engines are lit. The {people} can leave the two suns behind forever.',
    choices: [
      { id: 'launch', label: 'Send them off with your blessing', hint: 'They leave, and their story here ends.', cost: 0,
        text: 'The ark departs. Those who stay watch its engine fade into the stars.',
        effects: { end: 'exodus' } },
      { id: 'stay', label: 'Let them stay and endure', hint: 'They remain, for better or worse.',
        text: 'The {people} choose to stay with their world and its suns, whatever comes.',
        effects: { cohesion: 8, faith: 6 } },
    ],
    default: 'launch',
  },
];
