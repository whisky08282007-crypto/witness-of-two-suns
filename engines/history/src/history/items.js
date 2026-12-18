// Catalog of interactive items and technologies, era by era, for the 3D interaction system.
//
// Shape:
//   id, name, era (index into ERAS), date (first known use, real track), region
//   material      main material (drives sound, breakage, burning, rendering)
//   massKg, size  [length, width, height] in metres
//   durability    0..1 (0 = crumbles, 1 = nearly indestructible)
//   flammable     true if it burns
//   verbs         what the player or an NPC can do with it
//   needs         flags the civilization must have to make it (an item is "anachronistic" if missing)
//   teaches       flags it can set when people study or copy it
//   onUse         { verb: effects } small history nudges when the witness uses or shows it to people
//   state         initial mutable state (fuel, charge, ammo, sharpness...)
//   source        where the real object is documented
//
// Verbs are a shared vocabulary: pick-up, carry, drop, throw, give, wield, strike, cut, aim, fire, reload,
// read, write, copy, open, close, light, extinguish, ignite, fuel, run, wind, measure, look-through,
// plant, harvest, cook, eat, drink, wear, play, ring, pray-to, study, dismantle, repair, trade, bury, burn.

const I = (id, name, era, date, region, material, massKg, size, durability, verbs, extra = {}) =>
  ({ id, name, era, date, region, material, massKg, size, durability, verbs, flammable: ['wood', 'paper', 'cloth', 'bamboo', 'silk', 'leather', 'papyrus', 'vellum'].includes(material), ...extra });

