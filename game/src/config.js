// Prism Panic — shared tuning, palette and geometry.
// Every other module reads its numbers from here so the game can be balanced in one place.

export const VIEW = { width: 960, height: 720 };

// The prism hovers just above the floor line; shards are caught when they reach its crown.
export const FLOOR_Y = 636;
export const PRISM_Y = 596;
export const PRISM_HALF = 46; // half-width of the prism's catch span
export const PRISM_SPEED = 620; // px per second on the keyboard

// The four faces of the prism, in rotation order. A shard scores only on its own colour.
export const FACES = [
  { name: 'ruby', main: '#ff3860', light: '#ff8fab', dark: '#a4133c' },
  { name: 'amber', main: '#ffb020', light: '#ffd97a', dark: '#b97a06' },
  { name: 'teal', main: '#17c3b2', light: '#7ae7dc', dark: '#0b7a6e' },
  { name: 'violet', main: '#9b5de5', light: '#cda8ff', dark: '#5f2ea6' },
];

export const SHARD = {
  radius: 17,
  baseFall: 168, // px per second in wave 1
  fallPerWave: 30, // added per wave
  spawnStart: 0.92, // seconds between spawns in wave 1
  spawnPerWave: 0.055, // seconds shaved off per wave
  spawnMin: 0.34,
  bombChance: 0.09, // share of spawns that are bombs (dodge these)
  bombPerWave: 0.008,
  starChance: 0.045, // wild star shards: any face catches them, worth a lot
  cometChance: 0.06, // fast shards from wave 3 on, worth five times
  cometFromWave: 3,
};

export const SCORE = {
  catch: 10,
  comet: 50,
  star: 40,
  closeBonus: 2, // multiplier for a catch made in the danger strip just above the prism
  dangerStrip: 64, // px above the catch line that counts as dangerously late
  comboStep: 6, // catches per combo multiplier step
  comboMax: 8,
  waveClear: 150, // bonus for surviving a wave
};

export const WAVE_SECONDS = 26; // each wave lasts this long, then the next begins
export const START_LIVES = 3;

export const COLOUR = {
  ink: '#0b0e1a', // page background
  deep: '#11162b', // playfield gradient foot
  sky: '#1b2450', // playfield gradient head
  line: '#3d4a8a', // floor line
  text: '#f4f6ff',
  dim: '#9aa5d9',
  danger: '#ff5470',
  good: '#5df2b8',
};
