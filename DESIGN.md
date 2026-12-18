# Witness of Two Suns — design document

This is the shared reference for every person and AI model working on the game. Read it before changing code.
If you change a contract described here, update this file in the same commit.

## The game in one paragraph

A planet orbits inside a system of two suns. Gravity is simulated body by body, so the orbit is chaotic and never
repeats. A civilization lives on the planet and walks the road Earth's history took, from the first fields to
spaceflight. The player is a **witness**: they watch, and at turning points they may spend influence to
**intervene**, changing even the largest events (plagues, world wars, the bomb). When a sun comes close enough to
strip the atmosphere, crack the crust with tides, or swallow the planet, the civilization is destroyed and
recorded in the **archive**. The witness may carry **one relic** (a blade, a book, a rifle, a computer) into the
next world, and a new civilization begins.

## Core principles (from the project owner)

1. **As realistic as possible.** Prefer real physics and real history over invented mechanics. Where we
   simplify, say so in code comments and in this file (see "Known simplifications").
2. **Every item is interactive.** Anything the player can see — each sun, the planet, its atmosphere, the
   civilization, each stat, each relic, each archive record, each chronicle entry — can be clicked to
   **inspect** (live facts) and offers **actions**. See "Object and interaction system".
3. **3D.** The system is shown in real 3D with procedural visuals (shaders, noise, particles), not hand-made art.
   History and civilization UI stay as 2D HTML overlays.
4. **Original.** Do not use names, terms, characters or plot from the novel *The Three-Body Problem* or its game.
5. **One relic per death.** Carrying an item across civilizations is the game's time-travel element.

## Status

| Area | State |
|---|---|
| 3-body physics (3D, adaptive leapfrog) | Done in `src/physics.js` |
| Atmosphere mass, stripping, outgassing, surface temperature, prediction | Done in `src/physics.js` |
| History: 23 Earth-echo events, branching flags, sky-crisis events, eras, Earth-year mapping | Done in `src/history.js` (v1) |
| Relics (9 items, effects + flags) | Done in `src/relics.js` |
| Game loop, dialogs, archive, save/restore | Done in `src/main.js` |
| Renderer | **3D** in `src/render3d.js` (Three.js r160 global, shaders for suns, planet, atmosphere; trails, danger shells, forecast line, stripping particles; System / Planet / Low-orbit cameras). `src/render.js` is the 2D fallback when WebGL or the CDN is unavailable, and still draws the small sky strip. |
| Object/interaction system | Built in `src/objects.js` + inspector in `main.js`: suns, planet, atmosphere, civilization, stats, relics, archive records, chronicle entries, and the history engine's **item catalog** ("Objects of their age": physical properties, how this people perceives it, verbs that call `useItem`). Historical figures: profile with trait bars inside event dialogs, and "People of note you have met" chips open their inspector. Next: event choices as objects |
| History engine | **Live**: `engines/history/` (ES modules; `node engines/history/tools/build-plain.mjs` writes `dist/history-plain.js`, which index.html loads as W2S.history). Real-history events, 44 historical figures, 53 interactive items, NPC minds. `src/history.js` is the older v1 engine, kept as a reference/fallback |

The playable v1 (2D) is in `dist/index.html`.

## Architecture

Plain browser scripts, no bundler. Each file is an IIFE that attaches one namespace to `window.W2S`.
`index.html` loads them in order for development; `node build.mjs` inlines CSS and scripts into a single
self-contained `dist/index.html` (that is what gets shipped).

```
index.html          page shell (header, stage, side panel, archive, modal)
src/style.css       all styles
src/physics.js      W2S.physics  — gravity, atmosphere, temperature, prediction. No DOM.
src/history.js      W2S.history  — civilization model, eras, events, choices. No DOM, no physics.
src/relics.js       W2S.relics   — carried items.
src/render.js       W2S.render   — drawing only (v1: 2D canvas; v2: Three.js scene).
src/main.js         W2S.start    — state, loop, dialogs, panels, save/restore. The only module that knows all others.
build.mjs           builds dist/index.html
```

Added in v2:

```
src/objects.js      W2S.objects  — registry of interactive objects (inspect + actions)
src/render3d.js     W2S.render3d — Three.js scene, shaders, camera modes, picking
```

