// Seeded scene generation: 7 wings x 100 scenes, 5-12 story differences each.
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}
export const WINGS = [
  { name: 'PALM HOUSE', sky: [168, 205, 190], sky2: [226, 238, 205], leaf: [38, 110, 62], leaf2: [74, 150, 84], floor: [176, 148, 112], accent: [214, 96, 64] },
  { name: 'ORCHID WING', sky: [196, 188, 222], sky2: [240, 228, 238], leaf: [52, 96, 74], leaf2: [96, 150, 104], floor: [182, 152, 128], accent: [196, 74, 140] },
  { name: 'FERN GROTTO', sky: [140, 186, 178], sky2: [205, 232, 210], leaf: [26, 92, 58], leaf2: [58, 138, 76], floor: [150, 138, 112], accent: [240, 180, 70] },
  { name: 'CACTUS COURT', sky: [238, 205, 150], sky2: [250, 236, 196], leaf: [70, 128, 78], leaf2: [112, 160, 92], floor: [206, 170, 122], accent: [214, 80, 60] },
  { name: 'WATERLILY TANK', sky: [150, 200, 216], sky2: [218, 240, 236], leaf: [36, 116, 88], leaf2: [80, 160, 110], floor: [160, 156, 128], accent: [240, 140, 170] },
  { name: 'HERB SPIRAL', sky: [186, 214, 170], sky2: [238, 244, 206], leaf: [66, 132, 66], leaf2: [120, 172, 92], floor: [190, 160, 116], accent: [150, 96, 190] },
  { name: 'WINTER ORANGERY', sky: [176, 196, 224], sky2: [236, 240, 244], leaf: [44, 104, 66], leaf2: [88, 146, 90], floor: [186, 164, 138], accent: [244, 140, 44] },
];
// Difference catalogue: panel-local centre + hit radius + ledger wording.
export const DIFFS = [
  { id: 'pane', x: 150, y: 118, r: 48, label: 'A ROOF PANE CRACKED' },
  { id: 'orchid', x: 96, y: 428, r: 46, label: 'THE ORCHID BLOOMED' },
  { id: 'tortoise', x: 432, y: 542, r: 50, label: 'THE TORTOISE MOVED' },
  { id: 'umbrella', x: 502, y: 292, r: 54, label: 'THE UMBRELLA OPENED' },
  { id: 'hat', x: 252, y: 208, r: 48, label: 'HER HAT WAS SWAPPED' },
  { id: 'can', x: 148, y: 542, r: 44, label: 'THE CAN TIPPED OVER' },
  { id: 'teapot', x: 502, y: 452, r: 44, label: 'THE TEAPOT IS STEAMING' },
  { id: 'robin', x: 452, y: 148, r: 42, label: 'A ROBIN TOOK SHELTER' },
  { id: 'lantern', x: 92, y: 196, r: 44, label: 'THE LANTERN WAS LIT' },
  { id: 'fern', x: 338, y: 326, r: 48, label: 'THE FERN FLOWERED' },
  { id: 'puddle', x: 322, y: 552, r: 42, label: 'A PUDDLE SPREAD' },
  { id: 'sunflower', x: 544, y: 416, r: 44, label: 'THE SUNFLOWER TURNED' },
];
// Unchanged anchors for Reverse mode (ring what stayed the same).
export const ANCHORS = [
  { id: 'a-shears', x: 196, y: 330, r: 40, label: 'HER SHEARS, UNMOVED' },
  { id: 'a-bench', x: 96, y: 492, r: 42, label: 'THE BENCH, UNMOVED' },
  { id: 'a-arch', x: 300, y: 84, r: 42, label: 'THE GREAT ARCH, UNMOVED' },
  { id: 'a-monstera', x: 66, y: 320, r: 44, label: 'THE MONSTERA, UNMOVED' },
  { id: 'a-clock', x: 300, y: 168, r: 38, label: 'THE CLOCK, UNMOVED' },
];
export const MODES = [
  { id: 'ledger', name: 'LEDGER', desc: 'THE STORY, SCENE BY SCENE' },
  { id: 'timed', name: 'TIMED', desc: 'NINETY SECONDS A SCENE' },
  { id: 'master', name: 'MASTER', desc: 'NO HINTS, NO MERCY' },
  { id: 'daily', name: 'DAILY', desc: 'ONE SEEDED STORM A DAY' },
  { id: 'reverse', name: 'REVERSE', desc: 'RING WHAT STAYED THE SAME' },
  { id: 'marathon', name: 'MARATHON', desc: 'TEN SCENES BACK TO BACK' },
];
export const RANKS = ['SEEDLING', 'POT WASHER', 'WATERING HAND', 'FERN KEEPER', 'ORCHID DRESSER',
  'GLASS POLISHER', 'BENCH FOREMAN', 'STORM WATCHER', 'HEAD GARDENER', 'BOTANIST', 'CURATOR', 'MISS PRIMM HERSELF'];
export const SCENE_COUNT = 100;
// Scene n (1..100): wing cycles, difference count grows 5 -> 12, seeded subset + jitter.
export function makeScene(n, seedOverride) {
  const seed = seedOverride ?? (1897000 + n * 7919);
  const r = rng(seed);
  const wing = WINGS[(n - 1) % WINGS.length];
  const count = Math.min(12, 5 + Math.floor((n - 1) / 13) + (n % 3 === 0 ? 1 : 0));
  const pool = [...DIFFS];
  // Hero scene 1 always tells the full storm story with 10 differences.
  const chosen = n === 1 && seedOverride === undefined
    ? DIFFS.filter(d => d.id !== 'sunflower' && d.id !== 'lantern')
    : (() => { const out = []; while (out.length < count) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; })();
  return {
    n, seed, wing, wingIndex: (n - 1) % WINGS.length,
    diffs: chosen.map(d => ({ ...d })),
    anchors: ANCHORS.map(a => ({ ...a })),
    decorSeed: Math.floor(r() * 1e9),
    rainAfter: 40 + Math.floor(r() * 40),
  };
}
export function dailyScene(date = new Date()) {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return makeScene(1 + (seed % 100), seed * 31 + 7);
}
