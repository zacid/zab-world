// ---------- the diorama: a second way to look at the island ----------
// A tilted view of the same world, drawn with smooth shapes: the land is a cut block of earth standing in the sea, and
// houses, trees and folk stand up from it. Render only; it reads the world and changes nothing. The pixel map stays the
// default. This file is bundled into the same scope as render.js and uses its helpers.
const ISO_KEY = 'island.look';
let isoOn = (() => {
  const q = new URLSearchParams(location.search).get('view');
  if (q) return q === 'diorama';
  try { return localStorage.getItem(ISO_KEY) === 'diorama'; } catch { return false; }
})();
const ISO = { a: 10, ox: 0, oy: 0 }; // half a tile's width in screen px, and where tile corner (0,0) falls
const ISO_DEPTH = 0.55, ISO_SAND = 0.12; // height of the island's cut side, and the step down to the beach (tiles)

const isoX = (x, y) => ISO.ox + (x - y) * ISO.a;
const isoY = (x, y, z = 0) => ISO.oy + ((x + y) * ISO.a) / 2 - z * ISO.a;
const isoPt = (x, y, z) => [isoX(x, y), isoY(x, y, z)];

function isoCamera() {
  const c = cam || base;
  ISO.a = base.s * TILE * 0.86;
  const cx = c.x / TILE, cy = c.y / TILE;
  ISO.ox = cv.width / 2 - (cx - cy) * ISO.a + pan.x * dpr;
  ISO.oy = cv.height / 2 - ((cx + cy) * ISO.a) / 2 + pan.y * dpr;
}

function isoPoly(c, pts, col) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = col; c.fill();
}
function isoOval(c, x, y, rx, ry, col) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); c.fillStyle = col; c.fill();
}
const isoShades = new Map();
function isoShade(hex, k) { // k below 1 darkens, above 1 lightens toward white
  const key = hex + k;
  let out = isoShades.get(key);
  if (!out) {
    const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1));
    out = '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, f(v))).toString(16).padStart(2, '0')).join('');
    isoShades.set(key, out);
  }
  return out;
}

const ISO_GROUND = [
  { grass: '#86b35a', tree: '#4f9457', sand: '#e8d29a' },
  { grass: '#97b552', tree: '#478148', sand: '#ecd69c' },
  { grass: '#b9a654', tree: '#c9702f', sand: '#ddc68c' },
  { grass: '#e6edf2', tree: '#3d5f56', sand: '#e3ddcb' },
];
const ISO_BARE = { grass: '#8d8b68', tree: '#3d5f56', sand: '#cbb990' };
function isoPal(season, cover, x, y) {
  return snowAt(cover, x, y) ? ISO_GROUND[3] : season === 3 ? ISO_BARE : ISO_GROUND[season];
}

// ---- the ground: built once an island hour (or on a change of zoom) and then stamped down each frame ----
const isoGround = document.createElement('canvas'), isoG = isoGround.getContext('2d');
let isoBuilt = '';
function isoBuildGround(res) {
  const c = clockNow(), cover = snowCover();
  const W = Math.ceil(2 * N * res) + 4, H = Math.ceil(N * res + (ISO_DEPTH + 0.3) * res) + 4;
  isoGround.width = W; isoGround.height = H;
  const keep = { ...ISO };
  ISO.a = res; ISO.ox = N * res + 2; ISO.oy = 2;
  const g = isoG, land = (x, y) => x >= 0 && y >= 0 && x < N && y < N && w.tiles[y * N + x] !== S.T.WATER;
  const fieldAt = new Map(w.fields.map((f) => [f.y * N + f.x, f]));
  const ash = new Map(); // burnt tiles: black for a season, dark under the new grass for a year, then green again with a little fireweed
  if (w.blaze) for (const a of w.blaze.ash) ash.set(a[0], { d: (w.t - a[1]) / S.TICKS_PER_DAY, saved: a[2] === 2 });
  const mown = mownGround(), swaths = new Map(((w.hay && w.hay.w) || []).map((s) => [s.i, s])), I = w.ice && w.ice.on ? w.ice : null, rings = I && iceRings();
  // back to front, so a lower beach tile never paints over the one in front of it
  for (let s = 0; s <= 2 * (N - 1); s++) for (let x = Math.max(0, s - N + 1); x <= Math.min(s, N - 1); x++) {
    const y = s - x, i = y * N + x, t = w.tiles[i];
    if (t === S.T.WATER) { if (I && rings[i] && rings[i] <= I.wd) isoIce(g, x, y, rings[i], I.wd); continue; }
    const tp = isoPal(c.season, cover, x, y), h = S.hash(x, y, 3);
    const z = t === S.T.SAND ? -ISO_SAND : 0;
    // the cut sides, wherever the neighbour in front is water or lower
    const drop = (nx, ny) => (!land(nx, ny) ? -ISO_DEPTH : w.tiles[ny * N + nx] === S.T.SAND ? -ISO_SAND : 0);
    const soil = t === S.T.SAND ? '#c3a46c' : '#8a5f3d';
    const dl = drop(x, y + 1), dr = drop(x + 1, y);
    if (dl < z) {
      isoPoly(g, [isoPt(x, y + 1, z), isoPt(x + 1, y + 1, z), isoPt(x + 1, y + 1, dl), isoPt(x, y + 1, dl)], soil);
      if (!land(x, y + 1)) isoPoly(g, [isoPt(x, y + 1, -0.34), isoPt(x + 1, y + 1, -0.34), isoPt(x + 1, y + 1, dl), isoPt(x, y + 1, dl)], '#5f4230');
    }
    if (dr < z) {
      isoPoly(g, [isoPt(x + 1, y, z), isoPt(x + 1, y + 1, z), isoPt(x + 1, y + 1, dr), isoPt(x + 1, y, dr)], isoShade(soil, 0.72));
      if (!land(x + 1, y)) isoPoly(g, [isoPt(x + 1, y, -0.34), isoPt(x + 1, y + 1, -0.34), isoPt(x + 1, y + 1, dr), isoPt(x + 1, y, dr)], '#432e22');
    }
    let col = t === S.T.SAND ? tp.sand : tp.grass;
    if (t === S.T.FOREST) col = isoShade(tp.grass, 0.86);
    const burnt = ash.get(i), snowy = snowAt(cover, x, y);
    if (burnt && !snowy) { if (burnt.d < (burnt.saved ? 180 : 90)) col = '#5a5148'; else if (!burnt.saved && burnt.d < 360) col = isoShade(tp.grass, 0.7); }
    const o = 0.02; // overlap, so no seams show between tiles
    const top = [isoPt(x - o, y - o, z), isoPt(x + 1 + o, y - o, z), isoPt(x + 1 + o, y + 1 + o, z), isoPt(x - o, y + 1 + o, z)];
    isoPoly(g, top, col);
    if (h < 0.45) isoPoly(g, top, h < 0.22 ? 'rgba(255,255,255,0.045)' : 'rgba(30,40,20,0.045)');
    if (burnt && !burnt.saved && !snowy && c.season < 2 && burnt.d >= 360 && burnt.d < 720) for (let n = 0; n < 4; n++) { const fx = x + 0.1 + 0.8 * S.hash(x * 4 + n, y, 65), fy = y + 0.1 + 0.8 * S.hash(x, y * 4 + n, 65); isoOval(g, isoX(fx, fy), isoY(fx, fy, 0.08), res * 0.05, res * 0.07, '#cf74b0'); }
    const road = t === S.T.ROAD, worn = t === S.T.GRASS && w.wear && w.wear[i] >= S.WEAR_SEEN;
    if (road || worn) { // a trodden way: a blob in the middle, joined to the ways beside it
      const way = snowy ? (road ? '#b4ada2' : '#beb8ae') : road ? '#b9a07a' : '#a89466', // under snow: churned grey slush
         half = road ? 0.3 : 0.16 + Math.min(0.1, w.wear[i] / 400);
      const patch = (x0, y0, x1, y1) => isoPoly(g, [isoPt(x0, y0, 0), isoPt(x1, y0, 0), isoPt(x1, y1, 0), isoPt(x0, y1, 0)], way);
      const L = x + 0.5 - half, R = x + 0.5 + half, T = y + 0.5 - half, B = y + 0.5 + half;
      patch(L, T, R, B);
      if (isWay(x + 1, y)) patch(R - 0.01, T, x + 1.01, B);
      if (isWay(x - 1, y)) patch(x - 0.01, T, L + 0.01, B);
      if (isWay(x, y + 1)) patch(L, B - 0.01, R, y + 1.01);
      if (isWay(x, y - 1)) patch(L, y - 0.01, R, T + 0.01);
    }
    if (t === S.T.GRASS && !road && !worn && mown && mown.has(i) && !snowAt(cover, x, y)) isoMown(g, x, y, swaths.get(i));
    const f = fieldAt.get(i);
    if (f) {
      const sn = snowAt(cover, x, y);
      const quad = (x0, y0, x1, y1, col2) => isoPoly(g, [isoPt(x0, y0, 0), isoPt(x1, y0, 0), isoPt(x1, y1, 0), isoPt(x0, y1, 0)], col2);
      const bare = f.stage === 'fallow';
      // a balk of turf is left round each field, but not between two fields of one house: there the earth runs on
      const mine = (j) => { const o = fieldAt.get(j); return !!o && f.ho != null && o.ho === f.ho; };
      const lx = x > 0 && mine(i - 1) ? -0.06 : 0.06, ly = y > 0 && mine(i - N) ? -0.06 : 0.06;
      const sheet = snowMix('#b7b0a6', '#dfe7ed', pile.deep), rows = snowMix('#d9d6cf', '#ebf1f5', pile.deep); // deep snow buries the furrows
      quad(x + lx, y + 0.06, x + 0.94, y + 0.94, sn ? sheet : bare ? '#a98c5e' : '#96704a');
      if (ly < 0) quad(x + 0.06, y + ly, x + 0.94, y + 0.08, sn ? sheet : bare ? '#a98c5e' : '#96704a');
      for (let r = 0; r < 4; r++) quad(x + (lx < 0 ? -0.1 : 0.1), y + 0.12 + r * 0.21, x + 0.9, y + 0.2 + r * 0.21, sn ? rows : f.stage === 'harvested' ? '#dcc27c' : bare ? '#96784e' : '#7c5636');
      isoFieldState(g, f, sn, c.season, quad);
    }
  }
  eachPrint(cover, (X, Y, ox, oy, side, k, col) => { // prints in the snow, as on the pixel map
    const x = (X + ox + 0.5) / TILE, y = (Y + oy + 0.5) / TILE, z = w.tiles[Math.floor(y) * N + Math.floor(x)] === S.T.SAND ? -ISO_SAND : 0, r = k === 4 ? 0.13 : k === 1 ? 0.1 : 0.07;
    isoOval(g, isoX(x, y), isoY(x, y, z), res * r, res * r * 0.55, col);
  });
  Object.assign(ISO, keep);
}
// shore ice on the water: thick and white along the rocks, thinner farther out, cracked, rotten at the edge in mild weather
function isoIce(g, x, y, ring, wide) {
  const z = -ISO_DEPTH, h = S.hash(x, y, 141), o = 0.02, mild = wxNow() === 'clear' || wxNow() === 'fog';
  isoPoly(g, [isoPt(x - o, y - o, z), isoPt(x + 1 + o, y - o, z), isoPt(x + 1 + o, y + 1 + o, z), isoPt(x - o, y + 1 + o, z)], ring === 1 ? '#d3e1ea' : ring === 2 ? '#afc8d6' : '#86a9bc');
  const at = (u, v) => isoPt(x + u, y + v, z);
  if (h < 0.6) isoPoly(g, [at(0.15 + h * 0.5, 0.2), at(0.45 + h * 0.5, 0.25), at(0.4 + h * 0.5, 0.4), at(0.1 + h * 0.5, 0.35)], '#f1f7fa');
  if (h > 0.55) { g.strokeStyle = '#6f8fa3'; g.lineWidth = Math.max(1, ISO.a * 0.05); g.beginPath(); g.moveTo(...at(0.05, h)); g.lineTo(...at(0.45, h - 0.25)); g.lineTo(...at(0.95, h - 0.1)); g.stroke(); }
  if (mild && ring === wide && h > 0.35) isoOval(g, ...at(0.5, 0.5), ISO.a * 0.34, ISO.a * 0.17, '#2f6478');
}
// a mown strip of meadow: pale stubble in the sickle's rows, and the swath lying on it until it is carried home
function isoMown(g, x, y, sw) {
  const row = (v, wd, col) => isoPoly(g, [isoPt(x + 0.06, y + v, 0), isoPt(x + 0.94, y + v, 0), isoPt(x + 0.94, y + v + wd, 0), isoPt(x + 0.06, y + v + wd, 0)], col);
  for (let r = 0; r < 4; r++) row(0.08 + r * 0.24, 0.1, '#bcc77c');
  if (!sw) return;
  const col = sw.s && sw.d === 0 ? '#6c7844' : sw.d >= 1 ? '#d9c67c' : '#86ad52', hi = sw.t ? '#efe3ac' : sw.d >= 1 ? '#e8da9c' : '#a3c96a';
  for (const v of [0.18, 0.62]) for (let k = 0; k < 6; k++) {
    const u = 0.12 + k * 0.15, lift = sw.t ? 0.1 : 0.05;
    isoOval(g, isoX(x + u, y + v + 0.08), isoY(x + u, y + v + 0.08, lift), ISO.a * 0.14, ISO.a * (sw.t ? 0.11 : 0.08), k % 2 ? hi : col);
  }
}

// what lies on a field: clover on resting ground, muck, frost, fire, boar holes, rain, the sea, and a ditch along its low side
function isoFieldState(g, f, sn, season, quad) {
  const x = f.x, y = f.y, sown = f.stage === 'planted' || f.stage === 'ripe', open = !sown && !sn;
  const dots = (n, seed, r, colOf) => {
    for (let k = 0; k < n; k++) {
      const px_ = x + 0.12 + 0.76 * S.hash(x * 9 + k, y * 9 + seed, 67), py_ = y + 0.12 + 0.76 * S.hash(x * 9 + seed, y * 9 + k, 71);
      isoOval(g, isoX(px_, py_), isoY(px_, py_), ISO.a * r, ISO.a * r * 0.55, colOf(k));
    }
  };
  if (f.rs != null && f.stage === 'fallow' && !sn) {
    quad(x + 0.07, y + 0.07, x + 0.93, y + 0.93, season === 2 ? '#6f8f45' : '#77a24d');
    dots(9, 1, 0.09, (k) => (k % 2 ? '#5f8f43' : '#8ab55a'));
    if (season === 1) dots(7, 2, 0.04, (k) => (k % 3 ? '#eef0e2' : '#dba6bc')); // the clover in flower
  }
  if (f.mk && open && f.rs == null) dots(8, 3, 0.055, (k) => (f.wk ? (k % 2 ? '#4e5a26' : '#6a7434') : k % 2 ? '#3a2818' : '#4c3420'));
  if (f.root) dots(6, 4, 0.1, (k) => (k % 2 ? '#2e1e12' : '#8a6440'));
  if (f.burnt && f.stage === 'fallow') { quad(x + 0.07, y + 0.07, x + 0.93, y + 0.93, '#2c2420'); dots(8, 5, 0.06, () => '#4a3c32'); }
  if (f.fr != null && f.stage === 'fallow') dots(14, 6, 0.05, (k) => (k % 3 ? '#2a2620' : '#dde6ea')); // shoots killed by a late frost
  if (f.sa != null) { // the sea came over: water for a day, then a crust of salt
    const wet = w.t - f.sw < 30;
    quad(x + 0.04, y + 0.04, x + 0.96, y + 0.96, wet ? '#3c6c84' : '#8a8172');
    dots(10, 7, 0.07, (k) => (wet ? '#5d8ca2' : k % 4 ? '#eceae2' : '#4a5a34'));
  } else if (f.wl != null) { // rain standing in the furrows
    quad(x + 0.07, y + 0.07, x + 0.93, y + 0.93, f.wl >= S.WET_DROWN ? '#566a72' : '#64808a');
    dots(4, 8, 0.09, () => '#9db8c2');
  }
  if (f.dt != null && f.sa == null && w.t - f.dt < S.DITCH_GONE) {
    const sd = S.ditchSide(w, f), silt = w.t - f.dt >= S.DITCH_SILT, full = w.wet && w.wet.r >= 10 && !sn;
    const band = (m0, m1, col) => (sd === 0 ? quad(x + 1 - m1, y, x + 1 - m0, y + 1, col) : sd === 1 ? quad(x + m0, y, x + m1, y + 1, col) : sd === 2 ? quad(x, y + 1 - m1, x + 1, y + 1 - m0, col) : quad(x, y + m0, x + 1, y + m1, col));
    if (!silt) band(0.14, 0.24, sn ? '#cfc8be' : '#a57c52'); // the spoil thrown up on the inside
    band(0, 0.14, full ? (silt ? '#6b7a68' : '#5b7f90') : sn ? '#5a544c' : silt ? '#5c4a32' : '#33241a');
  }
}

// ---- things that stand up ----
let isoList = [];
const isoPush = (x, y, draw, bias = 0) => isoList.push({ d: x + y + bias, draw });

function isoShadow(x, y, r, z = 0) {
  isoOval(ctx, isoX(x, y) + ISO.a * r * 0.35, isoY(x, y, z) + ISO.a * r * 0.12, ISO.a * r, ISO.a * r * 0.46, 'rgba(20,35,30,0.22)');
}
// a box standing on the ground, centred on (x,y): the two faces the viewer can see, and its lid
function isoBox(x, y, hw, hd, z0, z1, col, lid) {
  const x0 = x - hw, x1 = x + hw, y0 = y - hd, y1 = y + hd;
  isoPoly(ctx, [isoPt(x0, y1, z0), isoPt(x1, y1, z0), isoPt(x1, y1, z1), isoPt(x0, y1, z1)], col);
  isoPoly(ctx, [isoPt(x1, y0, z0), isoPt(x1, y1, z0), isoPt(x1, y1, z1), isoPt(x1, y0, z1)], isoShade(col, 0.74));
  if (lid) isoPoly(ctx, [isoPt(x0, y0, z1), isoPt(x1, y0, z1), isoPt(x1, y1, z1), isoPt(x0, y1, z1)], lid);
}
// a gabled roof with its ridge running along x
function isoRoof(x, y, hw, hd, z, rise, col) {
  const x0 = x - hw, x1 = x + hw, y0 = y - hd, y1 = y + hd;
  const a = isoPt(x0, y, z + rise), b = isoPt(x1, y, z + rise);
  isoPoly(ctx, [isoPt(x0, y0, z), isoPt(x1, y0, z), b, a], isoShade(col, 1.12));
  isoPoly(ctx, [isoPt(x1, y0, z), b, isoPt(x1, y1, z)], isoShade(col, 0.6));
  isoPoly(ctx, [a, b, isoPt(x1, y1, z), isoPt(x0, y1, z)], col);
  ctx.strokeStyle = isoShade(col, 0.66); ctx.lineWidth = Math.max(1, ISO.a * 0.07);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
// a thatched roof, with the snow lying on it: a thin sheet that leaves the eaves bare, then a slab hanging out over them
function isoThatch(x, y, hw, hd, z, rise, col, snow) {
  isoRoof(x, y, hw, hd, z, rise, col);
  if (!snow) return;
  const f = 0.78 + 0.3 * pile.deep, th = 0.03 + 0.11 * pile.deep, x0 = x - hw, x1 = x + hw + 0.03 * pile.deep, top = z + rise, ez = z + rise * (1 - f);
  isoPoly(ctx, [isoPt(x0, y - hd * f, ez + th), isoPt(x1, y - hd * f, ez + th), isoPt(x1, y, top + th), isoPt(x0, y, top + th)], '#fafcfd');
  for (const s of [-1, 1]) isoPoly(ctx, [isoPt(x1, y, top), isoPt(x1, y, top + th), isoPt(x1, y + s * hd * f, ez + th), isoPt(x1, y + s * hd * f, ez)], '#b9c8d6');
  isoPoly(ctx, [isoPt(x0, y, top + th), isoPt(x1, y, top + th), isoPt(x1, y + hd * f, ez + th), isoPt(x0, y + hd * f, ez + th)], SNOW_COL);
  isoPoly(ctx, [isoPt(x0, y + hd * f, ez + th), isoPt(x1, y + hd * f, ez + th), isoPt(x1, y + hd * f, ez), isoPt(x0, y + hd * f, ez)], SNOW_SHADE);
}
// icicles along the front eave, longer every day the cold lasts
function isoIcicles(id, x, y, hw, hd, z) {
  const n = Math.round(hw * 20), a = ISO.a;
  for (let k = 0; k < n; k++) {
    const h = S.hash(id, k, 139), len = pile.ice * (0.06 + 0.2 * h * h);
    if (h < 0.3) continue;
    const [sx, sy] = isoPt(x - hw + (k + 0.5) * (2 * hw / n), y + hd, z + 0.01);
    isoPoly(ctx, [[sx - a * 0.025, sy], [sx + a * 0.025, sy], [sx, sy + a * len]], '#d3ecf9');
  }
}
// a drift against a wall: shaded underneath, rounded on top
function isoDrift(x, y, r, h) {
  const sx = isoX(x, y), sy = isoY(x, y), a = ISO.a;
  ctx.beginPath(); ctx.moveTo(sx - r * a, sy); ctx.quadraticCurveTo(sx - r * a * 0.6, sy - h * 1.1 * a, sx - r * a * 0.1, sy - h * a); ctx.quadraticCurveTo(sx + r * a * 0.4, sy - h * 0.8 * a, sx + r * a, sy);
  ctx.quadraticCurveTo(sx, sy + r * a * 0.5, sx - r * a, sy); ctx.fillStyle = SNOW_SHADE; ctx.fill();
  isoOval(ctx, sx - r * a * 0.12, sy - h * a * 0.45, r * a * 0.72, h * a * 0.42, pile.on ? '#f8fbfd' : '#e2e9ee');
}
function isoHouseDrifts(b, x, y, lived) {
  const k = (n) => pile.drift * (0.75 + 0.45 * S.hash(b.id, n, 149));
  isoDrift(x + 0.44, y - 0.08, 0.28 + 0.14 * k(1), 0.2 * k(1));
  isoDrift(x - 0.26, y + 0.38, 0.24 + 0.14 * k(2), 0.19 * k(2));
  if (lived) isoDrift(x + 0.31, y + 0.37, 0.16 + 0.08 * k(3), 0.12 * k(3));
  else isoDrift(x + 0.06, y + 0.38, 0.34 + 0.14 * k(3), 0.26 * k(3)); // nobody lives here: across the door
}
function isoCone(x, y, r, z0, z1, col) {
  const cx = isoX(x, y), by = isoY(x, y, z0), ty = isoY(x, y, z1), rx = r * ISO.a;
  ctx.beginPath(); ctx.moveTo(cx - rx, by); ctx.lineTo(cx, ty); ctx.lineTo(cx, by + rx * 0.45); ctx.quadraticCurveTo(cx - rx * 0.7, by + rx * 0.4, cx - rx, by);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + rx, by); ctx.lineTo(cx, ty); ctx.lineTo(cx, by + rx * 0.45); ctx.quadraticCurveTo(cx + rx * 0.7, by + rx * 0.4, cx + rx, by);
  ctx.fillStyle = isoShade(col, 0.74); ctx.fill();
}

const isoTrunk = (x, y) => [x + 0.35 + 0.3 * S.hash(x * 7, y * 7, 5), y + 0.35 + 0.3 * S.hash(x, y, 9)]; // where in its tile a tree stands
function isoTree(x, y, size, pal, snow, season, now) {
  const h = S.hash(x * 7, y * 7, 5), [px_, py_] = isoTrunk(x, y);
  const k = 0.4 + 0.45 * Math.min(1, size), a = ISO.a;
  const [wx] = windV(), sway = Math.sin(now / 900 + h * 20) * (wxNow() === 'storm' ? 0.12 : 0.025) * (wx || 1);
  isoShadow(px_, py_, 0.42 * k);
  isoBox(px_, py_, 0.05, 0.05, 0, 0.35 * k, '#6e4c30');
  const col = isoShade(pal.tree, 0.95 + 0.3 * S.hash(x, y, 13));
  if (h < 0.35) { // fir
    for (let j = 0; j < 3; j++) isoCone(px_ + sway * j, py_ - sway * j, (0.44 - j * 0.1) * k, (0.22 + j * 0.34) * k, (0.85 + j * 0.34) * k, col);
    if (snow) isoCone(px_ + sway * 2, py_ - sway * 2, 0.15 * k, 1.22 * k, 1.53 * k, '#f4f8fb');
    if (snow && pile.deep > 0.2) for (const [u, v] of [[-0.24, 0.34], [0.12, 0.3], [-0.14, 0.68], [0.16, 0.66]]) isoOval(ctx, isoX(px_, py_) + u * k * a, isoY(px_, py_, v * k + 0.02), 0.13 * k * a, (0.03 + 0.04 * pile.deep) * k * a, '#f4f8fb'); // the boughs bent under it
  } else { // round crown; bare in winter
    const cx = isoX(px_ + sway, py_ - sway), cy = isoY(px_, py_, 0.75 * k), r = a * 0.42 * k;
    if (season === 3) {
      ctx.strokeStyle = '#6e4c30'; ctx.lineWidth = Math.max(1, a * 0.07);
      ctx.beginPath();
      for (const [dx, dy] of [[-0.9, -0.5], [0.9, -0.6], [0, -1.1]]) { ctx.moveTo(isoX(px_, py_), isoY(px_, py_, 0.3 * k)); ctx.lineTo(cx + dx * r, cy + dy * r); }
      ctx.stroke();
      if (snow) { // a white line along the top of every branch
        ctx.strokeStyle = '#f4f8fb'; ctx.lineWidth = Math.max(0.6, a * (0.035 + 0.04 * pile.deep)); ctx.beginPath();
        for (const [dx, dy] of [[-0.9, -0.5], [0.9, -0.6]]) { const bx = isoX(px_, py_), by = isoY(px_, py_, 0.3 * k), up = a * 0.05; ctx.moveTo(bx + (cx + dx * r - bx) * 0.3, by + (cy + dy * r - by) * 0.3 - up); ctx.lineTo(cx + dx * r, cy + dy * r - up); }
        ctx.stroke();
      }
      return;
    }
    isoOval(ctx, cx, cy, r, r * 0.95, isoShade(col, 0.76));
    isoOval(ctx, cx - r * 0.16, cy - r * 0.18, r * 0.82, r * 0.76, col);
    isoOval(ctx, cx - r * 0.34, cy - r * 0.38, r * 0.34, r * 0.3, isoShade(col, 1.16));
  }
}

