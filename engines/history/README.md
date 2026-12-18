# Two suns: history, relics and minds (design + module notes)

Checkpoint of 2026-12-18. Status: the history engine, ~100 events and the relic system run headless
(`node test/sim.mjs`). The NPC mind system, historical figures, item catalog and the game adapter are
designed below but not yet written.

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

## 3. Item and tech catalog (to write)

Same `item` shape for every era's technology, so anything the player sees can be picked up and used:
`{ id, name, era, material, massKg, size, durability, verbs, requires (flags), produces (flags),
states }`. Examples per era: hand axe, fire drill, sickle, plough, clay tablet, bronze sword, chariot,
coin, scroll, astrolabe, printing press, musket, steam engine, telegraph, radio, rifle, reactor fuel rod,
computer, satellite. Verbs map to game interactions; `produces` lets using an item nudge history
(e.g. showing a plough to farmers raises food and can set a flag).

## 4. Historical figures (to write)

Major events get a **figure** with a profile drawn from the real personality pattern behind it, under
an original name: the conqueror who will not stop (Alexander-like), the general who crosses the river
(Caesar-like), the lawgiver, the reforming emperor, the zealot, the revolutionary who crowns himself,
the demagogue, the cautious scientist. Profile: traits (ambition, cruelty, piety, caution, curiosity,
pride on 0..1), an **agenda** (ordered goals that become their default choices in events) and pressure
points (what can turn them: an omen, a lost battle, a relic, a mentor). If the witness does nothing, the
figure follows the agenda and history rhymes with ours; interventions or a relic can push them off it.
Figures are tied to events through `figure: 'conqueror'` and their traits scale outcome weights.

## 5. NPC minds (to write)

Ordinary people stay emergent and unscripted. Each NPC: needs (hunger, safety, warmth, belonging,
meaning), mood (valence, arousal), personality (big-five-like, 0..1), beliefs (weights on concepts like
the suns are gods, the ruler is just, the world will end, learning is good; set by era, faith, events
they lived through), and memories (event id, emotion, salience, decaying over time).
Thoughts are generated, not scripted: each tick an NPC picks the most salient thing (a need, a recent
memory, a belief under strain, something in view such as an item or the sky) and fills a grammar
whose vocabulary depends on era and personality, so the same worry sounds different in the Wandering
and the Atomic Age. Optional LLM hook: `mind.describe()` returns a compact prompt (needs, mood, beliefs,
top memories, era) for an external model to voice, with the grammar as the offline fallback.
Interface sketch: `createMinds({ seed })`, `minds.spawn(n, civState)`, `minds.tick(dt, civState, events)`,
`minds.thoughtsNear(position)`, `minds.react(npcId, stimulus)`.

## 6. Game adapter (to write)

The game (`two-suns/repo/`, plain scripts on `W2S`) expects from `src/history.js`: `makeCiv(n)`,
`tickCiv(civ, env, dt)` -> null|'silent'|'departed'|'collapse', `nextEvent`, `choicesFor`, `choose(civ, ev,
i, influence)` -> {text, bad, cost, title, label}, and helpers. Env there is `{flux, severity, t, atm,
tempC}`. Plan: a `history-adapter.js` that maps flux/tempC -> insolation/tempAnomaly, atm -> atmosphereLoss,
wraps this engine in that contract, and a build step that turns these modules into one plain script.

## Tuning notes from the first runs

Calm runs reach the Space Age in about 14,000 to 19,000 years and often end in exodus; one ended in
atomic war. Constant heavy stress keeps a civ in the Wandering (likely too harsh), and one calm seed
stalled in Iron and Empire. Both need a look.
