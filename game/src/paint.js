// All painting for Miss Primm's Glasshouse. One painter interface, two hosts:
// the browser canvas and the Node screenshot rasterizer draw identical scenes.
import { drawText } from './font.js';
import { rng, WINGS, MODES, RANKS } from './scenes.js';

export const W = 1280, H = 800;
export const PANEL = { w: 596, h: 596, y: 112, lx: 24, rx: 660 };
const C = {
  ink: [24, 44, 38], frame: [16, 50, 42], frame2: [24, 68, 54], cream: [250, 240, 214],
  gold: [244, 184, 64], coral: [255, 64, 84], white: [255, 252, 244], wood: [122, 82, 50],
  wood2: [92, 60, 36], terra: [196, 102, 62], terra2: [164, 78, 46], skin: [246, 196, 160],
  dress: [44, 96, 110], dress2: [32, 74, 88], apron: [248, 242, 226], hair: [96, 58, 40],
};
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const shade = (a, f) => a.map(v => Math.max(0, Math.min(255, Math.round(v * f))));
function sub(P, ox, oy) {
  return {
    rect: (x, y, w, h, c) => P.rect(x + ox, y + oy, w, h, c),
    circ: (x, y, r, c) => P.circ(x + ox, y + oy, r, c),
    ell: (x, y, rx, ry, c) => P.ell(x + ox, y + oy, rx, ry, c),
    poly: (pts, c) => P.poly(pts.map(p => [p[0] + ox, p[1] + oy]), c),
    line: (x1, y1, x2, y2, c, w) => P.line(x1 + ox, y1 + oy, x2 + ox, y2 + oy, c, w),
    ring: (x, y, r, c, w) => P.ring(x + ox, y + oy, r, c, w),
  };
}
function leaf(P, x, y, len, ang, wid, col) {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx, pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, w = Math.sin(t * Math.PI) * wid * (1 - t * 0.35);
    pts.push([x + dx * len * t + px * w, y + dy * len * t + py * w + t * t * len * 0.22]); }
  for (let i = 8; i >= 0; i--) { const t = i / 8, w = Math.sin(t * Math.PI) * wid * (1 - t * 0.35);
    pts.push([x + dx * len * t - px * w, y + dy * len * t - py * w + t * t * len * 0.22]); }
  P.poly(pts, col);
  P.line(x, y, x + dx * len * 0.92, y + dy * len * 0.92 + len * 0.19, shade(col, 0.72), 2.5);
}
function frond(P, x, y, len, ang, col) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  for (let i = 1; i <= 9; i++) { const t = i / 9, bx = x + dx * len * t, by = y + dy * len * t + t * t * len * 0.34;
    leaf(P, bx, by, len * 0.30 * (1 - t * 0.45), ang - 0.85, 5, col);
    leaf(P, bx, by, len * 0.30 * (1 - t * 0.45), ang + 0.85, 5, shade(col, 1.12)); }
  P.line(x, y, x + dx * len, y + dy * len + len * 0.34, shade(col, 0.7), 3);
}
function pot(P, x, y, s, col = C.terra) {
  P.poly([[x - 20 * s, y], [x + 20 * s, y], [x + 14 * s, y + 30 * s], [x - 14 * s, y + 30 * s]], col);
  P.rect(x - 23 * s, y - 7 * s, 46 * s, 9 * s, shade(col, 1.14));
  P.rect(x - 18 * s, y - 4 * s, 36 * s, 4 * s, [74, 52, 34]);
}
function flower(P, x, y, r, petal, centre = C.gold) {
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
    P.ell(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.72, r * 0.5, petal); }
  P.circ(x, y, r * 0.42, centre);
}
function bench(P, x, y, w) {
  P.rect(x, y, w, 12, C.wood); P.rect(x, y + 12, w, 5, C.wood2);
  for (const lx of [x + 8, x + w - 16]) { P.rect(lx, y + 12, 9, 58, C.wood2); }
  P.rect(x + 4, y + 44, w - 8, 7, C.wood);
}