function isoHouse(b, pal, snow, burning, lived) {
  const x = b.x + 0.5, y = b.y + 0.5, p = Math.min(1, b.progress == null ? 1 : b.progress);
  const tall = S.hash(b.id, 1, 41), walls = ['#eadbb8', '#e3c9a4', '#d9d3bd', '#e8cfa9'][b.id % 4];
  isoShadow(x, y, 0.72);
  if (p < 1) { // a frame going up
    isoBox(x, y, 0.36, 0.3, 0, 0.06, '#8a6a46', '#a07c52');
    for (const [dx, dy] of [[-0.34, -0.28], [0.34, -0.28], [-0.34, 0.28], [0.34, 0.28]]) isoBox(x + dx, y + dy, 0.035, 0.035, 0, 0.15 + p * 0.55, '#9a6a3c', '#c08a52');
    return;
  }
  const z = 0.5 + tall * 0.12;
  if (b.dmg) return isoTorn(b, x, y, z, walls);
  isoBox(x, y, 0.38, 0.31, 0, z, walls);
  const wall = (x0, x1, z0, z1, col) => isoPoly(ctx, [isoPt(x0, y + 0.312, z0), isoPt(x1, y + 0.312, z0), isoPt(x1, y + 0.312, z1), isoPt(x0, y + 0.312, z1)], col);
  wall(x - 0.06, x + 0.1, 0, 0.32, '#6a4427');
  wall(x - 0.28, x - 0.16, 0.18, 0.34, '#4a4438');
  wall(x + 0.2, x + 0.32, 0.18, 0.34, '#4a4438');
  const roof = ['#c2553c', '#b98a3e', '#a8473a', '#c9a24e'][(b.id >> 1) % 4];
  isoThatch(x, y, 0.47, 0.42, z, 0.4 + tall * 0.1, burning ? '#3a2a22' : roof, snow && !burning);
  isoBox(x + 0.2, y - 0.14, 0.06, 0.06, z + 0.1, z + 0.55, '#8d8478', '#5a534b');
  const dye = dyeCol(b.id);
  if (dye && !burning) wall(x - 0.36, x - 0.3, 0.08, 0.42, dye); // a strip of dyed cloth on the wall
  if (pile.ice && lived && !burning) isoIcicles(b.id, x, y, 0.45, 0.42, z); // the hearth melts the snow on the thatch, and it freezes again at the eaves
  if (pile.drift) isoHouseDrifts(b, x, y, lived);
  if (b.tie) isoRoped(b, 0.47, 0.42, z, 0.4 + tall * 0.1);
}

// the thatch went with a gale or a fire: bare rafters over an open house, dark inside
function isoTorn(b, x, y, z, walls) {
  isoBox(x, y, 0.38, 0.31, 0, z, b.burnt ? isoShade(walls, 0.62) : walls, '#33261c');
  isoPoly(ctx, [isoPt(x - 0.06, y + 0.312, 0), isoPt(x + 0.1, y + 0.312, 0), isoPt(x + 0.1, y + 0.312, 0.32), isoPt(x - 0.06, y + 0.312, 0.32)], '#6a4427');
  const line = (...pts) => pts.forEach(([px_, py_, pz], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, isoX(px_, py_), isoY(px_, py_, pz)));
  ctx.strokeStyle = b.burnt ? '#1f1814' : '#9a6a3c'; ctx.lineWidth = Math.max(1, ISO.a * 0.07);
  ctx.beginPath();
  for (const dx of [-0.38, -0.13, 0.13, 0.38]) line([x + dx, y - 0.31, z], [x + dx, y, z + 0.4], [x + dx, y + 0.31, z]);
  line([x - 0.38, y, z + 0.4], [x + 0.38, y, z + 0.4]);
  ctx.stroke();
  if (b.burnt === 2) isoOval(ctx, isoX(x, y + 0.62), isoY(x, y + 0.62), ISO.a * 0.42, ISO.a * 0.17, '#2a2420'); // the burning thatch, dragged off with the hook
}
function isoStraw(b) { // wisps of it strewn down the wind from the walls
  if (!(b.dmg >= 2) || b.burnt) return;
  const [vx, vy] = WIND_V[b.dmg - 2];
  for (let k = 0; k < 9; k++) {
    const d = 0.7 + k * 0.24, j = (S.hash(b.id, k, 83) - 0.5) * (0.5 + k * 0.12), x = b.x + 0.5 + vx * d + (vy ? j : 0), y = b.y + 0.5 + vy * d + (vx ? j : 0);
    if (!isoWet(x, y)) isoPush(x, y, () => isoOval(ctx, isoX(x, y), isoY(x, y, 0.02), ISO.a * (0.15 - k * 0.008), ISO.a * 0.05, k % 3 ? '#d9bd6c' : '#b59a52'), -0.4);
  }
}

// a storm is called: two ropes over the thatch, a stone hanging from each below the eaves
function isoRoped(b, hw, hd, z, rise) {
  const x = b.x + 0.5, y = b.y + 0.5, a = ISO.a;
  ctx.strokeStyle = '#3e2e1e'; ctx.lineWidth = Math.max(1, a * 0.06);
  for (const dx of [-0.55 * hw, 0.55 * hw]) {
    const top = isoPt(x + dx, y, z + rise), eave = isoPt(x + dx, y + hd, z), end = isoPt(x + dx, y + hd, z - 0.16);
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(eave[0], eave[1]); ctx.lineTo(end[0], end[1]); ctx.stroke();
    isoOval(ctx, end[0], end[1], a * 0.08, a * 0.07, '#6a675f');
    isoOval(ctx, end[0] - a * 0.02, end[1] - a * 0.02, a * 0.05, a * 0.04, '#a5a198');
  }
}

// a sworn house: green rags on the four pegs while one pair of hands raises it, then a bough over the door
function isoSworn(b) {
  const x = b.x + 0.5, y = b.y + 0.5, a = ISO.a;
  if (b.progress < 1) {
    for (const [dx, dy] of [[-0.44, -0.4], [0.44, -0.4], [-0.44, 0.4], [0.44, 0.4]]) {
      isoBox(x + dx, y + dy, 0.02, 0.02, 0, 0.26, '#9a6a3c');
      isoPoly(ctx, [isoPt(x + dx, y + dy, 0.26), isoPt(x + dx + 0.16, y + dy, 0.22), isoPt(x + dx, y + dy, 0.14)], '#6fd08c');
    }
    return;
  }
  for (let k = 0; k < 7; k++) { // leaves along a bent bough, light in the middle
    const u = (k - 3) / 3, [ex, ey] = isoPt(x + 0.02 + u * 0.24, y + 0.34, 0.44 - u * u * 0.09);
    isoOval(ctx, ex, ey, a * 0.08, a * 0.06, k % 2 ? '#6fd08c' : '#4f9a5a');
  }
}

// the first sheaf of the harvest, hung ears down over the door
function isoSheaf(b) {
  const x = b.x + 0.52, y = b.y + 0.98, a = ISO.a, at = (dx, z) => isoPt(x + dx, y, z);
  isoPoly(ctx, [at(-0.09, 0.74), at(0.09, 0.74), at(0.03, 0.6), at(-0.03, 0.6)], '#d9a93c');
  isoPoly(ctx, [at(-0.03, 0.6), at(0.03, 0.6), at(0.17, 0.3), at(-0.17, 0.3)], '#f2cc5a');
  for (const dx of [-0.13, 0, 0.13]) { const [ex, ey] = at(dx, 0.3); isoOval(ctx, ex, ey, a * 0.05, a * 0.08, '#ffe48a'); }
  const [rx, ry] = at(0, 0.6);
  isoOval(ctx, rx, ry, a * 0.06, a * 0.035, '#e8493a');
}

// the hens by the door, and feathers where the fox has been
function isoHens(b, snow) {
  const a = ISO.a;
  if (S.feathersAt(w, b.id)) for (let k = 0; k < 8; k++) { const x = b.x + 0.15 + S.hash(b.id, k, 71) * 0.8, y = b.y + 0.95 + S.hash(b.id, k, 73) * 0.35; isoOval(ctx, isoX(x, y), isoY(x, y, 0.02), a * 0.045, a * 0.022, snow ? '#a8784a' : '#f4efe2'); }
  if (!henOut(snow)) return;
  for (const o of henSpots(b)) {
    const x = b.x + 0.1 + o.x * 0.8, y = b.y + 0.95 + o.y * 0.3, sx = isoX(x, y), sy = isoY(x, y), f = o.x > 0.5 ? 1 : -1;
    isoOval(ctx, sx, sy - a * 0.06, a * 0.085, a * 0.06, o.brown ? HEN_BROWN : HEN);
    isoOval(ctx, sx + f * a * 0.075, sy - a * 0.13, a * 0.035, a * 0.04, o.brown ? HEN_BROWN : HEN);
    isoOval(ctx, sx + f * a * 0.075, sy - a * 0.17, a * 0.022, a * 0.018, '#d8433a');
  }
}

// the henhouse by the door: a wattle box on stakes with a thatch lid, its hatch dark while it stands open
function isoCoop(b, snow) {
  const x = b.x + 0.84, y = b.y + 1.12, at = (dx, z) => isoPt(x + dx, y + 0.13, z);
  for (const [dx, dy] of [[-0.14, 0.1], [0.14, 0.1], [0.14, -0.1]]) isoBox(x + dx, y + dy, 0.02, 0.02, 0, 0.08, '#5a3e26');
  isoBox(x, y, 0.18, 0.13, 0.07, 0.28, '#b0804c');
  isoBox(x, y, 0.21, 0.16, 0.28, 0.34, snow ? '#eef3f7' : '#d5ae55');
  isoPoly(ctx, [at(-0.07, 0.24), at(0.07, 0.24), at(0.07, 0.08), at(-0.07, 0.08)], hatchOpen(b.id, snow) ? '#1a100a' : '#ecd9a8');
}

// a dry spell: a jar under the drip of the eaves, water at the brim once it has rained
function isoEaveJar(b, n) {
  const [x, y] = isoPt(b.x + 0.18, b.y + 1, 0), a = ISO.a;
  isoOval(ctx, x, y - a * 0.1, a * 0.13, a * 0.15, '#a0623a');
  isoOval(ctx, x - a * 0.04, y - a * 0.13, a * 0.05, a * 0.07, '#c98656');
  isoOval(ctx, x, y - a * 0.24, a * 0.1, a * 0.05, n ? '#8fc4ec' : '#3a1e12');
}

function isoGranary(b, snow) {
  const x = b.x + 0.5, y = b.y + 0.5;
  isoShadow(x, y, 0.66);
  for (const [dx, dy] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) isoBox(x + dx, y + dy, 0.045, 0.045, 0, 0.24, '#6e4c30');
  isoBox(x, y, 0.33, 0.33, 0.22, 0.66, '#b0804c');
  isoCone(x, y, 0.56, 0.62, 1.3, '#d5ae55');
  if (snow) { const f = 0.74 + 0.3 * pile.deep; isoCone(x, y, 0.56 * f, 1.3 - 0.68 * f + 0.02, 1.32 + 0.1 * pile.deep, SNOW_COL); }
}

function isoHall(St, snow) {
  const x = St.hx + 1.5, y = St.hy + 1, p = S.hallBuilt(w) ? 1 : 0.2;
  isoShadow(x, y, 1.9);
  if (p < 1) { isoBox(x, y, 1.35, 0.8, 0, 0.1, '#8a6a46', '#a07c52'); return; }
  isoBox(x, y, 1.38, 0.78, 0, 0.7, '#dcc08c');
  for (const dx of [-1, -0.55, 0.55, 1]) isoPoly(ctx, [isoPt(x + dx - 0.1, y + 0.785, 0.22), isoPt(x + dx + 0.1, y + 0.785, 0.22), isoPt(x + dx + 0.1, y + 0.785, 0.48), isoPt(x + dx - 0.1, y + 0.785, 0.48)], '#4a4438');
  isoPoly(ctx, [isoPt(x - 0.18, y + 0.787, 0), isoPt(x + 0.18, y + 0.787, 0), isoPt(x + 0.18, y + 0.787, 0.5), isoPt(x - 0.18, y + 0.787, 0.5)], '#6a4427');
  isoThatch(x, y, 1.55, 0.94, 0.7, 0.85, '#a8863f', snow);
  if (pile.ice) isoIcicles(3, x, y, 1.5, 0.94, 0.7);
}
// the long fire inside: bright in the shutters and the door on the longest night or at a wake, banked and red on a bitter night
function isoHallLit(St, full, now) {
  const x = St.hx + 1.5, y = St.hy + 1.79, f = Math.sin(now / 170), col = full ? (f > 0.4 ? '#ffe08a' : f < -0.4 ? '#f5a640' : '#ffcf6a') : '#c8642a';
  const pane = (x0, x1, z0, z1) => isoPoly(ctx, [isoPt(x0, y, z0), isoPt(x1, y, z0), isoPt(x1, y, z1), isoPt(x0, y, z1)], col);
  for (const dx of [-1, -0.55, 0.55, 1]) pane(x + dx - 0.08, x + dx + 0.08, 0.24, 0.46);
  if (full) pane(x - 0.15, x + 0.15, 0, 0.47);
  isoSmoke(x, y - 0.79, 1.5, now, 41, full ? 0.6 : 0.3);
}

function isoCrop(f, snow, now) {
  if (snow) return;
  const ripe = f.stage === 'ripe';
  if (!ripe && f.stage !== 'planted') return;
  const g = ripe ? 1 : Math.max(0.15, f.growth || 0), a = ISO.a;
  ctx.lineWidth = Math.max(1, a * 0.07);
  const sl = S.soilOf(f), gap = sl < S.SOIL_TIRED ? (S.SOIL_TIRED + 5 - sl) / 40 : 0, thin = (r, k) => gap > 0 && S.hash(f.x * 4 + k, f.y * 4 + r, 59) < gap; // tired soil: gaps in the rows
  ctx.strokeStyle = ripe ? '#e2b73e' : f.mk ? (g > 0.7 ? '#8fb032' : '#459a40') : g > 0.7 ? '#a9c23f' : '#62a84a';
  const lean = f.flat ? a * 0.2 : Math.sin(now / 700 + f.x + f.y) * a * 0.04, tall = a * (f.flat ? 0.06 : 0.34 * g);
  ctx.beginPath();
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    if (thin(r, k)) continue;
    const gx = isoX(f.x + 0.14 + k * 0.24, f.y + 0.16 + r * 0.21), gy = isoY(f.x + 0.14 + k * 0.24, f.y + 0.16 + r * 0.21);
    ctx.moveTo(gx, gy); ctx.lineTo(gx + lean, gy - tall);
  }
  ctx.stroke();
  if (ripe) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    if (thin(r, k)) continue;
    const x = f.x + 0.14 + k * 0.24, y = f.y + 0.16 + r * 0.21;
    isoOval(ctx, isoX(x, y) + lean, isoY(x, y) - tall, a * 0.05, a * 0.08, '#f7d96c');
  }
  if (f.ru != null && f.rg == null) for (let k = 0; k < 5 + Math.round((f.rl || 0) * 20); k++) { // orange flecks of rust
    const x = f.x + 0.1 + 0.8 * S.hash(f.x * 16 + k, f.y, 57), y = f.y + 0.1 + 0.8 * S.hash(f.x, f.y * 16 + k, 57);
    isoOval(ctx, isoX(x, y) + lean, isoY(x, y) - tall * 0.7, a * 0.05, a * 0.05, k % 2 ? '#c8641e' : '#e08a2c');
  }
}

// one length of post-and-rail
function isoRail(x1, y1, x2, y2, h, bias) {
  isoPush((x1 + x2) / 2, (y1 + y2) / 2, () => {
    ctx.strokeStyle = '#7a5232'; ctx.lineWidth = Math.max(1, ISO.a * 0.08);
    ctx.beginPath(); ctx.moveTo(isoX(x1, y1), isoY(x1, y1)); ctx.lineTo(isoX(x1, y1), isoY(x1, y1, h));
    for (const z of [h * 0.47, h * 0.85]) { ctx.moveTo(isoX(x1, y1), isoY(x1, y1, z)); ctx.lineTo(isoX(x2, y2), isoY(x2, y2, z)); }
    ctx.stroke();
    if (pile.on) { ctx.strokeStyle = SNOW_COL; ctx.beginPath(); ctx.moveTo(isoX(x1, y1), isoY(x1, y1, h * 0.85 + 0.05)); ctx.lineTo(isoX(x2, y2), isoY(x2, y2, h * 0.85 + 0.05)); ctx.stroke(); } // a white line along the top rail
  }, bias);
}
// hawthorn hedges and wattle fences on the outer edges of each closed block of fields
function isoEdges(season, cover, seen) {
  const at = (key) => new Set(w.fields.filter((f) => (key === 'hg' ? f.hg != null : f.fence)).map((f) => f.y * N + f.x));
  const hedged = at('hg'), fenced = at('fence'), doy = S.clock(w.t).doy;
  const sides = (f, set, m) => { // the back edges first in the order of depth, so the grain stands in front of them
    const { x, y } = f, i = y * N + x, out = [];
    if (y === 0 || !set.has(i - N)) out.push([x, y + m, x + 1, y + m, -0.25]);
    if (x === 0 || !set.has(i - 1)) out.push([x + m, y, x + m, y + 1, -0.25]);
    if (!set.has(i + N)) out.push([x, y + 1 - m, x + 1, y + 1 - m, -0.15]);
    if (x === N - 1 || !set.has(i + 1)) out.push([x + 1 - m, y, x + 1 - m, y + 1, -0.15]);
    return out;
  };
  for (const f of w.fields) {
    if (!seen(f.x, f.y)) continue;
    if (f.hg != null) for (const e of sides(f, hedged, 0.05)) isoPush((e[0] + e[2]) / 2, (e[1] + e[3]) / 2, () => isoHedge(f, e, season, doy, snowAt(cover, f.x, f.y)), e[4]);
    if (f.fence) for (const [x1, y1, x2, y2, bias] of sides(f, fenced, 0.02)) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; isoRail(x1, y1, mx, my, 0.26, bias); isoRail(mx, my, x2, y2, 0.26, bias); }
  }
}
function isoHedge(f, [x1, y1, x2, y2], season, doy, snow) {
  const a = ISO.a, age = (w.t - f.hg) / S.HEDGE_GROW, holey = f.gp != null && w.t >= f.gp, laid = f.ly != null && w.t - f.ly < S.HEDGE_GROW / 3;
  const bare = season === 3, leaf = bare ? '#6b5757' : age < 1 ? '#6f9a48' : season === 2 ? '#5f7a38' : '#44743a', dark = bare ? '#4a3a3e' : '#2f5630', n = age < 1 ? 4 : 5;
  const stick = (x, y, z, col, dx = 0) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, a * 0.06); ctx.beginPath(); ctx.moveTo(isoX(x, y), isoY(x, y)); ctx.lineTo(isoX(x, y) + dx * a, isoY(x, y, z)); ctx.stroke(); };
  if (age >= 1 && !holey && !laid) { ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, a * 0.2); ctx.beginPath(); ctx.moveTo(isoX(x1, y1), isoY(x1, y1, 0.09)); ctx.lineTo(isoX(x2, y2), isoY(x2, y2, 0.09)); ctx.stroke(); } // the thick foot of it
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, h = S.hash(Math.round(x * 20), Math.round(y * 20), 41);
    if (age < 1 / 3) { stick(x, y, 0.12, '#7a6644'); continue; } // slips heeled in a row
    if (laid) { stick(x, y, 0.24, '#9a7a4e'); stick(x, y, 0.14, bare ? '#6b5757' : '#5d8a40', x2 > x1 ? 0.22 : -0.22); continue; } // staked, the stems bent over
    if (holey && h < 0.45) { stick(x, y, 0.2, '#8a7e74'); continue; }
    const r = age < 1 ? 0.07 + age * 0.04 : 0.13 + h * 0.03, sx = isoX(x, y), sy = isoY(x, y, r * 1.1);
    isoOval(ctx, sx, sy, a * r, a * r * 1.05, dark);
    isoOval(ctx, sx - a * r * 0.15, sy - a * r * 0.25, a * r * 0.78, a * r * 0.75, leaf);
    if (snow) isoOval(ctx, sx, sy - a * r * 0.6, a * r * 0.75, a * r * 0.42, '#f1f5f8');
    else if (age >= 1 && season === 0 && doy >= 55) for (const [dx, dy] of [[-0.4, -0.4], [0.3, -0.6], [0.2, 0]]) isoOval(ctx, sx + dx * a * r, sy + dy * a * r, a * 0.035, a * 0.03, '#f6f3e8'); // may blossom
    else if (age >= 1 && season === 2) for (const [dx, dy] of [[-0.45, -0.1], [0.35, -0.45]]) isoOval(ctx, sx + dx * a * r, sy + dy * a * r, a * 0.03, a * 0.03, '#c23a2c'); // haws
  }
}

