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
  const ash = new Set();
  if (w.blaze) for (const a of w.blaze.ash) ash.add(a[0]);
  // back to front, so a lower beach tile never paints over the one in front of it
  for (let s = 0; s <= 2 * (N - 1); s++) for (let x = Math.max(0, s - N + 1); x <= Math.min(s, N - 1); x++) {
    const y = s - x, i = y * N + x, t = w.tiles[i];
    if (t === S.T.WATER) continue;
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
    if (ash.has(i)) col = '#5a5148';
    const o = 0.02; // overlap, so no seams show between tiles
    const top = [isoPt(x - o, y - o, z), isoPt(x + 1 + o, y - o, z), isoPt(x + 1 + o, y + 1 + o, z), isoPt(x - o, y + 1 + o, z)];
    isoPoly(g, top, col);
    if (h < 0.45) isoPoly(g, top, h < 0.22 ? 'rgba(255,255,255,0.045)' : 'rgba(30,40,20,0.045)');
    const road = t === S.T.ROAD, worn = t === S.T.GRASS && w.wear && w.wear[i] >= S.WEAR_SEEN;
    if (road || worn) { // a trodden way: a blob in the middle, joined to the ways beside it
      const way = road ? '#b9a07a' : '#a89466', half = road ? 0.3 : 0.16 + Math.min(0.1, w.wear[i] / 400);
      const patch = (x0, y0, x1, y1) => isoPoly(g, [isoPt(x0, y0, 0), isoPt(x1, y0, 0), isoPt(x1, y1, 0), isoPt(x0, y1, 0)], way);
      const L = x + 0.5 - half, R = x + 0.5 + half, T = y + 0.5 - half, B = y + 0.5 + half;
      patch(L, T, R, B);
      if (isWay(x + 1, y)) patch(R - 0.01, T, x + 1.01, B);
      if (isWay(x - 1, y)) patch(x - 0.01, T, L + 0.01, B);
      if (isWay(x, y + 1)) patch(L, B - 0.01, R, y + 1.01);
      if (isWay(x, y - 1)) patch(L, y - 0.01, R, T + 0.01);
    }
    const f = fieldAt.get(i);
    if (f) {
      const sn = snowAt(cover, x, y);
      const quad = (x0, y0, x1, y1, col2) => isoPoly(g, [isoPt(x0, y0, 0), isoPt(x1, y0, 0), isoPt(x1, y1, 0), isoPt(x0, y1, 0)], col2);
      const bare = f.stage === 'fallow';
      // a balk of turf is left round each field, but not between two fields of one house: there the earth runs on
      const mine = (j) => { const o = fieldAt.get(j); return !!o && f.ho != null && o.ho === f.ho; };
      const lx = x > 0 && mine(i - 1) ? -0.06 : 0.06, ly = y > 0 && mine(i - N) ? -0.06 : 0.06;
      quad(x + lx, y + 0.06, x + 0.94, y + 0.94, sn ? '#b7b0a6' : bare ? '#a98c5e' : '#96704a');
      if (ly < 0) quad(x + 0.06, y + ly, x + 0.94, y + 0.08, sn ? '#b7b0a6' : bare ? '#a98c5e' : '#96704a');
      for (let r = 0; r < 4; r++) quad(x + (lx < 0 ? -0.1 : 0.1), y + 0.12 + r * 0.21, x + 0.9, y + 0.2 + r * 0.21, sn ? '#d9d6cf' : f.stage === 'harvested' ? '#dcc27c' : bare ? '#96784e' : '#7c5636');
    }
  }
  Object.assign(ISO, keep);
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
function isoCone(x, y, r, z0, z1, col) {
  const cx = isoX(x, y), by = isoY(x, y, z0), ty = isoY(x, y, z1), rx = r * ISO.a;
  ctx.beginPath(); ctx.moveTo(cx - rx, by); ctx.lineTo(cx, ty); ctx.lineTo(cx, by + rx * 0.45); ctx.quadraticCurveTo(cx - rx * 0.7, by + rx * 0.4, cx - rx, by);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + rx, by); ctx.lineTo(cx, ty); ctx.lineTo(cx, by + rx * 0.45); ctx.quadraticCurveTo(cx + rx * 0.7, by + rx * 0.4, cx + rx, by);
  ctx.fillStyle = isoShade(col, 0.74); ctx.fill();
}

