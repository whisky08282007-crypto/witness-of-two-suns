// history.js — the civilization: stats, eras, the Earth-history timeline and the turning-point events.
// Pure data + functions on a plain-JSON civ object. No DOM, no physics access (sunlight arrives via env).
// Exposes W2S.history. See DESIGN.md for the contract.
(function (W2S) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Knowledge (0..100) -> the Earth year at which humanity reached the same stage.
  const YM = [[0, -10500], [1, -10000], [5, -4500], [10, -3200], [14, -1754], [18, -1177], [22, -500], [26, -48], [30, 476], [36, 1347], [42, 1440], [46, 1492], [52, 1633], [58, 1760], [64, 1789], [68, 1914], [72, 1939], [76, 1945], [80, 1962], [84, 1969], [88, 1995], [92, 2025], [96, 2080], [100, 2150]];
  function earthYear(K) { for (let i = 1; i < YM.length; i++) if (K <= YM[i][0]) { const [a, ya] = YM[i - 1], [b, yb] = YM[i]; return ya + (yb - ya) * (K - a) / (b - a); } return 2150; }
  function slope(K) { for (let i = 1; i < YM.length; i++) if (K < YM[i][0]) { const [a, ya] = YM[i - 1], [b, yb] = YM[i]; return (yb - ya) / (b - a); } return 15; }
  const fmtY = y => { y = Math.round(y); return y < 0 ? `${(-y).toLocaleString()} BCE` : `${y} CE`; };
  const ERAS = [[0, 'Age of first fields'], [10, 'Bronze age'], [20, 'Classical age'], [30, 'Middle ages'], [44, 'Age of sail'], [57, 'Industrial age'], [75, 'Atomic age'], [86, 'Information age'], [95, 'Starfaring age']];
  const eraOf = K => ERAS.filter(e => K >= e[0]).pop()[1];
  const SYL = ['ka', 've', 'lo', 'ri', 'sa', 'tu', 'men', 'or', 'an', 'ish', 'el', 'dra', 'qu', 'zo', 'na', 'th', 'ul', 'ae', 'bri', 'sol', 'ny', 'ir', 'vo'];
  function civName() { let s = ''; const n = Math.random() < 0.5 ? 2 : 3; for (let i = 0; i < n; i++) s += SYL[Math.floor(Math.random() * SYL.length)]; return s[0].toUpperCase() + s.slice(1); }

  // Apply an effect object. pop multiplies population, rate multiplies research speed, flag sets flags.
  function fx(c, o) {
    if (!o) return;
    if (o.K) c.K = clamp(c.K + o.K, 0, 100);
    if (o.pop) c.pop *= o.pop;
    if (o.stab) c.stab = clamp(c.stab + o.stab, 0, 100);
    if (o.res) c.res = clamp(c.res + o.res, 0, 100);
    if (o.rate) c.rate *= o.rate;
    if (o.flag) for (const f of [].concat(o.flag)) c.flags[f] = 1;
  }

  // Events. k = knowledge at which it fires. when(c) = optional condition (skipped forever if false).
  // Choice: C(label, cost in influence, short note, effects, outcome text, isBad). Choice 0 is always "Only watch"
  // = what happened on Earth. A choice with eff/out null is resolved by special().
  const C=(label,cost,note,eff,out,bad)=>({label,cost,note,eff,out,bad});
  const EVENTS=[
   {id:'sowing',k:1,title:'The first sowing',echo:'Agriculture in the Fertile Crescent, c. 10,000 BCE',
    text:c=>`Bands of foragers on the river plains notice that seeds dropped near camp come back as food. A few families are thinking of staying put.`,
    ch:[C('Only watch',0,'History as on Earth',{K:1,pop:1.2},'They settle, slowly. Villages appear along the rivers.'),
        C('Lead them to the floodplains',1,'More food, more people',{K:2,pop:1.6,stab:5},'The floodplains feed ten times as many. Villages swell into towns.'),
        C('Keep them wandering',1,'Fewer people, but they learn the sky',{K:-.5,res:15,flag:'nomad'},'They stay nomads longer. Fewer of them, but they move with the suns and survive bad seasons.')]},
   {id:'stones',k:5,title:'Stones that count the suns',echo:'Megalithic observatories, c. 4500–2500 BCE',
    text:c=>`Priests raise rings of standing stones to mark where each sun rises. Their calendars keep failing, because the two suns never repeat the same dance.`,
    ch:[C('Only watch',0,'History as on Earth',{stab:5},'The rings become temples more than instruments.'),
        C('Show them the pattern',2,'Big boost to resilience',{K:1,res:20,flag:'astronomy'},'A priest-astronomer grasps that the suns pull on each other. Her tables begin to warn of hard seasons.')]},
   {id:'writing',k:10,title:'Marks pressed in clay',echo:'Cuneiform writing, Sumer, c. 3200 BCE',
    text:c=>`Temple accountants invent marks for grain and debts. Only trained scribes may learn them.`,
    ch:[C('Only watch',0,'History as on Earth',{K:2},'Writing stays a priestly craft for a thousand years.'),
        C('Teach it to the traders',1,'Faster progress, some unrest',{K:4,stab:-3,flag:'literacy'},'Merchants carry the marks everywhere: contracts, letters, the first poems.')]},
   {id:'law',k:14,title:'A king carves the law',echo:'Code of Hammurabi, c. 1754 BCE',
    text:c=>`A king has his laws cut into a stone pillar in the market so anyone can read them. They are harsh: an eye for an eye.`,
    ch:[C('Only watch',0,'History as on Earth',{stab:8},'Order, kept by fear.'),
        C('Soften the code',1,'Stronger, fairer society',{stab:14,rate:1.03},'The pillar speaks of repayment, not revenge. People begin to trust the courts.'),
        C('Topple the pillar',1,'Strongmen rule',{stab:-10,flag:'lawless'},'Judges rule as they please. Warlords thrive.',1)]},
   {id:'collapse',k:18,title:'Raiders from the sea',echo:'Late Bronze Age collapse, c. 1177 BCE',
    text:c=>`Drought, earthquakes and raiders from the sea strike the bronze kingdoms at once. One trade route after another goes silent.`,
    ch:[C('Only watch',0,'History as on Earth',{pop:.75,K:-3,stab:-15},'Palaces burn. Several kingdoms forget how to write for centuries.',1),
        C('Warn the port kings',2,'Avert most of the collapse',{pop:.95,stab:-3},'Granaries are filled and harbors walled. The kingdoms bend but do not break.')]},
   {id:'axial',k:22,title:'The age of questions',echo:'Axial Age philosophers, c. 500 BCE',
    text:c=>`In several cities at once, teachers start asking what is good and what is true, without asking the priests first.`,
    ch:[C('Only watch',0,'History as on Earth',{K:3},'Schools of thought multiply and argue.'),
        C('Encourage the doubter',1,'A habit of evidence',{K:3,rate:1.08,flag:'reason'},'One teacher insists every claim be tested. The idea of evidence is born early.'),
        C('Silence the doubter',1,'Calm, but slower',{K:-1,stab:10,rate:.95},'The priests win. The cities grow quiet.')]},
   {id:'library',k:26,title:'The great library is burning',echo:'Library of Alexandria, from 48 BCE',
    text:c=>`Fire spreads from the harbor into the largest collection of scrolls on ${esc(c.name)}.`,
    ch:[C('Only watch',0,'History as on Earth',{K:-2},'Centuries of writing turn to ash.',1),
        C('Save the scrolls',2,'Later science comes sooner',{K:2,rate:1.05,flag:'library'},'Copies are carried out in time. Scholars a thousand years later will build on them.')]},
   {id:'empire',k:30,title:'The old empire falls',echo:'Fall of the Western Roman Empire, 476 CE',
    text:c=>`The empire that united the coasts is bankrupt, and its border armies are led by outsiders.`,
    ch:[C('Only watch',0,'History as on Earth',{stab:-15,K:-2,pop:.85},'The empire shatters into kingdoms. Roads crumble. A long dim age begins.',1),
        C('Prop it up',3,'Order, but stagnation',{stab:10,rate:.9,flag:'stagnant'},'The empire limps on for centuries. Safe, rigid, slow.'),
        C('Welcome the newcomers',2,'The empire transforms',{stab:5,pop:1.05},'Outsiders become citizens. The empire changes rather than dies.')]},
   {id:'plague',k:36,title:'The black sickness',echo:'The Black Death, 1347 CE',
    text:c=>`Ships from the east carry a fever. Fleas on rats spread it. Within months the cities are emptying.`,
    ch:[C('Only watch',0,'History as on Earth',{pop:.65,stab:-10},'A third of all people die.',1),
        C('Quarantine the ports',1,'Fewer deaths',{pop:.85},'Ships wait forty days at anchor. Many still die, but far fewer.'),
        C('Reveal the fleas',3,'Contain it, learn contagion',{pop:.95,K:2,flag:'germs'},'A physician sees the pattern. Rat-catching and quarantine stop it, and an idea of contagion takes root.')]},
   {id:'press',k:42,title:'The moving letters',echo:"Gutenberg's printing press, c. 1440",
    text:c=>`A goldsmith builds a press with movable metal letters. Books could become cheap.`,
    ch:[C('Only watch',0,'History as on Earth',{K:3,stab:-5},'Books spread, and so do arguments.'),
        C('Spread it to every city',1,'Knowledge explodes',{K:5,stab:-8,rate:1.05},'Within a generation every city has presses.'),
        C('Break the press',1,'Books stay rare',{K:-2,stab:5,rate:.93},'Books remain rare and holy.')]},
   {id:'ships',k:46,title:'Ships beyond the horizon',echo:'Columbus and the great dying, 1492',
    text:c=>`Sailors reach a continent no one on their side knew. Its people have never met the sailors' diseases.`,
    ch:[C('Only watch',0,'History as on Earth',{K:3,pop:.9,stab:-5},'Disease and conquest kill most of the far continent. Empires grow rich on it.',1),
        C('Carry the cure along',2,'Two worlds meet without catastrophe',{K:3,stab:5,flag:'gentle'},'The sailors arrive ready to isolate the sick. The two worlds meet and trade instead of dying.'),
        C('Turn the fleet back',1,'The ocean stays a wall',{K:-1},'The ocean remains a wall for another century.')]},
   {id:'lens',k:52,title:"The heretic's lenses",echo:"Galileo's trial, 1633",
    text:c=>`An astronomer turns a spyglass to the suns and finds they move as no scripture says. He is put on trial.`,
    ch:[C('Only watch',0,'History as on Earth',{K:2},'He recants and is confined. The idea survives anyway.'),
        C('Protect him',1,'Better science of the sky',{K:3,res:10,flag:'astronomy'},'He keeps working in the open. The motion of the two suns is charted properly.')]},
   {id:'steam',k:58,title:'Steam and soot',echo:'Industrial Revolution, from c. 1760',
    text:c=>`Coal-fired engines pump mines, spin cloth and pull carts on rails. Smoke covers the cities.`,
    ch:[C('Only watch',0,'History as on Earth',{K:5,pop:1.3,flag:'carbon'},'Industry roars. Cities double. The air fills with carbon.'),
        C('Seed cleaner engines',2,'Slower, cleaner growth',{K:3,pop:1.2},'Wind and water power grow alongside coal. The sky stays clear.')]},
   {id:'revolution',k:64,title:'The crowd storms the fortress',echo:'French Revolution, 1789',
    text:c=>`Bread is expensive and the king is broke. A crowd seizes a prison fortress in the capital.`,
    ch:[C('Only watch',0,'History as on Earth',{K:2,stab:-12},'A republic, then a terror, then an emperor.'),
        C('Stop the terror',2,'The republic holds',{K:2,stab:5,flag:'republic'},'The republic survives without the blade.'),
        C('Save the king',1,'An uneasy monarchy',{stab:-3},'The monarchy survives, nervous and brittle.')]},
   {id:'shot',k:68,title:'A shot in a southern city',echo:'Assassination of Archduke Franz Ferdinand, 1914',
    text:c=>`The heir to an empire's throne takes a wrong turn in his motorcade. A young gunman is standing right there.`,
    ch:[C('Only watch',0,'History as on Earth',{pop:.97,stab:-15,flag:'greatwar'},'Alliances drag the world into a war of trenches.',1),
        C('Jam the pistol',3,'Prevent the great war',{flag:'tension'},'The heir lives. The alliances stay tense, but there is no war.')]},
   {id:'war2',k:72,title:'The painter who failed',echo:'Rise of Hitler and the Second World War, 1933–1945',when:c=>c.flags.greatwar,
    text:c=>`Defeat and depression make a nation listen to an angry man who blames everyone else. He wants another war.`,
    ch:[C('Only watch',0,'History as on Earth',{pop:.96,stab:-10,K:3},'The second war kills tens of millions and ends with terrible new weapons.',1),
        C('Let him into art school',3,'No second world war',{stab:5},'He becomes a mediocre painter. Bitter politics, but no world war.')]},
   {id:'empires',k:72,title:'Empires grind on',echo:'What if 1914 had never happened',when:c=>!c.flags.greatwar,
    text:c=>`With no great war, the old empires still stand and still hold colonies by force. Pressure is building.`,
    ch:[C('Only watch',0,'Let it play out',{stab:-6,K:2},'A string of colonial wars, but no world war.'),
        C('Push for independence',2,'Peaceful end of empire',{stab:8,K:2},'The empires let their colonies go without a fight.')]},
   {id:'atom',k:76,title:'Splitting the atom',echo:'The Manhattan Project, 1945',
    text:c=>`Physicists realize a chain reaction could release enormous energy. A government wants a bomb.`,
    ch:[C('Only watch',0,'History as on Earth',{K:4,flag:'bomb'},'Two cities are destroyed. The world now owns a weapon that can end it.',1),
        C('Hide the equation',2,'Reactors, no bombs',{K:1},'The physicists stay quiet. Reactors come later. Bombs never do.'),
        C('Give it to everyone',1,'Peace through fear',{K:4,stab:-5,flag:['bomb','manybombs']},'Every power gets the bomb at once. Fear keeps an uneasy peace.')]},
   {id:'thirteen',k:80,title:'Thirteen days',echo:'Cuban Missile Crisis, 1962',when:c=>c.flags.bomb,
    text:c=>`Missiles are found near a rival's coast. Warships face off. A submarine under depth charges carries a nuclear torpedo, and three officers must agree to fire it.`,
    ch:[C('Only watch',0,'On Earth one officer refused',null,null),
        C("Steady the officer's hand",2,'Guarantee peace',{stab:8},'He refuses, as on Earth. The crisis ends with a phone call.')]},
   {id:'space',k:84,title:'Leaving the cradle',echo:'Sputnik and the Moon landings, 1957–1969',
    text:c=>`Rockets built for war now carry machines, then people, above the sky.`,
    ch:[C('Only watch',0,'History as on Earth',{K:3,res:10},'Satellites watch the suns. Scientists start to model where they will go.'),
        C('Show them the coming orbits',3,'Huge resilience',{K:3,res:30,flag:'forecast'},'Their computers run the three bodies forward. They know when danger is coming.')]},
   {id:'web',k:88,title:'The thinking web',echo:'The internet, 1990s',
    text:c=>`Computers everywhere are linked into one network. Anyone can publish anything.`,
    ch:[C('Only watch',0,'History as on Earth',{K:3,stab:-5},'Knowledge flows freely. So do lies.'),
        C('Teach them to check sources',1,'Calmer information age',{K:3,stab:3},'A habit of verification spreads with the network.')]},
   {id:'warming',k:92,title:'The warming',echo:'Climate change, today',when:c=>c.flags.carbon,
    text:c=>`Two centuries of burning coal and oil have thickened the air. Their world warms on top of whatever the suns do.`,
    ch:[C('Only watch',0,'Where Earth is now',{res:-15,stab:-8},'Agreements are signed, then broken. The world warms.',1),
        C('Inspire a real accord',3,'They keep their promises',{stab:5},'The nations actually keep their word. The air begins to clear.')]},
   {id:'arks',k:96,title:'The ark ships',echo:"Beyond Earth's history so far",
    text:c=>`Engineers propose ships that could carry a whole people to another star, away from the two suns. It would take everything they have.`,
    ch:[C('Only watch',0,'They decide for themselves',null,null),
        C('Unite them behind it',2,'Build the arks quickly',{stab:10,rate:1.2,flag:'arks'},'Every nation joins. The shipyards glow in orbit.')]},
  ];
  // Outcomes that depend on the civilization's state
  function special(ev,c){
    if(ev.id==='thirteen'){
      const risk=c.stab<35||(c.flags.manybombs&&c.stab<45);
      if(risk){fx(c,{pop:.35,K:-20,stab:-30,flag:'nuked'});return ['This time the second officer agrees. The torpedo fires, and the exchange that follows burns most of the cities.',1]}
      fx(c,{stab:5});return ['One officer refuses to fire. The crisis ends with a phone call, as it did on Earth.',0];
    }
    if(ev.id==='arks'){
      if(c.stab>=45){fx(c,{flag:'arks'});return ['After long debate they vote to build. The shipyards rise in orbit.',0]}
      fx(c,{flag:'arks',rate:.6});return ['Factions fight over the cost. Construction crawls.',1];
    }
  }
  const SKY={
   hot:{title:'The sky turns to fire',echo:'No Earth parallel: a sun swings close',text:c=>`One of the suns has swung near. Rivers shrink, crops burn, and the old prayers do nothing.`},
   cold:{title:'The long winter',echo:'Little Ice Age, magnified',text:c=>`Both suns have drifted far away. Snow falls in summer and the harbors freeze.`},
  };
  const skyCh=[C('Only watch',0,'They endure what they can',null,'They endure what they can.'),
    C('Lead them underground',2,'Large resilience boost',{res:20},'They dig cellars, then tunnels, then whole towns beneath the ground.'),
    C('Teach them to store grain',1,'Some resilience',{res:10,stab:3},'Granaries rise in every town. Fewer starve.')];

  /* ---------------- Civilization model ---------------- */
  function makeCiv(n) {
    return { n, name: civName(), K: 0, pop: 4, peak: 4, stab: 55, res: 10, rate: 1, year: 0, flags: {}, done: [], acts: [], log: [], lastCol: -99, infT: 0, relic: null };
  }
  // Climate stress from sunlight: 0 inside the comfortable band, up to 2 at the extremes.
  const severity = f => clamp(f < 0.55 ? (0.55 - f) / 0.4 : f > 1.9 ? (f - 1.9) / 2.2 : 0, 0, 2);
  const popCap = K => 4 + 0.8 * K * K; // millions

  // Advance the civilization dt sim units. env = { flux, severity, t }.
  // Returns 'silent' | 'departed' | 'collapse' | null. ('collapse' = a civil war happened this tick; not an ending.)
  function tickCiv(c, env, dt) {
    const s = env.severity;
    const clim = Math.max(0, 1 - 1.1 * s), stabF = 0.45 + c.stab / 100;
    c.K = clamp(c.K + 0.15 * clim * stabF * c.rate * dt, 0, c.flags.arks ? 100 : 99.5);
    if (s > 1) c.K = Math.max(0, c.K - 0.02 * (s - 1) * (1 - c.res / 120) * dt);
    if (s < 0.2) c.pop += 0.04 * c.pop * (1 - c.pop / popCap(c.K)) * dt;
    c.pop *= Math.exp(-0.06 * s ** 1.5 * (1 - c.res / 130) * dt);
    c.peak = Math.max(c.peak, c.pop);
    c.stab = clamp(c.stab + ((55 - c.stab) * 0.01 - s * 1.5) * dt, 0, 100);
    c.res = Math.max(c.res, 10 + c.K * 0.3);
    c.year += slope(c.K) * 0.17 * dt;
    if (c.pop < 0.05) return 'silent';
    if (c.K >= 100 && c.flags.arks) return 'departed';
    if (c.stab < 8 && env.t - c.lastCol > 40) { c.lastCol = env.t; fx(c, { K: -3, stab: 22, pop: .9 }); return 'collapse'; }
    return null;
  }

  function nextEvent(c) {
    for (const ev of EVENTS) {
      if (c.done.includes(ev.id) || c.K < ev.k) continue;
      if (ev.when && !ev.when(c)) { c.done.push(ev.id); continue; }
      return ev;
    }
    return null;
  }
  // Choice list with costs adjusted for this civ.
  function choicesFor(c, ev) {
    const list = ev.sky ? skyCh : ev.ch;
    return list.map(ch => ({ ...ch, cost: ev.id === 'ships' && ch.label.startsWith('Carry') && c.flags.germs ? 1 : ch.cost }));
  }
  const skyEvent = k => ({ ...SKY[k], id: 'sky_' + k, sky: true });
  const findEvent = id => id.startsWith('sky_') ? skyEvent(id.slice(4)) : EVENTS.find(e => e.id === id);

  // Resolve a choice. Returns { text, bad, cost, title } or null if unaffordable.
  function choose(c, ev, i, influence) {
    const ch = choicesFor(c, ev)[i];
    if (!ch || ch.cost > influence) return null;
    let text = ch.out, bad = ch.bad;
    fx(c, ch.eff);
    if (!ch.out) [text, bad] = special(ev, c);
    c.done.push(ev.id);
    if (ch.cost > 0) c.acts.push(`${ch.label} (${ev.title.toLowerCase()})`);
    return { text, bad: !!bad, cost: ch.cost, title: ev.title, label: ch.label };
  }

  W2S.history = { EVENTS, SKY, earthYear, fmtY, eraOf, fx, makeCiv, tickCiv, severity, nextEvent, choicesFor, skyEvent, findEvent, choose, esc };
})(window.W2S = window.W2S || {});