// half the height of a grown body on the screen: large enough to read from far off, and in scale with the doors seen close
const isoTall = () => ISO.a * 0.5 * (1 - 0.22 * Math.min(1, Math.max(0, (ISO.a - 14) / 16)));
// legs, a tunic, a head and hair: sx, sy the feet on the screen, u half the body's height
// and lean how far they stoop to the side they face (in units of u)
function isoBody(sx, sy, u, step, tunic, hair, lean = 0) {
  ctx.strokeStyle = '#3b332c'; ctx.lineWidth = Math.max(1, u * 0.24); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - u * 0.14, sy - u * 0.6); ctx.lineTo(sx - u * 0.18 + step, sy); ctx.moveTo(sx + u * 0.14, sy - u * 0.6); ctx.lineTo(sx + u * 0.18 - step, sy); ctx.stroke();
  ctx.lineCap = 'butt';
  const l = lean * u, dip = Math.abs(l) * 0.4, hx = sx + l * 1.4;
  isoPoly(ctx, [[sx - u * 0.48, sy - u * 0.45], [sx + u * 0.48, sy - u * 0.45], [sx + l + u * 0.26, sy - u * 1.45 + dip], [sx + l - u * 0.26, sy - u * 1.45 + dip]], tunic);
  isoOval(ctx, hx, sy - u * 1.75 + dip * 1.5, u * 0.36, u * 0.36, '#f1c9a5');
  ctx.beginPath(); ctx.arc(hx, sy - u * 1.8 + dip * 1.5, u * 0.38, Math.PI, 0); ctx.fillStyle = hair; ctx.fill();
}
// an old one's stick, its foot at sx, sy
function isoStick(sx, sy, u) {
  ctx.strokeStyle = '#b49a6a'; ctx.lineWidth = Math.max(1, u * 0.16); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - u * 0.12, sy - u * 1.15); ctx.stroke(); ctx.lineCap = 'butt';
}
// ---- hands and tools: the same trades as work() in render.js, drawn in strokes ----
const ISO_SKIN = '#f1c9a5', ISO_WOOD = '#7a4e2c', ISO_IRON = '#dfe3e4', ISO_CLOD = '#5f4128';
// how far each trade bends over its work
const ISO_STOOP = { harvest: 0.42, rogue: 0.42, glean: 0.45, herb: 0.42, hay: 0.2, clay: 0.4, lay: 0.35, hedge: 0.3, thorn: 0.25, muck: 0.12, wrack: 0.3, cheese: 0.3, forage: 0.3, plant: 0.12, spur: 0.35, turn: 0.2, pan: 0.2, tend: 0.3, shape: 0.25, pare: 0.4, ditch: 0.2, street: 0.25 };
// the work as it is drawn: some tasks share one pose
function isoTrade(p, moving, age) {
  const t = p.task, spins = !moving && !p.sick && ((age >= 7 && age < 14) || age >= 55) && S.spinning(w);
  if (!t) return p.lg > 0 && moving ? 'logs' : w.heal && w.heal.id === p.id ? 'heal' : spins ? 'spin' : null;
  if (p.lg > 0 && moving) return 'logs';
  if (t.k === 'well') return t.key === 'wl1' ? 'rope' : 'well';
  return t.k === 'split' || t.k === 'dig' ? 'chop' : t.k === 'shed' || t.k === 'hall' || t.k === 'thatch' ? 'build' : t.k === 'idle' ? (spins ? 'spin' : null) : t.k;
}
// 1 to the right of the screen, -1 to the left: toward the water, the loom, the vat or the flames, else each their own way
function isoFacing(p, x, y, k, moving) {
  const at = (r) => (r ? [r.x / TILE + 0.4, r.y / TILE + 0.4] : null), t = p.task;
  const q = moving ? [x + p.x - p.px, y + p.y - p.py] : k === 'weave' ? at(loomRect()) : k === 'brew' ? at(vatRect()) : k === 'fish' ? isoShoreBy(x, y) : k === 'blaze' ? [(t.o % N) + 0.5, Math.floor(t.o / N) + 0.5] : null;
  const d = q ? q[0] - q[1] - x + y : 0;
  return Math.abs(d) > 0.05 ? (d > 0 ? 1 : -1) : k !== 'spin' && p.id & 1 ? 1 : -1; // the stick is in the right hand, so the spindle hangs from the left
}
function isoShoreBy(x, y) { // the water beside a fisher
  for (const [a, b] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) if (isoWet(x + a, y + b)) return [x + a, y + b];
  return null;
}
// strokes in body units: x to the side they face, y up from the feet, 1 is half their height
function isoPen(sx, sy, u, f, lean, sleeve) {
  const P = (x, y) => [sx + x * u * f, sy - y * u];
  const line = (col, wd, ...pts) => {
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, u * wd); ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < pts.length; i++) ctx[i ? 'lineTo' : 'moveTo'](...P(pts[i][0], pts[i][1]));
    ctx.stroke(); ctx.lineCap = 'butt';
  };
  const dot = (x, y, rx, ry, col) => isoOval(ctx, ...P(x, y), u * rx, u * ry, col);
  return {
    line, dot, at: P,
    poly: (col, ...pts) => isoPoly(ctx, pts.map((q) => P(q[0], q[1])), col),
    arm: (x, y) => { line(sleeve, 0.2, [lean + 0.12, 1.3 - lean * 0.4], [x, y]); dot(x, y, 0.13, 0.13, ISO_SKIN); },
    shaft: (x, y, ang, len, col = ISO_WOOD, back = 0.3) => { // a handle through the hands at (x, y); gives back its far end
      const c = Math.cos(ang), s = Math.sin(ang);
      line(col, 0.13, [x - c * back, y - s * back], [x + c * len, y + s * len]);
      return [x + c * len, y + s * len];
    },
    fly: (x, y, k, n, col) => { // what jumps from a blow: k 0..1 since it landed
      if (k >= 0) for (let i = 0; i < n; i++) dot(x + k * (0.25 + i * 0.35), y + Math.sin(Math.PI * Math.min(1, k * 1.2)) * (0.45 + 0.25 * (i % 2)) - k * 0.2, 0.09, 0.07, col);
    },
  };
}
// one blow every ms: slowly up, fast down, then a rest. a is the angle of the handle, k 0..1 since it landed (-1 before)
function isoBlow(now, id, ms, up, down) {
  const t = (now / ms + id * 0.37) % 1;
  if (t < 0.5) return { a: down + (up - down) * Math.sin(t * Math.PI), k: -1 };
  if (t < 0.64) return { a: up + (down - up) * ((t - 0.5) / 0.14) ** 2, k: -1 };
  return { a: down, k: (t - 0.64) / 0.36 };
}
const isoBeat = (now, id, ms) => Math.sin((now / ms + id * 0.37) * Math.PI * 2); // to and fro, -1..1