Rules:
- Modules talk only through the contracts below. `physics` and `history` never touch the DOM.
- Game state `G` is plain JSON (saved to localStorage and hot-reload snapshots). Never store functions,
  class instances or Three.js objects in `G`.
- Text that came from data goes into HTML escaped (`W2S.history.esc`) or via `textContent`.

## Contracts

### Physics (`W2S.physics`)

Units: G = 1, gold sun mass = 1, distance 1 ≈ the planet's starting orbit, time unit = 1/2π of that orbit.
Coordinates are 3D (`x, y, z`); the suns' orbit lies in the x–y plane, the planet's orbit is tilted.

| Function | Meaning |
|---|---|
| `makeSystem()` | New random system that survives at least 120 time units. Families: **wide pair** (planet orbits the gold sun) and **close pair** (planet orbits both). |
| `advance(S, T)` | Integrate T units (adaptive kick-drift-kick leapfrog, softened). Returns a death cause `'collide0'`, `'strip1'`, `'shear0'`, `'void'` or `null`. |
| `atmosphereTick(S, dt)` | Updates `S.atm` (0..1 of original mass) and `S.loss` (rate). Call once per game step. |
| `flux(S)` | Sunlight on the planet, 1 = starting value. |
| `tempC(S)` | Surface temperature, °C (equilibrium temperature + greenhouse from atmosphere). |
| `predict(S, T, samples)` | Runs a copy forward: `{path, close:[{d,t},{d,t}], end, at}`. Used for forecasts and the predicted-orbit line. |
| `bary(S)`, `dist(a,b)` | Helpers. |

Death causes: **collide** (planet enters a sun), **strip** (atmosphere below 25%), **shear** (both suns' tides
above the crust-breaking threshold at once), **void** (ejected > 30 units). `main.js` adds **night** (sunlight
< 5% for 30 units), **boiled** (sunlight > 7× for 6 units).

### History (`W2S.history`) — the adapter any history engine must implement

| Function | Meaning |
|---|---|
| `makeCiv(n)` | New civilization (plain JSON): `{n, name, K, pop, peak, stab, res, rate, year, flags, done, acts, log, relic}`. `K` = knowledge 0..100. `pop` in millions. |
| `tickCiv(civ, env, dt)` | Advance. `env = {flux, severity, t, atm?, tempC?}`. Returns `null`, `'collapse'` (civil war, not an ending), `'silent'` (extinct) or `'departed'` (left on ark ships). |
| `nextEvent(civ)` | Next event whose knowledge threshold is reached, or `null`. |
| `choicesFor(civ, ev)` | Choices with costs adjusted for this civ. Choice 0 is always "Only watch" = what happened on Earth. |
| `choose(civ, ev, i, influence)` | Applies a choice. Returns `{text, bad, cost, title, label}` or `null` if unaffordable. |
| `severity(flux)`, `skyEvent(k)`, `findEvent(id)`, `fx(civ, eff)`, `eraOf(K)`, `earthYear(K)`, `fmtY(y)`, `esc(s)` | Helpers. |

Effects use one shape everywhere (events, relics, nudges): `{K, pop (multiplier), stab, res, rate (multiplier), flag}`.

Knowledge maps to the Earth year at which humanity reached the same stage (`YM` table in `history.js`), so the
UI can say "Earth reached this point in 1492 CE; they are 300 years ahead".

### Relics (`W2S.relics`)

`RELICS = [{id, name, minK, text, found, eff}]`. Ids: `chart, blade, scroll, book, vaccine, rifle, engine,
computer, forecast`. When a civilization dies the player picks one relic with `minK <= civ.K` (or nothing).
`apply(civ, id)` runs the effect, sets `civ.relic` and `civ.flags['relic_' + id]` so any event can branch on it.
Planned: effects depend on how far the relic is ahead of the era that finds it (worshipped, reverse-engineered,
wielded, lost) — owned by the history engine.

## Object and interaction system (v2)

Every visible thing is an **object** registered in `W2S.objects`:

```js
W2S.objects.register({
  id: 'sun:0',                     // stable id, also used in URLs/hash and saves
  kind: 'sun',                     // sun | planet | atmosphere | civ | stat | relic | record | entry | event
  name: G => 'Gold sun',
  info: G => [['Mass', '1.00'], ['Distance to planet', '0.94'], ['Surface', '5,800 K']],   // live facts
  actions: G => [{ id: 'focus', label: 'Focus camera', run: G => ... }, ...],
});
```