function isoTree(x, y, size, pal, snow, season, now) {
  const h = S.hash(x * 7, y * 7, 5), px_ = x + 0.35 + 0.3 * h, py_ = y + 0.35 + 0.3 * S.hash(x, y, 9);
  const k = 0.4 + 0.45 * Math.min(1, size), a = ISO.a;
  const [wx] = windV(), sway = Math.sin(now / 900 + h * 20) * (wxNow() === 'storm' ? 0.12 : 0.025) * (wx || 1);
  isoShadow(px_, py_, 0.42 * k);
  isoBox(px_, py_, 0.05, 0.05, 0, 0.35 * k, '#6e4c30');
  const col = isoShade(pal.tree, 0.95 + 0.3 * S.hash(x, y, 13));
  if (h < 0.35) { // fir
    for (let j = 0; j < 3; j++) isoCone(px_ + sway * j, py_ - sway * j, (0.44 - j * 0.1) * k, (0.22 + j * 0.34) * k, (0.85 + j * 0.34) * k, col);
    if (snow) isoCone(px_ + sway * 2, py_ - sway * 2, 0.15 * k, 1.22 * k, 1.53 * k, '#f4f8fb');
  } else { // round crown; bare in winter
    const cx = isoX(px_ + sway, py_ - sway), cy = isoY(px_, py_, 0.75 * k), r = a * 0.42 * k;
    if (season === 3) {
      ctx.strokeStyle = '#6e4c30'; ctx.lineWidth = Math.max(1, a * 0.07);
      ctx.beginPath();
      for (const [dx, dy] of [[-0.9, -0.5], [0.9, -0.6], [0, -1.1]]) { ctx.moveTo(isoX(px_, py_), isoY(px_, py_, 0.3 * k)); ctx.lineTo(cx + dx * r, cy + dy * r); }
      ctx.stroke();
      return;
    }
    isoOval(ctx, cx, cy, r, r * 0.95, isoShade(col, 0.76));
    isoOval(ctx, cx - r * 0.16, cy - r * 0.18, r * 0.82, r * 0.76, col);
    isoOval(ctx, cx - r * 0.34, cy - r * 0.38, r * 0.34, r * 0.3, isoShade(col, 1.16));
  }
}