// One glasshouse interior, panel-local 596x596. `after` flips the story events.
export function paintPanel(P0, scene, after) {
  const P = P0, wing = scene.wing, has = id => scene.diffs.some(d => d.id === id);
  const r = rng(scene.decorSeed + (after ? 5 : 0));
  // Sky through glass, storm-greyer after.
  const top = after ? mix(wing.sky, [110, 128, 140], 0.45) : wing.sky;
  const bot = after ? mix(wing.sky2, [170, 182, 178], 0.4) : wing.sky2;
  for (let i = 0; i < 14; i++) P.rect(0, i * 34, 596, 35, mix(top, bot, i / 13));
  P.circ(478, 86, 40, after ? [214, 220, 208] : [255, 240, 190]);
  P.circ(478, 86, 58, mix(top, [255, 244, 200], after ? 0.18 : 0.4));
  // Distant palms beyond the glass.
  for (const [x, s] of [[70, 1], [520, 0.8], [330, 0.62]]) {
    P.line(x, 330, x + 14 * s, 190, mix(wing.leaf, top, 0.55), 7 * s);
    for (let i = 0; i < 6; i++) frond(P, x + 14 * s, 190, 92 * s, -2.7 + i * 0.52, mix(wing.leaf, top, 0.5));
  }
  // Arched glass roof: concentric arches + mullions.
  const arch = (rad, col, w) => { let prev = null;
    for (let i = 0; i <= 28; i++) { const a = Math.PI - (i / 28) * Math.PI;
      const p = [298 + Math.cos(a) * rad, 330 - Math.sin(a) * rad * 0.98];
      if (prev) P.line(prev[0], prev[1], p[0], p[1], col, w); prev = p; } };
  for (const rad of [292, 238, 184, 130]) arch(rad, [52, 84, 76], rad === 292 ? 9 : 4);
  for (let i = 0; i <= 8; i++) { const a = Math.PI - (i / 8) * Math.PI;
    P.line(298 + Math.cos(a) * 126, 330 - Math.sin(a) * 124, 298 + Math.cos(a) * 294, 330 - Math.sin(a) * 288, [52, 84, 76], 4); }
  P.rect(0, 330, 596, 8, [52, 84, 76]);
  for (let x = 36; x < 596; x += 72) P.line(x, 338, x, 470, [70, 102, 92], 4);
  // Rain on the glass: a drizzle before, a deluge after.
  const drops = after ? scene.rainAfter + 46 : 16, rr = rng(scene.decorSeed + 99);
  for (let i = 0; i < drops; i++) { const x = rr() * 596, y = rr() * 300, l = 12 + rr() * 20;
    P.line(x, y, x - l * 0.28, y + l, after ? [226, 240, 246] : [238, 246, 240], 2.2); }
  // Cracked pane (difference).
  if (has('pane') && after) { const cx = 150, cy = 118;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3;
      P.line(cx, cy, cx + Math.cos(a) * (30 + (i % 3) * 9), cy + Math.sin(a) * (30 + (i % 3) * 9), [248, 252, 250], 3); }
    P.ring(cx, cy, 17, [248, 252, 250], 2.5); P.circ(cx, cy, 4, [248, 252, 250]); }
  // Hanging lantern (difference: lit after).
  P.line(92, 60, 92, 168, C.ink, 3);
  if (has('lantern') && after) { P.circ(92, 196, 44, [255, 214, 120]); P.circ(92, 196, 30, [255, 232, 160]); }
  P.poly([[76, 176], [108, 176], [100, 162], [84, 162]], C.ink);
  P.rect(80, 176, 24, 38, has('lantern') && after ? [255, 196, 84] : [196, 214, 206]);
  P.rect(78, 214, 28, 6, C.ink); P.line(92, 182, 92, 210, C.ink, 3);
  // Hanging baskets.
  for (const bx of [196, 404]) { P.line(bx, 96, bx, 150, C.ink, 2.5); pot(P, bx, 150, 0.8, C.wood);
    for (let i = 0; i < 6; i++) leaf(P, bx, 148, 44, -2.6 + i * 0.42, 8, i % 2 ? wing.leaf : wing.leaf2); }
  // Robin takes shelter (difference).
  P.line(408, 176, 500, 138, C.wood2, 6); leaf(P, 470, 150, 52, -0.5, 10, wing.leaf);
  if (has('robin') && after) { const x = 452, y = 140;
    P.ell(x, y, 21, 16, [122, 92, 70]); P.circ(x + 16, y - 12, 12, [140, 104, 78]);
    P.circ(x + 19, y - 8, 8, [214, 84, 54]); P.circ(x + 20, y - 15, 2.6, C.ink);
    P.poly([[x + 27, y - 13], [x + 38, y - 10], [x + 27, y - 7]], C.gold);
    P.poly([[x - 18, y + 2], [x - 38, y + 14], [x - 14, y + 12]], [96, 70, 52]); }
  // Floor: perspective tiles + central path.
  P.rect(0, 470, 596, 126, wing.floor);
  for (let i = 0; i < 7; i++) P.line(0, 486 + i * 18, 596, 486 + i * 18, shade(wing.floor, 0.82), 2.5);
  for (let i = -4; i <= 4; i++) P.line(298 + i * 44, 470, 298 + i * 96, 596, shade(wing.floor, 0.82), 2.5);
  P.poly([[248, 470], [348, 470], [392, 596], [204, 596]], mix(wing.floor, C.cream, 0.35));
  // Wing signature planting.
  paintWingSignature(P, scene, after);
  // Clock on the arch (Reverse anchor).
  P.circ(300, 168, 30, C.cream); P.ring(300, 168, 30, C.wood2, 6);
  P.line(300, 168, 300, 148, C.ink, 4); P.line(300, 168, 316, 176, C.ink, 4); P.circ(300, 168, 4, C.coral);

  // Giant monstera, left (Reverse anchor) + palm right.
  for (let i = 0; i < 7; i++) leaf(P, 58, 400, 128 - i * 7, -2.45 + i * 0.34, 30, i % 2 ? wing.leaf : shade(wing.leaf, 1.22));
  pot(P, 58, 448, 1.5);
  P.line(548, 470, 536, 300, C.wood2, 10);
  for (let i = 0; i < 7; i++) frond(P, 536, 300, 118, -2.9 + i * 0.5, i % 2 ? wing.leaf2 : wing.leaf);
  pot(P, 548, 452, 1.35);
  // Benches with orchids and pots.
  bench(P, 18, 478, 168); bench(P, 418, 478, 164);
  for (let i = 0; i < 4; i++) { const x = 44 + i * 40; pot(P, x, 452, 0.72);
    for (let j = 0; j < 4; j++) leaf(P, x, 450, 34, -2.4 + j * 0.55, 7, wing.leaf2); }
  // Orchid that blooms (difference) on the left bench.
  { const x = 96; P.line(x, 452, x + 6, 396, wing.leaf, 4);
    if (has('orchid') && after) { flower(P, x - 8, 404, 17, [232, 110, 180]); flower(P, x + 14, 392, 19, [244, 140, 200]);
      flower(P, x + 2, 420, 14, [214, 84, 160]); }
    else { P.circ(x + 4, 402, 8, [150, 170, 120]); P.circ(x + 12, 414, 6, [150, 170, 120]); } }
  for (let i = 0; i < 3; i++) { const x = 440 + i * 34; if (x > 520) break; pot(P, x, 452, 0.72, C.terra2);
    for (let j = 0; j < 4; j++) leaf(P, x, 450, 32, -2.4 + j * 0.55, 7, wing.leaf); }
  // Sunflower (difference: turns to face the storm).
  { const x = 544; P.line(x, 478, x, 400, wing.leaf, 6); leaf(P, x, 448, 42, -2.8, 11, wing.leaf2);
    const fx = has('sunflower') && after ? x - 16 : x + 6;
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5;
      P.ell(fx + Math.cos(a) * 19, 392 + Math.sin(a) * 19, 11, 6, C.gold); }
    P.circ(fx, 392, 14, [96, 62, 32]); }
  // Teapot on the right bench (difference: steaming).
  { const x = 502, y = 452;
    P.ell(x, y, 26, 19, [64, 120, 140]); P.circ(x, y - 19, 7, [44, 92, 112]);
    P.poly([[x - 24, y - 4], [x - 40, y - 16], [x - 22, y + 6]], [64, 120, 140]);
    P.line(x + 24, y - 10, x + 36, y + 2, [44, 92, 112], 6);
    if (has('teapot') && after) for (let i = 0; i < 3; i++) {
      P.line(x - 8 + i * 8, y - 28, x - 14 + i * 9, y - 48, C.white, 4);
      P.line(x - 14 + i * 9, y - 48, x - 6 + i * 8, y - 66, C.white, 4); } }
  // Umbrella leaning by the palm (difference: opened).
  { const x = 502;
    if (has('umbrella') && after) {
      P.poly([[x - 74, 306], [x - 36, 248], [x, 234], [x + 36, 248], [x + 74, 306], [x + 37, 292], [x, 306], [x - 37, 292]], C.coral);
      P.poly([[x - 36, 248], [x, 234], [x, 306], [x - 37, 292]], shade(C.coral, 0.82));
      P.line(x, 240, x, 392, C.wood2, 5); P.line(x, 392, x + 16, 404, C.wood2, 5);
    } else {
      P.poly([[x - 13, 268], [x + 4, 240], [x + 15, 268], [x + 6, 372], [x - 6, 372]], shade(C.coral, 0.9));
      P.line(x + 4, 240, x + 4, 228, C.wood2, 4); P.line(x, 372, x + 14, 386, C.wood2, 5); } }
  paintPrimm(P, scene, after);
  // Watering can (difference: tipped, water spilt).
  { const x = 148, y = 552;
    if (has('can') && after) {
      P.ell(x, y, 30, 20, [70, 140, 120]); P.poly([[x + 24, y + 8], [x + 52, y + 20], [x + 26, y + 20]], [70, 140, 120]);
      P.ell(x + 62, y + 24, 30, 7, [120, 190, 220]);
    } else {
      P.rect(x - 24, y - 26, 48, 38, [70, 140, 120]); P.ell(x, y - 26, 24, 8, [52, 112, 96]);
      P.poly([[x + 22, y - 12], [x + 50, y - 30], [x + 54, y - 20], [x + 24, y + 2]], [70, 140, 120]);
      P.circ(x + 52, y - 26, 8, [52, 112, 96]); P.line(x - 24, y - 18, x - 40, y + 2, [52, 112, 96], 6); } }
  // Puddle (difference).
  if (has('puddle') && after) { P.ell(322, 566, 66, 15, [130, 196, 226]); P.ell(300, 562, 34, 9, [176, 222, 244]);
    for (let i = 0; i < 5; i++) leaf(P, 272 + i * 26, 570, 20, -0.4 + i * 0.3, 6, [214, 150, 70]); }
  // Tortoise (difference: ambled right).
  { const x = has('tortoise') && after ? 456 : 400, y = 552;
    P.ell(x, y, 40, 24, [92, 124, 66]); P.ell(x, y - 6, 32, 19, [116, 148, 82]);
    for (const [hx, hy] of [[-16, -12], [4, -16], [18, -6], [-4, -2]]) P.ell(x + hx, y + hy, 9, 7, [84, 112, 60]);
    P.circ(x + 44, y - 4, 11, [140, 168, 104]); P.circ(x + 48, y - 8, 2.6, C.ink);
    for (const lx of [-26, 22]) P.rect(x + lx, y + 14, 13, 12, [110, 140, 88]); }
  // Foreground framing leaves.
  leaf(P, 2, 594, 112, -0.95, 28, shade(wing.leaf, 0.8));
  leaf(P, 594, 594, 112, -2.2, 28, shade(wing.leaf, 0.8));
  void r;
}
function paintWingSignature(P, scene, after) {
  const wing = scene.wing, i = scene.wingIndex;
  if (i === 3) { // Cactus Court: tall silhouettes behind the benches
    for (const [x, h] of [[150, 190], [452, 160]]) {
      P.rect(x - 17, 470 - h, 34, h, [74, 140, 84]); P.ell(x, 470 - h, 17, 14, [74, 140, 84]);
      P.rect(x + 22, 470 - h + 44, 15, 62, [88, 154, 96]); P.rect(x + 8, 470 - h + 92, 28, 14, [88, 154, 96]);
      flower(P, x, 470 - h - 12, 11, C.coral); }
  } else if (i === 4) { // Waterlily tank across the foreground
    P.rect(60, 540, 476, 56, [86, 168, 196]); P.rect(60, 540, 476, 8, [150, 214, 232]);
    for (let k = 0; k < 6; k++) { const x = 110 + k * 78; P.ell(x, 566 + (k % 2) * 14, 30, 10, [64, 150, 96]); }
    flower(P, 190, 558, 15, [244, 160, 196]); flower(P, 420, 574, 13, C.white);
  } else if (i === 6) { // Orangery citrus trees
    for (const x of [140, 462]) { P.line(x, 470, x, 380, C.wood2, 9); P.circ(x, 338, 56, wing.leaf);
      P.circ(x - 34, 364, 38, wing.leaf2); P.circ(x + 36, 362, 38, shade(wing.leaf, 1.15));
      for (let k = 0; k < 9; k++) P.circ(x - 40 + (k * 37) % 84, 306 + (k * 29) % 78, 9, [244, 140, 44]); }
  } else if (i === 2) { // Fern grotto wall
    for (let k = 0; k < 9; k++) frond(P, 40 + k * 64, 472, 120, -1.9 + (k % 3) * 0.35, k % 2 ? wing.leaf : wing.leaf2);
  } else if (i === 1) { // Orchid arch garland
    for (let k = 0; k <= 10; k++) { const a = Math.PI - (k / 10) * Math.PI;
      flower(P, 298 + Math.cos(a) * 210, 330 - Math.sin(a) * 206, 13, k % 2 ? [232, 110, 180] : [244, 170, 210]); }
  } else if (i === 5) { // Herb spiral of stacked pots
    for (let k = 0; k < 5; k++) { const x = 120 + k * 26, y = 470 - k * 34; pot(P, x, y, 0.95 - k * 0.1);
      for (let j = 0; j < 4; j++) leaf(P, x, y - 4, 34, -2.4 + j * 0.55, 7, wing.leaf2); }
    for (let k = 0; k < 5; k++) { const x = 476 - k * 26, y = 470 - k * 34; pot(P, x, y, 0.95 - k * 0.1, C.terra2);
      for (let j = 0; j < 4; j++) leaf(P, x, y - 4, 34, -2.4 + j * 0.55, 7, wing.leaf); }
  } else { // Palm House canopy fronds
    for (let k = 0; k < 4; k++) frond(P, 30 + k * 178, 26, 104, 0.55 + k * 0.62, k % 2 ? wing.leaf : wing.leaf2);
  }
  void after;
}
// Miss Primm herself: large focal figure, shears in one hand, fern in the other.
function paintPrimm(P, scene, after) {
  const has = id => scene.diffs.some(d => d.id === id), x = 252;
  P.ell(x, 532, 74, 13, [0, 0, 0].map((v, i) => v + [120, 104, 84][i])); // soft shadow tone
  // Dress + apron
  P.poly([[x - 34, 264], [x + 34, 264], [x + 62, 528], [x - 62, 528]], C.dress);
  P.poly([[x - 34, 264], [x - 6, 264], [x - 20, 528], [x - 62, 528]], C.dress2);
  P.poly([[x - 26, 330], [x + 26, 330], [x + 40, 512], [x - 40, 512]], C.apron);
  P.rect(x - 30, 322, 60, 12, shade(C.apron, 0.9));
  P.poly([[x - 16, 268], [x + 16, 268], [x, 300]], C.apron); // collar
  for (let i = 0; i < 3; i++) P.circ(x, 380 + i * 44, 4, C.coral);
  P.ell(x - 34, 540, 20, 8, C.ink); P.ell(x + 36, 540, 20, 8, C.ink); // boots
  // Left arm down to the shears (anchor), right arm raised with the fern.
  P.line(x - 30, 282, x - 62, 330, C.dress, 24); P.circ(x - 64, 336, 11, C.skin);
  P.line(x - 64, 336, x - 92, 308, [170, 180, 190], 5); P.line(x - 64, 336, x - 88, 356, [170, 180, 190], 5);
  P.ring(x - 58, 348, 8, C.ink, 3.5); P.ring(x - 70, 352, 8, C.ink, 3.5);
  P.line(x + 30, 282, x + 74, 336, C.dress, 24); P.line(x + 62, 322, x + 80, 340, C.skin, 13); P.circ(x + 78, 342, 11, C.skin);
  // Fern in hand (difference: it flowered in the storm).
  pot(P, x + 86, 330, 0.95);
  for (let i = 0; i < 7; i++) leaf(P, x + 86, 328, 62, -2.7 + i * 0.42, 10, i % 2 ? [46, 128, 70] : [74, 160, 92]);
  if (has('fern') && after) { flower(P, x + 58, 292, 13, [244, 196, 64]); flower(P, x + 92, 278, 15, [255, 214, 92]);
    flower(P, x + 118, 300, 12, [244, 196, 64]); }
  // Head, hair bun, face.
  P.rect(x - 9, 246, 18, 22, C.skin);
  P.circ(x, 226, 29, C.skin);
  P.ell(x, 206, 30, 17, C.hair); P.circ(x + 24, 196, 13, C.hair);
  P.circ(x - 11, 228, 3.2, C.ink); P.circ(x + 11, 228, 3.2, C.ink);
  P.ell(x - 19, 240, 7, 4.5, [244, 160, 140]); P.ell(x + 19, 240, 7, 4.5, [244, 160, 140]);
  P.line(x - 8, 244, x + 8, 244, [176, 92, 80], 3.5);
  P.line(x - 17, 218, x - 6, 216, C.hair, 3.5); P.line(x + 6, 216, x + 17, 218, C.hair, 3.5);
  // Hat (difference: straw boater swapped for a sou'wester).
  if (has('hat') && after) {
    P.poly([[x - 44, 202], [x - 20, 168], [x + 22, 168], [x + 48, 206], [x + 20, 196], [x - 20, 196]], [244, 196, 64]);
    P.rect(x - 24, 188, 48, 9, [196, 140, 40]);
  } else {
    P.ell(x, 200, 48, 11, [238, 214, 150]); P.rect(x - 27, 172, 54, 28, [238, 214, 150]);
    P.rect(x - 27, 190, 54, 10, C.coral); flower(P, x + 30, 192, 10, [232, 110, 180]);
  }
}
export { sub, C, mix, shade, leaf, flower, pot, bench, drawText };