- Clicking a 3D mesh (raycast), its floating label, or any HTML item with `data-obj="<id>"` opens the
  **inspector** panel with `info` (refreshed live) and `actions` as buttons.
- Actions that cost influence say so and are disabled when unaffordable.

Planned objects and actions:

| Object | Live info | Actions |
|---|---|---|
| Each sun | mass, radius, luminosity, surface temperature, distance and relative speed to planet, danger-line ratio | Focus camera · Toggle danger shell · Forecast next close pass (uses `predict`) |
| Planet | distances, speed, orbital tilt, bound/unbound to each sun, sunlight, °C, tidal stress | Focus/follow · View from the surface · Show predicted orbit |
| Atmosphere | pressure (bar), mass %, loss rate, sky colour | View the sky · Explain stripping |
| Civilization | era, year, population, stats, flags | Inspire · Calm · Shelter (influence) · Open chronicle |
| Each stat row | value, what drives it | Explain |
| Relic (current, archived) | origin civ, era gap, effect | Read its story |
| Archive record | full record, relic carried, interventions | Compare with current civilization |
| Chronicle entry | year, event, Earth echo, choice made | Show the Earth parallel |

## 3D renderer (v2)

Three.js r160 UMD (`https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js`), procedural only:

- **Suns**: sphere with animated granulation + limb-darkening shader; additive glow sprites; colour from
  temperature (gold ≈ 5,800 K, ember ≈ 3,800 K).
- **Planet**: sphere shader with fbm continents, sea level and ice caps driven by `tempC` and `atm`
  (oceans boil off, ice spreads), cloud layer scaled by `atm`, **lit by both suns** (two light uniforms with
  colour and inverse-square intensity), and **city lights** on the night side that grow with knowledge.
  Planet display size is exaggerated (~30× real) so it is visible.
- **Atmosphere**: shell with rim scattering (blue day side, orange terminator per sun), opacity ∝ `atm`;
  stripping shows as a particle tail blown away from the sun doing the damage.
- **Space**: star points on a sphere; orbit trails as line ring buffers; faint danger shells at each sun's
  strip radius; dashed predicted orbit from `predict`.
- **Camera modes**: System (barycentre), Planet (follow), Low orbit, **Ground** (standing at a fixed site on the
  spinning planet; scattering sky dome; drag to look around; stars fade by day). Mouse/touch drag to orbit, wheel/pinch to zoom, click to inspect.
- Sim → Three axes: `x → x`, `y → -z`, `z → y` (orbital plane horizontal).

## Known simplifications

- Suns are point masses; planet mass is tiny (3e-6) but still integrated (full 3-body, not restricted).
- Atmosphere loss is an empirical rate `0.5·(strip/d)^6` plus thermal escape, not a hydrodynamic model.
- Temperature is a one-layer greenhouse estimate (Earth-like baseline 15 °C).
- The system is compact: suns are ~0.1 orbit radii across, so from the ground they look ~10× wider than our Sun. Kept for physical consistency with the collision radius.
- Spin: each world gets an axial tilt (0–40°, fixed in space, so seasons follow the sun's sub-solar latitude) and a day length (9–40 h). Displayed spin is slowed so day and night can be watched.
- Eclipses: disc-overlap geometry from the planet; the hidden fraction of a sun's light is removed from sunlight, temperature and lighting. Only total eclipses are written to the chronicle.
- Ground sky: single-scattering approximation (Rayleigh 1+μ² phase, Mie halo, horizon reddening by air path), scaled by atmosphere mass.
- History speed: knowledge grows with stability and climate; the year counter advances along Earth's
  timeline slope, so civilizations can run ahead of or behind Earth.

## Roadmap

1. 3D renderer + object/interaction system (keep the 2D renderer as a fallback when WebGL is unavailable).
2. Merge the richer history engine behind the adapter; relic effects by era gap.
3. More physics: tidal locking, seasons feeding the climate model, sun evolution over long times. (Spin, tilt, seasons display and eclipses are done.)
4. Sound (procedural), accessibility pass, mobile controls.

## Working on this repo

- `node build.mjs` then open `dist/index.html` (or open `index.html` directly for development).
- Keep modules small and contracts stable; add new events as data in `history.js`.
- One feature per commit, with this file updated when behaviour or contracts change.