function isoHouse(b, pal, snow, burning) {
  const x = b.x + 0.5, y = b.y + 0.5, p = Math.min(1, b.progress == null ? 1 : b.progress);
  const tall = S.hash(b.id, 1, 41), walls = ['#eadbb8', '#e3c9a4', '#d9d3bd', '#e8cfa9'][b.id % 4];
  isoShadow(x, y, 0.72);
  if (p < 1) { // a frame going up
    isoBox(x, y, 0.36, 0.3, 0, 0.06, '#8a6a46', '#a07c52');
    for (const [dx, dy] of [[-0.34, -0.28], [0.34, -0.28], [-0.34, 0.28], [0.34, 0.28]]) isoBox(x + dx, y + dy, 0.035, 0.035, 0, 0.15 + p * 0.55, '#9a6a3c', '#c08a52');
    return;
  }
  const z = 0.5 + tall * 0.12;
  isoBox(x, y, 0.38, 0.31, 0, z, walls);
  const wall = (x0, x1, z0, z1, col) => isoPoly(ctx, [isoPt(x0, y + 0.312, z0), isoPt(x1, y + 0.312, z0), isoPt(x1, y + 0.312, z1), isoPt(x0, y + 0.312, z1)], col);
  wall(x - 0.06, x + 0.1, 0, 0.32, '#6a4427');
  wall(x - 0.28, x - 0.16, 0.18, 0.34, '#4a4438');
  wall(x + 0.2, x + 0.32, 0.18, 0.34, '#4a4438');
  const roof = snow ? '#eef3f7' : ['#c2553c', '#b98a3e', '#a8473a', '#c9a24e'][(b.id >> 1) % 4];
  isoRoof(x, y, 0.47, 0.42, z, 0.4 + tall * 0.1, burning ? '#3a2a22' : roof);
  isoBox(x + 0.2, y - 0.14, 0.06, 0.06, z + 0.1, z + 0.55, '#8d8478', '#5a534b');
  const dye = dyeCol(b.id);
  if (dye && !burning) wall(x - 0.36, x - 0.3, 0.08, 0.42, dye); // a strip of dyed cloth on the wall
  if (b.tie) isoRoped(b, 0.47, 0.42, z, 0.4 + tall * 0.1);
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

// the first sheaf of the harvest, hung ears down over the door
function isoSheaf(b) {
  const x = b.x + 0.52, y = b.y + 0.98, a = ISO.a, at = (dx, z) => isoPt(x + dx, y, z);
  isoPoly(ctx, [at(-0.09, 0.74), at(0.09, 0.74), at(0.03, 0.6), at(-0.03, 0.6)], '#d9a93c');
  isoPoly(ctx, [at(-0.03, 0.6), at(0.03, 0.6), at(0.17, 0.3), at(-0.17, 0.3)], '#f2cc5a');
  for (const dx of [-0.13, 0, 0.13]) { const [ex, ey] = at(dx, 0.3); isoOval(ctx, ex, ey, a * 0.05, a * 0.08, '#ffe48a'); }
  const [rx, ry] = at(0, 0.6);
  isoOval(ctx, rx, ry, a * 0.06, a * 0.035, '#e8493a');
}

function isoGranary(b, snow) {
  const x = b.x + 0.5, y = b.y + 0.5;
  isoShadow(x, y, 0.66);
  for (const [dx, dy] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) isoBox(x + dx, y + dy, 0.045, 0.045, 0, 0.24, '#6e4c30');
  isoBox(x, y, 0.33, 0.33, 0.22, 0.66, '#b0804c');
  isoCone(x, y, 0.56, 0.62, 1.3, snow ? '#eef3f7' : '#d5ae55');
}

function isoHall(St, snow) {
  const x = St.hx + 1.5, y = St.hy + 1, p = S.hallBuilt(w) ? 1 : 0.2;
  isoShadow(x, y, 1.9);
  if (p < 1) { isoBox(x, y, 1.35, 0.8, 0, 0.1, '#8a6a46', '#a07c52'); return; }
  isoBox(x, y, 1.38, 0.78, 0, 0.7, '#dcc08c');
  for (const dx of [-1, -0.55, 0.55, 1]) isoPoly(ctx, [isoPt(x + dx - 0.1, y + 0.785, 0.22), isoPt(x + dx + 0.1, y + 0.785, 0.22), isoPt(x + dx + 0.1, y + 0.785, 0.48), isoPt(x + dx - 0.1, y + 0.785, 0.48)], '#4a4438');
  isoPoly(ctx, [isoPt(x - 0.18, y + 0.787, 0), isoPt(x + 0.18, y + 0.787, 0), isoPt(x + 0.18, y + 0.787, 0.5), isoPt(x - 0.18, y + 0.787, 0.5)], '#6a4427');
  isoRoof(x, y, 1.55, 0.94, 0.7, 0.85, snow ? '#eef3f7' : '#a8863f');
}

function isoCrop(f, snow, now) {
  if (snow) return;
  const ripe = f.stage === 'ripe';
  if (!ripe && f.stage !== 'planted') return;
  const g = ripe ? 1 : Math.max(0.15, f.growth || 0), a = ISO.a;
  ctx.lineWidth = Math.max(1, a * 0.07);
  ctx.strokeStyle = ripe ? '#e2b73e' : g > 0.7 ? '#a9c23f' : '#62a84a';
  const lean = f.flat ? a * 0.2 : Math.sin(now / 700 + f.x + f.y) * a * 0.04, tall = a * (f.flat ? 0.06 : 0.34 * g);
  ctx.beginPath();
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const gx = isoX(f.x + 0.14 + k * 0.24, f.y + 0.16 + r * 0.21), gy = isoY(f.x + 0.14 + k * 0.24, f.y + 0.16 + r * 0.21);
    ctx.moveTo(gx, gy); ctx.lineTo(gx + lean, gy - tall);
  }
  ctx.stroke();
  if (ripe) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const x = f.x + 0.14 + k * 0.24, y = f.y + 0.16 + r * 0.21;
    isoOval(ctx, isoX(x, y) + lean, isoY(x, y) - tall, a * 0.05, a * 0.08, '#f7d96c');
  }
}