// things worn or carried behind the body
function isoBack(g, p, k, age, moving, now) {
  const t = p.task || {};
  if (k === 'muck' || k === 'wrack') { // a basket on the back, or set down at the feet
    const bx = moving ? -0.5 : -0.75, by = moving ? 1 : 0.2;
    g.poly('#8a5a32', [bx - 0.28, by - 0.25], [bx + 0.28, by - 0.25], [bx + 0.36, by + 0.35], [bx - 0.36, by + 0.35]);
    if (k === 'muck' || t.b || !moving) g.dot(bx, by + 0.37, 0.34, 0.16, k === 'muck' ? '#3d2a19' : WEED);
  } else if (k === 'water' && t.b && !w.techs.includes('pottery')) g.dot(-0.4, 1.05, 0.34, 0.5, '#5a3d24'); // a fat skin of water
  else if (k === 'water' && !t.b) g.dot(-0.42, 0.95, 0.16, 0.34, '#6b4a2c'); // an empty one
  else if (k === 'hay' && !moving) for (const x of [-0.9, -0.6, -0.3]) g.dot(x, 0.03, 0.2, 0.08, '#c9b46a'); // the swathe lying behind
}
// on the way: the load, or the tool over the shoulder
function isoCarry(g, p, k, age, now) {
  const t = p.task || {}, bob = Math.sin(now / 90 + p.id) * 0.04;
  const over = (head) => { const e = g.shaft(0.15, 1.15, 2.35, 0.95, ISO_WOOD, 0.55); g.arm(0.45, 0.95); head(e); };
  if (k === 'logs') {
    for (const [y, c] of [[1.5, '#6e4a2c'], [1.68, '#7d5632']]) { g.line(c, 0.2, [-1, y + bob], [1, y + bob + 0.06]); g.dot(1, y + bob + 0.06, 0.1, 0.1, '#d9ac74'); }
    g.arm(0.4, 1.45);
  } else if (k === 'water' && t.b && w.techs.includes('pottery')) { // a full jar on the head, one hand up to it
    g.dot(0, 2.42 + bob, 0.34, 0.34, '#a8643a'); g.dot(-0.08, 2.5 + bob, 0.16, 0.16, '#c48450'); g.line('#8a4e2c', 0.12, [-0.16, 2.74 + bob], [0.16, 2.74 + bob]); g.arm(0.42, 2.2);
  } else if (k === 'chop' && age >= 14) over(([x, y]) => g.poly(ISO_IRON, [x - 0.05, y + 0.12], [x + 0.2, y + 0.3], [x + 0.28, y - 0.02], [x + 0.08, y - 0.08]));
  else if (k === 'clear' || k === 'ditch' || k === 'well' || k === 'pit' || (k === 'pond' && !t.q && age >= 14)) over(([x, y]) => g.line(ISO_IRON, 0.16, [x - 0.12, y - 0.16], [x + 0.14, y + 0.14]));
  else if (k === 'hay' && age >= 14) over(([x, y]) => g.line(ISO_IRON, 0.1, [x, y], [x - 0.3, y - 0.12], [x - 0.55, y - 0.42]));
  else if (k === 'harvest' || k === 'rogue') { g.arm(0.5, 0.75); g.line(ISO_IRON, 0.1, [0.5, 0.75], [0.8, 0.72], [0.95, 0.95], [0.85, 1.15]); } // a sickle in the hand
  else if (k === 'hunt') isoSpear(g, 0);
  else if (k === 'fish') { const e = g.shaft(0.15, 1.1, 1.95, 1.5, ISO_WOOD, 0.5); g.arm(0.3, 0.95); g.dot(e[0], e[1], 0.05, 0.05, '#e8e8e8'); }
  else if (k === 'seal') { g.arm(0.5, 0.8); g.line('#4a3322', 0.16, [0.5, 0.8], [0.6, 0.25]); g.dot(0.62, 0.2, 0.14, 0.12, '#6e4a2a'); }
  else if (k === 'haul') { // the kill across the shoulders, legs hanging
    const q = t.q, fur = q === 'wolf' ? '#8a8d93' : q === 'deer' ? '#9a6a3c' : q === 'seal' ? '#7d7f82' : '#4d3527';
    g.line(isoShade(fur, 0.75), 0.1, [-0.5, 1.5], [-0.4, 0.95], [-0.3, 1.5]); g.line(isoShade(fur, 0.75), 0.1, [0.45, 1.5], [0.4, 0.95]);
    g.dot(0, 1.52, 0.72, 0.24, fur); g.dot(0.78, 1.42, 0.2, 0.17, isoShade(fur, 1.15));
  } else if (k === 'crowman') { g.line(ISO_WOOD, 0.13, [0.3, 0.9], [-0.5, 2.3]); g.line(ISO_WOOD, 0.13, [-0.6, 1.6], [0.1, 2]); g.dot(-0.55, 2.4, 0.2, 0.2, '#d9c79a'); }
  else if (k === 'cheese') { g.arm(0.55, 0.8); g.poly('#7a5232', [0.35, 0.65], [0.8, 0.65], [0.74, 0.25], [0.41, 0.25]); g.line('#efe9da', 0.1, [0.38, 0.65], [0.77, 0.65]); }
  else if (k === 'swap') {
    const q = t.q;
    if (t.b && q === 'c') g.poly(LOOM_CLOTH[0], [0.25, 1.15], [0.85, 1.15], [0.85, 0.75], [0.25, 0.75]);
    else if (t.b && q === 'h') { const c = p.id & 1 ? HEN_BROWN : HEN, up = isoBeat(now, p.id, 260) * 0.05; g.dot(0.5, 0.95, 0.34, 0.22, c); g.line(c, 0.14, [0.74, 1], [0.84, 1.26 + up]); g.dot(0.86, 1.32 + up, 0.1, 0.1, c); g.dot(0.86, 1.44 + up, 0.07, 0.05, '#d8433a'); }
    else if (t.b) { g.dot(0.55, 0.9, 0.26, 0.3, '#a4532e'); g.line('#d4c4aa', 0.1, [0.45, 1.18], [0.65, 1.18]); }
    else { g.poly('#8a5a32', [0.28, 1.1], [0.85, 1.1], [0.76, 0.72], [0.37, 0.72]); g.dot(0.56, 1.1, 0.28, 0.1, '#d9c38a'); }
    g.arm(0.5, 1);
  } else isoAlways(g, p, k, age, now, true);
}
function isoSpear(g, jab) { g.line('#b49a6a', 0.11, [0.55 + jab, 0.15], [0.55 + jab, 2.5]); g.poly('#eef0ee', [0.47 + jab, 2.45], [0.63 + jab, 2.45], [0.55 + jab, 2.8]); g.arm(0.55 + jab, 1.1); }
// what is held the same way walking and standing
function isoAlways(g, p, k, age, now, moving) {
  const t = p.task || {}, beat = isoBeat(now, p.id, 420);
  if (w.goats && w.goats.hid === p.id && k === 'herd') { g.line('#9a7a4e', 0.12, [0.6, 0], [0.6, 2.1], [0.68, 2.3], [0.85, 2.3], [0.9, 2.1]); g.arm(0.6, 1.1); }
  else if (k === 'search') { // a pitch torch held high
    const f = Math.sin(now / 90 + p.id) * 0.05;
    g.line(ISO_WOOD, 0.13, [0.5, 1.5], [0.62, 2.25]); g.arm(0.52, 1.55); g.dot(0.64, 2.42, 0.17, 0.26 + f, '#f0742b'); g.dot(0.64, 2.38, 0.09, 0.15 + f, '#ffe48a');
  } else if (k === 'blaze' || ((k === 'yfire' || k === 'hfire') && !(p.id & 1))) { // a wet green branch beaten on the flames
    const a = moving ? 1.3 : 0.5 + 0.8 * beat, e = g.shaft(0.5, 1.15, a, 0.9, '#6e4a2a', 0.1);
    g.arm(0.5, 1.15); g.dot(e[0], e[1], 0.3, 0.24, '#4f8a36'); g.dot(e[0] + 0.1, e[1] + 0.12, 0.2, 0.16, '#6faa48');
  } else if (k === 'yfire' || k === 'hfire' || k === 'hwet') { // a jar of water, flung
    const r = moving ? 0 : (now / 840 + p.id * 0.37) % 1, up = Math.sin(Math.PI * Math.min(1, r * 2)) * 0.35;
    g.arm(0.35, 1.5 + up); g.dot(0.5, 1.7 + up, 0.28, 0.28, '#a8643a');
    if (r > 0.25) for (let i = 0; i < 4; i++) g.dot(0.7 + (r - 0.25) * (1 + i * 0.3), 2 + Math.sin((r - 0.25) * 4.2) * (0.5 + i * 0.12), 0.09, 0.11, '#8cc4e4');
  } else if (k === 'dwalk') { g.arm(0.75, 1); g.arm(-0.75, 1); } // arms held out beside the ducklings
  else if (k === 'horn' && age >= 14) { const on = !moving && hornBlast(now) >= 0; if (on) { g.poly('#e9dcc0', [0.3, 1.66], [0.3, 1.56], [0.95, 1.5], [1, 2]); g.arm(0.5, 1.5); } else g.dot(0.5, 0.95, 0.16, 0.2, '#e9dcc0'); }
  else if (k === 'scare') { // the clapper swung overhead
    const r = moving ? 0.5 : isoBeat(now, p.id, 800);
    g.arm(0.5, 1.9); g.arm(-0.4, 1.9); g.poly('#b08a54', [0.1 + r * 0.5, 2.05], [0.3 + r * 0.5, 2.05], [0.35 + r * 0.7, 2.65], [0.08 + r * 0.7, 2.65]);
    if (r > 0.9) g.line('#ffffff', 0.08, [0.95, 2.7], [1.2, 2.9]);
  }
  if (w.heal && w.heal.id === p.id && age >= 14) { g.poly('#8a5a32', [-0.75, 0.95], [-0.3, 0.95], [-0.36, 0.55], [-0.69, 0.55]); g.dot(-0.52, 0.98, 0.24, 0.12, '#7fbf6a'); } // the healer's basket
}
// standing at the work
function isoWork(g, p, k, x, y, age, now) {
  const t = p.task || {}, id = p.id, grown = age >= 14, turn = (ms) => (now / ms + id * 0.37) % 1, beat = (ms) => isoBeat(now, id, ms);
  const spade = (ms, clod = ISO_CLOD) => { // driven down, then a clod thrown aside
    const r = turn(ms), deep = r < 0.35 ? r / 0.35 : r < 0.6 ? 1 : 1 - (r - 0.6) / 0.4, yy = 1.15 - deep * 0.4;
    g.line(ISO_WOOD, 0.13, [0.45, yy + 0.55], [0.72, yy - 0.5]); g.poly(ISO_IRON, [0.6, yy - 0.42], [0.86, yy - 0.5], [0.82, yy - 0.85], [0.68, yy - 0.82]); g.arm(0.55, yy + 0.2);
    g.fly(0.8, 0.35, r > 0.6 ? (r - 0.6) / 0.4 : -1, 3, clod);
  };
  const mallet = (ms, post) => { // brought down on a peg or a stake
    const b = isoBlow(now, id, ms, 1.9, 0.15);
    if (post) g.line(post, 0.14, [1.15, 0], [1.15, 0.95]);
    const e = g.shaft(0.45, 1.1, b.a, 0.62, ISO_WOOD, 0.15); g.arm(0.45, 1.1);
    const c = Math.cos(b.a + 1.57) * 0.22, s = Math.sin(b.a + 1.57) * 0.22; g.line('#9a6c42', 0.28, [e[0] - c, e[1] - s], [e[0] + c, e[1] + s]);
    g.fly(1.1, 1, b.k, 2, 'rgba(240,236,224,0.8)');
  };
  if (!grown) { // the children's share of it
    if (k === 'turn') { // a forked stick under the row, and the hay flicked over
      const r = turn(1040), up = r > 0.6 ? Math.sin(((r - 0.6) / 0.4) * Math.PI) : 0;
      g.line(ISO_WOOD, 0.12, [0.2, 1.2], [1, 0.25 + up * 0.6]); g.line(ISO_WOOD, 0.1, [1, 0.25 + up * 0.6], [1.25, 0.25 + up * 0.7]); g.arm(0.45, 0.9);
      for (let i = 0; i < 3; i++) g.dot(1 + i * 0.18, 0.15 + up * (0.9 + i * 0.25), 0.2, 0.08, i % 2 ? '#e8da9c' : '#cdbb72');
    } else if (k === 'glean' || k === 'spur') {
      const r = turn(1520), low = r < 0.5, hy = low ? 0.2 + Math.abs(r - 0.25) * 2 : 0.9;
      g.arm(low ? 0.85 : 0.5, hy); if (r > 0.25) g.dot(low ? 0.9 : 0.5, hy + 0.15, 0.07, 0.16, k === 'spur' ? '#2a1630' : '#f2cd4c');
    } else if (k === 'snow') {
      const r = turn(1700);
      if (t.o != null) { const b = beat(700) * 0.15; g.arm(0.65, 0.95 + b); g.dot(0.75, 0.95 + b, 0.16, 0.14, '#ffffff'); } // patted onto the snowman
      else if (r < 0.6) { const q = r / 0.6; g.arm(0.7, 1.7); g.dot(0.7 + q * 5, 1.7 - q * 1.5 + Math.sin(q * Math.PI) * 1.3, 0.16, 0.16, '#ffffff'); }
      else { g.arm(0.5, 0.5); if (r < 0.72) g.fly(5.7, 0.2, (r - 0.6) / 0.12, 3, '#ffffff'); }
    } else if (k === 'pond') { const b = beat(460); g.arm(0.7, 1.35 + b * 0.15); g.arm(-0.6, 1.35 - b * 0.15); g.fly(0.2, 0.1, turn(460), 2, '#b39b70'); }
    else if (k === 'ducks') { const r = turn(2800) * 2; if (r < 0.6) { g.arm(0.75, 1.5); g.dot(0.8 + r * 3, 1.5 + Math.sin((r / 0.6) * Math.PI) * 0.7 - r * 1.8, 0.1, 0.08, '#e8d8a0'); } }
    else if (k === 'fest') { const b = beat(960) * 0.25; g.arm(0.75, 1.8 + b); g.arm(-0.65, 1.8 - b); }
    else if (k === 'spin') isoSpindle(g, now, id);
    else isoAlways(g, p, k, age, now, false);
    return;
  }
  if (k === 'chop' || k === 'clear') { // the axe over the shoulder and down; a mattock for stumps
    const b = isoBlow(now, id, 900, 2.5, -0.35), e = g.shaft(0.4, 1.15, b.a, 0.95), c = Math.cos(b.a), s = Math.sin(b.a), at = (u, v) => [e[0] + c * u + s * v, e[1] + s * u - c * v]; // u along the handle, v to the cutting side
    g.arm(0.4, 1.15);
    if (k === 'chop') g.poly(ISO_IRON, at(-0.12, 0), at(0.1, 0), at(0.16, 0.34), at(-0.22, 0.34)); else g.poly(ISO_IRON, at(-0.07, -0.22), at(0.07, -0.22), at(0.05, 0.42), at(-0.05, 0.42));
    g.fly(1.3, 0.5, b.k, 3, k === 'chop' ? '#f0cf96' : ISO_CLOD);
  } else if (k === 'harvest' || k === 'rogue') { // a sickle swept low through the stalks, and the cut handful lifted
    const r = turn(1100), q = r < 0.45 ? r / 0.45 : 1 - (r - 0.45) / 0.55, hx = 1.15 - q * 0.45, col = k === 'rogue' ? '#b5652e' : '#f2cd4c';
    g.line(ISO_IRON, 0.1, [hx, 0.5], [hx + 0.3, 0.38], [hx + 0.42, 0.6], [hx + 0.3, 0.85]); g.arm(hx, 0.5);
    if (r > 0.45) { const up = Math.sin(((r - 0.45) / 0.55) * Math.PI) * 0.5; g.arm(1.05, 0.55 + up); for (const d of [-0.1, 0, 0.1]) g.line(col, 0.08, [1.05 + d * 0.4, 0.4 + up], [1.1 + d * 2, 1.1 + up]); }
  } else if (k === 'hay') { // the long blade swung level, a wisp falling
    const b = beat(1500), bx = 1 + b * 0.35;
    g.line(ISO_WOOD, 0.12, [0.25, 1.35], [bx, 0.18]); g.line(ISO_IRON, 0.11, [bx, 0.18], [bx - 0.45, 0.08], [bx - 0.85, 0.16]); g.arm(0.42, 1.05);
    g.fly(0.9, 0.15, b > 0 ? turn(1500) * 2 : -1, 2, '#8fc25a');
  } else if (k === 'plant') { // seed thrown from a bag at the hip
    const r = turn(1300), out = r < 0.4 ? r / 0.4 : 1 - (r - 0.4) / 0.6;
    g.dot(-0.3, 0.9, 0.24, 0.28, '#b59c72'); g.arm(0.3 + out * 0.6, 0.85 + out * 0.3);
    if (r > 0.3) { const q = (r - 0.3) / 0.7; for (let i = 0; i < 5; i++) g.dot(0.95 + q * (0.25 + i * 0.16), 1.15 - q * q * 1.15 + q * 0.1 * i, 0.06, 0.06, '#e6d08a'); }
  } else if (k === 'rope') { // hand over hand, a basket of clay coming up
    const r = turn(2000), up = r * 0.7;
    g.line('#cfc3a0', 0.08, [0.85, 1.5], [0.85, 0.2 + up]); g.poly('#8a6a44', [0.6, 0.25 + up], [1.1, 0.25 + up], [1.02, -0.1 + up], [0.68, -0.1 + up]); g.dot(0.85, 0.27 + up, 0.24, 0.1, ISO_CLOD);
    const h = beat(500) * 0.25; g.arm(0.83, 1.15 + h); g.arm(0.83, 1.15 - h);
  } else if (k === 'pond' && t.q) { const b = beat(520); g.arm(0.6, 1.2 + b * 0.12); g.fly(0.2, 0.1, turn(520), 2, '#b39b70'); } // treading clay
  else if (k === 'well' || k === 'pit' || k === 'pond' || k === 'ditch' || (k === 'pan' && !t.r)) { if (k === 'ditch') g.line('#33241a', 0.2, [0.3, 0], [1.5, 0]); spade(1300, k === 'pan' ? '#d8c89a' : ISO_CLOD); }
  else if (k === 'build') mallet(760, null);
  else if (k === 'fence') mallet(760, ISO_WOOD);
  else if (k === 'jetty') mallet(900, '#8a6a4a');
  else if (k === 'crowman') { g.line('#8a6038', 0.12, [0.75, 1.15], [1.55, 1.15]); g.dot(1.15, 1.5, 0.2, 0.2, '#d9c79a'); mallet(760, ISO_WOOD); }
  else if (k === 'hedge' || k === 'lay') { // a slip pressed in, or a cut stem bent down along the line
    const b = beat(1300) * 0.12;
    if (k === 'lay') { g.line('#6e5a44', 0.13, [0.5, 0], [0.75, 0.5 + b], [1.7, 0.75 + b]); g.dot(1.7, 0.82 + b, 0.2, 0.15, '#5f9a3e'); g.arm(0.85, 0.6 + b); }
    else { g.line('#6e5a44', 0.1, [0.95, 0], [0.95, 0.7]); g.dot(0.95, 0.75, 0.18, 0.16, '#5f9a3e'); g.arm(0.85, 0.35 + b); }
  } else if (k === 'thorn') { // blackthorn forked up onto the heap
    const b = beat(1100) * 0.25; g.line(ISO_WOOD, 0.12, [0.2, 1.1], [0.95, 0.8 + b]); g.arm(0.45, 1);
    for (const [a, c] of [[0.9, 0.6], [1.5, 0.75], [1.2, 1.2], [1.6, 1.1]]) g.line('#3a3028', 0.08, [1, 0.8 + b], [a, c + b]);
  } else if (k === 'muck' || k === 'wrack') { // forked out of the basket and swung over the furrow
    const r = turn(1300), a = r < 0.5 ? -0.7 + r : 0.3 - Math.sin((r - 0.5) * 2 * Math.PI) * 0.3, e = g.shaft(0.4, 1, a, 0.85, ISO_WOOD, 0.35), cl = k === 'wrack' ? WEED : '#3d2a19';
    g.line('#e6dccb', 0.07, [e[0], e[1] + 0.1], [e[0] + 0.25, e[1] + 0.12]); g.line('#e6dccb', 0.07, [e[0], e[1] - 0.08], [e[0] + 0.25, e[1] - 0.06]); g.arm(0.4, 1);
    if (r < 0.55) g.dot(e[0] + 0.15, e[1] + 0.05, 0.2, 0.14, cl); else g.fly(e[0], e[1], (r - 0.55) / 0.45, 3, cl);
  } else if (k === 'cheese') { const b = Math.max(0, beat(1200)) * 0.1; g.poly('#c2a45e', [0.6, 0.45], [1.3, 0.45], [1.22, 0], [0.68, 0]); g.poly('#a9a69c', [0.68, 0.68 - b], [1.22, 0.68 - b], [1.22, 0.45 - b], [0.68, 0.45 - b]); g.arm(0.9, 0.75 - b); }
  else if (k === 'brew') { const b = beat(1500); g.line(ISO_WOOD, 0.13, [0.6 + b * 0.1, 1.5], [0.95 - b * 0.2, 0.35]); g.arm(0.62 + b * 0.1, 1.3); g.dot(0.9, 1.3 + turn(1900) * 0.9, 0.16, 0.12, `rgba(245,242,232,${(0.5 * (1 - turn(1900))).toFixed(2)})`); }
  else if (k === 'weave') { const b = beat(1700); g.arm(0.55, 1.2 + b * 0.1); g.arm(0.75, 0.85 - b * 0.1); g.dot(0.66 + b * 0.25, 1.02, 0.1, 0.08, '#efe6d2'); } // the ball of yarn from hand to hand
  else if (k === 'dye') {
    if (!t.q) { const b = beat(1600) * 0.15; g.line('#6f9a3e', 0.12, [0.75, 0.5 + b], [0.85, 1.1 + b]); g.dot(0.86, 1.2 + b, 0.13, 0.16, '#e8c53a'); g.arm(0.75, 0.55 + b); }
    else { // pushed under with a stick and lifted out dripping
      const col = DYE_COL[t.q] || DYE_COL[1], up = Math.max(0, beat(1700)) * 0.7;
      g.dot(1.05, 0.05, 0.4, 0.12, '#f0742b'); g.poly('#7a4a30', [0.65, 0.6], [1.45, 0.6], [1.35, 0.1], [0.75, 0.1]); g.dot(1.05, 0.6, 0.4, 0.13, col);
      g.line(ISO_WOOD, 0.12, [0.4, 1.35 + up * 0.3], [1.05, 0.65 + up]); if (up > 0.15) g.poly(col, [0.9, 0.7 + up], [1.25, 0.7 + up], [1.2, 0.5], [0.95, 0.5]); g.arm(0.5, 1.2 + up * 0.3);
    }
  } else if (k === 'tie') { const r = turn(1100), a = 0.6 + r * 1.2; g.line('#4a3826', 0.07, [0.5, 1.5], [0.5 + Math.cos(a) * 1.1, 1.5 + Math.sin(a) * 1.1]); g.dot(0.5 + Math.cos(a) * 1.15, 1.5 + Math.sin(a) * 1.15, 0.17, 0.14, '#9a968c'); g.arm(0.5, 1.5); } // a stone on a rope over the eaves
  else if (k === 'glean' || k === 'forage' || k === 'herb') { // down for it, and up into the basket or the apron
    const r = turn(1700), q = r < 0.5 ? Math.sin(r * 2 * Math.PI) : 0, full = r > 0.25 && r < 0.8, hx = 0.4 + q * 0.55, hy = 0.85 - q * 0.65;
    if (k === 'glean') g.dot(-0.05, 0.75, 0.3, 0.16, '#e3cf94'); else g.poly('#8a5a32', [-0.75, 0.95], [-0.3, 0.95], [-0.36, 0.5], [-0.69, 0.5]);
    g.arm(hx, hy); if (full) g.dot(hx + 0.08, hy + 0.15, 0.1, 0.12, k === 'glean' ? '#f2cd4c' : k === 'herb' ? '#7fbf6a' : '#b06ad8');
  } else if (k === 'fish') { // the rod out over the water, the float bobbing
    const q = isoShoreBy(x, y), bob = beat(1500) * 0.06, dip = Math.floor(now / 2700 + id * 1.3) % 6 === 0 ? 0.16 : 0, tx = 1.45, ty = 2.15 - dip;
    g.line(ISO_WOOD, 0.1, [0.4, 1.05], [tx, ty]); g.arm(0.45, 1.1);
    if (q) { const e = isoPt(x + (q[0] - x) * 1.25, y + (q[1] - y) * 1.25, -ISO_DEPTH + bob - dip * 0.3), a = g.at(tx, ty); ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(0.6, ISO.a * 0.025); ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo((a[0] + e[0]) / 2, Math.max(a[1], e[1] - ISO.a * 0.3), ...e); ctx.stroke(); isoOval(ctx, e[0], e[1], Math.max(0.8, ISO.a * 0.05), Math.max(0.8, ISO.a * 0.04), '#e5533a'); }
  } else if (k === 'hunt') isoSpear(g, Math.max(0, beat(1040) - 0.6) * 0.8);
  else if (k === 'seal') { const b = isoBlow(now, id, 900, 2.1, 0), e = g.shaft(0.45, 1.3, b.a, 0.7, '#4a3322', 0.1); g.arm(0.45, 1.3); g.dot(e[0], e[1], 0.16, 0.14, '#6e4a2a'); }
  else if (k === 'shape') { g.dot(0.95, 0.35, 0.3, 0.34, JAR_WET); g.dot(0.95, 0.65, 0.2, 0.08, '#7a6a56'); g.arm(0.8 + beat(900) * 0.12, 0.72); } // hands round the rim of a wet jar
  else if (k === 'clay') { const b = beat(1000); g.arm(0.85, 0.35 + b * 0.2); g.dot(0.95, 0.3 + b * 0.25, 0.2, 0.14, '#857e72'); }
  else if (k === 'tend') { g.dot(0.8, 0.85, 0.24, 0.13, '#a08868'); g.arm(0.65, 0.85); g.dot(0.8, 1.1 + turn(1800) * 0.6, 0.1, 0.1, `rgba(235,242,225,${(0.6 * (1 - turn(1800))).toFixed(2)})`); isoAlways(g, p, k, age, now, false); } // a steaming bowl
  else if (k === 'barter' || k === 'kinword') { const b = Math.max(0, beat(2100)) * 0.3; g.arm(0.55 + b, 1.1); if (k === 'kinword') g.dot(0.62 + b, 1.2, 0.12, 0.12, '#e8b04a'); }
  else if (k === 'pan') { const b = beat(1500) * 0.3; g.line('#9a7a4e', 0.11, [0.35, 1.15], [1.15 + b, 0.1]); g.line('#9a7a4e', 0.14, [0.95 + b, 0.05], [1.4 + b, 0.1]); g.arm(0.5, 0.95); } // a rake across the salt
  else if (k === 'parch') {
    const b = beat(1560) * 0.25;
    if (t.r) { g.line('#9a7a4e', 0.12, [0.35, 1.15], [1 + b, 0.35]); g.poly('#b49a6a', [0.9 + b, 0.4], [1.3 + b, 0.3], [1.25 + b, 0.15], [0.85 + b, 0.2]); g.arm(0.5, 1); g.fly(1.1, 0.4, turn(1560), 2, '#d2b46a'); }
    else { g.dot(0.55, 0.95, 0.3, 0.22, '#8c8478'); g.arm(0.5, 0.85); }
  } else if (k === 'street') { const b = isoBlow(now, id, 900, 1.2, -0.7); g.dot(1.05, 0.06, 0.2, 0.1, '#a9a49a'); g.arm(0.45 + Math.cos(b.a) * 0.45, 0.75 + Math.sin(b.a) * 0.5); g.dot(0.55 + Math.cos(b.a) * 0.45, 0.72 + Math.sin(b.a) * 0.5, 0.17, 0.14, '#8d8a80'); } // pebbles knocked in with a stone
  else if (k === 'gather' && S.aleNight(w, clockNow())) { const up = Math.floor(now / 900 + id * 1.3) % 5 === 0 ? 0.45 : 0; g.arm(0.5, 1.05 + up); g.poly(ALE_CUP_COL, [0.42, 1.35 + up], [0.68, 1.35 + up], [0.65, 1.05 + up], [0.45, 1.05 + up]); g.dot(0.55, 1.36 + up, 0.14, 0.07, ALE_FROTH); }
  else if (k === 'tale') { const b = beat(2600); g.arm(0.7, 1.35 + b * 0.5); g.arm(-0.6, 1.35 - b * 0.4); } // the teller's hands rise and fall with the tale
  else if (k === 'fest') { const b = beat(960) * 0.2; g.arm(0.75, 1.75 + b); g.arm(-0.65, 1.75 - b); } // arms up in the ring
  else if (k === 'spin') isoSpindle(g, now, id);
  else isoAlways(g, p, k, age, now, false);
}
function isoSpindle(g, now, id) { // a drop spindle twirling on its thread
  const d = ((now / 3600 + id * 0.37) % 1) * 0.6, r = Math.sin(now / 70 + id) * 0.14;
  g.arm(0.55, 1.45); g.line('#f4efe2', 0.06, [0.55, 1.4], [0.55, 0.95 - d]); g.line('#8a6c4c', 0.12, [0.55 - r, 0.95 - d], [0.55 + r, 0.95 - d]);
}
// those who sit or lie at what they do; true once drawn
function isoSits(p, x, y, sx, sy, u, age, tunic, hair, dye, now) {
  const t = p.task, k = t && t.k, id = p.id;
  const sat = (h, o = {}) => { // h: how high they sit; turn of the head, nod forward
    const look = (o.look || 0) * u * 0.14, nod = (o.nod || 0) * u;
    if (!h) isoOval(ctx, sx, sy - u * 0.12, u * 0.56, u * 0.2, '#4b4037'); // knees drawn up
    else { ctx.strokeStyle = '#3b332c'; ctx.lineWidth = Math.max(1, u * 0.22); ctx.beginPath(); for (const d of [-0.18, 0.18]) { ctx.moveTo(sx + d * u, sy - h * u); ctx.lineTo(sx + d * u, sy); } ctx.stroke(); }
    isoPoly(ctx, [[sx - u * 0.46, sy - u * h], [sx + u * 0.46, sy - u * h], [sx + u * 0.26, sy - u * (h + 0.95)], [sx - u * 0.26, sy - u * (h + 0.95)]], o.col || (age < 14 && dye) || tunic);
    if (dye && !o.col) isoPoly(ctx, [[sx - u * 0.46, sy - u * h], [sx + u * 0.46, sy - u * h], [sx + u * 0.36, sy - u * (h + 0.42)], [sx - u * 0.36, sy - u * (h + 0.42)]], dye);
    isoOval(ctx, sx + look, sy - u * (h + 1.22) + nod, u * 0.35, u * 0.35, o.face || ISO_SKIN);
    ctx.beginPath(); ctx.arc(sx + look * 0.7, sy - u * (h + 1.27) + nod, u * 0.38, Math.PI, 0); ctx.fillStyle = hair; ctx.fill();
  };
  const dozes = () => { const r = (now / 2200 + id * 0.37) % 1, q = u * 0.16; ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - r)).toFixed(2)})`; ctx.lineWidth = Math.max(1, u * 0.08); const X = sx + u * (0.5 + r * 0.6), Y = sy - u * (1.9 + r * 1.1); ctx.beginPath(); ctx.moveTo(X - q, Y - q); ctx.lineTo(X + q, Y - q); ctx.lineTo(X - q, Y + q); ctx.lineTo(X + q, Y + q); ctx.stroke(); };
  const stool = () => isoBox(x, y, 0.1, 0.1, 0, 0.13, MIND_STOOL, '#8a6038');
  const hands = (a) => { for (const d of [-0.2, 0.2]) isoOval(ctx, sx + d * u + a * u, sy - u * 0.75 - Math.abs(a) * u * 0.3, u * 0.12, u * 0.12, ISO_SKIN); };
  if (p.ag != null && S.agueFit(w, p, clockNow())) { sx += Math.sin(now / 35 + id) * u * 0.06; sat(0, { col: '#8a7458', face: '#b4c2c8' }); return true; } // an ague fit, shaking under a blanket
  if (!t && w.cough && S.coughKept(w, p)) { // on the doorstep: a whooping child in a fit, or a parent sat beside one
    const fit = p.cg ? Math.floor(now / 420 + id * 1.7) % 11 : -1;
    sat(0, { nod: fit >= 0 && fit < 5 ? 0.12 + (fit % 2) * 0.16 : fit === 5 ? -0.12 : 0, col: p.cg ? COUGH_COL : undefined });
    return true;
  }
  if (k === 'tale' && !(w.tale && w.tale.id === id)) { sat(0, { look: Math.floor(now / 2600 + id * 5) % 6 === 0 ? (id & 1 ? -1 : 1) : 0 }); return true; } // round the fire, listening
  if (k === 'mind' && !sitsOld(p)) { // on a stool by the door, the hands busy; or nodded off in the warm afternoon
    const zz = S.dozing(w, p); stool();
    sat(0.3, { nod: zz ? 0.2 + Math.sin(now / 1400 + id) * 0.05 : 0, look: zz ? 0 : Math.floor(now / 1900 + id * 3) % 4 === 0 ? (id & 1 ? -1 : 1) : 0 });
    hands(zz ? 0 : Math.sin(now / 260 + id) * 0.1); if (zz) dozes();
    return true;
  }
  if (k === 'eyes') { const look = Math.floor(now / 1500 + id * 5) % 3 === 0; sat(0, { look: look ? 1 : 0, nod: look ? 0 : 0.08 }); hands(look ? 0 : Math.sin(now / 180 + id) * 0.1); return true; } // a big child on the step beside the minder
  if (k === 'watch' && S.watchDoze(w, p)) { isoOval(ctx, sx, sy - u * 0.24, u * 0.85, u * 0.34, tunic); isoOval(ctx, sx - u * 0.85, sy - u * 0.26, u * 0.3, u * 0.28, ISO_SKIN); dozes(); return true; } // curled up on the sand
  if (k === 'lost') { sat(0, { nod: Math.floor(now / 900 + id) % 2 ? 0.14 : 0 }); return true; }
  if (k === 'icefish') { // hunched on a hide over a black hole, jigging a line
    const r = Math.floor(now / 450 + id * 3) % 12, jig = r % 2 ? 0.14 : 0, a = ISO.a, hx = sx + u * 1.35, hy = sy - u * 0.15;
    isoOval(ctx, sx, sy, u * 0.75, u * 0.3, '#6e5a44'); isoOval(ctx, hx, hy, a * 0.2, a * 0.1, '#eaf2f6'); isoOval(ctx, hx, hy, a * 0.15, a * 0.07, '#0e1a26');
    sat(0, { nod: 0.1 });
    ctx.strokeStyle = ISO_WOOD; ctx.lineWidth = Math.max(1, u * 0.12); ctx.beginPath(); ctx.moveTo(sx + u * 0.35, sy - u * 0.7); ctx.lineTo(hx, sy - u * (0.95 + jig)); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,50,60,0.6)'; ctx.lineWidth = Math.max(0.6, u * 0.05); ctx.beginPath(); ctx.moveTo(hx, sy - u * (0.95 + jig)); ctx.lineTo(hx, hy); ctx.stroke();
    if (r === 11) { isoOval(ctx, hx + u * 0.7, hy - u * 0.15, u * 0.26, u * 0.1, '#c8d8e0'); isoPoly(ctx, [[hx + u * 0.9, hy - u * 0.15], [hx + u * 1.1, hy - u * 0.4], [hx + u * 1.1, hy]], '#a9bcc6'); } // a fish flapping on the ice
    return true;
  }
  if (k === 'climb') { // astride a branch, legs swinging, a hand up to the next one
    const s = Math.sin(now / 420 + id) * u * 0.14, reach = Math.floor(now / 520 + id * 5) % 6;
    ctx.strokeStyle = '#6e4c2e'; ctx.lineWidth = Math.max(1, u * 0.18); ctx.beginPath(); ctx.moveTo(sx - u * 0.9, sy - u * 0.02); ctx.lineTo(sx + u * 0.9, sy - u * 0.12); ctx.stroke();
    ctx.strokeStyle = '#3b332c'; ctx.lineWidth = Math.max(1, u * 0.2); ctx.beginPath(); ctx.moveTo(sx - u * 0.18, sy); ctx.lineTo(sx - u * 0.2 + s, sy + u * 0.5); ctx.moveTo(sx + u * 0.18, sy); ctx.lineTo(sx + u * 0.2 - s, sy + u * 0.5); ctx.stroke();
    sat(0.02, {});
    if (reach === 2 || reach === 3) isoPen(sx, sy, u, id & 1 ? 1 : -1, 0, isoShade(tunic, 0.84)).arm(0.55, 1.75);
    return true;
  }
  if (k === 'wade') { // knee-deep, a ring of foam, and water thrown at a neighbour
    const r = Math.floor(now / 330 + id * 3) % 6, g = isoPen(sx, sy, u, id & 1 ? 1 : -1, 0, isoShade(tunic, 0.84));
    isoPoly(ctx, [[sx - u * 0.44, sy], [sx + u * 0.44, sy], [sx + u * 0.26, sy - u * 1], [sx - u * 0.26, sy - u * 1]], tunic);
    const nod = r === 4 ? u * 0.25 : 0; isoOval(ctx, sx, sy - u * 1.3 + nod, u * 0.36, u * 0.36, ISO_SKIN); ctx.beginPath(); ctx.arc(sx, sy - u * 1.35 + nod, u * 0.38, Math.PI, 0); ctx.fillStyle = hair; ctx.fill();
    isoOval(ctx, sx, sy + u * 0.02, u * (0.7 + 0.08 * Math.sin(now / 300 + id)), u * 0.17, 'rgba(238,248,255,0.8)');
    if (r === 1 || r === 2) { g.arm(0.7, 0.95); for (let i = 0; i < 4; i++) g.dot(0.9 + r * 0.3 + i * 0.18, 1 + (i % 2) * 0.3 + r * 0.1, 0.09, 0.09, 'rgba(225,242,255,0.9)'); }
    return true;
  }
  if (k === 'slide' || k === 'pslide') { // out on the ice, arms wide; now and then a bump onto the backside
    const r = (now / 1600 + id * 0.37) % 1, fell = Math.floor(now / 1600 + id * 0.37) % 7 === 3 && r > 0.4 && r < 0.62;
    if (fell) { sat(0, {}); return true; }
    const g = isoPen(sx, sy, u, 1, 0, isoShade(tunic, 0.84)), tip = Math.sin(now / 260 + id) * 0.14;
    isoBody(sx, sy, u, u * 0.1, tunic, hair, tip * 0.5); g.arm(0.85, 1.25 + tip); g.arm(-0.85, 1.25 - tip);
    return true;
  }
  return false;
}
// where somebody at work or play really is when it is not where they stand: in the crown of a tree, in the surf, on the ice
function isoOff(p, x, y, now) {
  const t = p.task, k = t.k, ice = w.ice && w.ice.on, age = S.ageY(w, p);
  if (k === 'pslide' && w.spring && w.spring.pd) {
    const r = (now / 1600 + p.id * 0.37) % 1, run = r < 0.5 ? r * 2 : 2 - r * 2, Q = w.spring.pd;
    return { x: Q.x + S.POND_W / 2 + (run - 0.5) * 1.5 * (p.id & 1 ? 1 : -1), y: Q.y + 0.55 + (p.id % 5) * 0.2, z: 0.001 };
  }
  if (t.dx == null) return null;
  const far = t.dx + t.dy < 0 ? 0.45 : 0; // behind the island's edge they go a little farther out, or the shore would hide their feet
  if (k === 'climb' && age < 14) {
    const tx = Math.floor(x + t.dx), ty = Math.floor(y + t.dy);
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) return null;
    const [bx, by] = isoTrunk(tx, ty);
    return { x: bx, y: by, z: 0.4 + 0.35 * (0.4 + 0.45 * Math.min(1, w.wood[ty * N + tx] / 12)) + (p.tm === 'b' ? 0.1 : 0) };
  }
  if (k === 'wade' && age < 14) return { x: x + t.dx * (0.75 + far), y: y + t.dy * (0.75 + far), z: -ISO_DEPTH };
  if (k === 'slide' && ice && age < 14) {
    const r = (now / 1600 + p.id * 0.37) % 1, run = (r < 0.5 ? r * 2 : 2 - r * 2) - 0.5, s = p.id & 1 ? 1 : -1;
    return { x: x + t.dx * (0.85 + far) + (t.dx ? 0 : run * s), y: y + t.dy * (0.85 + far) + (t.dy ? 0 : run * s), z: -ISO_DEPTH };
  }
  if (k === 'icefish' && ice) { const out = Math.max(0.8, Math.min(w.ice.wd, 2) * 0.75) + far * 1.4; return { x: x + t.dx * out, y: y + t.dy * out, z: -ISO_DEPTH }; }
  return null;
}
// out in the dugout: the paddle dipping on one side and then the other, a line over the side, the sail; or in the water beside it
function isoAfloat(p, x, y, moving, now) {
  const a = ISO.a, t = p.task, Q = w.squall && w.squall.cur && w.squall.cur.id === p.id ? w.squall.cur : null;
  const sx = isoX(x, y), sy = isoY(x, y, -ISO_DEPTH), dir = p.x - p.y >= p.px - p.py ? 1 : -1;
  if (t.sw) { // a head in the swell, an arm coming over, white water round it
    const bob = Math.sin(now / 260 + p.id) * a * 0.06, arm = Math.sin(now / 200 + p.id);
    if (Q && Q.w) { isoOval(ctx, sx + a * 0.9, sy - bob, a * 0.55, a * 0.17, '#5a3a22'); isoOval(ctx, sx + a * 0.9, sy - bob - a * 0.05, a * 0.42, a * 0.08, '#8a5a32'); } // the hull, bottom up
    isoOval(ctx, sx, sy + a * 0.03, a * 0.32, a * 0.1, 'rgba(238,246,252,0.75)');
    isoOval(ctx, sx, sy - a * 0.1 + bob, a * 0.13, a * 0.13, ISO_SKIN);
    if (floatIn()) { isoOval(ctx, sx + a * 0.22, sy - a * 0.06 + bob, a * 0.2, a * 0.12, FLOAT_COL); isoOval(ctx, sx + a * 0.18, sy - a * 0.1 + bob, a * 0.08, a * 0.04, FLOAT_HI); }
    else { ctx.strokeStyle = ISO_SKIN; ctx.lineWidth = Math.max(1, a * 0.07); ctx.beginPath(); ctx.moveTo(sx, sy - a * 0.05); ctx.lineTo(sx + arm * a * 0.32, sy - a * (0.2 + 0.1 * Math.abs(arm))); ctx.stroke(); }
    return;
  }
  const z = -ISO_DEPTH + (Q ? Math.sin(now / 230) * 0.09 : Math.sin(now / 900 + p.id) * 0.02), by = isoY(x, y, z);
  if (moving) for (const k of [0.75, 1.05]) isoOval(ctx, sx - dir * a * k, sy + a * 0.06, a * 0.2, a * 0.035, 'rgba(225,240,246,0.45)'); // the wake
  const K = w.canoe, sail = K && K.sa;
  if (sail) { ctx.strokeStyle = '#9a7a4e'; ctx.lineWidth = Math.max(1, a * 0.06); ctx.beginPath(); ctx.moveTo(sx + dir * a * 0.3, by); ctx.lineTo(sx + dir * a * 0.3, by - a * 1.05); ctx.stroke(); }
  isoBoat(x, y, z, 1, '#5f86b5', ISO_SKIN);
  if (sail && moving && !Q) { // set and drawing
    const [vx, vy] = windV(), out = (vx - vy >= 0 ? 1 : -1) * a * (0.5 + 0.04 * Math.sin(now / 300)), m = sx + dir * a * 0.3;
    ctx.beginPath(); ctx.moveTo(m, by - a * 1.05); ctx.quadraticCurveTo(m + out * 1.1, by - a * 0.75, m + out * 0.9, by - a * 0.38); ctx.lineTo(m, by - a * 0.35); ctx.closePath(); ctx.fillStyle = '#c9bda6'; ctx.fill();
  } else if (sail) { ctx.strokeStyle = '#c9bda6'; ctx.lineWidth = Math.max(1, a * 0.1); ctx.beginPath(); ctx.moveTo(sx + dir * a * 0.12, by - a * 1.02); ctx.lineTo(sx + dir * a * 0.48, by - a * 1.02); ctx.stroke(); }
  ctx.strokeStyle = '#b49a6a'; ctx.lineWidth = Math.max(1, a * 0.05); ctx.beginPath();
  if (moving) { const s = Math.sin(now / 320 + p.id), side = Math.sin(now / 1280 + p.id) > 0 ? 1 : -1; ctx.moveTo(sx, by - a * 0.34); ctx.lineTo(sx + s * a * 0.3, by + side * a * 0.14); ctx.stroke(); }
  else { // a hand line over the side, now and then a tug
    const tug = Math.floor(now / 700 + p.id) % 5 === 0 ? a * 0.08 : 0, e = sx + dir * a * 0.42;
    ctx.moveTo(sx + dir * a * 0.1, by - a * 0.18); ctx.lineTo(e, by - a * 0.34 + tug); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(0.6, a * 0.02); ctx.beginPath(); ctx.moveTo(e, by - a * 0.34 + tug); ctx.lineTo(e, sy + a * 0.18); ctx.stroke();
  }
}
// a person: legs, a tunic in the colour of the work in hand, a head, and hair; up is true when they are off the ground
function isoFolk(p, x, y, hop, moving, now, up) {
  const age = S.ageY(w, p), k = age < 6 ? 0.62 : age < 14 ? 0.78 : 1;
  const sx = isoX(x, y), sy = isoY(x, y, hop);
  const u = isoTall() * k; // half the body's height
  const dye = p.sick ? null : dyeCol(p.home), tunic = (age < 14 && dye) || (p.task && ROLE[p.task.k]) || (p.sex === 'f' ? '#d9826f' : '#5f86b5');
  if (!up) isoShadow(x, y, 0.16 * k);
  if (p.sick && !moving) { // laid up under a blanket
    isoOval(ctx, sx, sy - u * 0.25, u * 0.95, u * 0.36, '#8a7860'); isoOval(ctx, sx - u * 0.85, sy - u * 0.4, u * 0.3, u * 0.3, '#cfd6b0');
    return;
  }
  if (p.task && (p.task.k === 'vigil' || p.task.k === 'kinfire') && !moving && !p.task.ld) { // sat hunched by a standing stone, the cloak round the knees; now and then a look over the shoulder
    const look = Math.floor(now / 2300 + p.id * 7) % 5 === 0 ? (p.id & 1 ? -1 : 1) * u * 0.14 : 0;
    isoPoly(ctx, [[sx - u * 0.58, sy], [sx + u * 0.58, sy], [sx + u * 0.26, sy - u * 0.85], [sx - u * 0.26, sy - u * 0.85]], dye || '#6e5a44');
    isoOval(ctx, sx + look, sy - u * 1.08, u * 0.34, u * 0.34, '#f1c9a5');
    ctx.beginPath(); ctx.arc(sx + look * 0.7, sy - u * 1.13, u * 0.37, Math.PI, 0); ctx.fillStyle = '#4e4034'; ctx.fill(); // the hood of it
    return;
  }
  if (!moving && S.bierSeen(w, p) === 1) { // the dead go by: head bent, hands folded, the tool on the ground
    const hair = age >= S.WHITE_AGE ? '#f2f2ee' : BOWED[p.id % 4];
    isoBody(sx, sy, u, 0, tunic, hair);
    if (dye && age >= 14) isoPoly(ctx, [[sx - u * 0.48, sy - u * 0.45], [sx + u * 0.48, sy - u * 0.45], [sx + u * 0.37, sy - u * 0.95], [sx - u * 0.37, sy - u * 0.95]], dye);
    isoOval(ctx, sx, sy - u * 1.72, u * 0.4, u * 0.36, hair); isoOval(ctx, sx, sy - u * 1.48, u * 0.2, u * 0.1, '#f1c9a5');
    isoOval(ctx, sx, sy - u * 0.95, u * 0.17, u * 0.13, '#f1c9a5');
    if (age >= 14 && p.task && S.JOB_OF[p.task.k]) { ctx.strokeStyle = WOOD; ctx.lineWidth = Math.max(1, u * 0.14); ctx.beginPath(); ctx.moveTo(sx + u * 0.6, sy + u * 0.1); ctx.lineTo(sx + u * 1.5, sy - u * 0.1); ctx.stroke(); }
    return;
  }
  if (p.task && p.task.k === 'table' && !moving && p.task.q >= 0 && p.task.q < 10) { // sat on a log at a neighbour's board, a bite of bread now and then
    const bite = Math.floor(now / 520 + p.id * 1.7) % 5 === 0;
    isoPoly(ctx, [[sx - u * 0.46, sy - u * 0.25], [sx + u * 0.46, sy - u * 0.25], [sx + u * 0.26, sy - u * 1.15], [sx - u * 0.26, sy - u * 1.15]], dye || tunic);
    isoOval(ctx, sx, sy - u * 1.45, u * 0.36, u * 0.36, '#f1c9a5');
    ctx.beginPath(); ctx.arc(sx, sy - u * 1.5, u * 0.38, Math.PI, 0); ctx.fillStyle = age >= S.WHITE_AGE ? '#f2f2ee' : ['#3a2a1c', '#7a4a24', '#1f1a18', '#b58440'][p.id % 4]; ctx.fill();
    if (bite) isoOval(ctx, sx + u * 0.2, sy - u * 1.3, u * 0.16, u * 0.12, '#d9a441');
    return;
  }
  if (sitsOld(p)) { // the oldest, in the seat by the hearth, a stick in hand
    isoPoly(ctx, [[sx - u * 0.46, sy - u * 0.4], [sx + u * 0.46, sy - u * 0.4], [sx + u * 0.26, sy - u * 1.3], [sx - u * 0.26, sy - u * 1.3]], dye || tunic);
    ctx.strokeStyle = '#3b332c'; ctx.lineWidth = Math.max(1, u * 0.24); ctx.beginPath(); ctx.moveTo(sx - u * 0.2, sy - u * 0.4); ctx.lineTo(sx - u * 0.2, sy + u * 0.05); ctx.moveTo(sx + u * 0.2, sy - u * 0.4); ctx.lineTo(sx + u * 0.2, sy + u * 0.05); ctx.stroke();
    isoOval(ctx, sx, sy - u * 1.6, u * 0.36, u * 0.36, '#f1c9a5');
    ctx.beginPath(); ctx.arc(sx, sy - u * 1.65, u * 0.38, Math.PI, 0); ctx.fillStyle = '#f2f2ee'; ctx.fill();
    isoStick(sx + u * 0.62, sy + u * 0.05, u);
    return;
  }
  const hair = age >= S.WHITE_AGE ? '#f2f2ee' : ['#3a2a1c', '#7a4a24', '#1f1a18', '#b58440'][p.id % 4];
  if (!moving && isoSits(p, x, y, sx, sy, u, age, tunic, hair, dye, now)) return;
  const step = moving ? Math.sin(now / 90 + p.id) * u * 0.28 : 0, k_ = isoTrade(p, moving, age), face = isoFacing(p, x, y, k_, moving);
  const lean = (moving ? 0 : ISO_STOOP[k_] || 0) * face, pen = k_ ? isoPen(sx, sy, u, face, Math.abs(lean), isoShade(tunic, 0.84)) : null;
  if (pen) isoBack(pen, p, k_, age, moving, now);
  isoBody(sx, sy, u, step, tunic, hair, lean);
  if (dye && age >= 14) isoPoly(ctx, [[sx - u * 0.48, sy - u * 0.45], [sx + u * 0.48, sy - u * 0.45], [sx + u * (0.37 + lean * 0.5), sy - u * 0.95], [sx - u * (0.37 - lean * 0.5), sy - u * 0.95]], dye); // the skirt of the tunic in the colour of the house
  if (pen) { if (moving) isoCarry(pen, p, k_, age, now); else isoWork(pen, p, k_, x, y, age, now); }
  if (withStick(p, age, moving)) isoStick(sx + u * 0.68 + step * 0.5, sy, u);
  if (redK > 0 && !moving && p.task && p.task.k === 'gather' && w.ecl.fr && p.id % 3) { // beating a pot at the red moon
    const g = Math.sin(now / 90 + p.id) * u * 0.15;
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = Math.max(1, u * 0.24); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + u * 0.3, sy - u * 1.3); ctx.lineTo(sx + u * 0.5, sy - u * 2.2 + g); ctx.stroke();
    isoOval(ctx, sx - u * 0.2, sy - u * 2.4, u * 0.34, u * 0.28, '#a8643a');
  }
  ctx.lineCap = 'butt';
}

// four-footed things, all from one maker
function isoBeast(x, y, k, body, head, face, moving, seed, now, extra, lie) {
  const a = ISO.a, u = a * k, sx = isoX(x, y), sy = isoY(x, y);
  isoShadow(x, y, 0.26 * k);
  if (lie) { // flat out, the head down on the paws
    isoOval(ctx, sx, sy - u * 0.11, u * 0.31, u * 0.13, body);
    isoOval(ctx, sx + face * u * 0.33, sy - u * 0.09, u * 0.12, u * 0.09, head);
    return;
  }
  const step = moving ? Math.sin(now / 80 + seed) * u * 0.07 : 0;
  ctx.strokeStyle = isoShade(body, 0.6); ctx.lineWidth = Math.max(1, u * 0.07);
  ctx.beginPath();
  for (const [dx, s] of [[-0.18, 1], [-0.08, -1], [0.1, 1], [0.2, -1]]) { ctx.moveTo(sx + dx * u, sy - u * 0.2); ctx.lineTo(sx + dx * u + step * s, sy); }
  ctx.stroke();
  isoOval(ctx, sx, sy - u * 0.27, u * 0.28, u * 0.16, body);
  isoOval(ctx, sx + face * u * 0.29, sy - u * 0.38, u * 0.12, u * 0.11, head);
  if (extra) extra(sx + face * u * 0.29, sy - u * 0.38, u);
}

function isoFlame(x, y, z, size, now, seed) {
  const a = ISO.a * size, sx = isoX(x, y), sy = isoY(x, y, z), f = Math.sin(now / 90 + seed * 7) * 0.12;
  for (const [s, col] of [[1, '#e85a24'], [0.66, '#ff9f30'], [0.34, '#ffe27a']]) {
    ctx.beginPath();
    ctx.moveTo(sx - a * 0.26 * s, sy);
    ctx.quadraticCurveTo(sx - a * 0.3 * s, sy - a * 0.34 * s, sx + f * a * s, sy - a * (0.72 + f) * s);
    ctx.quadraticCurveTo(sx + a * 0.3 * s, sy - a * 0.34 * s, sx + a * 0.26 * s, sy);
    ctx.quadraticCurveTo(sx, sy + a * 0.12 * s, sx - a * 0.26 * s, sy);
    ctx.fillStyle = col; ctx.fill();
  }
}
function isoGlow(x, y, z, r, rgb, al) {
  const sx = isoX(x, y), sy = isoY(x, y, z), rad = Math.max(1, r * ISO.a);
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
  g.addColorStop(0, `rgba(${rgb},${al.toFixed(3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
}
function isoSmoke(x, y, z, now, seed, strength) {
  const [wx, wy] = windV(), gale = wxNow() === 'storm' ? 2.2 : 1;
  for (let k = 0; k < 4; k++) {
    const ph = (now / 3600 + k / 4 + seed * 0.37) % 1;
    const px_ = x + wx * ph * 0.9 * gale, py_ = y + wy * ph * 0.9 * gale;
    isoOval(ctx, isoX(px_, py_), isoY(px_, py_, z + ph * 1.2), ISO.a * (0.08 + ph * 0.2), ISO.a * (0.07 + ph * 0.16), `rgba(235,235,230,${((1 - ph) * strength).toFixed(3)})`);
  }
}

// the shore: the far isle's jetty, the dugout, the salt pan, the drying kiln and market stalls
function isoShore(snow, now, c) {
  const L = w.land;
  if (L && L.b > 0) {
    const n = Math.round(Math.min(1, L.b / S.LAND_WORK) * L.len * 3);
    for (let k = 0; k <= n; k++) {
      const t = 0.3 + k / 3, x = L.bx + 0.5 + L.dx * t, y = L.by + 0.5 + L.dy * t;
      isoPush(x, y, () => {
        if (k % 3 === 1) isoBox(x, y, 0.06, 0.06, -ISO_DEPTH, 0, '#4e3622');
        isoBox(x, y, L.dx ? 0.17 : 0.3, L.dx ? 0.3 : 0.17, -0.06, 0.02, '#7a5a36', snow && k % 4 ? '#e6edf2' : k % 2 ? '#b08a58' : '#9a7448');
      }, -0.3);
    }
  }
  const K = w.canoe;
  if (S.boatTaken(w)) { // the groove the stolen dugout left in the sand, and small prints beside it
    const ox = K.lx - K.bx, oy = K.ly - K.by, a = ISO.a;
    isoPush(K.bx + 0.5, K.by + 0.5, () => {
      for (let k = -3; k <= 5; k++) {
        const x = K.bx + 0.5 + ox * k * 0.09, y = K.by + 0.5 + oy * k * 0.09;
        isoOval(ctx, isoX(x, y), isoY(x, y, -ISO_SAND), a * 0.13, a * 0.07, 'rgba(80,58,36,0.5)');
        const s = k & 1 ? 0.24 : 0.32;
        if (k < 4) isoOval(ctx, isoX(x + oy * s, y + ox * s), isoY(x + oy * s, y + ox * s, -ISO_SAND), a * 0.04, a * 0.025, 'rgba(60,42,26,0.8)');
      }
    }, -0.4);
  } else if (K && (K.ok ? K.at == null : K.wk >= 0)) {
    const x = K.bx + 0.5, y = K.by + 0.6;
    isoPush(x, y, () => {
      const sx = isoX(x, y), sy = isoY(x, y, -ISO_SAND), a = ISO.a;
      isoOval(ctx, sx, sy - a * 0.08, a * 0.62, a * 0.22, '#8a5a32');
      if (K.ok) isoOval(ctx, sx, sy - a * 0.13, a * 0.48, a * 0.13, '#3a281a');
    });
  }
  const P = w.pan;
  if (P) isoPush(P.x + 0.5, P.y + 0.5, () => {
    const q = (m, col) => isoPoly(ctx, [isoPt(P.x + m, P.y + m, -ISO_SAND), isoPt(P.x + 1 - m, P.y + m, -ISO_SAND), isoPt(P.x + 1 - m, P.y + 1 - m, -ISO_SAND), isoPt(P.x + m, P.y + 1 - m, -ISO_SAND)], col);
    q(0.05, '#8a7458');
    q(0.17, snow ? '#d8dde2' : P.b < S.PAN_WORK || P.st === 0 ? '#5e5040' : P.st === 1 ? '#4d8496' : '#f0ece0');
  }, -0.4);
  const D = w.dk;
  if (D) isoPush(D.x + 0.5, D.y + 0.5, () => {
    const x = D.x + 0.5, y = D.y + 0.5;
    isoShadow(x, y, 0.4);
    isoBox(x, y, 0.32, 0.32, 0, 0.1 + 0.3 * Math.min(1, D.b / S.PARCH_WORK), '#7c776e', D.b < S.PARCH_WORK ? '#57534c' : '#c9b27a');
  });
  const M = w.mkt, lc = S.clock(Math.max(0, w.t - 1));
  if (M && M.st && M.d === lc.day && lc.hour >= 8 && lc.hour < 16) for (const m of M.st) {
    const x = m.x + 0.5, y = m.y + 0.5, col = (AWNING[m.k] || AWNING.j)[0];
    isoPush(x, y, () => {
      isoShadow(x, y, 0.55);
      for (const dx of [-0.34, 0.34]) isoBox(x + dx, y, 0.035, 0.035, 0, 0.75, '#4e3622');
      isoBox(x, y + 0.12, 0.34, 0.12, 0.2, 0.3, '#7a5a36', '#c0975f');
      const a = ISO.a, n = 3 - Math.min(2, (M.tk && M.tk[m.k]) || 0), hen = m.k === 'h'; // the goods along the board; it thins as the day goes on
      if (hen) isoBox(x, y + 0.12, 0.28, 0.09, 0.3, 0.4, '#a87840', '#6e4a26');
      for (let i = 0; i < n; i++) {
        const [sx, sy] = isoPt(x - 0.2 + i * 0.2, y + 0.14, hen ? 0.42 : 0.33);
        if (hen) { const c = i % 2 ? HEN_BROWN : HEN; isoOval(ctx, sx, sy, a * 0.045, a * 0.06, c); isoOval(ctx, sx, sy - a * 0.06, a * 0.025, a * 0.02, '#d8433a'); }
        else isoOval(ctx, sx, sy, a * (m.k === 'a' ? 0.035 : 0.06), a * (m.k === 'j' || m.k === 'a' ? 0.07 : 0.035), { j: '#b87444', c: LOOM_CLOTH[i % 2], a: '#a4532e', q: '#e8dcae', f: ['#8a6a48', '#f0ece0', '#8d9094'][i] }[m.k]);
      }
      isoThatch(x, y, 0.46, 0.3, 0.75, 0.2, col, snow);
    });
  }
}

// small things from the sim that have a place on the map
function isoProps(pal, snow, now) {
  const at = (r, draw, wd = 1) => { if (r) isoPush(r.x / TILE + wd / 2, r.y / TILE + wd / 2, () => draw(r.x / TILE + wd / 2, r.y / TILE + wd / 2)); };
  at(shedRect(), (x, y) => { for (const dx of [-0.3, 0.3]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.4, '#6e4a2a'); isoThatch(x, y, 0.45, 0.35, 0.4, 0.22, '#b08a4a', snow); });
  at(vatRect(), (x, y) => isoBox(x, y, 0.2, 0.2, 0, 0.3, '#8a6a44', '#efe6cc'), 0.75);
  at(loomRect(), (x, y) => { for (const dx of [-0.28, 0.28]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.62, '#8a5a32'); isoBox(x, y, 0.3, 0.02, 0.14, 0.5, '#d8d0bc'); }, 0.75);
  at(rackRect(), (x, y) => { for (const dx of [-0.3, 0.3]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.42, '#6e4a2a'); isoBox(x, y, 0.36, 0.08, 0.4, 0.46, '#8a6a3a', '#e8dcae'); });
  if (w.seat) { // the old one's seat by the hearth
    const x = w.seat.x + 0.5, y = w.seat.y + 0.5;
    isoPush(x, y, () => { isoShadow(x, y, 0.28); isoBox(x, y - 0.14, 0.22, 0.04, 0, 0.62, '#7a5232', '#a87848'); isoBox(x, y, 0.22, 0.14, 0, 0.2, '#7a5232', snow ? '#eef3f7' : '#a87848'); }, -0.2);
  }
  const hay = w.hay;
  if (hay && hay.s && hay.h >= 1) {
    const want = S.hayWant(w), full = want ? Math.min(1, hay.h / want) : 0.5;
    isoPush(hay.s.x + 0.5, hay.s.y + 0.5, () => { isoShadow(hay.s.x + 0.5, hay.s.y + 0.5, 0.5); isoCone(hay.s.x + 0.5, hay.s.y + 0.5, 0.3 + full * 0.2, 0, 0.3 + full * 0.6, snow ? '#e4e8ec' : '#d3bc66'); });
  }
  const P = w.pot;
  if (P) isoPush(P.kx + 0.5, P.ky + 0.5, () => { isoShadow(P.kx + 0.5, P.ky + 0.5, 0.45); const sx = isoX(P.kx + 0.5, P.ky + 0.5), sy = isoY(P.kx + 0.5, P.ky + 0.5); ctx.beginPath(); ctx.ellipse(sx, sy, ISO.a * 0.42, ISO.a * 0.5, 0, Math.PI, 0); ctx.fillStyle = '#a0704a'; ctx.fill(); isoOval(ctx, sx, sy - ISO.a * 0.1, ISO.a * 0.12, ISO.a * 0.14, '#2a1a10'); });
  const Sp = w.spring;
  if (Sp) isoPush(Sp.x + 0.5, Sp.y + 0.5, () => { const sx = isoX(Sp.x + 0.5, Sp.y + 0.5), sy = isoY(Sp.x + 0.5, Sp.y + 0.5); isoOval(ctx, sx, sy, ISO.a * 0.5, ISO.a * 0.28, '#9a978d'); isoOval(ctx, sx, sy - ISO.a * 0.03, ISO.a * 0.34, ISO.a * 0.18, Sp.dry ? '#6e5638' : Sp.l < 0 ? '#1d3346' : snow ? '#d5e6ee' : '#3f7fa0'); // cracked mud when it has failed, dark when the water stands down in the well
    if (Sp.dry) { isoOval(ctx, sx - ISO.a * 0.1, sy - ISO.a * 0.05, ISO.a * 0.14, ISO.a * 0.02, '#3e2e1e'); isoOval(ctx, sx + ISO.a * 0.1, sy + ISO.a * 0.03, ISO.a * 0.12, ISO.a * 0.02, '#3e2e1e'); } });
  const Pd = Sp && Sp.pd;
  if (Pd) { // the village pond: a hole, then clay, then water that draws in as it falls
    const cx = Pd.x + S.POND_W / 2, cy = Pd.y + S.POND_H / 2, r = Pd.l / S.POND_FULL, stale = S.pondStale(w, clockNow()), sx = isoX(cx, cy), sy = isoY(cx, cy);
    const pool = (k, col) => { ctx.beginPath(); for (let j = 0; j < 24; j++) { const u = j * Math.PI / 12, x = cx + Math.cos(u) * 1.45 * k, y = cy + Math.sin(u) * 0.95 * k; ctx.lineTo(isoX(x, y), isoY(x, y)); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    isoPush(Pd.x, Pd.y, () => {
      pool(1, snow ? '#d9dde2' : Pd.s ? '#a08a62' : '#8a6a46');
      if (Pd.s === 0) { pool(0.8, '#5a3e28'); return; }
      pool(0.9, Pd.s === 1 ? '#b39b70' : '#7c6a4a');
      if (Pd.s === 1) return;
      if (r <= 0.01) { isoOval(ctx, sx, sy, ISO.a * 0.3, ISO.a * 0.02, '#3e2e1e'); return; }
      pool(0.36 + 0.5 * r, Pd.ic ? '#d6e6ee' : stale ? '#56783f' : '#3f7fa0');
      if (!Pd.ic && !stale) isoOval(ctx, sx - ISO.a * 0.2, sy - ISO.a * 0.08, ISO.a * 0.28, ISO.a * 0.03, '#8fc0d8');
    });
  }
  const R = w.stones;
  if (R) {
    const ring = new Map(R.s.map((o) => [o.k, o]));
    for (let k = 0; k < S.STONE_RING.length; k++) {
      if (!ring.has(k)) continue;
      const [dx, dy] = Array.isArray(S.STONE_RING[k]) ? S.STONE_RING[k] : [S.STONE_RING[k].x, S.STONE_RING[k].y];
      const x = R.cx + dx + 0.5, y = R.cy + dy + 0.5;
      isoPush(x, y, () => { isoShadow(x, y, 0.3); isoBox(x, y, 0.13, 0.09, 0, 0.62, '#b4afa4', snow ? '#f4f8fb' : '#d3cec2'); });
    }
  }
  const Y = w.yard;
  if (Y) {
    for (const g of w.graves) { // every grave in its own place: bare earth the first year, then a stone at the head
      const p = S.gravePos(Y, g.s), fresh = w.t - g.d < S.TICKS_PER_YEAR;
      isoPush(p.x, p.y, () => {
        if (fresh) isoOval(ctx, isoX(p.x, p.y), isoY(p.x, p.y), ISO.a * 0.16, ISO.a * 0.09, S.graveOpen(w, g) ? '#1c130c' : snow ? '#d9dde2' : '#6e4b2c');
        isoBox(p.x, p.y - 0.12, 0.07, 0.03, 0, fresh ? 0.16 : 0.22, fresh ? '#9a6a3c' : '#a9a49a', fresh ? '#b98552' : '#cfcabe');
        if (g.dg) isoBox(p.x + 0.05, p.y + 0.14, 0.035, 0.025, 0, 0.08, '#a9a49a', '#cfcabe'); // their dog, at the foot
      });
    }
    for (const P of yardPlots()) {
      for (let i = 0; i < P.w; i++) for (const y of [P.y + 0.05, P.y + S.YARD_H - 0.05]) isoPush(P.x + i + 0.5, y, () => isoBox(P.x + i + 0.5, y, 0.5, 0.05, 0, 0.14, '#8d8a80', '#aaa69b'), -0.02);
      if (!P.o) continue;
      const x = P.x + 4.45, y = P.y + 1.5, k = yewSize(P.o); // the yew: dark, broad and never bare
      isoPush(x, y, () => {
        isoShadow(x, y, 0.5 * k);
        isoBox(x, y, 0.07 * k, 0.07 * k, 0, 0.4 * k, '#5a3a28');
        for (let j = 0; j < 3; j++) isoCone(x, y, (0.5 - j * 0.1) * k, (0.2 + j * 0.32) * k, (0.85 + j * 0.32) * k, '#2b5c41');
        if (snow) isoCone(x, y, 0.16 * k, 1.18 * k, 1.5 * k, '#f4f8fb');
      });
    }
  }
  // pens: a post-and-rail fence round the goats, and round the pig sty
  const fence = (x0, y0, wd, ht) => {
    for (const [ax, ay, bx, by] of [[x0, y0, x0 + wd, y0], [x0, y0, x0, y0 + ht], [x0 + wd, y0, x0 + wd, y0 + ht], [x0, y0 + ht, x0 + wd, y0 + ht]]) {
      const n = Math.round(Math.hypot(bx - ax, by - ay) * 2);
      for (let j = 0; j < n; j++) {
        const x1 = ax + ((bx - ax) * j) / n, y1 = ay + ((by - ay) * j) / n, x2 = ax + ((bx - ax) * (j + 1)) / n, y2 = ay + ((by - ay) * (j + 1)) / n;
        isoRail(x1, y1, x2, y2, 0.34, 0);
      }
    }
  };
  if (w.goats && w.goats.pen) fence(w.goats.pen.x, w.goats.pen.y, S.PEN_W, S.PEN_H);
  if (w.pigs) {
    fence(w.pigs.x, w.pigs.sy, 1, 1);
    for (let k = 0; k < Math.min(4, w.pigs.s.length); k++) {
      const x = w.pigs.x + 0.3 + (k % 2) * 0.4, y = w.pigs.sy + 0.35 + Math.floor(k / 2) * 0.35;
      isoPush(x, y, () => isoBeast(x, y, 0.85, '#c99488', '#d9a89c', k % 2 ? -1 : 1, false, k, now));
    }
  }
}

// ---- what the sea leaves on the beach, and the seals ----
const isoLay = (o, reach) => { // something long lying along the shore: a point t tiles along it and s to the side
  const cx = o.x + 0.5 + o.dx * reach, cy = o.y + 0.5 + o.dy * reach;
  return (t, s = 0) => (o.dx !== 0 ? [cx + s, cy + t] : [cx + t, cy + s]);
};
function isoRibs(at, L, n, hw, rise, col) { // a keel or a spine with pairs of ribs curving up from it
  const a = ISO.a;
  ctx.lineCap = 'round';
  for (const [c, wide, z] of [['rgba(70,52,34,0.5)', 0.07, -ISO_SAND - 0.03], [col, 0, -ISO_SAND]]) { // a dark edge first, or pale bone is lost on pale sand
    ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, a * (0.1 + wide));
    ctx.beginPath(); ctx.moveTo(...isoPt(...at(-L), z)); ctx.lineTo(...isoPt(...at(L), z)); ctx.stroke();
    ctx.lineWidth = Math.max(1, a * (0.06 + wide)); ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const t = (((i + 0.5) / n) * 2 - 1) * L * 0.8, k = 1 - (t / L) ** 2 * 0.7;
      for (const s of [-1, 1]) {
        ctx.moveTo(...isoPt(...at(t), z));
        ctx.quadraticCurveTo(...isoPt(...at(t, s * hw * 1.3 * k), z + rise * 0.35 * k), ...isoPt(...at(t, s * hw * 0.75 * k), z + rise * k));
      }
    }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
function isoBeach(seals, now) {
  const a = ISO.a;
  for (const s of whaleSpots()) {
    const o = s.o, at = isoLay(o, o.dx ? 0.375 : 0.25), head = (o.x + o.y) & 1 ? 1 : -1, [cx, cy] = at(0);
    isoPush(cx, cy, () => {
      if (s.bone) {
        const old = (w.t - o.t) / S.TICKS_PER_YEAR, col = old > 20 ? '#a9a596' : old > 6 ? '#cdc7b4' : '#eee7d4', [hx, hy] = isoPt(...at(head * 0.88), -ISO_SAND);
        isoRibs(at, 0.8, 6, 0.24, 0.42, col);
        isoOval(ctx, hx, hy - a * 0.06, a * 0.17, a * 0.1, col); isoOval(ctx, hx, hy - a * 0.04, a * 0.05, a * 0.035, '#5c5648'); // the skull
        return;
      }
      const back = o.rot ? '#5a644a' : '#4f5a67', belly = o.rot ? '#8e9478' : '#9aa5b0', cut = 1 - o.m / o.m0;
      isoShadow(cx, cy, 0.8, -ISO_SAND);
      for (const low of [false, true]) for (let i = 0; i <= 16; i++) { // the back from one end to the other, then the belly under it
        const t = i / 8 - 1, u = (t * head + 1) / 2, r = 0.31 * Math.sqrt(Math.max(0.04, 1 - ((u - 0.62) / 0.72) ** 2)), flesh = 1 - u < cut; // u 1 at the head, cut up from there
        const [sx, sy] = isoPt(...at(t * 0.85), -ISO_SAND);
        if (!low) isoOval(ctx, sx, sy - a * r * 0.7, a * r, a * r * 0.85, flesh ? (o.rot ? '#6e4a36' : '#a5443a') : back);
        else isoOval(ctx, sx, sy - a * r * 0.28, a * r * 0.85, a * r * 0.34, flesh ? '#e2d8c2' : belly);
      }
      const [tx, ty] = isoPt(...at(-head * 1.02), -ISO_SAND + 0.05); // the fluke
      for (const d of [-1, 1]) isoOval(ctx, tx + d * a * 0.13, ty - a * 0.08, a * 0.17, a * 0.06, o.rot ? '#3c4636' : '#39434f');
    }, 0.2);
  }
  for (const s of wreckSpots()) {
    const o = s.o, at = isoLay(o, 0.25), [cx, cy] = at(0);
    isoPush(cx, cy, () => {
      if (s.old) { const yrs = (w.t - o.t) / S.TICKS_PER_YEAR; return isoRibs(at, 0.66, 5, 0.22, 0.3, yrs > 12 ? '#8f8a80' : yrs > 4 ? '#85715a' : '#7c5c3a'); } // only the keel and the ribs, greying
      const rim = [], z = -ISO_SAND, lie = (k) => (k / 8) * 2 - 1;
      isoShadow(cx, cy, 0.6, z);
      for (let k = 0; k <= 8; k++) rim.push(isoPt(...at(lie(k) * 0.72, 0.24 * (1 - lie(k) ** 2)), z + 0.22 + 0.1 * lie(k) ** 2));
      const far = [];
      for (let k = 8; k >= 0; k--) far.push(isoPt(...at(lie(k) * 0.72, -0.24 * (1 - lie(k) ** 2)), z + 0.22 + 0.1 * lie(k) ** 2));
      isoPoly(ctx, [...rim, ...far], '#3a281a');
      isoPoly(ctx, [...rim, isoPt(...at(0.5, 0.1), z), isoPt(...at(-0.5, 0.1), z)], '#7a5634'); // the near side, stove in amidships
      isoPoly(ctx, [rim[3], rim[4], isoPt(...at(-0.06, 0.16), z + 0.05)], '#2a1c12');
      const foot = isoPt(...at(0.2), z + 0.1), top = isoPt(...at(0.62, -0.2), z + 0.75);
      ctx.strokeStyle = '#5a3e26'; ctx.lineWidth = Math.max(1, a * 0.08); ctx.beginPath(); ctx.moveTo(...foot); ctx.lineTo(...top); ctx.stroke(); // the snapped mast and a rag of sail
      isoPoly(ctx, [top, [top[0] + a * 0.3, top[1] + a * (0.2 + 0.04 * Math.sin(now / 200))], [top[0] - a * 0.02, top[1] + a * 0.42]], '#c9bfa4');
    }, 0.1);
    if (!s.old && o.id == null && o.st !== 'done') isoPush(o.cx, o.cy, () => { // someone face down at the edge of the surf
      const sx = isoX(o.cx, o.cy), sy = isoY(o.cx, o.cy, -ISO_SAND), skin = o.live ? '#d9b89a' : '#b8b4a8';
      isoOval(ctx, sx + a * 0.06, sy + a * 0.02, a * 0.42, a * 0.17, 'rgba(235,242,250,0.5)');
      isoOval(ctx, sx + a * 0.08, sy - a * 0.05, a * 0.26, a * 0.09, '#3e5566');
      isoOval(ctx, sx - a * 0.2, sy - a * 0.06, a * 0.09, a * 0.08, '#2e2620'); isoOval(ctx, sx - a * 0.26, sy + a * 0.03, a * 0.1, a * 0.03, skin);
    }, 0.4);
  }
  const weed = wrackTiles();
  if (weed) for (let k = 0; k < Math.min(36, Math.ceil(weed.R.a * 3)); k++) {
    const [tx, ty] = weed.out[k % weed.out.length], x = tx + 0.1 + 0.8 * S.hash(tx * 5 + k, ty * 3 + k, 97), y = ty + 0.1 + 0.8 * S.hash(ty * 5 + k, tx * 3 + k, 97);
    isoPush(x, y, () => { isoOval(ctx, isoX(x, y), isoY(x, y, -ISO_SAND), a * 0.17, a * 0.07, '#3b4420'); isoOval(ctx, isoX(x, y) - a * 0.03, isoY(x, y, -ISO_SAND) - a * 0.03, a * 0.1, a * 0.04, k % 3 ? '#5c6a2c' : '#7d8a3e'); }, -0.4);
  }
  for (const s of seals) isoPush(s.x, s.y, () => {
    const col = SEAL_COLS[s.k % SEAL_COLS.length], f = s.face, sx = isoX(s.x, s.y);
    if (s.wet) { // a head in the swell, a ring round it
      const sy = isoY(s.x, s.y, -ISO_DEPTH) + Math.sin(now / 400 + s.k) * a * 0.03;
      isoOval(ctx, sx, sy + a * 0.02, a * 0.22, a * 0.08, 'rgba(225,240,245,0.35)'); isoOval(ctx, sx, sy - a * 0.06, a * 0.1, a * 0.11, '#55585c'); isoOval(ctx, sx + a * 0.05, sy - a * 0.07, a * 0.025, a * 0.025, '#1c1c1c');
      return;
    }
    const sy = isoY(s.x, s.y, -ISO_SAND), k = s.pup ? 0.62 : 1, u = a * k, up = s.up ? u * 0.1 : 0, coat = s.pup ? '#f2efe6' : col;
    isoOval(ctx, sx + u * 0.05, sy + u * 0.02, u * 0.36, u * 0.12, 'rgba(20,35,30,0.22)');
    isoOval(ctx, sx - f * u * 0.36, sy - u * 0.06, u * 0.1, u * 0.05, s.pup ? '#d8d4c8' : '#4a4c50'); // the tail flipper
    isoOval(ctx, sx, sy - u * 0.12, u * 0.33, u * 0.14, coat);
    isoOval(ctx, sx - f * u * 0.02, sy - u * 0.17, u * 0.2, u * 0.06, s.pup ? '#ffffff' : isoShade(col, 1.2));
    isoOval(ctx, sx + f * u * 0.29, sy - u * 0.22 - up, u * 0.11, u * 0.11, coat);
    isoOval(ctx, sx + f * u * 0.35, sy - u * 0.23 - up, u * 0.03, u * 0.03, '#1c1c1c');
  });
}
// the muck heap by the pen, steaming in the cold, and the wind vane by the hearth
const isoHeapSpot = () => { const r = heapRect(); return r ? { x: (r.x + r.mw / 2) / TILE, y: (r.y + r.mh / 2) / TILE + 0.1, r } : null; };
const isoVaneSpot = () => { const r = vaneRect(); return r ? { x: r.x / TILE, y: (r.y + 14) / TILE } : null; };
function isoYardThings(snow, now, wx) {
  const a = ISO.a, H = isoHeapSpot(), V = isoVaneSpot();
  if (H) isoPush(H.x, H.y, () => {
    const sx = isoX(H.x, H.y), sy = isoY(H.x, H.y), r = (H.r.mw / TILE) * 0.55;
    isoOval(ctx, sx, sy, a * r, a * r * 0.5, '#3a2818'); isoOval(ctx, sx, sy - a * r * 0.3, a * r * 0.75, a * r * 0.42, snow ? '#e4e8ec' : '#4f3823');
    if (!snow) for (const [dx, dy] of [[-0.4, -0.1], [0.3, -0.4], [0.1, 0.1]]) isoOval(ctx, sx + dx * a * r, sy + dy * a * r, a * 0.06, a * 0.02, '#8a6a3c'); // straw in it
    if (S.clock(w.t).season >= 2 || wx === 'cold') isoSmoke(H.x, H.y, 0.2, now, 23, 0.16);
  }, 0.1);
  if (V) isoPush(V.x, V.y, () => {
    const [vx, vy] = windV(), top = 1.45, len = wx === 'storm' ? 0.85 : wx === 'fog' ? 0 : wx === 'rain' || wx === 'snow' ? 0.65 : 0.5, sp = wx === 'storm' ? 70 : 240;
    ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = Math.max(1, a * 0.07); ctx.beginPath(); ctx.moveTo(...isoPt(V.x, V.y, 0)); ctx.lineTo(...isoPt(V.x, V.y, top)); ctx.stroke();
    ctx.strokeStyle = w.loom ? '#efe8d4' : '#b08c60'; ctx.lineWidth = Math.max(1.5, a * 0.13); ctx.beginPath(); ctx.moveTo(...isoPt(V.x, V.y, top - 0.06));
    if (!len) ctx.lineTo(...isoPt(V.x, V.y, top - 0.45)); // no wind: it hangs straight down
    else for (let k = 1; k <= 6; k++) { const t = (k / 6) * len; ctx.lineTo(...isoPt(V.x + vx * t, V.y + vy * t, top - 0.06 - (wx === 'storm' ? 0 : t * t * 0.5) + Math.sin(now / sp - k * 1.1) * 0.035 * k ** 0.7)); }
    ctx.stroke();
  }, 0.1);
}
// a standing stone on its way up from the shore: on two rollers, or tipped into its pit and coming upright, with ropes out to the haulers
function isoHaul(frac) {
  const C = w.stones && w.stones.cur;
  if (!C) return;
  const x = C.px + (C.x - C.px) * frac, y = C.py + (C.y - C.py) * frac, [tx, ty] = S.stoneSlot(w.stones, C.k), rising = C.x === tx && C.y === ty && C.up > 0;
  isoPush(x, y, () => {
    isoShadow(x, y, 0.35);
    if (rising) isoBox(x, y, 0.13, 0.09, 0, 0.12 + 0.5 * Math.min(1, C.up / S.STONE_UP), '#b4afa4', '#d3cec2');
    else { for (const dx of [-0.2, 0.2]) isoBox(x + dx, y, 0.05, 0.2, 0, 0.09, '#6e4a2a', '#8a6038'); isoBox(x, y, 0.36, 0.11, 0.09, 0.3, '#b4afa4', '#d3cec2'); }
    ctx.strokeStyle = 'rgba(214,196,150,0.85)'; ctx.lineWidth = Math.max(1, ISO.a * 0.04); ctx.beginPath();
    for (const p of w.people) {
      if (!p.task || p.task.k !== 'stone' || !p.task.pull || p.asleep) continue;
      const f = Math.min(1, Math.max(0, fw(p, frac)));
      ctx.moveTo(...isoPt(x, y, 0.2)); ctx.lineTo(...isoPt(p.px + (p.x - p.px) * f, p.py + (p.y - p.py) * f, 0.4));
    }
    ctx.stroke();
  });
}

// ---- rough ground, the woodyard, the bee garden, the bear pit and the birds ----
// ground going back to the woods: arching bramble, then gorse and thorn, then a young birch up through the thicket
function isoScrub(x, y, st, season, snow) {
  const a = ISO.a, dark = snow ? '#6a776a' : season === 2 ? '#5c5730' : season === 3 ? '#4a4c38' : '#35652f', mid = snow ? '#8f9c8e' : season === 2 ? '#857338' : season === 3 ? '#63664a' : '#4c8a3e';
  const bush = (u, v, r, seed) => {
    const sx = isoX(x + u, y + v), sy = isoY(x + u, y + v, r * 0.8);
    isoShadow(x + u, y + v, r);
    isoOval(ctx, sx, sy, a * r, a * r * 0.85, dark); isoOval(ctx, sx - a * r * 0.2, sy - a * r * 0.22, a * r * 0.72, a * r * 0.58, mid);
    if (snow) isoOval(ctx, sx, sy - a * r * 0.5, a * r * 0.7, a * r * 0.34, '#f1f5f8');
    else for (let k = 0; k < 5; k++) { // gorse in flower in spring, a little left in summer; blackberries in autumn
      const col = st === 1 ? (season === 2 ? '#3a1630' : season === 1 ? '#f0e6ea' : null) : season === 0 || (season === 1 && k < 2) ? '#f0cf3e' : null;
      if (col) isoOval(ctx, sx + (S.hash(seed, k, 115) - 0.5) * a * r * 1.4, sy + (S.hash(seed, k, 116) - 0.7) * a * r, a * 0.035, a * 0.03, col);
    }
  };
  const h = S.hash(x, y, 113), id = y * N + x;
  if (st === 1) { for (let k = 0; k < 3; k++) bush(0.2 + 0.28 * k, 0.25 + 0.5 * S.hash(id, k, 114), 0.15, id + k); return; }
  bush(0.28 + h * 0.1, 0.3, 0.23, id);
  if (st === 3) { // the birch stands at the back of the thorn
    const bx = x + 0.55, by = y + 0.45;
    isoBox(bx, by, 0.025, 0.025, 0, 0.75, '#e2ded2');
    if (season !== 3) for (const [dx, z, r] of [[-0.1, 0.72, 0.14], [0.1, 0.8, 0.13], [0, 0.98, 0.12]]) isoOval(ctx, isoX(bx, by) + dx * a, isoY(bx, by, z), a * r, a * r * 0.9, season === 2 ? '#dcae42' : '#7cb85a');
  }
  bush(0.72, 0.62, 0.22, id + 1);
  if (st === 3) bush(0.3, 0.8, 0.2, id + 2);
}
// the woodyard, the same four bays as on the pixel map: the block and the logs, firewood, green timber, seasoned timber.
// Every stack is its real size, under one long roof once the shed is up
const isoStackH = (px_) => 0.06 + (px_ / WY_MAXH) * 0.72;
function isoWoodyard(snow) {
  const Y = w.wy, a = ISO.a;
  if (!Y) return;
  const y = Y.y + 0.5, burnt = Y.fl != null && Y.fl >= 0 ? (w.t - Y.fl) / S.TICKS_PER_DAY : 1e9, day = Math.floor(w.t / S.TICKS_PER_DAY);
  const ends = (x, z, wd, r, col) => { const [ex, ey] = isoPt(x, y + wd, z); isoOval(ctx, ex, ey, a * r, a * r, col); }; // the cut ends facing the viewer
  const stack = [
    (x) => { // the logs, bark on, heaped in a pyramid, and the oak block with the axe in it
      const n = Math.min(10, Math.ceil(Y.lg / WY_LOG));
      for (let k = 0, row = 0, left = n; left > 0; row++) for (let j = 0; j < 4 - row && left > 0; j++, k++, left--) {
        const lx = x + 0.12 + (j - (3 - row) / 2) * 0.18, z = row * 0.14;
        isoBox(lx, y - 0.08, 0.075, 0.28, z, z + 0.14, '#6e4a2c', snow && row === 0 && n < 5 ? '#eef3f7' : '#8a5c36'); ends(lx, z + 0.07, 0.205, 0.07, '#d9ac74');
      }
      isoBox(x - 0.26, y + 0.36, 0.1, 0.1, 0, 0.17, '#7a5232', '#c09060');
      ctx.strokeStyle = '#b49a6a'; ctx.lineWidth = Math.max(1, a * 0.05); ctx.beginPath(); ctx.moveTo(...isoPt(x - 0.26, y + 0.36, 0.18)); ctx.lineTo(...isoPt(x - 0.12, y + 0.36, 0.42)); ctx.stroke();
    },
    (x) => { // firewood, split and stacked with the pale ends out
      if (Y.fw < 1) return;
      const h = isoStackH(Math.min(WY_MAXH, Math.ceil(Y.fw / WY_FW)));
      isoBox(x, y, 0.42, 0.26, 0, h, '#6e4a2a', '#9a7448');
      for (let r = 0; r * 0.11 + 0.1 <= h; r++) for (let k = 0; k < 7 - (r & 1); k++) ends(x - 0.35 + k * 0.117 + (r & 1) * 0.058, r * 0.11 + 0.06, 0.262, 0.045, S.hash(k, r, 75) < 0.5 ? '#d8b080' : '#c29562');
    },
    (x) => { // green timber, the oldest at the bottom and paling as it seasons
      let z = 0;
      for (const [d, n] of Y.gr) {
        const h = Math.min(0.78 - z, (Math.max(1, Math.ceil(n / WY_TM)) / WY_MAXH) * 0.72 + 0.04), age = Math.min(1, (day - d) / S.SEASON_DAYS);
        if (h <= 0.01) break;
        isoBox(x, y, 0.42, 0.24, z, z + h - 0.02, age < 0.33 ? '#8f9c56' : age < 0.66 ? '#aca266' : '#c2ae76', '#c9bd8a');
        z += h;
      }
    },
    (x) => { // seasoned timber: pale planks, a dark line between the layers
      if (w.timber < 1) return;
      const h = isoStackH(Math.min(WY_MAXH, Math.ceil(w.timber / WY_TM)));
      for (let z = 0; z < h - 0.02; z += 0.1) isoBox(x, y, 0.42, 0.24, z, Math.min(h, z + 0.08), '#dcc898', '#eadcb4');
    },
  ];
  isoPush(Y.x, y, () => { // chips and bark trodden into the ground, black where it has burnt
    isoPoly(ctx, [isoPt(Y.x - 0.1, y - 0.4, 0), isoPt(Y.x + S.WY_W + 0.1, y - 0.4, 0), isoPt(Y.x + S.WY_W + 0.1, y + 0.5, 0), isoPt(Y.x - 0.1, y + 0.5, 0)], snow ? '#d5d3cc' : Y.fi || burnt < 120 ? '#4a3e34' : '#a58a62');
  }, -0.5);
  const roofed = Y.sh == null ? 0 : Math.floor(S.WY_W * Y.sh + 1e-6), post = (px_, py_) => isoBox(px_, py_, 0.035, 0.035, 0, 0.9, '#5e4026');
  for (let k = 0; k < S.WY_W; k++) {
    const x = Y.x + k + 0.5;
    isoPush(x, y, () => {
      if (Y.sh != null) { if (k === 0) post(x - 0.48, y - 0.36); if (k === S.WY_W - 1) post(x + 0.48, y - 0.36); }
      stack[k](x);
      if (Y.sh != null) { if (k === 0) post(x - 0.48, y + 0.36); if (k === S.WY_W - 1) post(x + 0.48, y + 0.36); }
      if (k < roofed) isoThatch(x, y, 0.52, 0.46, 0.88, 0.26, '#b89a5a', snow);
    });
  }
  if (Y.fb) isoPush(Y.x - 0.4, y, () => { isoBox(Y.x - 0.4, y, 0.24, 0.13, 0, 0.16, '#5e4026', '#4a3322'); isoPoly(ctx, [isoPt(Y.x - 0.59, y - 0.08, 0.16), isoPt(Y.x - 0.21, y - 0.08, 0.16), isoPt(Y.x - 0.21, y + 0.08, 0.16), isoPt(Y.x - 0.59, y + 0.08, 0.16)], snow ? '#dfe8ee' : '#5d9ab8'); });
}
// bee logs stood on end under a flat stone; an empty one has moss on it, one the bear threw down lies split in the grass
function isoHives(snow, hf, now) {
  if (!w.bees) return;
  const a = ISO.a;
  for (const h of w.bees.h) isoPush(h.x + 0.5, h.y + 0.5, () => {
    const x = h.x + 0.5, y = h.y + 0.5;
    isoShadow(x, y, 0.24);
    if (h.tp != null && !h.a) {
      isoBox(x, y, 0.3, 0.1, 0, 0.16, '#8a6a44', snow ? '#eef3f7' : '#1a120c'); isoOval(ctx, isoX(x - 0.3, y + 0.25), isoY(x - 0.3, y + 0.25, 0.04), a * 0.16, a * 0.07, '#9a978d');
      for (const d of [-0.1, 0.12, 0.3]) isoOval(ctx, isoX(x + d, y + 0.24), isoY(x + d, y + 0.24, 0.02), a * 0.05, a * 0.03, '#d9b03e');
      return;
    }
    isoBox(x, y, 0.13, 0.13, 0, 0.46, '#a07a4c');
    isoBox(x, y, 0.19, 0.19, 0.46, 0.53, '#8a877d', snow ? '#eef3f7' : h.a ? '#aeaba0' : '#7d9460');
    const [sx, sy] = isoPt(x, y + 0.132, 0.17);
    isoOval(ctx, sx, sy, a * 0.05, a * 0.03, '#1a120c');
    if (h.a && !snow) isoOval(ctx, sx + a * 0.06, sy, a * 0.02, a * 0.02, '#f2cd4c');
  });
  for (const b of beeSpots(hf, now)) { // each bee keeps the line it flies on the pixel map, a little off the ground
    const hx = b.h.x + 0.5, hy = b.h.y + 0.5, dx = (b.x - hx * TILE) / TILE, dy = (b.y - hy * TILE) / TILE, z = 0.3;
    if (b.wisp != null) isoPush(hx + 0.4, hy + 0.1, () => isoOval(ctx, isoX(hx + 0.4, hy), isoY(hx + 0.4, hy, z + b.wisp), a * (0.06 + 0.1 * b.wisp), a * (0.05 + 0.08 * b.wisp), `rgba(225,225,220,${(0.6 * (1 - b.wisp)).toFixed(2)})`));
    else isoPush(hx + dx, hy + dy, () => isoOval(ctx, isoX(hx + dx, hy + dy), isoY(hx + dx, hy + dy, z), Math.max(0.8, a * 0.032), Math.max(0.8, a * 0.028), b.col), 0.2);
  }
}
function isoPit(snow) {
  const P = w.bear && w.bear.pit;
  if (!P) return;
  const x = P.x + 0.5, y = P.y + 0.5, a = ISO.a, deep = P.s > 0 ? 1 : Math.min(1, P.d / S.PIT_DIG);
  isoPush(x, y, () => {
    const q = (m, col) => isoPoly(ctx, [isoPt(P.x + m, P.y + m, 0), isoPt(P.x + 1 - m, P.y + m, 0), isoPt(P.x + 1 - m, P.y + 1 - m, 0), isoPt(P.x + m, P.y + 1 - m, 0)], col);
    if (P.s === 2) { q(0.1, snow ? '#d4dce1' : '#8f9a55'); return; } // turf over rods, nearly the grass
    q(0.06, '#7a5636'); q(0.28 - 0.16 * deep, '#1a120c');
    if (P.s === 0) isoOval(ctx, isoX(x + 0.5, y + 0.2), isoY(x + 0.5, y + 0.2, 0.06), a * 0.24, a * 0.13, '#8a6440');
    if (P.s !== 1) return;
    ctx.strokeStyle = snow ? '#dfe5e8' : '#b08a58'; ctx.lineWidth = Math.max(1, a * 0.09); ctx.beginPath(); // the hurdle laid over it
    for (let k = 0; k < 5; k++) { const d = 0.14 + k * 0.18; ctx.moveTo(...isoPt(P.x + 0.08, P.y + d, 0.05)); ctx.lineTo(...isoPt(P.x + 0.92, P.y + d, 0.05)); if (k % 2 === 0) { ctx.moveTo(...isoPt(P.x + d, P.y + 0.08, 0.05)); ctx.lineTo(...isoPt(P.x + d, P.y + 0.92, 0.05)); } }
    ctx.stroke();
  }, -0.3);
}
function isoWing(x, y, z, flap, col, k = 1) { // a bird in the air: two strokes, up or level
  const a = ISO.a * k, sx = isoX(x, y), sy = isoY(x, y, z), up = flap ? -a * 0.13 : a * 0.03;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, a * 0.07);
  ctx.beginPath(); ctx.moveTo(sx - a * 0.2, sy + up); ctx.lineTo(sx, sy); ctx.lineTo(sx + a * 0.2, sy + up); ctx.stroke();
}
// stick nests high in the trees where the rooks live, and who sits by them
function isoRookery(season, hf, now) {
  const trees = rookTrees(), C = w.crow, a = ISO.a;
  if (!trees) return;
  const n = Math.min(14, Math.max(2, C.b >> 1)), wx = wxNow(), home = wx !== 'storm' && wx !== 'fog' && !C.cur && hf >= 5.5 && hf < 18, sit = home ? rookSit(n, season) : 0;
  for (let i = 0; i < n; i++) {
    const [tx, ty] = trees[i % trees.length], k = 0.4 + 0.45 * Math.min(1, w.wood[ty * N + tx] / 12), [px_, py_] = isoTrunk(tx, ty);
    const fir = S.hash(tx * 7, ty * 7, 5) < 0.35, more = i >= trees.length, lean = (S.hash(tx, ty, 217) < 0.5 ? -1 : 1) * (more ? -1 : 1); // a second nest in the same tree sits on its other side
    const side = lean * (fir ? 0.13 : 0.2) * k, z = ((fir ? 0.92 : 1.08) - (more ? 0.24 : 0)) * k;
    isoPush(tx + 0.5, ty + 0.5, () => {
      const sx = isoX(px_, py_) + side * a, sy = isoY(px_, py_, z);
      isoOval(ctx, sx, sy, a * 0.15, a * 0.075, '#3a2a1a'); isoOval(ctx, sx, sy - a * 0.03, a * 0.1, a * 0.035, '#7a6040');
      if (i >= sit) return;
      if (Math.floor(now / (1800 + S.hash(i, 9, 219) * 2600) + i) % 7 === 0) isoWing(px_ + side / 2, py_ - side / 2, z + 0.45, Math.floor(now / 110 + i) % 2, ROOK); // one flaps up and settles again
      else isoRook(sx, sy - a * 0.03, i % 2 ? 1 : -1);
    }, 0.02);
  }
}
// what is in the air over everything: the rooks wheeling home at dusk, gulls over the shallows
function isoBirds(c, hf, dark, now) {
  const trees = rookTrees(), C = w.crow, wx = wxNow();
  if (trees && !C.cur && hf >= 18 && hf < 21 && wx !== 'storm' && wx !== 'fog') {
    const k = (hf - 18) / 3, cx = (C.rk % N) + 0.5, cy = Math.floor(C.rk / N) + 0.5;
    for (let i = 0; i < Math.min(18, Math.ceil(C.b / 2)); i++) {
      const an = now / (900 + S.hash(i, 1, 223) * 500) + S.hash(i, 2, 223) * 6.28, r = (0.8 + S.hash(i, 3, 223) * 1.8) * (1 - k * 0.6);
      isoWing(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 2.6 - k * 1.1 + S.hash(i, 4, 223) * 0.6, Math.floor(now / 120 + i) % 2, ROOK);
    }
  }
  for (const g of gullSpots(c, dark, now)) isoWing(g.x / TILE, g.y / TILE, 1.3, g.flap, '#f4f7f8', 1.1);
}

// ---- boats and people from over the water ----
const isoWet = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= N || ty >= N || w.tiles[ty * N + tx] === S.T.WATER; };
function isoBoat(x, y, z, n, tunic, head) { // a dugout with n heads in a row
  const a = ISO.a, sx = isoX(x, y), sy = isoY(x, y, z), L = n > 2 ? 0.8 : 0.55;
  isoOval(ctx, sx, sy, a * L, a * 0.2, '#6e4a2c'); isoOval(ctx, sx, sy - a * 0.05, a * (L - 0.13), a * 0.12, '#3a281a');
  for (let i = 0; i < n; i++) {
    const hx = sx + (i - (n - 1) / 2) * a * Math.min(0.3, 1.2 / n);
    isoOval(ctx, hx, sy - a * 0.32, a * 0.12, a * 0.12, head); isoOval(ctx, hx, sy - a * 0.14, a * 0.14, a * 0.14, tunic);
  }
}
function isoVisitor(o, frac, fest, now) {
  const g = o.g, u = isoTall() * (g.a < 14 ? 0.78 : 1), dance = fest && g.k === 'fest';
  const moving = g.x !== g.px || g.y !== g.py, tunic = o.chase ? '#5f86b5' : o.raid ? RAIDER : GUEST, seed = g.nm ? g.nm.length * 3 + (g.a || 0) : 1;
  const sx = isoX(o.x, o.y), sy = isoY(o.x, o.y, dance && !moving ? Math.abs(Math.sin(now / 240 + seed)) * 0.14 : 0);
  isoShadow(o.x, o.y, 0.16);
  if (g.k === 'sleep' && !moving) { // rolled in a cloak by the embers
    isoOval(ctx, sx, sy - u * 0.25, u * 0.95, u * 0.36, GUEST); isoOval(ctx, sx - u * 0.85, sy - u * 0.4, u * 0.3, u * 0.3, '#f1c9a5');
    return;
  }
  if (g.s && !dance) isoOval(ctx, sx - u * 0.5, sy - u * 1.15, u * 0.4, u * 0.5, SACK); // a sack over the shoulder
  isoBody(sx, sy, u, moving ? Math.sin(now / 90 + seed) * u * 0.28 : 0, tunic, o.raid && !o.chase ? RAIDER_HI : '#7a4a24');
  if (o.raid && !o.chase) isoOval(ctx, sx, sy - u * 1.95, u * 0.42, u * 0.3, RAIDER_HI); // a hood pulled low
  else if (!o.chase && g.hm !== 1) isoPoly(ctx, [[sx + u * 0.05, sy - u * 2.05], [sx + u * 0.2, sy - u * 2.1], [sx + u * 0.3, sy - u * 2.75]], '#f4ecd8'); // the white feather of the far isle
  if (o.chase) { // a brand from the hearth
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = Math.max(1, u * 0.18); ctx.beginPath(); ctx.moveTo(sx + u * 0.45, sy - u); ctx.lineTo(sx + u * 0.65, sy - u * 2); ctx.stroke();
    isoFlame(o.x + 0.65 * u / ISO.a / 2, o.y - 0.65 * u / ISO.a / 2, 2 * u / ISO.a, 0.45, now, seed);
  }
}
function isoVisitors(frac, now, fest) {
  // the pixel map's own functions say where everyone is (they also paint on its canvas, which is not shown now)
  const all = drawIsle(frac, now, fest).concat(drawRaid(frac, now), drawInc(frac, now), drawLandBoat(frac, now));
  for (const o of all) {
    if (o.boat) isoPush(o.x, o.y, () => isoBoat(o.x, o.y, isoWet(o.x, o.y) ? -ISO_DEPTH : -ISO_SAND, Math.min(6, o.n), o.raid ? RAIDER : GUEST, o.raid ? RAIDER_HI : '#f1c9a5'));
    else isoPush(o.x, o.y, () => isoVisitor(o, frac, fest, now), 0.05);
  }
  return all;
}
// what the children and the seasons put up: snowmen, scarecrows, and the rooks they are there for
function isoGreen(rooks) {
  const a = ISO.a;
  for (const m of (w.snow && w.snow.men) || []) if (m.s >= 1) isoPush(m.x + 0.5, m.y + 0.7, () => {
    const sx = isoX(m.x + 0.5, m.y + 0.7), sy = isoY(m.x + 0.5, m.y + 0.7), lean = m.m ? a * 0.08 : 0;
    if (m.m) isoOval(ctx, sx, sy, a * 0.42, a * 0.18, '#5d6a74'); else isoShadow(m.x + 0.5, m.y + 0.7, 0.28);
    isoOval(ctx, sx, sy - a * 0.16, a * 0.27, a * 0.22, '#eef3f7');
    if (m.s >= 2) isoOval(ctx, sx + lean, sy - a * 0.46, a * 0.2, a * 0.18, '#f4f8fb');
    if (m.s >= 3) { isoOval(ctx, sx + lean * 2, sy - a * 0.7, a * 0.14, a * 0.13, '#ffffff'); isoOval(ctx, sx + lean * 2 + a * 0.12, sy - a * 0.68, a * 0.07, a * 0.03, '#c8743a'); isoOval(ctx, sx + lean * 2 - a * 0.03, sy - a * 0.73, a * 0.025, a * 0.025, '#2a2a2a'); }
  });
  for (const s of (w.crow && w.crow.m) || []) if (s.x != null) isoPush(s.x + 0.5, s.y + 0.5, () => {
    const x = s.x + 0.5, y = s.y + 0.5, sx = isoX(x, y), sy = isoY(x, y), coat = s.hd ? '#8a6a44' : '#c9ad62';
    ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = Math.max(1, a * 0.08);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - a * 0.85); ctx.moveTo(sx - a * 0.36, sy - a * 0.62); ctx.lineTo(sx + a * 0.36, sy - a * 0.62); ctx.stroke();
    isoPoly(ctx, [[sx - a * 0.28, sy - a * 0.66], [sx + a * 0.28, sy - a * 0.66], [sx + a * 0.16, sy - a * 0.26], [sx - a * 0.16, sy - a * 0.26]], coat);
    isoOval(ctx, sx, sy - a * 0.8, a * 0.12, a * 0.12, '#d9c79a'); isoOval(ctx, sx, sy - a * 0.9, a * 0.2, a * 0.06, '#3a2c20');
    if (s.d <= 0) isoRook(sx, sy - a * 1.0, 1); // found out: a rook sits on the hat
  });
  for (const r of rooks) isoPush(r.x, r.y, () => isoRook(isoX(r.x, r.y), isoY(r.x, r.y), S.hash(Math.round(r.x * 8), Math.round(r.y * 8), 79) < 0.5 ? -1 : 1));
}
// the board before a door with too much grain behind it, loaves along it and a lamp in the middle
function isoBoard(B, now) {
  const x = B.x + 0.5, y = B.y + 0.55, n = boardLoaves(B);
  // u along the board, v across it: along the front of the house, or down its side
  const box = (u, v, hu, hv, z0, z1, col, lid) => (B.v ? isoBox(x + v, y + u, hv, hu, z0, z1, col, lid) : isoBox(x + u, y + v, hu, hv, z0, z1, col, lid));
  for (const [v, bias] of [[-0.42, -0.3], [0.42, -0.1]]) isoPush(x, y + v, () => box(0, v, 1, 0.06, 0, 0.12, '#6e4a2c', '#8a6038'), bias); // the logs to sit on
  isoPush(x, y, () => {
    for (const u of [-0.75, 0.75]) box(u, 0, 0.08, 0.14, 0, 0.26, '#6e4a2c');
    box(0, 0, 1, 0.17, 0.26, 0.32, '#a07c52', '#c29a68');
    for (let i = 0; i < n; i++) { const u = -0.85 + i * 0.36 + (i > 2 ? 0.1 : 0), lx = B.v ? x : x + u, ly = B.v ? y + u : y; if (u < 0.95) isoOval(ctx, isoX(lx, ly), isoY(lx, ly, 0.37), ISO.a * 0.11, ISO.a * 0.07, '#d9a441'); }
    isoFlame(x + 0.05, y, 0.36, 0.25, now, 29);
  });
}
function isoRook(sx, sy, face) {
  const a = ISO.a;
  isoOval(ctx, sx, sy - a * 0.07, a * 0.12, a * 0.07, ROOK); isoOval(ctx, sx + face * a * 0.11, sy - a * 0.13, a * 0.05, a * 0.05, ROOK_HI);
  isoOval(ctx, sx + face * a * 0.17, sy - a * 0.12, a * 0.035, a * 0.02, ROOK_BILL);
}
// small fires away from the hearth; returns the light each throws by night: [x, y, z, radius in tiles, rgb, strength]
function isoFires(c, now) {
  const out = [], pot = potFire(), wat = watchFire(), vig = S.vigilFire(w, c), kin = S.kinFire(w);
  const fire = (x, y, z, size, r, seed, smoke) => {
    isoPush(x, y, () => { isoFlame(x, y, z, size, now, seed); if (smoke) isoSmoke(x, y, z + 0.2, now, seed, smoke); }, 0.1);
    out.push([x, y, z + 0.2, r, '255,140,50', 0.55]);
  };
  if (pot === 2) fire(w.pot.kx + 0.5, w.pot.ky + 0.85, 0, 0.6, 1.8, 11, 0.55);
  else if (pot) { isoPush(w.pot.kx + 0.5, w.pot.ky + 0.5, () => isoSmoke(w.pot.kx + 0.5, w.pot.ky + 0.5, 0.5, now, 11, 0.3), 0.1); out.push([w.pot.kx + 0.5, w.pot.ky + 0.7, 0.1, 0.8, '255,110,40', 0.3]); }
  if (wat) fire(w.watch.x + 0.9, w.watch.y + 0.6, -ISO_SAND, wat === 1 ? 0.18 : 0.6, wat === 1 ? 0.8 : 2.4, 13, 0.2);
  if (vig) fire(vig.x, vig.y, 0, 0.55, 2.6, 17, 0.2);
  if (S.yardFire(w)) for (let k = 0; k < S.WY_W; k++) fire(w.wy.x + k + 0.5, w.wy.y + 0.6, 0.45, k === 1 ? 1.5 : 1.1, k === 1 ? 4 : 2.2, 31 + k, 0.6); // the woodyard alight
  if (S.hayFire(w)) fire(w.hay.s.x + 0.5, w.hay.s.y + 0.6, 0.35, 1.5, 3.6, 37, 0.6);
  else if (S.hayHeating(w) && w.hay.h >= 1) isoPush(w.hay.s.x + 0.5, w.hay.s.y + 0.5, () => isoSmoke(w.hay.s.x + 0.5, w.hay.s.y + 0.5, 0.8, now, 37, 0.25), 0.1); // steam off a stack put up damp
  const B = S.tableNow(w);
  if (B) { isoBoard(B, now); out.push([B.x + 0.5, B.y + 0.55, 0.4, 2, '255,180,90', 0.5]); }
  if (kin) fire(kin.x, kin.y, 0, 0.6, 2.6, 19, 0.35); // for one of their own over the water
  if (S.smudgeOn(w)) for (const o of w.smudge.on) fire(o.x + 0.5, o.y + 0.7, 0, 0.25, 1, o.id, 0.45); // damp straw: more smoke than flame
  return out;
}
// banks of sea fog drifting over the island down the wind: one soft round puff, stretched wide and flat
const isoPuffs = {};
function isoPuff(col) {
  if (isoPuffs[col]) return isoPuffs[col];
  const im = document.createElement('canvas'); im.width = 128; im.height = 64;
  const g = im.getContext('2d');
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
    const f = 1 - Math.min(1, Math.hypot((x - 63.5) / 64, (y - 31.5) / 32));
    if (f > 0) { g.fillStyle = `rgba(${col},${(f * f * (3 - 2 * f)).toFixed(3)})`; g.fillRect(x, y, 1, 1); }
  }
  return (isoPuffs[col] = im);
}
function isoFog(now, dark) {
  const [vx, vy] = windV(), puff = isoPuff(dark > 0.3 ? '120,128,140' : '222,228,232'), span = N + 16;
  for (let i = 0; i < 60; i++) {
    const d = drops[i], go = now * (0.0002 + d.s * 0.0002);
    const x = wrap(d.x * span + go * vx, span) - 8, y = wrap(d.y * span + go * vy, span) - 8;
    const al = 0.42 * (1 - dark * 0.55) * (0.55 + 0.45 * Math.sin(now / 7000 + d.s * 9)); // each bank thickens and thins
    const sx = isoX(x, y), sy = isoY(x, y), r = ISO.a * (8 + d.s * 9);
    if (sx < -r || sx > cv.width + r || sy < -r || sy > cv.height + r) continue;
    ctx.globalAlpha = al;
    ctx.drawImage(puff, sx - r, sy - r * 0.36, r * 2, r * 0.72);
  }
  ctx.globalAlpha = 1;
}