export const ITEMS = Object.fromEntries([
  // ---- The Wandering ----
  I('hand-axe', 'Hand axe', 0, -1700000, 'Africa', 'flint', 1.2, [0.18, 0.1, 0.05], 0.9, ['pick-up', 'strike', 'cut', 'throw', 'study'],
    { teaches: ['tools'], source: 'Acheulean bifaces, e.g. Olduvai Gorge.' }),
  I('fire-drill', 'Fire drill', 0, -50000, 'worldwide', 'wood', 0.4, [0.6, 0.02, 0.02], 0.4, ['pick-up', 'light', 'study'],
    { teaches: ['fire'], onUse: { light: { health: 2, knowledge: 1 } } }),
  I('spear-thrower', 'Spear-thrower', 0, -20000, 'Europe', 'antler', 0.3, [0.5, 0.04, 0.03], 0.7, ['wield', 'throw', 'aim'], { onUse: { throw: { food: 2 } } }),
  I('bone-flute', 'Bone flute', 0, -40000, 'Europe', 'bone', 0.05, [0.22, 0.02, 0.02], 0.5, ['pick-up', 'play'], { onUse: { play: { cohesion: 1, faith: 1 } }, source: 'Hohle Fels flute.' }),
  I('ochre', 'Red ochre', 0, -100000, 'Africa', 'mineral', 0.2, [0.05, 0.04, 0.03], 0.6, ['pick-up', 'write', 'wear'], { teaches: ['art'] }),
  // ---- First Fields ----
  I('sickle', 'Flint sickle', 1, -9000, 'Levant', 'flint/wood', 0.5, [0.35, 0.05, 0.03], 0.6, ['wield', 'harvest', 'cut'], { teaches: ['agriculture'], onUse: { harvest: { food: 3 } } }),
  I('quern', 'Grinding stone', 1, -9000, 'Levant', 'basalt', 12, [0.5, 0.3, 0.1], 0.95, ['grind', 'carry'], { onUse: { grind: { food: 2 } } }),
  I('clay-pot', 'Clay pot', 1, -16000, 'China', 'clay', 2, [0.3, 0.3, 0.35], 0.3, ['pick-up', 'carry', 'cook', 'drink', 'throw'], { teaches: ['storage'], source: 'Xianrendong pottery, Jiangxi.' }),
  I('ard-plough', 'Ard plough', 1, -4000, 'Mesopotamia', 'wood', 15, [2, 0.3, 0.6], 0.6, ['pull', 'plant', 'study'], { needs: ['herding'], teaches: ['plough'], onUse: { plant: { food: 4 } } }),
  I('rice-seed', 'Rice seed', 1, -7000, 'China', 'grain', 1, [0.2, 0.2, 0.1], 0.2, ['plant', 'eat', 'trade'], { teaches: ['agriculture'], source: 'Shangshan and Hemudu sites.' }),
  // ---- River Cities ----
  I('clay-tablet', 'Clay tablet', 2, -3200, 'Mesopotamia', 'clay', 0.3, [0.1, 0.07, 0.02], 0.5, ['read', 'write', 'copy', 'bake'], { teaches: ['writing'] }),
  I('oracle-bone', 'Oracle bone', 2, -1250, 'China', 'bone', 0.4, [0.3, 0.15, 0.01], 0.6, ['read', 'heat', 'pray-to', 'study'], { teaches: ['writing'], onUse: { 'pray-to': { faith: 2 } }, source: 'Yinxu, Anyang.' }),
  I('bronze-ding', 'Bronze ding cauldron', 2, -1300, 'China', 'bronze', 875, [1.3, 0.8, 1.3], 0.98, ['cook', 'pray-to', 'study'], { needs: ['bronze'], source: 'Houmuwu ding, 875 kg, National Museum of China.' }),
  I('bronze-sword', 'Bronze sword', 2, -1600, 'Near East', 'bronze', 0.9, [0.7, 0.05, 0.01], 0.8, ['wield', 'strike', 'cut'], { needs: ['bronze'], state: { sharpness: 1 } }),
  I('chariot', 'War chariot', 2, -2000, 'Steppe', 'wood/bronze', 30, [2.5, 1.6, 1.2], 0.6, ['ride', 'drive', 'study'], { needs: ['herding', 'bronze'] }),
  I('papyrus-scroll', 'Papyrus scroll', 2, -2500, 'Egypt', 'papyrus', 0.2, [0.3, 0.05, 0.05], 0.25, ['read', 'write', 'copy', 'burn'], { teaches: ['writing'] }),
  // ---- Iron and Empire ----
  I('bamboo-slips', 'Bamboo slips', 3, -500, 'China', 'bamboo', 1.5, [0.25, 0.3, 0.05], 0.4, ['read', 'write', 'copy', 'burn'], { teaches: ['writing'], source: 'Guodian and Shuihudi slips.' }),
  I('crossbow', 'Bronze-trigger crossbow', 3, -400, 'China', 'wood/bronze', 3.5, [0.7, 0.6, 0.15], 0.7, ['wield', 'aim', 'fire', 'reload', 'study'], { needs: ['bronze'], state: { bolts: 10 }, source: 'Qin crossbow triggers, Terracotta Army pits.' }),
  I('iron-plough', 'Iron ploughshare', 3, -300, 'China', 'iron', 6, [0.3, 0.25, 0.1], 0.85, ['plant', 'study'], { needs: ['iron'], onUse: { plant: { food: 5 } } }),
  I('ban-liang', 'Ban liang coin', 3, -221, 'China', 'bronze', 0.008, [0.03, 0.03, 0.002], 0.95, ['trade', 'give', 'study'], { teaches: ['money'], source: 'Qin standard currency.' }),
  I('denarius', 'Silver denarius', 3, -211, 'Rome', 'silver', 0.004, [0.019, 0.019, 0.002], 0.95, ['trade', 'give'], { teaches: ['money'] }),
  I('abacus', 'Counting rods / abacus', 3, -200, 'China', 'wood', 0.8, [0.3, 0.15, 0.03], 0.6, ['measure', 'study'], { teaches: ['mathematics'] }),
  I('south-pointer', 'South-pointing spoon', 3, 80, 'China', 'lodestone/bronze', 1, [0.2, 0.2, 0.05], 0.8, ['look-through', 'study', 'measure'], { teaches: ['navigation'], source: 'Lunheng (Wang Chong, c. 80 CE).' }),
  I('seismoscope', 'Zhang Heng\'s seismoscope', 3, 132, 'China', 'bronze', 200, [1.9, 1.9, 1.5], 0.9, ['measure', 'study'], { teaches: ['astronomy'], source: 'Hou Hanshu, Biography of Zhang Heng.' }),
  I('paper-sheet', 'Paper', 3, 105, 'China', 'paper', 0.01, [0.3, 0.25, 0.0002], 0.15, ['read', 'write', 'copy', 'burn', 'fold'], { teaches: ['paper'] }),
  I('gladius', 'Gladius', 3, -200, 'Rome', 'iron', 1.1, [0.7, 0.05, 0.01], 0.8, ['wield', 'strike', 'cut'], { needs: ['iron'] }),
  // ---- Faith and Fealty ----
  I('silk-bolt', 'Bolt of silk', 4, -3000, 'China', 'silk', 2, [1, 0.3, 0.3], 0.3, ['wear', 'trade', 'give'], { onUse: { trade: { food: 2, cohesion: 1 } } }),
  I('porcelain-bowl', 'Porcelain bowl', 4, 600, 'China', 'porcelain', 0.4, [0.15, 0.15, 0.07], 0.2, ['drink', 'eat', 'trade', 'throw'], {}),
  I('fire-lance', 'Fire lance', 4, 950, 'China', 'bamboo/gunpowder', 3, [1.8, 0.05, 0.05], 0.4, ['wield', 'ignite', 'fire'], { needs: ['gunpowder'], state: { charges: 1 }, source: 'Dunhuang banner painting (c. 950).' }),
  I('magnetic-compass', 'Magnetic compass', 4, 1088, 'China', 'iron/bronze', 0.3, [0.1, 0.1, 0.03], 0.8, ['look-through', 'measure'], { teaches: ['navigation'], source: 'Shen Kuo, Dream Pool Essays.' }),
  I('clay-type', 'Clay movable type', 4, 1040, 'China', 'clay', 0.005, [0.01, 0.01, 0.01], 0.3, ['write', 'copy', 'study'], { teaches: ['movable-type'] }),
  I('longbow', 'Longbow', 4, 1250, 'Wales/England', 'yew', 1, [1.9, 0.04, 0.04], 0.6, ['wield', 'aim', 'fire'], { state: { arrows: 24 } }),
  I('illuminated-book', 'Illuminated manuscript', 4, 800, 'Europe', 'vellum', 4, [0.35, 0.25, 0.08], 0.4, ['read', 'copy', 'pray-to'], { onUse: { read: { knowledge: 1, faith: 1 } } }),
  I('astrolabe', 'Astrolabe', 4, 800, 'Islamic world', 'brass', 1.5, [0.2, 0.2, 0.01], 0.85, ['measure', 'look-through', 'study'], { teaches: ['astronomy'] }),
  // ---- The Rebirth ----
  I('printing-press', 'Printing press', 5, 1450, 'Germany', 'wood/iron', 500, [2, 1.2, 2.2], 0.8, ['run', 'write', 'copy', 'study'], { needs: ['paper'], teaches: ['printing'], onUse: { run: { knowledge: 3 } } }),
  I('telescope', 'Telescope', 5, 1608, 'Netherlands', 'wood/glass', 1.5, [1, 0.05, 0.05], 0.4, ['look-through', 'measure', 'study'], { teaches: ['optics', 'astronomy'] }),
  I('arquebus', 'Matchlock arquebus', 5, 1450, 'Europe', 'iron/wood', 5, [1.2, 0.08, 0.15], 0.7, ['wield', 'aim', 'fire', 'reload'], { needs: ['gunpowder'], state: { loaded: false, powder: 20 } }),
  I('mechanical-clock', 'Spring-driven clock', 5, 1500, 'Europe', 'brass', 2, [0.2, 0.15, 0.25], 0.6, ['wind', 'measure', 'study', 'dismantle'], { state: { wound: 1 } }),
  I('globe', 'Terrestrial globe', 5, 1492, 'Germany', 'wood/paper', 3, [0.5, 0.5, 0.6], 0.4, ['look-through', 'study'], { teaches: ['navigation'] }),
  I('microscope', 'Microscope', 5, 1670, 'Netherlands', 'brass/glass', 0.2, [0.1, 0.03, 0.01], 0.4, ['look-through', 'study'], { teaches: ['microscope'] }),
  // ---- Age of Engines ----
  I('steam-engine', 'Watt steam engine', 6, 1776, 'Britain', 'iron', 9000, [6, 3, 7], 0.85, ['fuel', 'run', 'study', 'repair'], { needs: ['metallurgy'], teaches: ['steam'], state: { fuel: 0, pressure: 0 } }),
  I('locomotive', 'Steam locomotive', 6, 1829, 'Britain', 'iron', 4300, [5, 2, 3], 0.85, ['fuel', 'drive', 'ride'], { needs: ['steam'], teaches: ['railways'] }),
  I('musket', 'Flintlock musket', 6, 1700, 'Europe', 'iron/wood', 4.5, [1.5, 0.08, 0.15], 0.7, ['wield', 'aim', 'fire', 'reload'], { needs: ['gunpowder'], state: { loaded: false } }),
  I('telegraph-key', 'Telegraph key', 6, 1844, 'United States', 'brass', 0.5, [0.15, 0.08, 0.05], 0.7, ['tap', 'study'], { needs: ['electricity'] }),
  I('camera', 'Daguerreotype camera', 6, 1839, 'France', 'wood/brass', 5, [0.5, 0.3, 0.3], 0.5, ['look-through', 'capture'], {}),
  I('sewing-machine', 'Sewing machine', 6, 1851, 'United States', 'iron', 15, [0.5, 0.3, 0.4], 0.8, ['run', 'repair'], {}),
  // ---- Age of Wires ----
  I('light-bulb', 'Incandescent bulb', 7, 1879, 'United States', 'glass', 0.03, [0.12, 0.06, 0.06], 0.1, ['light', 'extinguish', 'throw'], { needs: ['electricity'] }),
  I('telephone', 'Telephone', 7, 1876, 'United States', 'wood/metal', 2, [0.25, 0.2, 0.3], 0.6, ['ring', 'speak', 'listen'], { needs: ['electricity'] }),
  I('radio-set', 'Radio set', 7, 1920, 'worldwide', 'wood/valves', 8, [0.5, 0.3, 0.4], 0.5, ['listen', 'tune', 'study'], { needs: ['electricity'], teaches: ['radio'] }),
  I('bolt-rifle', 'Bolt-action rifle', 7, 1898, 'Germany', 'steel/wood', 4, [1.1, 0.07, 0.2], 0.85, ['wield', 'aim', 'fire', 'reload', 'dismantle'], { needs: ['metallurgy', 'gunpowder'], state: { rounds: 5 } }),
  I('gas-mask', 'Gas mask', 7, 1915, 'Europe', 'rubber/glass', 1.2, [0.3, 0.2, 0.2], 0.5, ['wear'], {}),
  I('biplane', 'Biplane', 7, 1914, 'Europe', 'wood/cloth', 600, [7, 9, 2.5], 0.3, ['fuel', 'fly', 'repair'], { needs: ['flight'] }),
  I('typewriter', 'Typewriter', 7, 1874, 'United States', 'steel', 14, [0.4, 0.35, 0.25], 0.8, ['write', 'copy'], {}),
].map((x) => [x.id, x]));

// How an item lands with people of a given era: 'familiar', 'advanced' (can be copied with effort),
// 'wondrous' (partly understood) or 'divine' (incomprehensible, likely worshipped).
export function perceive(itemId, eraIndex) {
  const it = ITEMS[itemId];
  const gap = it.era - eraIndex;
  if (gap <= 0) return 'familiar';
  if (gap <= 2) return 'advanced';
  if (gap <= 4) return 'wondrous';
  return 'divine';
}