// legs, a tunic, a head and hair: sx, sy the feet on the screen, u half the body's height
function isoBody(sx, sy, u, step, tunic, hair) {
  ctx.strokeStyle = '#3b332c'; ctx.lineWidth = Math.max(1, u * 0.24); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - u * 0.14, sy - u * 0.6); ctx.lineTo(sx - u * 0.18 + step, sy); ctx.moveTo(sx + u * 0.14, sy - u * 0.6); ctx.lineTo(sx + u * 0.18 - step, sy); ctx.stroke();
  ctx.lineCap = 'butt';
  isoPoly(ctx, [[sx - u * 0.48, sy - u * 0.45], [sx + u * 0.48, sy - u * 0.45], [sx + u * 0.26, sy - u * 1.45], [sx - u * 0.26, sy - u * 1.45]], tunic);
  isoOval(ctx, sx, sy - u * 1.75, u * 0.36, u * 0.36, '#f1c9a5');
  ctx.beginPath(); ctx.arc(sx, sy - u * 1.8, u * 0.38, Math.PI, 0); ctx.fillStyle = hair; ctx.fill();
}
// a person: legs, a tunic in the colour of the work in hand, a head, and hair
function isoFolk(p, x, y, hop, moving, now) {
  const a = ISO.a, age = S.ageY(w, p), k = age < 6 ? 0.62 : age < 14 ? 0.78 : 1;
  const sx = isoX(x, y), sy = isoY(x, y, hop);
  const u = a * 0.5 * k; // half the body's height
  const dye = p.sick ? null : dyeCol(p.home), tunic = (age < 14 && dye) || (p.task && ROLE[p.task.k]) || (p.sex === 'f' ? '#d9826f' : '#5f86b5');
  isoShadow(x, y, 0.16 * k);
  if (p.sick && !moving) { // laid up under a blanket
    isoOval(ctx, sx, sy - u * 0.25, u * 0.95, u * 0.36, '#8a7860'); isoOval(ctx, sx - u * 0.85, sy - u * 0.4, u * 0.3, u * 0.3, '#cfd6b0');
    return;
  }
  const step = moving ? Math.sin(now / 90 + p.id) * u * 0.28 : 0;
  isoBody(sx, sy, u, step, tunic, age >= 58 ? '#e4e4de' : ['#3a2a1c', '#7a4a24', '#1f1a18', '#b58440'][p.id % 4]);
  if (dye && age >= 14) isoPoly(ctx, [[sx - u * 0.48, sy - u * 0.45], [sx + u * 0.48, sy - u * 0.45], [sx + u * 0.37, sy - u * 0.95], [sx - u * 0.37, sy - u * 0.95]], dye); // the skirt of the tunic in the colour of the house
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
        isoBox(x, y, L.dx ? 0.17 : 0.3, L.dx ? 0.3 : 0.17, -0.06, 0.02, '#7a5a36', k % 2 ? '#b08a58' : '#9a7448');
      }, -0.3);
    }
  }
  const K = w.canoe;
  if (K && (K.ok ? K.at == null : K.wk >= 0)) {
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
      isoRoof(x, y, 0.46, 0.3, 0.75, 0.2, snow ? '#eef3f7' : col);
    });
  }
}