function drawDiorama(now, c, frac, hf, dark, moonL) {
  isoCamera();
  pile = snowPile();
  const cover = snowCover(), snow = cover > 0.5, a = ISO.a, wx = wxNow();
  const pal = snow ? ISO_GROUND[3] : c.season === 3 ? ISO_BARE : ISO_GROUND[c.season];
  const W = cv.width, H = cv.height;
  ctx.imageSmoothingEnabled = true;
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, wx === 'storm' ? '#2e4a57' : '#2f7187'); sea.addColorStop(1, wx === 'storm' ? '#182b36' : '#1c4a63');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
  // swell lines on the open sea, moving with the island as it is dragged
  const silver = moonL * Math.min(1, dark * 2); // the crests catch a bright moon
  ctx.strokeStyle = silver > 0.05 ? `rgba(225,236,250,${(0.2 + 0.5 * silver).toFixed(3)})` : 'rgba(190,230,235,0.20)'; ctx.lineWidth = Math.max(1, a * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 420; i++) {
    const x = S.hash(i, 1, 77) * (N + 24) - 12, y = S.hash(i, 2, 77) * (N + 24) - 12;
    const sx = isoX(x, y), sy = isoY(x, y, -ISO_DEPTH), len = a * (0.35 + 0.3 * Math.sin(now / 900 + i));
    if (sx < -a || sx > W + a || sy < -a || sy > H + a || len <= 0) continue;
    ctx.moveTo(sx - len, sy); ctx.quadraticCurveTo(sx, sy - a * 0.14, sx + len, sy);
  }
  ctx.stroke();
  if (silver > 0.05) { // and lays a broken path of light on the water under it
    const m = moonSpot(), mx = m.X0 + m.R * m.u, my = m.Y0 + m.R * 2 * m.u;
    for (let i = 0; i < 90; i++) {
      const t = S.hash(i, 1, 95), al = silver * (1 - t * 0.8) * Math.max(0, Math.sin(now / 650 + S.hash(i, 2, 95) * 40));
      if (al > 0.03) isoOval(ctx, mx + (S.hash(i, 3, 95) - 0.5) * (24 + 150 * t) * dpr, my + (10 + t * 0.6 * H), (4 + 12 * t) * dpr, 1.1 * dpr, `rgba(240,244,255,${al.toFixed(3)})`);
    }
  }
  // surf round the foot of the island
  const surfA = 0.35 + 0.2 * Math.sin(now / 700);
  for (const s of w.ice && w.ice.on ? [] : surf) { // no waves break while the shore is iced
    const x = s.X / TILE, y = s.Y / TILE, lx = x + s.a, ly = y + s.b;
    const off = 0.16 + 0.1 * Math.sin(now / 700 + s.h * 6);
    const p0 = s.a ? [s.a > 0 ? lx - off : lx + 1 + off, y] : [x, s.b > 0 ? ly - off : ly + 1 + off];
    const p1 = s.a ? [p0[0], y + 1] : [x + 1, p0[1]];
    ctx.strokeStyle = `rgba(225,246,245,${surfA.toFixed(3)})`; ctx.lineWidth = Math.max(1, a * 0.1);
    ctx.beginPath(); ctx.moveTo(isoX(p0[0], p0[1]), isoY(p0[0], p0[1], -ISO_DEPTH)); ctx.lineTo(isoX(p1[0], p1[1]), isoY(p1[0], p1[1], -ISO_DEPTH)); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // the land
  const res = Math.min(32, Math.max(6, Math.round(a / 4) * 4));
  const key = `${w.t}:${res}:${w.epoch}`;
  if (key !== isoBuilt) { isoBuildGround(res); isoBuilt = key; }
  const k = a / res;
  ctx.drawImage(isoGround, ISO.ox - (N * res + 2) * k, ISO.oy - 2 * k, isoGround.width * k, isoGround.height * k);

  // everything that stands, back to front
  isoList = [];
  const seen = (x, y) => { const sx = isoX(x, y), sy = isoY(x, y); return sx > -3 * a && sx < W + 3 * a && sy > -2 * a && sy < H + 3 * a; };
  const taken = new Set([...w.buildings, ...w.fields].map((o) => o.y * N + o.x));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (w.tiles[i] !== S.T.FOREST || taken.has(i) || !seen(x, y)) continue;
    if (S.isStool(w, i)) isoPush(x + 0.5, y + 0.5, () => isoBox(x + 0.5, y + 0.5, 0.14, 0.14, 0, 0.16, '#8a6038', snowAt(cover, x, y) ? SNOW_COL : '#d0a870'));
    else isoPush(x + 0.5, y + 0.5, () => isoTree(x, y, w.wood[i] / 12, isoPal(c.season, cover, x, y), snowAt(cover, x, y), c.season, now));
  }
  const burning = new Set(S.hfOn(w) ? w.hf.cur.b.map((e) => e[0]) : []);
  const homes = new Set(w.people.map((p) => p.home)), first = S.firstIn(w), eaves = S.eavesNow(w);
  for (const b of w.buildings) {
    const x = b.x + 0.5, y = b.y + 0.5;
    if (b.kind === 'granary') { isoPush(x, y, () => isoGranary(b, snow)); continue; }
    isoPush(x, y, () => {
      isoHouse(b, pal, snow, burning.has(b.id), homes.has(b.id));
      if (first && first.h === b.id && b.progress >= 1 && !b.dmg) isoSheaf(b);
      if (b.sw != null && !b.dmg) isoSworn(b);
      if (b.progress >= 1 && !b.dmg) isoHens(b, snow);
      if (eaves != null && homes.has(b.id) && b.progress >= 1 && !b.dmg) isoEaveJar(b, eaves);
      if (burning.has(b.id)) for (let j = 0; j < 4; j++) isoFlame(x - 0.3 + j * 0.2, y + 0.1, 0.55 + (j % 2) * 0.2, 0.8, now, b.id + j);
      else if (homes.has(b.id) && b.progress >= 1 && !b.dmg && (c.season === 3 || hf < 8 || hf > 17)) isoSmoke(x + 0.2, y - 0.14, 1.15, now, b.id, 0.5);
    });
    isoStraw(b);
    if (b.progress >= 1 && !b.dmg && S.coopAt(w, b.id)) isoPush(b.x + 0.84, b.y + 1.12, () => isoCoop(b, snow), 0.1);
  }
  const St = w.street, hall = drawHall(now), indoors = !!(hall && hall.full); // the pixel map's own function says who is in tonight
  if (St && St.hx != null) isoPush(St.hx + 1.5, St.hy + 1, () => { isoHall(St, snow); if (hall && (hall.full || hall.bench)) isoHallLit(St, hall.full, now); }, 0.4);
  for (const f of w.fields) if (seen(f.x, f.y)) isoPush(f.x + 0.5, f.y + 0.5, () => isoCrop(f, snowAt(cover, f.x, f.y), now), -0.6);
  isoEdges(c.season, cover, seen);
  for (const e of S.scrubOf(w)) { const x = e[0] % N, y = Math.floor(e[0] / N); if (w.tiles[e[0]] === S.T.GRASS && seen(x, y)) isoPush(x + 0.5, y + 0.5, () => isoScrub(x, y, e[1], c.season, snowAt(cover, x, y))); }
  isoRookery(c.season, hf, now);
  isoWoodyard(snow);
  isoHives(snow, hf, now);
  isoPit(snow);
  isoProps(pal, snow, now);
  isoShore(snow, now, c);
  const seals = drawSeals(hf, now); // the pixel map's own function says where they lie
  isoBeach(seals, now);
  isoYardThings(snow, now, wx);
  isoHaul(frac);

  // the hearth
  const hx = w.fire.x + 0.5, hy = w.fire.y + 0.5, fest = festNow(c);
  isoPush(hx, hy, () => {
    for (let j = 0; j < 7; j++) { const an = (j / 7) * 6.283; isoOval(ctx, isoX(hx + Math.cos(an) * 0.34, hy + Math.sin(an) * 0.34), isoY(hx + Math.cos(an) * 0.34, hy + Math.sin(an) * 0.34), a * 0.11, a * 0.08, '#a9a49a'); }
    isoFlame(hx, hy, 0.02, fest ? 2.2 : 1.05, now, 1);
    isoSmoke(hx, hy, fest ? 1.8 : 0.9, now, 5, 0.4);
  });
  // wildfire
  const flames = [];
  if (S.blazeOn(w)) for (const [i] of w.blaze.cur.b) {
    const x = (i % N) + 0.5, y = Math.floor(i / N) + 0.5;
    flames.push([x, y]);
    isoPush(x, y, () => { isoFlame(x - 0.15, y, 0.2, 1.2, now, i); isoFlame(x + 0.2, y + 0.15, 0, 0.9, now, i + 3); isoSmoke(x, y, 1, now, i, 0.55); }, 0.3);
  }

  const lights = isoFires(c, now);
  if (hall && (hall.full || hall.bench)) lights.push([St.hx + 1, St.hy + 1.1, 0.2, hall.full ? 2.6 : 1.3, '255,160,70', hall.full ? 0.6 : 0.35]);
  const visitors = isoVisitors(frac, now, fest), rooks = drawRooks(frac, now);
  isoGreen(rooks);

  // folk
  const shown = [], fw_ = (p) => Math.min(1, Math.max(0, fw(p, frac)));
  for (const p of w.people) {
    if (p.asleep) continue;
    let x = p.px + (p.x - p.px) * fw_(p), y = p.py + (p.y - p.py) * fw_(p);
    const moving = (p.x !== p.px || p.y !== p.py) && fw_(p) < 1;
    let hop = 0;
    if (fest && p.task && p.task.k === 'fest' && !moving) { // the ring round the bonfire
      const dx = x - hx, dy = y - hy, r = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx) + ((p.task.r || 0) % 2 ? -1 : 1) * (now / (2400 * r));
      x = hx + Math.cos(an) * r; y = hy + Math.sin(an) * r; hop = Math.abs(Math.sin(now / 240 + p.id)) * 0.14;
    }
    if (p.task && (p.task.k === 'tale' || p.task.k === 'wake') && indoors && p.x >= St.hx && p.x <= St.hx + 2 && p.y >= St.hy && p.y <= St.hy + 1) continue; // indoors
    const off = moving || !p.task ? null : isoOff(p, x, y, now);
    if (off) { x = off.x; y = off.y; }
    shown.push({ p, x, y });
    if (p.task && p.task.isl === 2) { isoPush(x, y, () => { isoFlame(x, y, 0, 0.5, now, 23); isoSmoke(x, y, 0.2, now, 23, 0.45); }, 0.1); lights.push([x, y, 0.2, 2, '255,140,50', 0.6]); } // their fire on the far shore
    else if (p.task && p.task.sea) isoPush(x, y, () => isoAfloat(p, x, y, moving, now));
    else if (seen(x, y)) isoPush(x, y, () => isoFolk(p, x, y, off ? off.z : hop, moving, now, !!off), off ? 0.3 : 0.05);
    const fr = S.friendPlay(w, p); // two friends and a hide ball between them
    if (fr && p.id < fr.id && stands(p, frac) && stands(fr, frac) && seen(x, y)) { const b = ballAt(p, fr, now); isoPush(b.x, b.y, () => isoOval(ctx, isoX(b.x, b.y), isoY(b.x, b.y, b.z), Math.max(1.2, ISO.a * 0.09), Math.max(1.2, ISO.a * 0.09), BALL), 0.06); }
  }
  lastShown = shown;
  const biers = bierSpots(frac);
  for (const o of biers) isoPush(o.x, o.y, () => { // the dead on the bearers' shoulders; a baby in someone's arms
    const baby = o.bier.a < 2, L = baby ? 0.14 : o.bier.a < 12 ? 0.32 : 0.46, z = baby ? 0.34 : 0.62, hw = o.flat ? L : 0.13, hd = o.flat ? 0.13 : L;
    if (!baby) isoBox(o.x, o.y, hw + 0.05, hd + 0.05, z, z + 0.05, '#7a5a36', '#8f6c42');
    isoBox(o.x, o.y, hw, hd, z + 0.05, z + 0.19, SHROUD_DK, SHROUD);
  }, 0.1);

  const moved = (o) => ({ x: o.px + (o.x - o.px) * frac, y: o.py + (o.y - o.py) * frac, moving: o.px !== o.x || o.py !== o.y, face: o.x - o.y >= o.px - o.py ? 1 : -1 });
  const beasts = [], COAT = { wolf: '#8a8d93', deer: '#b07c48', boar: '#5a3f30', lone: '#c4c6ca', bear: '#5e4129' }, SIZE = { deer: 1.15, lone: 1.25, bear: 1.9 };
  const young = new Set([...S.mastYoungIds(w), ...S.fedCubIds(w)]); // piglets and cubs of a mast year
  for (const b of w.beasts) {
    if (b.out === 0) continue;
    const m = moved(b), size = young.has(b.id) ? 0.65 : SIZE[b.k] || 1;
    beasts.push({ b, x: m.x, y: m.y, face: m.face, size });
    if (b.k === 'bear' && b.pit) { // down among the stakes: only the head over the rim
      isoPush(m.x, m.y, () => {
        const sx = isoX(m.x, m.y), sy = isoY(m.x, m.y), up = Math.sin(now / 500) * a * 0.05;
        isoOval(ctx, sx, sy, a * 0.6, a * 0.32, '#1e1610');
        for (const dx of [-0.14, 0.14]) isoOval(ctx, sx + dx * a, sy - a * 0.3 - up, a * 0.07, a * 0.07, '#3a2818');
        isoOval(ctx, sx, sy - a * 0.14 - up, a * 0.2, a * 0.18, COAT.bear);
      });
      continue;
    }
    isoPush(m.x, m.y, () => isoBeast(m.x, m.y, size, COAT[b.k] || '#777', COAT[b.k] || '#777', m.face, m.moving, b.id, now,
      b.k === 'deer' ? (sx, sy, u) => { ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = Math.max(1, u * 0.04); ctx.beginPath(); ctx.moveTo(sx, sy - u * 0.08); ctx.lineTo(sx - u * 0.08, sy - u * 0.26); ctx.moveTo(sx, sy - u * 0.08); ctx.lineTo(sx + u * 0.08, sy - u * 0.26); ctx.stroke(); } : null));
  }
  const fx = foxPos(frac);
  if (fx) {
    beasts.push({ b: fx.b, x: fx.x, y: fx.y, face: fx.face, size: 0.7 });
    isoPush(fx.x, fx.y, () => {
      const sx = isoX(fx.x, fx.y), sy = isoY(fx.x, fx.y), u = a * 0.7, lie = fx.b.st === 'bed' && !fx.moving;
      isoOval(ctx, sx - fx.face * u * 0.42, sy - u * (lie ? 0.1 : 0.27), u * 0.2, u * 0.09, '#c55a22'); // the brush, white at the tip
      isoOval(ctx, sx - fx.face * u * 0.58, sy - u * (lie ? 0.1 : 0.27), u * 0.07, u * 0.07, '#f4efe2');
      isoBeast(fx.x, fx.y, 0.7, '#d9682a', '#e07a38', fx.face, fx.moving, fx.b.id, now, null, lie);
    }, 0.04);
  }
  if (ducksOut(hf)) for (const o of duckSpots(frac, now)) isoPush(o.x, o.y, () => { // the ducks on the pond, and the line of them on the way to the pool
    const sx = isoX(o.x, o.y), sy = isoY(o.x, o.y), u = a * (o.k === 2 ? 0.45 : 1), d = o.dir, up = o.walk ? u * 0.05 : 0;
    if (o.nest) isoOval(ctx, sx, sy + u * 0.03, u * 0.26, u * 0.1, '#a8935a');
    isoOval(ctx, sx, sy - u * 0.07 - up, u * 0.17, u * 0.09, o.k === 2 ? '#e8cf6a' : o.k ? '#8a6a44' : '#b9b4aa');
    isoOval(ctx, sx + d * u * 0.24, sy - u * 0.18 - up, u * 0.06, u * 0.03, '#e0a63a');
    isoOval(ctx, sx + d * u * 0.15, sy - u * 0.19 - up, u * 0.075, u * 0.075, o.k === 2 ? '#efd983' : o.k ? '#7a5a36' : '#2f7a4a');
  }, 0.1);
  const goats = [], dogs = [];
  for (const g of (w.goats && w.goats.herd) || []) {
    const kid = w.t - g.b < S.TICKS_PER_YEAR, m = moved(g), coat = kid ? '#efe9da' : ['#efe9da', '#9a7856', '#4a443e'][g.id % 3];
    goats.push({ g, x: m.x, y: m.y, kid });
    isoPush(m.x, m.y, () => isoBeast(m.x, m.y, kid ? 0.6 : 0.85, coat, coat, m.face, m.moving, g.id, now));
  }
  for (const d of (w.dogs && w.dogs.d) || []) {
    const m = moved(d), coat = ['#9aa0a8', '#b8874c', '#5a504a'][d.id % 3], pup = w.t - d.b < S.TICKS_PER_YEAR, old = w.t - d.b >= S.DOG_DOOR * S.TICKS_PER_YEAR;
    dogs.push({ d, x: m.x, y: m.y, pup });
    isoPush(m.x, m.y, () => isoBeast(m.x, m.y, pup ? 0.48 : 0.72, coat, old ? '#d2d0ca' : coat, m.face, m.moving, d.id, now, null, d.lie && !m.moving), 0.04);
  }
  isoList.sort((p, q) => p.d - q.d);
  for (const o of isoList) o.draw();
  isoBirds(c, hf, dark, now);

  const bow = bowNow(c, hf, dark);
  if (bow) { // a rainbow, one foot where the children run to
    const R = S.BOW_R * a * 1.4, fx = isoX(bow.x, bow.y), fy = isoY(bow.x, bow.y);
    ctx.globalAlpha = 0.45 * bow.k;
    ctx.drawImage(bowSprite(), fx + bow.d * R - R, fy - R, R * 2, R);
    ctx.globalAlpha = 1;
  }

  // ---- the sky over it all ----
  const tint = { rain: 'rgba(30,45,70,0.20)', storm: 'rgba(12,18,34,0.38)', heat: 'rgba(255,170,60,0.10)', cold: 'rgba(150,190,255,0.12)', snow: 'rgba(200,215,235,0.10)', fog: 'rgba(200,208,214,0.24)' }[wx];
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
  if (dark > 0) {
    ctx.fillStyle = `rgba(${Math.round(12 + 14 * moonL)},${Math.round(20 + 20 * moonL)},${Math.round(58 + 26 * moonL)},${(dark * (1 - 0.25 * moonL)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    if (redK > 0) { ctx.fillStyle = `rgba(120,24,8,${(0.2 * redK).toFixed(3)})`; ctx.fillRect(0, 0, W, H); } // the land under a red moon
    ctx.globalCompositeOperation = 'lighter';
    for (const b of w.buildings) if (b.kind === 'house' && b.progress >= 1 && !b.dmg && homes.has(b.id) && S.hash(b.id, Math.floor(w.t / 6), 1) < 0.85) {
      const x = b.x + 0.5, y = b.y + 0.82;
      for (const dx of [-0.22, 0.26]) isoPoly(ctx, [isoPt(x + dx - 0.06, y, 0.18), isoPt(x + dx + 0.06, y, 0.18), isoPt(x + dx + 0.06, y, 0.34), isoPt(x + dx - 0.06, y, 0.34)], `rgba(255,205,110,${Math.min(1, dark * 1.6).toFixed(3)})`);
      isoGlow(x, y + 0.1, 0.2, 1.3, '255,180,80', dark * 0.4);
    }
    isoGlow(hx, hy, 0.3, (fest ? 6.5 : 3.4) + Math.sin(now / 200) * 0.15, '255,140,50', dark * 0.7);
    for (const [x, y] of flames) isoGlow(x, y, 0.4, 1.8, '255,110,40', dark * 0.5);
    for (const o of shown) if (o.p.task && o.p.task.k === 'search') isoGlow(o.x, o.y, 0.5, 1.2, '255,170,70', dark * 0.6);
    for (const [x, y, z, r, rgb, al] of lights) isoGlow(x, y, z, r + Math.sin(now / 230 + x) * 0.08, rgb, dark * al);
    for (const o of visitors) if (o.chase) isoGlow(o.x, o.y, 1, 1.3, '255,160,60', dark * 0.6);
    if (dark > 0.25) for (const o of beasts) if ((o.b.k === 'wolf' || o.b.k === 'lone' || (o.b.k === 'fox' && o.b.st !== 'bed')) && Math.floor(now / 1700 + o.b.id * 0.37) % 7) { // eyes at the treeline, now and then shut
      const u = a * o.size, ex = isoX(o.x, o.y) + o.face * u * 0.31, ey = isoY(o.x, o.y) - u * 0.4;
      for (const dx of [-0.04, 0.04]) isoOval(ctx, ex + dx * u, ey, u * 0.022, u * 0.022, '#ffe36a');
      isoGlow(o.x + o.face * 0.155 * o.size, o.y - o.face * 0.155 * o.size, 0.4 * o.size, 0.28, '255,220,90', dark * 0.4);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (wx === 'fog') isoFog(now, dark);
  if (wx === 'rain' || wx === 'storm') {
    const slant = (wx === 'storm' ? 9 : 3) * dpr * (windV()[0] || 1);
    ctx.strokeStyle = 'rgba(200,220,245,0.45)'; ctx.lineWidth = dpr;
    ctx.beginPath();
    for (let i = 0; i < (wx === 'storm' ? 480 : 260); i++) {
      const x = S.hash(i, 3, 61) * W, y = (S.hash(i, 4, 61) * H + now * (0.5 + 0.3 * S.hash(i, 5, 61))) % H;
      ctx.moveTo(x, y); ctx.lineTo(x + slant, y + 14 * dpr);
    }
    ctx.stroke();
    if (wx === 'storm') { // lightning: a white flash, then a fainter echo
      const k = Math.floor(now / 120), f = S.hash(k, 7, 77) < 0.012 ? 0.4 : S.hash(k - 1, 7, 77) < 0.012 ? 0.16 : 0;
      if (f) { ctx.fillStyle = `rgba(230,238,255,${f})`; ctx.fillRect(0, 0, W, H); }
    }
  } else if (wx === 'snow') {
    for (let i = 0; i < 260; i++) {
      const x = (S.hash(i, 3, 63) * W + Math.sin(now / 900 + i) * 12 * dpr + W) % W, y = (S.hash(i, 4, 63) * H + now * (0.03 + 0.04 * S.hash(i, 5, 63))) % H;
      isoOval(ctx, x, y, 1.6 * dpr, 1.6 * dpr, 'rgba(255,255,255,0.85)');
    }
  }
  return { shown, beasts, visitors, rooks, goats, dogs, seals, biers, hf };
}

// the camera, the marker over whoever is followed, floating numbers and hover words for the diorama
function isoFrame(now, c, frac, hf, dark, moonL) {
  let fpos = null;
  if (follow != null) {
    const p = w.people.find((q) => q.id === follow);
    if (p && !p.asleep) { const f = Math.min(1, Math.max(0, fw(p, frac))); fpos = { x: (p.px + (p.x - p.px) * f) * TILE, y: (p.py + (p.y - p.py) * f) * TILE, awake: true }; }
    else { const b = p && p.home != null && w.buildings.find((q) => q.id === p.home); if (b) fpos = { x: b.x * TILE + 4, y: b.y * TILE + 4, awake: false }; }
  }
  if (track && fpos) moveCam(fpos);
  else if (returning) moveCam(null);
  const spots = drawDiorama(now, c, frac, hf, dark, moonL);
  if (fpos) { // a little flag bobbing over them
    const sx = isoX(fpos.x / TILE, fpos.y / TILE), sy = isoY(fpos.x / TILE, fpos.y / TILE, fpos.awake ? 1.15 : 1.7) + Math.sin(now / 260) * 3 * dpr;
    isoPoly(ctx, [[sx - 7 * dpr, sy - 10 * dpr], [sx + 7 * dpr, sy - 10 * dpr], [sx, sy]], '#ffe27a');
  }
  drawBubbles(now);
  ctx.font = `${Math.round(11 * dpr)}px "Share Tech Mono", monospace`; ctx.textAlign = 'center';
  popups = popups.filter((q) => now - q.born < 1800);
  for (const q of popups) {
    const k = (now - q.born) / 1800;
    ctx.globalAlpha = 1 - k * k; ctx.fillStyle = FX[q.color] || '#fff';
    ctx.fillText(q.text, isoX(q.x, q.y), isoY(q.x, q.y, 0.9) - k * 18 * dpr);
  }
  ctx.globalAlpha = 1;
  drawLand(isoHover(spots));
}

// which islander is under the pointer (screen px of the canvas)
function isoPick(sx, sy, reach = 1) {
  let best = null, bd = Math.max(12 * dpr, ISO.a * 0.5) * reach;
  for (const o of lastShown) {
    const d = Math.hypot(isoX(o.x, o.y) - sx, isoY(o.x, o.y, 0.35) - sy);
    if (d < bd) { bd = d; best = o.p; }
  }
  return best;
}
// the words for what stands or lies about: the same as on the pixel map
function isoThingTip(near) {
  const K = w.canoe, P = w.pan, D = w.dk, St = w.street, H = isoHeapSpot(), V = isoVaneSpot(), lc = S.clock(Math.max(0, w.t - 1));
  if (K && (S.boatTaken(w) || (K.ok ? K.at == null : K.wk >= 0)) && near(K.bx + 0.5, K.by + 0.6, 0, 0.5)) return canoeTip();
  if (V && near(V.x, V.y, 1.3, 0.35)) return vaneTip();
  const Pd = w.spring && w.spring.pd, du = S.ducksAt(w);
  if (du && du.st === 'walk' && near(du.x, du.y, 0, 0.9)) return duckWalkTip();
  if (du && du.st === 'pool' && near(du.x, du.y, 0, 0.6)) return `<b>Pool in the woods</b><br>${duckWords()}`;
  if (Pd && near(Pd.x + 1.5, Pd.y + 1, 0, 0.9)) return pondTip();
  if (w.seat && near(w.seat.x + 0.5, w.seat.y + 0.5, 0.3, 0.35)) return seatTip();
  const Bd = S.tableNow(w);
  if (Bd && near(Bd.x + 0.5, Bd.y + 0.55, 0.3, 0.6)) return boardTip(Bd);
  if (w.mkt && w.mkt.st && w.mkt.d === lc.day && lc.hour >= 8 && lc.hour < 16) { const s = w.mkt.st.find((m) => near(m.x + 0.5, m.y + 0.5, 0.5, 0.5)); if (s) return stallTip({ s }); }
  if (P && near(P.x + 0.5, P.y + 0.5, 0, 0.5)) return panTip();
  if (D && near(D.x + 0.5, D.y + 0.5, 0.2, 0.45)) return parchTip();
  if (St && St.hx != null && near(St.hx + 1.5, St.hy + 1, 0.6, 1.2)) return hallTip();
  const wr = wreckSpots().reverse().find((s) => near(...isoLay(s.o, 0.25)(0), 0, 0.6));
  if (wr) return wreckTip(wr);
  const wh = whaleSpots().reverse().find((s) => near(...isoLay(s.o, s.o.dx ? 0.375 : 0.25)(0), 0, 0.75));
  if (wh) return whaleTip(wh);
  if (H && near(H.x, H.y, 0.1, 0.35)) return muckHeapTip();
  const Y = w.wy, Hs = w.hay && w.hay.s, Sp = w.spring, P0 = w.bear && w.bear.pit, rk = rookTrees(), mid = (r, wd) => r && near(r.x / TILE + wd / 2, r.y / TILE + wd / 2, 0.25, 0.35);
  if (Y) for (let k = 0; k < S.WY_W; k++) if (near(Y.x + k + 0.5, Y.y + 0.5, 0.45, 0.6)) return woodyardTip(Y);
  const hv = w.bees && w.bees.h.find((h) => near(h.x + 0.5, h.y + 0.5, 0.25, 0.35));
  if (hv) return hiveTip(hv);
  if (Hs && near(Hs.x + 0.5, Hs.y + 0.5, 0.35, 0.45)) return hayTip();
  if (w.pigs && near(w.pigs.x + 0.5, w.pigs.sy + 0.5, 0.1, 0.5)) return styTip();
  if (mid(vatRect(), 0.75)) return vatTip();
  if (mid(loomRect(), 0.75)) return loomTip();
  if (mid(rackRect(), 1)) return rackTip();
  if (Sp && near(Sp.x + 0.5, Sp.y + 0.5, 0, 0.5)) return springTip('spring');
  if (Sp && Sp.px != null && near(Sp.px + 0.5, Sp.py + 0.5, 0, 0.5)) return springTip('pool');
  if (P0 && near(P0.x + 0.5, P0.y + 0.5, 0, 0.5)) return pitTip(P0);
  const sc_ = w.crow && w.crow.m && w.crow.m.find((m) => m.x != null && near(m.x + 0.5, m.y + 0.5, 0.45, 0.45));
  if (sc_) return scarecrowTip(sc_);
  const sm = w.snow && w.snow.men && w.snow.men.find((m) => m.s >= 1 && near(m.x + 0.5, m.y + 0.7, 0.35, 0.4));
  if (sm) return snowmanTip(sm);
  const gr = w.yard && w.graves.find((g) => { const p = S.gravePos(w.yard, g.s); return near(p.x, p.y, 0.05, 0.2); });
  if (gr) return graveTip(gr);
  return rk && rk.some(([x, y]) => near(...isoTrunk(x, y), 0.9, 0.5)) ? rookeryTip() : '';
}
function isoHover({ beasts, visitors, rooks, goats, dogs, seals, biers, hf }) { // returns the house whose ground is pointed at, if any
  if (!mouse) return null;
  const tip = $('tip'), sx = mouse.x * dpr, sy = mouse.y * dpr;
  const near = (x, y, z, r) => Math.hypot(isoX(x, y) - sx, isoY(x, y, z) - sy) < ISO.a * r;
  let html = '';
  const p = isoPick(sx, sy);
  if (p) html = `<b>${esc(p.name)}</b> · ${Math.floor(S.ageY(w, p))}<br>${esc(doing(p))}<br><span class="m">click to follow</span>`;
  if (!html) { const o = visitors.find((q) => (q.boat ? near(q.x, q.y, -0.2, 0.7) : near(q.x, q.y, 0.4, 0.45))); if (o) html = visitorTip(o); }
  if (!html) { const o = beasts.find((q) => near(q.x, q.y, 0.3 * q.size, 0.45 * Math.max(1, q.size))); if (o) html = beastTip(o.b); }
  if (!html) { const o = dogs.find((q) => near(q.x, q.y, 0.2, 0.32)); if (o) html = dogTip(o); }
  if (!html) { const o = goats.find((q) => near(q.x, q.y, 0.25, 0.35)); if (o) html = goatTip(o, hf); }
  if (!html) { const o = biers.find((q) => near(q.x, q.y, 0.65, 0.4)); if (o) html = bierTip(o); }
  if (!html) { const o = seals.find((q) => near(q.x, q.y, q.wet ? -ISO_DEPTH : 0, 0.4)); if (o) html = sealTip(o); }
  if (!html) html = isoThingTip(near);
  if (!html && rooks.some((q) => near(q.x, q.y, 0.1, 0.3))) html = '<b>Rooks</b><br>walking the rows';
  if (!html && w.land) { const st = S.landStall(w.land); if (near(st.x, st.y, 0, 0.6)) html = visitorTip({ land: true, jetty: true }); }
  const over = html ? null : landAt(sx, sy);
  if (!html) {
    const b = w.buildings.find((o) => near(o.x + 0.5, o.y + 0.5, 0.45, 0.7));
    if (b) {
      const folk = w.people.filter((q) => q.home === b.id);
      html = b.kind === 'granary' ? '<b>Granary</b>' : `<b>${esc(houseTitle(b))}</b>${folk.length ? `<br>${folk.map((q) => esc(q.name)).join(', ')}` : b.sw != null ? '' : '<br><span class="m">empty</span>'}${swornTip(b)}${b.kind === 'granary' ? '' : snowTip(b, folk.length > 0)}${b.progress >= 1 ? henTip(b.id) : ''}${b.dmg ? `<br><span class="bad">${b.burnt ? 'the roof burnt off' : 'the roof torn off by a gale'}, waiting to be thatched again</span>` : ''}${S.roofBare(w, b.id) ? `<br><span class="bad">no stones on the thatch: this house does not believe the storm call</span>` : ''}`;
    }
  }
  if (!html) {
    const u = (sx - ISO.ox) / ISO.a, v = ((sy - ISO.oy) * 2) / ISO.a, mx = (u + v) / 2, my = (v - u) / 2, tx = Math.floor(mx), ty = Math.floor(my); // the tile under the pointer, as landAt reads it
    const f = w.fields.find((o) => o.x === tx && o.y === ty);
    let q = null;
    if ((q = wrackAt(mx, my))) html = wrackTip(q);
    else if ((q = blazeAt(mx, my))) html = blazeTip(q);
    else if ((q = scrubTip(mx, my))) html = scrubWords(q);
    else if ((q = stoolAt(mx, my)) != null) html = stoolTip(q);
    else if ((q = hedgeAt(mx, my))) html = hedgeTip(q);
    else if ((q = rustAt(mx, my))) html = rustTip(q);
    else if ((q = saltAt(mx, my))) html = saltTip(q);
    else if ((q = ditchAt(mx, my))) html = ditchTip(q);
    else if ((q = wetAt(mx, my))) html = wetTip(q);
    else if ((q = frostAt(mx, my))) html = frostTip(q);
    else if (f) html = `<b>Field</b><br>${f.stage === 'planted' ? `growing · ${Math.round((f.growth || 0) * 100)}%` : f.rs != null && f.stage === 'fallow' ? 'resting this year under clover and grass' : f.stage}${laidTip(f)}${landTip(f)}`;
  }
  if (!html) { tip.hidden = true; return over; }
  tip.innerHTML = html; tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
  return over;
}

function setLook(diorama) {
  isoOn = diorama;
  try { localStorage.setItem(ISO_KEY, diorama ? 'diorama' : 'map'); } catch {}
  $('lookbtn').classList.toggle('on', diorama);
  $('app').classList.toggle('diorama', diorama);
  $('tip').hidden = true;
}
