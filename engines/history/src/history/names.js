// Procedural names so every civilization reads differently in the archive.

const ONSETS = ['', 'k', 't', 'v', 'r', 'm', 'n', 's', 'th', 'l', 'd', 'h', 'z', 'br', 'kr', 'sh', 'y', 'g', 'f', 'dr', 'qu'];
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'ou', 'ei', 'y'];
const CODAS = ['', '', 'n', 'r', 'l', 's', 'th', 'k', 'm', 'sh', 'nd', 'rn'];

function syllable(rng) {
  return rng.pick(ONSETS) + rng.pick(VOWELS) + rng.pick(CODAS);
}

export function word(rng, min = 2, max = 3) {
  const n = rng.int(min, max);
  let w = '';
  for (let i = 0; i < n; i++) w += syllable(rng);
  w = w.replace(/(.)\1\1+/g, '$1$1');
  return w.charAt(0).toUpperCase() + w.slice(1);
}

const SUN_EPITHETS = [
  ['the Elder', 'the Younger'], ['the Hearth', 'the Wanderer'], ['the Gold', 'the Pale'],
  ['the Father', 'the Stranger'], ['the Steady', 'the Restless'], ['the Great Lamp', 'the Small Lamp'],
];

export function makeNames(rng) {
  const people = word(rng, 2, 3);
  const [a, b] = rng.pick(SUN_EPITHETS);
  return {
    people,                       // the civilization's own name for itself
    land: word(rng, 2, 3),        // homeland
    city: word(rng, 2, 3),        // first great city
    rival: word(rng, 2, 3),       // a neighbouring people
    sunA: a,                      // the brighter / steadier sun
    sunB: b,                      // the companion sun
  };
}

export function leaderName(rng) {
  return word(rng, 2, 3);
}

// Replace {people}, {city}, {leader}... in event text.
export function fill(text, vars) {
  if (!text) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
}
