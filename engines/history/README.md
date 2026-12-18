# Two suns: history, relics and minds (design + module notes)

Status 2026-12-18: engine, generic events, real-history track (ancient China to 1919), historical figures,
relics, items, NPC minds and the game adapter are written and tested headless. Plain ES modules, no dependencies.

## 1. History engine (`src/history/`, written)

Plain ES modules, no dependencies, deterministic per seed, fully serialisable.

```js
import { createHistory, createArchive, relicsFor } from './history/index.js';
const civ = createHistory({ seed, startYear });      // optional: names, influence, unlimitedInfluence
civ.introduceRelic('rifle');                         // the item carried over from the last civ
const r = civ.tick(dtYears, env);                    // -> { events, resolved, eraChanged, ended }
civ.getPending();                                    // events waiting on the witness, with choices + costs
civ.intervene(uid, choiceId);                        // spend influence, change the outcome
civ.getState(); civ.getTimeline();
civ.on('event' | 'resolved' | 'era' | 'collapse' | 'end', cb);
archive.add(civ.end('collision'));                   // or civ.archiveRecord() after an automatic end
createHistory.fromJSON(civ.toJSON());
```

`env` (all optional): `insolation` (1 = baseline), `tempAnomaly` (deg C), `proximityStress`, `tidalStress`,
`atmosphereLoss` (0..1), `collision`. These become pressures heat, cold, tidal, sky, omen, which hurt
food, health and stability each "beat" (1% of an era's typical length), make stress events likelier,
and slow progress. Flags such as irrigation, granaries, deep-shelters, sealed-domes and sunshade soften them.

Model: 11 eras from the Wandering to the Space Age; 7 stats (food, health, stability, knowledge,
cohesion, faith, ecology); logistic population; era progress driven by stats; gate events (farming,
writing, printing) that must happen before an era can end; forced collapse (dark age, era regress) when
stability and food or cohesion crash; endings: extinction, self-destruction (atomic war), exodus
(ark launched), plus collision / atmosphere stripped from the physics side.

Events: real-history-inspired, original names. Each has era range, prerequisites (flags, stats,
pressures), weights, choices with influence costs, weighted outcomes that depend on stats and flags,
follow-up events (cascades), timed modifiers (atomic winter, greenhouse) and flags read by later events.
The witness earns influence when watching and spends it to intervene. Text uses generated names
({people}, {city}, {leader}, {rival}, {sunA}, {sunB}).

## 2. Carried relics (`relics.js`, written)

Ids match the game: chart, blade, scroll, book, vaccine, rifle, engine, computer, forecast.
Each relic has an origin era; the **gap** to the receiving era decides how it lands:
studied and understood (unlocks flags, speeds progress while the civ is behind it), revered (a cult that
may later learn from it), wielded (weapons: an early conqueror, a premature empire), buried, or worn out
(vaccines and the laptop fail after a while). Relics also re-weight event types (a rifle makes wars
likelier, vaccines make plagues milder, the forecast makes the doom known early). `relicsFor(peakEra)`
lists what a fallen civ can pass on.

Each relic carries an `item` block for the 3D interaction system: material, massKg, size (m), durability,
verbs (wield, read, copy, fire, dismantle, charge in sunlight...) and state such as ammo, charges, battery.

## 3. Real-history track (`events/earth-china.js`, `events/earth-world.js`, written)

Default track (`createHistory({ track: 'earth' })`; `'myth'` gives generic events only). 76 events from Yu and the
flood (c. 2100 BCE) to the Treaty of Versailles (1919), 41 Chinese and 35 from the wider world, ending before the
rise of Hitler. Each event has a real date, a `source` note (primary record and/or standard modern study), and a
default choice "Let it happen as recorded" that reproduces what happened. Other choices are interventions.
Each era maps onto a calendar span (`ERAS[i].dates`), so era progress gives a historical year
(`getState().historicalYear`). A chronology cursor fires track events strictly in date order once that year is
reached, waiting while one is still open; chained events (e.g. the First Emperor's death -> Chen Sheng's revolt
-> Liu Bang) only happen if the earlier choice went the recorded way, so interventions create alternate
histories. Tests: all 76 fire in order with no interventions; intervening prunes the chains (`test/earth.mjs`).
Generic events that duplicate real ones are hidden on this track (`notTrack: ['earth']`).

## 4. Historical figures (`figures.js`, written)

44 profiles (Yu, Duke of Zhou, Confucius, Laozi, Sun Tzu, Shang Yang, Qin Shi Huang, Liu Bang, Emperor Wu, Cai
Lun, Cao Cao, Sui Yangdi, Taizong, Wu Zetian, An Lushan, Bi Sheng, Genghis, Kublai, Zheng He, Yongle, Kangxi,
Qianlong, Lin Zexu, Hong Xiuquan, Cixi, Sun Yat-sen, Hammurabi, Ashoka, Alexander, Caesar, Constantine,
Gutenberg, Columbus, Luther, Galileo, Watt, Napoleon, Darwin, Lincoln, Meiji, Bismarck, Princip, Lenin, Wilson).
Each has traits (ambition, ruthlessness, piety, caution, curiosity, pride, charisma, 0..1), an agenda (what they
did) and levers (what could have turned them). An event with `figure` defaults to the agenda; when the witness
meddles, outcome weights use the figure's traits (`trait: { pride: 1.5 }`), so a proud Caesar usually crosses
the Rubicon anyway.

## 5. Items (`items.js`, written)

53 items from hand axe to biplane, each with material, mass, size, durability, flammability, verbs from a shared
vocabulary (wield, fire, read, plant, wind, look-through...), state (ammo, charge, fuel), what it needs and
teaches, small `onUse` effects and a source. `perceive(item, era)` says how people see it (familiar, advanced,
wondrous, divine). `civ.useItem(itemId, verb)` applies it: familiar or advanced items can teach their flags;
wondrous or divine ones mostly raise faith.

## 6. NPC minds (`minds.js`, written)

Ordinary people are emergent. Each has a role from their era, big-five-like personality, six needs that follow
the civilization's stats and the suns, mood, six beliefs (suns are divine, ruler is just, the end is near,
learning is good, strangers are dangerous, fate is fixed) and decaying memories of events they lived through.
`think(id)` picks a topic by salience (a need, a memory, a belief, the sky, idle musing) and fills a grammar whose
words change by era ("millet" and "the emperor", or "canned beans" and "the government"). `react(id, {kind:
'item', itemId})` gives reactions to anachronistic objects. `describe(id)` returns a compact prompt for an
optional language model, and `thinkVoiced(id)` uses `opts.voice(prompt)` with the grammar as fallback.
See `node test/minds.mjs`.

## 7. Game adapter and plain-script build (written)

`adapter.js` implements the game's `W2S.history` contract on top of this engine (makeCiv, tickCiv, nextEvent,
choicesFor, choose, findEvent, skyEvent, fx, severity, earthYear, fmtY, eraOf, esc), keeping the civ a plain
object with K, pop (millions), stab, res, year, flags, done, acts, log. The engine state is mirrored in
`civ.hist`, so a civ restored from JSON revives. Only key events (real-history, big, relics) open a panel; the
rest play out as recorded into the chronicle (`setModal('all')` to change). `skyEvent('hot'|'cold')` fires the
matching stress event. Relics: set `civ.relic` (the game's relics.apply does) and the engine introduces it.

`node tools/build-plain.mjs` writes `dist/history-plain.js` (no modules), which sets `W2S.historyEngine` and
`W2S.history`. To use it, load it in place of `src/history.js`. `node test/adapter.mjs` drives it like main.js.

## Tests

`node test/sim.mjs` (generic runs, determinism, save/restore), `node test/earth.mjs` (real-history order),
`node test/minds.mjs` (NPC thoughts), `node test/adapter.mjs` (game contract, after building).