// small things from the sim that have a place on the map
function isoProps(pal, snow, now) {
  const at = (r, draw, wd = 1) => { if (r) isoPush(r.x / TILE + wd / 2, r.y / TILE + wd / 2, () => draw(r.x / TILE + wd / 2, r.y / TILE + wd / 2)); };
  at(shedRect(), (x, y) => { for (const dx of [-0.3, 0.3]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.4, '#6e4a2a'); isoRoof(x, y, 0.45, 0.35, 0.4, 0.22, snow ? '#eef3f7' : '#b08a4a'); });
  at(vatRect(), (x, y) => isoBox(x, y, 0.2, 0.2, 0, 0.3, '#8a6a44', '#efe6cc'), 0.75);
  at(loomRect(), (x, y) => { for (const dx of [-0.28, 0.28]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.62, '#8a5a32'); isoBox(x, y, 0.3, 0.02, 0.14, 0.5, '#d8d0bc'); }, 0.75);
  at(rackRect(), (x, y) => { for (const dx of [-0.3, 0.3]) isoBox(x + dx, y, 0.04, 0.04, 0, 0.42, '#6e4a2a'); isoBox(x, y, 0.36, 0.08, 0.4, 0.46, '#8a6a3a', '#e8dcae'); });
  const hay = w.hay;
  if (hay && hay.s && hay.h >= 1) {
    const want = S.hayWant(w), full = want ? Math.min(1, hay.h / want) : 0.5;
    isoPush(hay.s.x + 0.5, hay.s.y + 0.5, () => { isoShadow(hay.s.x + 0.5, hay.s.y + 0.5, 0.5); isoCone(hay.s.x + 0.5, hay.s.y + 0.5, 0.3 + full * 0.2, 0, 0.3 + full * 0.6, snow ? '#e4e8ec' : '#d3bc66'); });
  }
  const P = w.pot;
  if (P) isoPush(P.kx + 0.5, P.ky + 0.5, () => { isoShadow(P.kx + 0.5, P.ky + 0.5, 0.45); const sx = isoX(P.kx + 0.5, P.ky + 0.5), sy = isoY(P.kx + 0.5, P.ky + 0.5); ctx.beginPath(); ctx.ellipse(sx, sy, ISO.a * 0.42, ISO.a * 0.5, 0, Math.PI, 0); ctx.fillStyle = '#a0704a'; ctx.fill(); isoOval(ctx, sx, sy - ISO.a * 0.1, ISO.a * 0.12, ISO.a * 0.14, '#2a1a10'); });
  if (w.bees) for (const h of w.bees.h) isoPush(h.x + 0.5, h.y + 0.5, () => { const sx = isoX(h.x + 0.5, h.y + 0.5), sy = isoY(h.x + 0.5, h.y + 0.5); for (let j = 0; j < 3; j++) isoOval(ctx, sx, sy - ISO.a * (0.08 + j * 0.13), ISO.a * (0.22 - j * 0.05), ISO.a * 0.1, j % 2 ? '#a9824f' : '#8f6c42'); });
  const Sp = w.spring;
  if (Sp) isoPush(Sp.x + 0.5, Sp.y + 0.5, () => { const sx = isoX(Sp.x + 0.5, Sp.y + 0.5), sy = isoY(Sp.x + 0.5, Sp.y + 0.5); isoOval(ctx, sx, sy, ISO.a * 0.5, ISO.a * 0.28, '#9a978d'); isoOval(ctx, sx, sy - ISO.a * 0.03, ISO.a * 0.34, ISO.a * 0.18, snow ? '#d5e6ee' : '#3f7fa0'); });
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
        isoPush((x1 + x2) / 2, (y1 + y2) / 2, () => {
          ctx.strokeStyle = '#7a5232'; ctx.lineWidth = Math.max(1, ISO.a * 0.08);
          ctx.beginPath(); ctx.moveTo(isoX(x1, y1), isoY(x1, y1)); ctx.lineTo(isoX(x1, y1), isoY(x1, y1, 0.34));
          for (const z of [0.16, 0.29]) { ctx.moveTo(isoX(x1, y1), isoY(x1, y1, z)); ctx.lineTo(isoX(x2, y2), isoY(x2, y2, z)); }
          ctx.stroke();
        });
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
  const g = o.g, a = ISO.a, u = a * 0.5 * (g.a < 14 ? 0.78 : 1), dance = fest && g.k === 'fest';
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
    isoFlame(o.x + 0.16, o.y - 0.16, 1, 0.45, now, seed);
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
function isoRook(sx, sy, face) {
  const a = ISO.a;
  isoOval(ctx, sx, sy - a * 0.07, a * 0.12, a * 0.07, ROOK); isoOval(ctx, sx + face * a * 0.11, sy - a * 0.13, a * 0.05, a * 0.05, ROOK_HI);
  isoOval(ctx, sx + face * a * 0.17, sy - a * 0.12, a * 0.035, a * 0.02, ROOK_BILL);
}
// small fires away from the hearth; returns the light each throws by night: [x, y, z, radius in tiles, rgb, strength]
function isoFires(c, now) {
  const out = [], pot = potFire(), wat = watchFire(), vig = S.vigilFire(w, c);
  const fire = (x, y, z, size, r, seed, smoke) => {
    isoPush(x, y, () => { isoFlame(x, y, z, size, now, seed); if (smoke) isoSmoke(x, y, z + 0.2, now, seed, smoke); }, 0.1);
    out.push([x, y, z + 0.2, r, '255,140,50', 0.55]);
  };
  if (pot === 2) fire(w.pot.kx + 0.5, w.pot.ky + 0.85, 0, 0.6, 1.8, 11, 0.55);
  else if (pot) { isoPush(w.pot.kx + 0.5, w.pot.ky + 0.5, () => isoSmoke(w.pot.kx + 0.5, w.pot.ky + 0.5, 0.5, now, 11, 0.3), 0.1); out.push([w.pot.kx + 0.5, w.pot.ky + 0.7, 0.1, 0.8, '255,110,40', 0.3]); }
  if (wat) fire(w.watch.x + 0.9, w.watch.y + 0.6, -ISO_SAND, wat === 1 ? 0.18 : 0.6, wat === 1 ? 0.8 : 2.4, 13, 0.2);
  if (vig) fire(vig.x, vig.y, 0, 0.55, 2.6, 17, 0.2);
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
  for (const s of surf) {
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
    if (S.isStool(w, i)) isoPush(x + 0.5, y + 0.5, () => isoBox(x + 0.5, y + 0.5, 0.14, 0.14, 0, 0.16, '#8a6038', '#d0a870'));
    else isoPush(x + 0.5, y + 0.5, () => isoTree(x, y, w.wood[i] / 12, isoPal(c.season, cover, x, y), snowAt(cover, x, y), c.season, now));
  }
  const burning = new Set(S.hfOn(w) ? w.hf.cur.b.map((e) => e[0]) : []);
  const homes = new Set(w.people.map((p) => p.home)), first = S.firstIn(w);
  for (const b of w.buildings) {
    const x = b.x + 0.5, y = b.y + 0.5;
    if (b.kind === 'granary') { isoPush(x, y, () => isoGranary(b, snow)); continue; }
    isoPush(x, y, () => {
      isoHouse(b, pal, snow, burning.has(b.id));
      if (first && first.h === b.id && b.progress >= 1) isoSheaf(b);
      if (burning.has(b.id)) for (let j = 0; j < 4; j++) isoFlame(x - 0.3 + j * 0.2, y + 0.1, 0.55 + (j % 2) * 0.2, 0.8, now, b.id + j);
      else if (homes.has(b.id) && b.progress >= 1 && (c.season === 3 || hf < 8 || hf > 17)) isoSmoke(x + 0.2, y - 0.14, 1.15, now, b.id, 0.5);
    });
  }
  const St = w.street;
  if (St && St.hx != null) isoPush(St.hx + 1.5, St.hy + 1, () => isoHall(St, snow), 0.4);
  for (const f of w.fields) if (seen(f.x, f.y)) isoPush(f.x + 0.5, f.y + 0.5, () => isoCrop(f, snowAt(cover, f.x, f.y), now), -0.6);
  isoProps(pal, snow, now);
  isoShore(snow, now, c);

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
    shown.push({ p, x, y });
    if (p.task && p.task.sea) isoPush(x, y, () => isoBoat(x, y, -ISO_DEPTH, 1, '#5f86b5', '#f1c9a5'));
    else if (seen(x, y)) isoPush(x, y, () => isoFolk(p, x, y, hop, moving, now), 0.05);
    const fr = S.friendPlay(w, p); // two friends and a hide ball between them
    if (fr && p.id < fr.id && stands(p, frac) && stands(fr, frac) && seen(x, y)) { const b = ballAt(p, fr, now); isoPush(b.x, b.y, () => isoOval(ctx, isoX(b.x, b.y), isoY(b.x, b.y, b.z), Math.max(1.2, ISO.a * 0.09), Math.max(1.2, ISO.a * 0.09), BALL), 0.06); }
  }
  lastShown = shown;
  for (const o of bierSpots(frac)) isoPush(o.x, o.y, () => { // the dead on the bearers' shoulders; a baby in someone's arms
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
  for (const g of (w.goats && w.goats.herd) || []) {
    const m = moved(g), coat = ['#efe9da', '#9a7856', '#4a443e'][g.id % 3];
    isoPush(m.x, m.y, () => isoBeast(m.x, m.y, 0.85, coat, coat, m.face, m.moving, g.id, now));
  }
  for (const d of (w.dogs && w.dogs.d) || []) {
    const m = moved(d), coat = ['#9aa0a8', '#b8874c', '#5a504a'][d.id % 3];
    isoPush(m.x, m.y, () => isoBeast(m.x, m.y, 0.72, coat, coat, m.face, m.moving, d.id, now, null, d.lie && !m.moving), 0.04);
  }
  isoList.sort((p, q) => p.d - q.d);
  for (const o of isoList) o.draw();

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
    for (const b of w.buildings) if (b.kind === 'house' && b.progress >= 1 && homes.has(b.id) && S.hash(b.id, Math.floor(w.t / 6), 1) < 0.85) {
      const x = b.x + 0.5, y = b.y + 0.82;
      for (const dx of [-0.22, 0.26]) isoPoly(ctx, [isoPt(x + dx - 0.06, y, 0.18), isoPt(x + dx + 0.06, y, 0.18), isoPt(x + dx + 0.06, y, 0.34), isoPt(x + dx - 0.06, y, 0.34)], `rgba(255,205,110,${Math.min(1, dark * 1.6).toFixed(3)})`);
      isoGlow(x, y + 0.1, 0.2, 1.3, '255,180,80', dark * 0.4);
    }
    isoGlow(hx, hy, 0.3, (fest ? 6.5 : 3.4) + Math.sin(now / 200) * 0.15, '255,140,50', dark * 0.7);
    for (const [x, y] of flames) isoGlow(x, y, 0.4, 1.8, '255,110,40', dark * 0.5);
    for (const o of shown) if (o.p.task && o.p.task.k === 'search') isoGlow(o.x, o.y, 0.5, 1.2, '255,170,70', dark * 0.6);
    for (const [x, y, z, r, rgb, al] of lights) isoGlow(x, y, z, r + Math.sin(now / 230 + x) * 0.08, rgb, dark * al);
    for (const o of visitors) if (o.chase) isoGlow(o.x, o.y, 1, 1.3, '255,160,60', dark * 0.6);
    if (dark > 0.25) for (const o of beasts) if ((o.b.k === 'wolf' || o.b.k === 'lone') && Math.floor(now / 1700 + o.b.id * 0.37) % 7) { // eyes at the treeline, now and then shut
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
  return { shown, beasts, visitors, rooks };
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
function isoHover({ beasts, visitors, rooks }) { // returns the house whose ground is pointed at, if any
  if (!mouse) return null;
  const tip = $('tip'), sx = mouse.x * dpr, sy = mouse.y * dpr;
  const near = (x, y, z, r) => Math.hypot(isoX(x, y) - sx, isoY(x, y, z) - sy) < ISO.a * r;
  let html = '';
  const p = isoPick(sx, sy);
  if (p) html = `<b>${esc(p.name)}</b> · ${Math.floor(S.ageY(w, p))}<br>${esc(doing(p))}<br><span class="m">click to follow</span>`;
  if (!html) { const o = visitors.find((q) => (q.boat ? near(q.x, q.y, -0.2, 0.7) : near(q.x, q.y, 0.4, 0.45))); if (o) html = visitorTip(o); }
  if (!html) { const o = beasts.find((q) => near(q.x, q.y, 0.3 * q.size, 0.45 * Math.max(1, q.size))); if (o) html = beastTip(o.b); }
  if (!html && rooks.some((q) => near(q.x, q.y, 0.1, 0.3))) html = '<b>Rooks</b><br>walking the rows';
  if (!html && w.land) { const st = S.landStall(w.land); if (near(st.x, st.y, 0, 0.6)) html = visitorTip({ land: true, jetty: true }); }
  const over = html ? null : landAt(sx, sy);
  if (!html) {
    const b = w.buildings.find((o) => near(o.x + 0.5, o.y + 0.5, 0.45, 0.7));
    if (b) {
      const folk = w.people.filter((q) => q.home === b.id);
      html = b.kind === 'granary' ? '<b>Granary</b>' : `<b>${esc(houseTitle(b))}</b>${folk.length ? `<br>${folk.map((q) => esc(q.name)).join(', ')}` : '<br><span class="m">empty</span>'}${S.roofBare(w, b.id) ? `<br><span class="bad">no stones on the thatch: this house does not believe the storm call</span>` : ''}`;
    }
  }
  if (!html) {
    const u = (sx - ISO.ox) / ISO.a, v = ((sy - ISO.oy) * 2) / ISO.a, tx = Math.floor((u + v) / 2), ty = Math.floor((v - u) / 2); // the tile under the pointer, as landAt reads it
    const f = w.fields.find((o) => o.x === tx && o.y === ty);
    if (f) html = `<b>Field</b><br>${f.stage === 'planted' ? `growing · ${Math.round((f.growth || 0) * 100)}%` : f.stage}${landTip(f)}`;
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
