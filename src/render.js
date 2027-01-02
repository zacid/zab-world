import * as S from './sim.js';

const TILE = 8, N = S.MAP, PX = N * TILE;
const DEMO_SEED = 20261114;

// ---------- palettes ----------
const PAL = [
  { grass: ['#3d7a3a', '#47883f', '#356d33'], tree: ['#2a6332', '#3a8143', '#1f4f28'], sand: ['#c6a86c', '#d6bb82'], snow: 0 },
  { grass: ['#4a7d2e', '#578b35', '#416f28'], tree: ['#27592b', '#357334', '#1c4520'], sand: ['#c9ab6c', '#dbbf84'], snow: 0 },
  { grass: ['#76763a', '#857f3f', '#6a6833'], tree: ['#b5652a', '#d08a2e', '#8a4a22'], sand: ['#c2a46a', '#d1b67e'], snow: 0 },
  { grass: ['#c9d1da', '#dbe2e9', '#b5c0cb'], tree: ['#24443a', '#2f5848', '#1a332b'], sand: ['#cfc6ad', '#ddd5bf'], snow: 1 },
];
// winter with no snow on the ground: dead grass, dark wet woods, grey sand
const BARE = { grass: ['#56593f', '#62654a', '#4a4d36'], tree: ['#24443a', '#2f5848', '#1a332b'], sand: ['#b5a37c', '#c4b38e'], snow: 0 };
// how much of the ground is under snow (0..1) and the palette for the whole scene and for one tile:
// tiles go white one by one as the snow deepens and come back the same way in a thaw
function snowCover() { return w.lie ? Math.min(1, w.lie.d / S.LIE_FULL) : clockNow().season === 3 ? 1 : 0; }
function scenePal(season, cover) { return cover >= 0.5 ? PAL[3] : season === 3 ? BARE : PAL[season]; }
// Patchy snow lies in drifts, not tile by tile: a smooth noise field a few tiles across decides where it settles first
// and melts last. Snow keeps longest in the woods and in the lee of buildings, and goes first on trodden paths and by
// the hearth. Render only; the sim just keeps how deep the snow lies.
const SNOW_CELL = 5;
function snowNoise(x, y) {
  const fx = x / SNOW_CELL, fy = y / SNOW_CELL, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), H = (a, b) => S.hash(a, b, 131);
  const a = H(x0, y0) + (H(x0 + 1, y0) - H(x0, y0)) * sx, b = H(x0, y0 + 1) + (H(x0 + 1, y0 + 1) - H(x0, y0 + 1)) * sx;
  const v = a + (b - a) * sy, d = S.hash(x, y, 132); // a little tile-to-tile roughness on top
  return v * 0.85 + d * 0.15;
}
function snowRank(x, y) {
  if (x < 0 || y < 0 || x >= N || y >= N) return 1;
  const i = y * N + x, t = w.tiles[i];
  let v = snowNoise(x, y);
  v = (v - 0.5) * 1.8 + 0.5; // spread the middle out so the share of white tiles follows the cover
  if (t === S.T.FOREST) v -= 0.15; // in under the trees it lies longest
  if (w.wear && w.wear[i] >= S.WEAR_SEEN) v += w.wear[i] >= S.PATH_AT ? 0.35 : 0.15; // trodden to slush first
  for (const [a, b] of [[0, -1], [1, 0], [-1, 0]]) { const xx = x + a, yy = y + b; if (xx >= 0 && yy >= 0 && xx < N && yy < N && w.tiles[yy * N + xx] === S.T.BUILD) { v -= 0.2; break; } } // drifted against a wall
  if (w.fire && Math.abs(x - w.fire.x) <= 2 && Math.abs(y - w.fire.y) <= 2) v += 0.4; // the hearth melts it round about
  return Math.min(0.999, Math.max(0, v));
}
function snowAt(cover, x, y) { return cover >= 1 || (cover > 0 && snowRank(x, y) < cover); }
// Past the first white cover the snow piles up. on: the scene is white; deep 0..1 from a full cover to the deepest it gets;
// drift 0..1 how high it lies against the walls (the last of it stays there in a thaw); ice 0..1 the icicles, a little
// longer every day a cold spell lasts. Worked out at the start of each drawing, for both looks.
let pile = { on: false, deep: 0, drift: 0, ice: 0 };
function snowPile() {
  const L = w.lie, on = snowCover() >= 0.5;
  if (!L || !L.d) return { on, deep: 0, drift: 0, ice: 0 };
  const deep = Math.max(0, (L.d - S.LIE_FULL) / (S.LIE_MAX - S.LIE_FULL));
  const drift = L.d >= S.LIE_FULL ? 0.45 + 0.55 * deep : L.t >= S.LIE_FULL ? 0.2 + 0.25 * L.d / S.LIE_FULL : 0;
  return { on, deep, drift, ice: on && wxNow() === 'cold' ? Math.min(1, 0.2 + 0.1 * w.wx.n) : 0 };
}
function snowMix(a, b, k) { // colour a going over to colour b
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s) => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * k);
  return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
}
const SNOW_COL = '#eef3f7', SNOW_SHADE = '#cfdbe6', ICICLE = '#bfe3f7';
// snow on a house or granary roof of the pixel map: a white ridge at first, then over the whole thatch but the ends of the eaves
function snowCap(X, Y) {
  px(tc, X + 2, Y + 1, SNOW_COL, 4, 1);
  if (pile.deep > 0 || wxNow() === 'snow') { px(tc, X + 3, Y, SNOW_COL, 2, 1); px(tc, X + 1, Y + 2, SNOW_COL, 6, 1); }
  if (pile.deep >= 0.5) px(tc, X + 1, Y + 3, SNOW_SHADE, 6, 1);
}
// drifts against the walls; where nobody lives, nobody digs out the door
function houseDrift(X, Y, lived) {
  if (!pile.drift) return;
  const col = pile.on ? SNOW_COL : SNOW_SHADE, high = pile.drift > 0.6;
  px(tc, X, Y + (high ? 5 : 6), col, 1, high ? 3 : 2); px(tc, X + 1, Y + (high ? 6 : 7), col, 1, high ? 2 : 1);
  px(tc, X + 7, Y + 6, col, 1, 2); if (high) px(tc, X + 6, Y + 7, col);
  if (!lived) { px(tc, X + 1, Y + 7, col, 6, 1); if (high) px(tc, X + 3, Y + 6, col, 3, 1); }
}
function snowTip(b, lived) {
  const P = snowPile(), out = [];
  if (b.dmg || b.progress < 1 || !P.drift) return '';
  if (!P.on) out.push('the last of the snow lies along the walls');
  else if (!lived) out.push('snow has drifted across the door, and nobody has dug it out');
  else if (P.deep >= 0.5) out.push('snow up to the shutters, the door dug clear');
  if (lived && P.ice) out.push(P.ice > 0.7 ? 'icicles as long as an arm hang from the eaves' : 'icicles on the eaves');
  return out.length ? `<br><span class="m">${out.join(' · ')}</span>` : '';
}
function tilePal(season, cover, x, y) { return snowAt(cover, x, y) ? PAL[3] : season === 3 ? BARE : PAL[season]; }
const ROLE = { harvest: '#f2cd4c', plant: '#f2cd4c', clear: '#f2cd4c', chop: '#e07b45', build: '#5fb4f0', forage: '#c08ae8', fish: '#5fd0c8', icefish: '#5fd0c8', paddle: '#5fd0c8', dig: '#5fb4f0', hunt: '#d0574a', haul: '#d0574a', seal: '#d0574a', fest: '#e889b8', race: '#f0f0a0', mourn: '#7f86a8', idle: '#d9d9d9', gather: '#d9d9d9', tend: '#8fcf7e', herb: '#8fcf7e', herd: '#e3d6b0', horn: '#e9dcc0', tale: '#c9a77a', rogue: '#e08a2c', muck: '#f2cd4c', cheese: '#e3d6b0', shore: '#5fd0c8', honey: '#f2b52c', clay: '#c08a5a', shape: '#c08a5a', fire: '#c08a5a', blaze: '#ff8a3c', stone: '#b9b4aa', pond: '#a08a62', kinfire: '#e0a06a', weave: '#c9bfa8', brew: '#d9a650', learn: '#c9a77a', vigil: '#b9b4aa', mind: '#d9c9a8' };
// the plant dyes, fresh and faded (S.DYES: weld, madder, woad, and the three mixed ones)
const DYE_COL = [null, '#e8c53a', '#c23b34', '#3f6fc4', '#4f9a48', '#e08234', '#8a4fa8'], DYE_OLD = [null, '#c9ba80', '#b07c74', '#7f92b4', '#8aa283', '#c4a07c', '#9a84a6'];
const dyeCol = (id) => { const d = id != null && w.dye ? S.houseDye(w, id) : null; return d ? (d.faded ? DYE_OLD : DYE_COL)[d.c] : null; };
const FX = { food: '#f2cd4c', wood: '#e07b45', build: '#5fb4f0', fish: '#5fd0c8', meat: '#e8796b', muted: '#9aa', sick: '#b7c98a', herb: '#8fcf7e', pot: '#d08a5a' };
// the kiln: a dome of turf and clay, the stoking mouth at the front; jars drying beside it
const KILN = ['..kkkk..', '.kKKKKk.', 'kKKKKKKk', 'kKKKKKKk', 'kKKmmKKk', 'kKmmmmKk', 'kkmmmmkk', '........'];
const KCOL = { k: '#6e4a30', K: '#94643f', m: '#1e130c' };
const JAR = '#a4532e', JAR_HI = '#c06a3e', JAR_WET = '#b9a48a';

const HOUSE = ['...rr...', '..rRRr..', '.rRRRRr.', 'rRRRRRRr', '.wwwwww.', '.wywdyw.', '.wwwdww.', '........'];
const FRAME = ['........', '...bb...', '..b..b..', '.b....b.', '.bbbbbb.', '.b....b.', '.b....b.', '........'];
const HCOL = { r: '#7a2f24', R: '#a8443a', w: '#d8c8a4', d: '#5a3a22', y: '#3a3326', b: '#9a6a3c' };
// granary: thatched cone on a plank store, raised on posts
const GRANARY = ['...tt...', '..tTTt..', '.tTTTTt.', 'tttttttt', '.pPpPpP.', '.pPpdpP.', '.b....b.', '.b....b.'];
const GCOL = { t: '#a8893e', T: '#d2b25a', p: '#8a5a32', P: '#a06c3e', d: '#4a3020', b: '#6e4a2a' };

// ---------- setup ----------
const app = document.getElementById('app');
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const scene = document.createElement('canvas'); scene.width = scene.height = PX;
const sc = scene.getContext('2d');
const terr = document.createElement('canvas'); terr.width = terr.height = PX;
const tc = terr.getContext('2d');
const $ = (id) => document.getElementById(id);

let w = null, popups = [], view = { s: 1, ox: 0, oy: 0 }, lastTerrTick = -1, mouse = null, demo = false;
let dpr = 1, zoom = 1, pan = { x: 0, y: 0 }, drag = null;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const r = app.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  ctx.imageSmoothingEnabled = false;
  computeView();
}
// camera: frame the settlement, widening as it grows
let base = { s: 1, x: 0, y: 0 };
function computeView() {
  if (!w) return;
  let x0 = w.fire.x - 9, x1 = w.fire.x + 10, y0 = w.fire.y - 7, y1 = w.fire.y + 8;
  const yard = yardPlots().flatMap((o) => [o, { x: o.x + o.w - 1, y: o.y + S.YARD_H - 1 }]);
  for (const o of [...w.buildings, ...w.fields, ...yard]) { x0 = Math.min(x0, o.x - 4); x1 = Math.max(x1, o.x + 5); y0 = Math.min(y0, o.y - 4); y1 = Math.max(y1, o.y + 5); }
  const bw = (x1 - x0) * TILE, bh = (y1 - y0) * TILE;
  let fit = Math.min(cv.width / bw, cv.height / bh) * 0.8 * zoom;
  fit = Math.min(fit, 9 * dpr);
  base = { s: fit >= 2 ? Math.round(fit) : fit, x: ((x0 + x1) / 2) * TILE, y: ((y0 + y1) / 2) * TILE };
  applyView();
}
// cam (scene px) overrides the settlement centre while someone is followed, and glides back afterwards
function applyView() {
  const c = cam || base, s = base.s;
  view = { s, ox: Math.round(cv.width / 2 - c.x * s + pan.x * dpr), oy: Math.round(cv.height / 2 - c.y * s + pan.y * dpr) };
}

// ---------- following one islander ----------
// Render-only: nothing here is saved or touches the simulation.
let follow = null, track = false, cam = null, returning = false, gone = null, lastShown = [];
const known = new Map(); // id -> { name, sex }, so the dead keep their names on the card
function startFollow(id) {
  cam = { x: (cv.width / 2 - view.ox) / view.s, y: (cv.height / 2 - view.oy) / view.s }; // glide from where we are
  follow = id; track = true; returning = false; gone = null;
  pinLand(null); // the two cards share a corner
  const p = w.people.find((q) => q.id === id);
  if (p) known.set(id, { name: p.name, sex: p.sex });
  pan = { x: 0, y: 0 };
  zoom = Math.max(zoom, 1.6);
  computeView();
  drawWho();
}
function stopFollow() {
  if (cam) { cam = { x: cam.x - (pan.x * dpr) / base.s, y: cam.y - (pan.y * dpr) / base.s }; pan = { x: 0, y: 0 }; }
  follow = null; track = false; gone = null; returning = !!cam;
  $('who').hidden = true;
}
function moveCam(target) {
  if (!cam) return;
  const t = target || base;
  cam.x += (t.x - cam.x) * 0.12; cam.y += (t.y - cam.y) * 0.12;
  if (!target && Math.abs(t.x - cam.x) + Math.abs(t.y - cam.y) < 0.5) { cam = null; returning = false; }
  applyView();
}
// what they are at, and whether it is their own trade's work or a hand lent to another's
const MIND_STOOL = '#6e4c2e'; // the minder's stool by the door
function doing(p) {
  const text = doingNow(p), t = p.task, k = t && S.JOB_OF[t.k];
  if (S.bierSeen(w, p)) return text;
  const sf = t && t.k === 'harvest' ? S.sheafFor(w, p) : null;
  if (sf) return `${text}${sf.nm ? ` ${esc(sf.nm)}'s field` : ''}, for the tenth sheaf${sf.debt ? ' against the debt' : ''}`;
  const fo = t && !t.eve && !p.sick ? S.fieldOf(w, p) : null; // own ground first, then the neighbours'
  if (fo) return text + (fo.own ? ' on their own ground' : ` on ${esc(fo.nm)}'s ground, lending a hand`);
  if (k === 'build' && w.buildings.some((b) => b.sw === p.id && t.key === 'b' + b.id)) return `${text} the house sworn to be raised alone`;
  if (!k || !p.tr || p.asleep || p.sick || t.eve || t.isl) return text;
  const tr = S.tradeOf(w, p), a = S.ageY(w, p);
  if (!tr || tr.craft || tr.k === k || a < 14 || a >= 65) return text;
  return text + (t.k === 'harvest' ? `, out with everyone for the harvest` : `, lending a hand (${tr.who})`);
}
function doingNow(p) {
  const a = Math.floor(S.ageY(w, p));
  const by0 = S.bierSeen(w, p);
  if (by0) { const nm = w.street.bi.dead.map((o) => o.nm).join(' and '); return by0 === 1 ? `standing still, head bent, while ${nm} is carried by` : `working on, with a back turned to ${nm}'s bier`; }
  if (p.sick && p.eg === 1) return p.asleep ? 'crying out at things that are not there' : 'abed with the cold fire, hands and feet burning';
  if (p.sick) return p.asleep ? 'tossing with fever' : 'laid up with fever';
  if (p.cg && a < 14 && S.coughHall(w, p)) return p.asleep ? 'whooping in the night in the hall, with the other coughing children' : 'sat on the hall step with the whooping cough, kept away from the baby at home';
  if (p.cg && a < 14) return p.asleep ? 'whooping in the night' : (a < 1 ? 'a baby with the whooping cough' : 'kept by the door with the whooping cough') + (w.cough && w.cough.cu != null && a < 6 ? (a >= 1 && w.bees && w.bees.hy >= 1 ? ', a spoon of honey and thyme at hand' : ', a pot of thyme steaming by the bed') : '');
  const T = p.asleep && trystNow();
  if (T && (T.L.f === p.id || T.L.m === p.id)) return `out after dark ${T.L.at === 'stones' ? 'among the standing stones' : 'on the beach'} with ${p.id === T.L.f ? T.L.mn : T.L.fn}, of the other house`;
  const WC = S.wreckNow(w);
  if (WC && WC.id === p.id && WC.st !== 'done') return WC.st === 'carry' ? 'carried up from the beach in a cloak, half dead with cold' : 'lying in the surf by the wreck, a cloak thrown over them';
  if (p.task && p.task.k === 'wreck' && WC) return WC.st === 'carry' ? `carrying ${WC.nm} up from the ${WC.side} beach` : p.x === p.px && p.y === p.py ? 'kneeling over the stranger in the surf' : `running down to the wreck on the ${WC.side} beach`;
  const lw = p.lh != null && S.lodgedWith(w, p);
  if (lw && (p.asleep || !p.task || p.task.k === 'idle')) return p.asleep ? `asleep at ${lw}'s house, carried out of a fever house` : `playing by ${lw}'s door until the fever is gone from home`;
  if (p.asleep && S.benchTonight(w, S.clock(w.t)) && w.bench.ids.includes(p.id)) return a < 6 ? 'asleep on the hall benches by the long fire, out of the bitter cold' : a >= 14 && a < 60 ? 'asleep in the hall with the little one, by the long fire' : 'dozing on the hall benches by the long fire, out of the bitter cold';
  if (p.asleep) return 'asleep at home';
  if (S.childbedNow(w, p)) return `abed after a hard birth${p.tend != null && p.tend >= S.clock(w.t).day - 1 && w.heal ? `, ${w.heal.nm} sitting with her` : ', pale and feverish'}`;
  if (p.nk != null && a < 1) { const o = p.nk >= 0 && w.people.find((q) => q.id === p.nk); return o ? `a motherless baby, at ${o.name}'s breast with her own` : p.nk === S.CB_GOAT ? "a motherless baby, fed goat's milk off a rag" : 'a motherless baby, fed a thin pap off a finger'; }
  if (w.heal && w.heal.mw && a < 1 && S.newborn(w, p)) return `a newborn, ${Math.floor((w.t - p.born) / S.TICKS_PER_DAY)} days old${p.mw != null && p.mw >= S.clock(w.t).day ? `; ${w.heal.nm} has looked in today` : ''}`;
  if (p.hurt && p.cw && w.t - p.cw < S.TICKS_PER_DAY * 20) return 'warming through by the fire after the wreck';
  if (!p.task && w.cough && w.cough.nu.includes(p.id)) return 'sitting up with a coughing child';
  if (p.task && p.task.k === 'stray') { const L = S.strayOf(w, p), wh = ['the water', 'the pool', "the wood's edge"][L ? L.k : 2]; return L && L.at ? (L.k === 2 ? "sitting in the bracken at the wood's edge, alone" : `at the edge of ${wh}, alone`) : `toddling off toward ${wh} alone`; }
  if (p.task && p.task.k === 'seek') { const L = w.mind && w.mind.dz.cur, k = L && w.people.find((q) => q.id === L.id); const go = L && L.m === p.id ? 'hobbling after' : 'running after'; return k ? `${go} ${k.name}, who wandered off from the door` : `${go} a little one`; }
  if (p.task && p.task.k === 'eyes') { const m = S.eyesOf(w, p); return m ? `sat on the step by ${m.name}'s door, keeping an eye on the little ones` : 'sat on the step, keeping an eye on the little ones'; }
  if (p.task && p.task.k === 'mind' && S.dozing(w, p)) return 'nodding off on the stool by the door in the warm afternoon';
  if (p.task && p.task.k === 'mind' && S.seated(w) === p) return `in the seat by the hearth, ${S.seatKids(w).length ? 'telling a story to the children round it' : 'minding the little ones'}`;
  if (p.task && p.task.k === 'mind') { // an old one at a door, keeping the small ones of that house
    const hs = S.mindingAll(w, p), kidsOf = (hid) => w.people.filter((q) => q.home === hid && S.ageY(w, q) >= 1 && S.ageY(w, q) < 5);
    const kids = hs.length ? kidsOf(hs[0]) : [], more = hs.slice(1).reduce((n, hid) => n + kidsOf(hid).length, 0);
    const own = kids.some((q) => [q.mother, q.father].some((id) => { const pa = w.people.find((o) => o.id === id); return pa && (pa.mother === p.id || pa.father === p.id); }));
    const nm = kids.length === 1 ? kids[0].name : kids.length === 2 ? `${kids[0].name} and ${kids[1].name}` : kids.length ? `${kids[0].name} and ${kids.length - 1} other little ones` : 'the little ones';
    return `minding ${nm} by the door${own ? ', the grandchildren' : ''}${more ? `, and ${more === 1 ? 'one' : more} from next door` : ''}`;
  }
  if (p.task && p.task.k === 'bier' && w.street && w.street.bi) {
    const B = w.street.bi, e = B.be.find((o) => o[0] === p.id), D = e && B.dead[e[1]], nm = D ? D.nm : B.dead.map((o) => o.nm).join(' and ');
    if (B.st === 3) return `standing by while the grave of ${nm} is filled`;
    if (B.st === 0) return D ? `at the hall door, to carry ${nm} to the burying ground` : `waiting by the hall door to walk behind ${nm}`;
    const more = D ? B.be.filter((o) => o[1] === e[1]).length - 1 : 0;
    return D ? `carrying ${D.a < 6 ? 'little ' : ''}${nm} to the burying ground${more ? ` with ${more === 1 ? 'one other' : `${more} others`}` : ''}` : `walking behind ${nm} to the burying ground`;
  }
  if (p.task && p.task.k === 'mourn') {
    const g = w.yard && p.mourn && w.graves.find((o) => o.s === p.mourn[1]);
    return g ? `mourning at ${g.n}'s grave` : 'mourning at a graveside';
  }
  if (p.task && p.task.k === 'tend' && p.task.mw) { const o = w.people.find((q) => q.id === p.task.o); return o ? (p.x === p.px && p.y === p.py ? `looking in on the baby ${o.name}` : `going to look in on the baby ${o.name}`) : 'looking in on a newborn'; }
  if (p.task && p.task.k === 'tend') { const o = w.people.find((q) => q.id === p.task.o); return o ? `tending ${o.name}` : 'tending the sick'; }
  if (p.task && p.task.k === 'herb') return "gathering herbs at the wood's edge";
  if (p.task && p.task.k === 'watch' && S.watchDoze(w, p)) return `asleep by the beach fire, ${S.watchQuiet(w)} years after the last raiders came`;
  if (p.task && p.task.k === 'watch') return p.x === p.px && p.y === p.py ? 'keeping watch on the beach by a driftwood fire' : 'going down to keep the beach watch';
  if (p.task && p.task.k === 'smudge') return p.x === p.px && p.y === p.py ? 'keeping a smudge fire going between the frosty rows' : 'carrying damp straw out to the young grain';
  if (p.task && p.task.k === 'rogue') return p.x === p.px && p.y === p.py ? 'pulling rusted plants out of the grain' : 'going out to pull the rusted grain';
  if (p.task && p.task.k === 'herd') return w.goats && w.goats.at && w.goats.at.l ? 'minding the goats on the clover' : 'minding the goats';
  if (p.task && p.task.k === 'pare') return p.x === p.px && p.y === p.py ? 'paring a lame goat\'s hoof with a flint' : 'going to catch a limping goat';
  if (p.task && p.task.k === 'water') { const v = w.techs.includes('pottery') ? 'jar' : 'skin', P = w.spring.pd;
    if (P && (p.task.b ? p.task.q === 1 : p.task.x >= P.x && p.task.x < P.x + S.POND_W && p.task.y >= P.y && p.task.y < P.y + S.POND_H)) return p.task.b ? `carrying a ${v} of water from the pond` : p.x === p.px && p.y === p.py ? `filling a ${v} at the pond` : `going to the pond with an empty ${v}`;
    return p.task.b ? (p.x === p.px && p.y === p.py ? `pouring a ${v} of water out by the dry spring` : `carrying a ${v} of water home from the pool in the woods`) : p.x === p.px && p.y === p.py ? `filling a ${v} at the pool in the woods` : `walking out to the pool in the woods with an empty ${v}`; }
  if (p.task && p.task.k === 'cheese') return p.x === p.px && p.y === p.py ? 'pressing curd in a basket under a stone' : 'carrying a pail of milk to the cheese rack';
  if (p.task && p.task.k === 'hay') return p.x === p.px && p.y === p.py ? 'mowing grass by the goat pen for hay' : 'going out with a sickle to mow hay';
  if (p.task && p.task.k === 'glean') { const o = S.gleanOf(w, p), at = o ? `${esc(o)}'s stubble` : 'the stubble'; return p.x === p.px && p.y === p.py ? `gleaning dropped ears from ${at}` : `going out to glean ${at}`; }
  if (p.task && p.task.k === 'spur') return p.x === p.px && p.y === p.py ? 'picking black spurs out of the grain by the granary' : 'going to sit at the spur heap by the granary';
  if (p.task && p.task.k === 'turn') return p.x === p.px && p.y === p.py ? 'turning the hay in the swath with a forked stick' : 'running out with a forked stick to turn the hay';
  if (p.task && p.task.k === 'muck') return p.x === p.px && p.y === p.py ? 'forking muck over a bare field' : 'carrying a basket of muck from the heap by the pen';
  if (p.task && p.task.k === 'wrack') return p.task.b ? (p.x === p.px && p.y === p.py ? 'forking storm weed into a worn field' : 'carrying a dripping basket of weed up from the strand') : p.x === p.px && p.y === p.py ? 'filling a basket with weed on the strand' : 'walking down to the strand for storm weed';
  if (p.task && p.task.k === 'kinfire') {
    const o = w.cross && w.cross.at != null ? w.people.find((q) => q.id === w.cross.at) : null, there = p.x === p.px && p.y === p.py;
    return o ? (there ? `keeping a fire on the landing beach for ${o.name}, who is over the water` : `going down to the landing to light a fire for ${o.name}`) : 'sitting by the fire on the landing beach until it is light';
  }
  if (p.task && p.task.k === 'shore') return p.x === p.px && p.y === p.py ? (w.squall && w.squall.cur && w.squall.cur.sw ? `watching ${w.squall.cur.nm} swim for the beach` : `watching the squall for ${w.squall && w.squall.cur ? w.squall.cur.nm : 'the dugout'}`) : 'running down to the landing';
  if (p.task && p.task.sea && p.task.sw) return 'in the water, swimming for the landing';
  if (p.task && p.task.sea && w.squall && w.squall.cur && w.squall.cur.id === p.id) return 'fighting the paddle home through a squall';
  if (p.task && p.task.isl) return !p.task.sea ? 'going down to the dugout, to row over to the far isle' : p.task.isl === 2 ? 'on the far isle, by a fire on the beach' : `${w.canoe && w.canoe.sa ? 'sailing' : 'rowing'} ${p.task.isl === 1 ? 'over to the far isle' : 'home from the far isle'}`;
  if (p.task && p.task.k === 'paddle') return !p.task.sea ? 'going down to the dugout' : p.x === p.px && p.y === p.py ? (p.task.far ? 'fishing the far ground, out where only the bold go' : 'fishing the deep water from the dugout') : p.task.h > 3 ? (p.task.far ? (w.canoe && w.canoe.sa ? 'sailing out to the far ground' : 'paddling out to the far ground') : (w.canoe && w.canoe.sa ? 'sailing out past the surf' : 'paddling out past the surf')) : (w.canoe && w.canoe.sa ? 'running home under sail with the catch' : 'paddling home with the catch');
  if (p.task && p.task.k === 'dig') return 'burning and scraping out the dugout';
  if (p.task && p.task.k === 'seal') return p.x === p.px && p.y === p.py ? 'creeping up on the seals with a club' : 'going down to the seals with a club';
  if (p.task && p.task.k === 'yfire') return p.x === p.px && p.y === p.py ? (p.id % 2 ? 'throwing water on the burning woodpile' : 'beating at the burning woodpile with a green branch') : 'running to the woodyard fire';
  if (p.task && p.task.k === 'hfire') return p.x === p.px && p.y === p.py ? (p.id % 2 ? 'throwing water up onto the burning thatch' : 'beating at the burning eaves with a wet branch') : 'running to the burning roof';
  if (p.task && p.task.k === 'hwet') return p.x === p.px && p.y === p.py ? 'throwing water on the thatch downwind of the fire' : 'running water up from the spring for the roofs downwind';
  if (p.task && p.task.k === 'blaze') return p.x === p.px && p.y === p.py ? 'beating at the flames with a green branch' : 'running to the fire';
  if (p.task && p.task.k === 'honey') return p.x === p.px && p.y === p.py ? 'smoking the bees and cutting out the comb' : 'going to take the honey with a smoking brand';
  if (p.task && p.task.k === 'weave') return p.x === p.px && p.y === p.py ? 'weaving at the loom against the house wall' : 'going to the loom';
  if (p.task && p.task.k === 'dye') return p.task.q ? (p.x === p.px && p.y === p.py ? `steeping cloth in ${S.DYES[p.task.q].of}` : 'going to the dye pot by the loom') : p.x === p.px && p.y === p.py ? 'pulling dye plants on the field edge' : 'going out for dye plants';
  if (p.task && p.task.k === 'brew') return p.x === p.px && p.y === p.py ? 'stirring a sack of sprouted grain into the ale vat' : 'going to the ale vat';
  if (redK > 0 && p.task && p.task.k === 'gather') return w.ecl.fr ? (p.id % 3 ? 'beating a pot to drive the dark off the moon' : 'staring up at the red moon, afraid') : 'out by the fire, watching the moon go red';
  if (p.task && p.task.k === 'gather' && w.ecl.hush === S.clock(w.t).day && S.clock(w.t).hour < 11) return 'keeping by the fire until the sun is well up, after the red moon';
  if (p.task && p.task.k === 'gather' && S.aleNight(w, S.clock(w.t))) return 'drinking ale at the harvest home';
  if (!p.task && !p.asleep && S.spinning(w)) { const a2 = S.ageY(w, p); if ((a2 >= 7 && a2 < 14) || a2 >= 55) return 'spinning goat hair on a drop spindle'; }
  if (p.task && p.task.k === 'clay') return 'digging clay at the bank';
  if (p.task && p.task.k === 'shape') return S.potShed(w) ? 'coiling a jar in the shed against the house' : 'coiling a jar by the kiln';
  if (p.task && p.task.k === 'swap') {
    const t = p.task, what = { j: 'a jar', c: 'a blanket', a: 'a jug of ale', q: 'a round of cheese', h: 'a hen' }[t.q] || 'something', who = t.sn || 'the trade house';
    if (t.b) return `carrying ${what} home from ${t.mk ? 'the market' : who + "'s"}${t.pk === 'cheese' ? ', paid for with a cheese' : t.pk === 'favour' ? ', owing a day at the harvest for it' : ''}`;
    if (t.mk && t.q === 'b') return p.x === p.px && p.y === p.py ? `looking over ${who === 'the far isle' ? "the far isle's" : who + "'s"} trestle and hearing the news` : 'going over to the market on the green';
    if (t.mk) return p.x === p.px && p.y === p.py ? `buying ${what} at ${who}'s trestle` : `going to the market for ${what}`;
    return `taking a basket of grain over to ${who}'s for ${what}`;
  }
  if (p.task && p.task.k === 'stall') return p.x === p.px && p.y === p.py ? `minding the ${{ j: 'jars', c: 'blankets', a: 'ale', q: 'cheeses', h: 'hens in their crate' }[p.task.q] || 'goods'} on the trestle at the market` : 'carrying goods out to the market on the green';
  if (p.task && p.task.k === 'learn') {
    const T = S.TRADES.find((o) => o.k === p.task.q), o = T && T.of(w), m = o && w.people.find((q) => q.id === o.id);
    const what = { pot: 'watching the coils go round', loom: 'passing the threads', ale: 'stirring the mash' }[p.task.q] || 'learning';
    return p.x === p.px && p.y === p.py ? `${what} beside ${m ? m.name : 'the ' + (T ? T.who : 'master')}` : `going to ${T ? T.at : 'the work'} to learn`;
  }
  if (p.task && p.task.k === 'fire') return 'firing the kiln';
  if (p.task && p.task.k === 'lost') return 'lost in the fog';
  if (p.task && p.task.k === 'whale') return p.x === p.px && p.y === p.py ? 'cutting blubber from the whale' : 'running down to the whale';
  if (p.task && p.task.k === 'snow') {
    const m = p.task.o != null && w.snow && w.snow.men.find((o) => o.id === p.task.o);
    return m ? (m.s >= 2 ? "rolling a snowman's head" : 'rolling a snowman') : 'throwing snowballs';
  }
  if (p.task && p.task.k === 'climb' && p.task.rk) return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 2 ? 'high in the rookery, reaching along a thin branch for a nest' : 'up the rookery trees, the rooks shouting all round' : 'off to the rookery after the rooks\' eggs';
  if (p.task && p.task.k === 'climb') return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 3 ? 'up a tree at the edge of the woods' : 'sitting astride a high branch, looking out over the island' : 'running off to climb the trees';
  if (p.task && p.task.k === 'oaks') return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 3 ? 'minding the pigs under the oaks' : 'knocking acorns down for the pigs with a stick' : 'driving the pigs out to the oaks with a hazel stick';
  if (p.task && p.task.k === 'slide') return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 3 ? 'sliding on the shore ice' : 'sitting on the ice, laughing, after a fall' : 'running down to the ice on the shore';
  if (p.task && p.task.k === 'icefish') return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 3 ? 'fishing through a hole in the shore ice' : 'chipping the night\'s skin of ice off the fishing hole' : 'walking out onto the ice with a pick and a line';
  if (p.task && p.task.k === 'wade') return p.x === p.px && p.y === p.py ? (p.id + Math.floor(w.t / 2)) % 3 ? 'paddling in the shallows' : 'feeling for cockles with their toes' : 'running down to the shallows';
  if (p.task && p.task.k === 'stone') {
    const C = w.stones && w.stones.cur, still = p.x === p.px && p.y === p.py;
    if (!C) return 'hauling a stone';
    if (!still) return `going to the ropes of the stone for ${C.nm}`;
    return C.w < S.STONE_LEVER ? 'levering a boulder out of the sand onto the logs' : p.task.pull ? `leaning on the ropes, dragging the stone for ${C.nm} up to the ring` : 'digging the pit and hauling the stone upright';
  }
  if (p.task && p.task.k === 'vigil') {
    const C = w.vigil && w.vigil.cur, o = C && C.on.find((q) => q.id === p.id), still = p.x === p.px && p.y === p.py;
    const co = C && !o && C.on.find((q) => q.w === p.id), nm = (id) => (w.people.find((r) => r.id === id) || {}).name || 'a friend';
    if (co) return still ? `sitting by the stone for ${co.nm} beside ${nm(co.id)}, without a word` : `walking out to the standing stones beside ${nm(co.id)}`;
    if (o && o.w != null) return still ? `sitting the night out by the stone for ${o.nm}, with ${nm(o.w)} beside ${p.sex === 'f' ? 'her' : 'him'}` : `walking out to the standing stones for the night, with ${nm(o.w)}`;
    if (!o) return `walking ${C && C.on.length ? C.on.map((q) => (w.people.find((r) => r.id === q.id) || {}).name).filter(Boolean).join(' and ') : 'the young ones'} out to the standing stones`;
    return still ? `sitting the night out alone by the stone for ${o.nm}` : 'walking out to the standing stones for the night, a cloak over one arm';
  }
  if (p.task && p.task.k === 'pond') return p.x === p.px && p.y === p.py ? (p.task.q ? 'treading wet clay into the bed of the pond' : 'digging out the pond') : p.task.q ? 'going to tread clay in the pond' : 'going to dig at the pond';
  if (p.task && p.task.k === 'dwalk') return 'walking the ducklings to the pool in the woods, arms held out';
  if (p.task && p.task.k === 'ducks') { const o = S.ducksAt(w), at = p.x === p.px && p.y === p.py; return !at ? 'off to the pond to see the ducks' : o && o.k ? 'throwing crusts to the ducklings' : o && o.st === 'nest' ? 'looking for the duck\'s nest in the reeds' : 'watching the ducks on the pond'; }
  if (p.task && p.task.k === 'table') {
    const C = w.hh.ot.cur, here = p.x === p.px && p.y === p.py;
    if (!C) return 'on the way home from a neighbour\'s table';
    if (p.home === C.h) return p.id === C.hd ? (here ? (C.e ? 'cutting bread for the neighbours at the head of the board' : 'baking, and setting a board out for the neighbours') : 'going home to set a board out for the neighbours') : here ? 'at the board before their own door, among the neighbours' : 'going home to the board set out for the neighbours';
    return here ? (C.e ? `eating at ${C.nm}'s table` : `waiting for the bread at ${C.nm}'s table`) : `going over to eat at ${C.nm}'s table`;
  }
  if (p.task && p.task.k === 'pslide') return p.x === p.px && p.y === p.py ? 'sliding on the frozen pond' : 'running to the frozen pond';
  if (p.task && p.task.k === 'well') return p.x === p.px && p.y === p.py ? (p.task.key === 'wl0' ? 'down in the well shaft with a digging stick' : 'hauling baskets of clay up out of the well') : 'going to dig at the well';
  if (p.task && p.task.k === 'thorn') return p.x === p.px && p.y === p.py ? 'heaping blackthorn against the back of the goat pen' : 'dragging a load of blackthorn to the goat pen';
  if (p.task && p.task.k === 'jetty') return p.x === p.px && p.y === p.py ? (p.task.key === 'lj0' ? 'hammering an oak post into the sand for the jetty' : 'pegging planks along the jetty') : 'carrying planks down to the beach';
  if (p.task && p.task.k === 'street') return p.x === p.px && p.y === p.py ? (p.task.key === 'sr0' ? 'cutting the turf off the next stretch of the street' : 'beating the street flat and setting stones along its edge') : 'carrying a spade and a basket of beach stones up the street';
  if (p.task && p.task.k === 'hall') return p.x === p.px && p.y === p.py ? (w.street && w.street.hb * 2 > S.HALL_WORK ? 'up on the hall roof, pegging down thatch' : 'raising an oak post for the hall') : 'going to work on the hall';
  if (p.task && p.task.k === 'kinword') { const K = S.kinAsking(w), who = K && K.id === p.id ? K.of : 'their own', here = p.x === p.px && p.y === p.py; return here ? `at the lean-to, asking the traders after ${who}` : `hurrying down to the far-isle boat for word of ${who}`; }
  if (p.task && p.task.k === 'barter') { const B = w.land && w.land.cur, g = B && B.gs[0], here = p.x === p.px && p.y === p.py; if (B && (B.st === 'in' || !B.gs.every((o) => o.k === 'stall'))) return here ? (B.st === 'in' ? 'waiting at the jetty, watching the far-isle boat come in' : 'waiting while the far-isle goods are carried up') : 'going down to the jetty to meet the far-isle boat'; return here ? `haggling with ${g ? g.nm : 'the traders'} ${B && B.mk ? 'at the far-isle trestle' : 'under the lean-to'}` : B && B.mk ? 'going over to the far-isle trestle on the green' : 'going down to the jetty to see what the boat has brought'; }
  if (p.task && p.task.k === 'thatch') { const b = w.buildings.find((o) => 'rt' + o.id === p.task.key); return p.x === p.px && p.y === p.py ? (b && b.tp ? 'up on a roof, pegging down new thatch' : 'up on a roof, raking off the old grey thatch') : 'carrying bundles of reed to a roof'; }
  if (p.task && p.task.k === 'logs') return `carrying ${p.lg > 4 ? 'logs' : 'a log'} on the shoulder to the woodyard`;
  if (p.task && p.task.k === 'split') return p.x === p.px && p.y === p.py ? 'splitting logs at the block in the woodyard' : 'going to the woodyard to split logs';
  if (p.task && p.task.k === 'shed') return p.x === p.px && p.y === p.py ? (w.wy && w.wy.sh > 0.5 ? 'up on the woodshed, pegging down thatch' : 'sinking a post for the woodshed') : 'going to work on the woodshed';
  if (p.task && p.task.k === 'chop' && p.task.ax) return 'felling trees with a good grey axe from the far isle';
  if (p.task && p.task.k === 'pit') return p.x === p.px && p.y === p.py ? 'digging the bear pit by the bee logs' : 'going to dig at the bear pit';
  if (p.task && p.task.k === 'crowman') return p.x === p.px && p.y === p.py ? (p.task.o >= 0 ? 'standing the scarecrow up where the rooks have not seen it' : 'driving in the poles for a scarecrow') : p.task.o >= 0 ? 'carrying a found-out scarecrow to a new field' : 'carrying poles and an old hide out to the fields';
  if (p.task && p.task.k === 'scare') return p.x === p.px && p.y === p.py ? (w.crow && w.crow.cur ? 'swinging a clapper at the rooks' : 'keeping the rooks off the grain') : 'running out to scare the rooks';
  if (p.task && p.task.k === 'bow') return p.x === p.px && p.y === p.py ? 'standing where the rainbow came down' : 'running to find the end of the rainbow';
  if (p.task && p.task.k === 'horn') return 'blowing the fog horn at the hearth';
  if (p.task && p.task.k === 'race') return p.x === p.px && p.y === p.py ? 'on the line for the midsummer race' : 'running the midsummer race';
  if (p.task && p.task.k === 'fest' && w.fest.race && w.fest.race.win === p.id && festNow(S.clock(w.t)) && w.fest.race.d === S.clock(w.t).day) return 'dancing in the oak wreath of the race';
  if (p.task && p.task.k === 'tie') return p.x === p.px && p.y === p.py ? 'roping down the thatch with stones before the storm' : 'carrying stones and rope to a roof';
  if (p.task && p.task.eve) return p.x === p.px && p.y === p.py ? 'cutting ripe grain by firelight before the storm' : 'hurrying out to the ripe grain before the storm';
  if (p.task && p.task.k === 'wake' && w.street && w.street.wk) {
    const nm = w.street.wk.dead.map((o) => o.nm).join(' and ');
    if (p.x !== p.px || p.y !== p.py) return `going to the hall to sit up with ${nm}`;
    return w.street.wk.sp === p.id ? `speaking of ${nm} at the wake in the hall` : `sitting up with ${nm} in the hall`;
  }
  if (p.task && p.task.k === 'tale') {
    const at = S.hallBuilt(w) ? 'in the hall' : 'by the hearth';
    if (w.tale && w.tale.id === p.id) return w.tale.rd ? `telling how the raiders came, ${at}` : `telling a tale on the longest night${S.hallBuilt(w) ? ', in the hall' : ''}`;
    const t = w.tale && w.people.find((q) => q.id === w.tale.id);
    return t ? `listening to ${t.name}'s tale${w.tale.rd ? ' of the raiders' : ''} ${at}` : `sitting ${at} on the longest night`;
  }
  if (p.task && p.task.k === 'search') { const o = w.lost && w.lost.cur && w.people.find((q) => q.id === w.lost.cur.id); return o ? `searching for ${o.name}` : 'searching the fog'; }
  if (S.quarrelBruised(w, p)) return 'nursing a black eye from the feud';
  const fh = S.quarrelHouses(w);
  if (fh && a >= 14 && fh.includes(p.home) && (!p.task || p.task.k === 'idle' || p.task.k === 'gather')) { const C = w.quarrel.cur; return `muttering about ${p.home === C.a ? C.bn : C.an}'s house`; }
  return p.task && p.task.k === 'fest' ? 'dancing at the midsummer fire' : a < 14 ? (p.task && p.task.q === 'st' && S.seatKids(w).includes(p) ? `listening to old ${S.seated(w).name} by the hearth` : idleKid(p) && S.raidPlay(w, p) ? `playing raiders, as ${S.raidPlay(w, p) === 1 ? 'a raider with a sack' : 'the watcher with a stick'}` : playWith(p)) : p.hurt ? 'nursing a wolf bite' : a >= 65 ? (S.seated(w) === p ? (S.seatKids(w).length ? 'in the seat by the hearth, telling the children a story' : 'in the seat by the hearth') : 'resting') : ({ harvest: 'harvesting', plant: 'sowing', clear: 'clearing a field', fence: 'weaving a fence', hedge: 'planting a hawthorn hedge', lay: 'laying an old hedge', chop: 'felling trees', build: 'building', forage: 'foraging', fish: 'fishing', idle: 'idling', gather: 'at the fire',
    hunt: p.task && p.task.q === 'lone' ? `tracking ${(w.lone && w.lone.cur && w.lone.cur.nm) || 'the lone wolf'}` : p.task && p.task.q === 'wolf' ? 'hunting wolves' : p.task && p.task.q === 'deer' ? 'stalking deer' : 'hunting boar', haul: `carrying a ${(p.task && p.task.q) || 'boar'} home` })[p.task ? p.task.k : 'idle'] || 'idling';
}
function playWith(p) {
  const o = S.friendPlay(w, p), C = w.quarrel && w.quarrel.cur;
  if (!o) return 'playing';
  return `playing catch with ${o.name}${C && [C.a, C.b].includes(p.home) && [C.a, C.b].includes(o.home) && o.home !== p.home ? ', whatever their houses say' : ''}`;
}
const BALL = '#c98a4a';
// two friends on the green toss a hide ball: where it is now, at height z in tiles
function ballAt(p, o, now) {
  const k = (now / 850 + p.id * 0.37) % 2, g = k < 1 ? k : 2 - k;
  return { x: p.x + (o.x - p.x) * g, y: p.y + (o.y - p.y) * g, z: 0.35 + Math.sin(Math.PI * g) * 0.7 };
}
const stands = (p, frac) => (p.x === p.px && p.y === p.py) || fw(p, frac) >= 1; // got to where they are going this hour
function drawCatch(frac, now) {
  for (const p of w.people) {
    const o = S.friendPlay(w, p);
    if (!o || p.id > o.id || !stands(p, frac) || !stands(o, frac)) continue;
    const b = ballAt(p, o, now);
    px(sc, sub(b.x * TILE), sub((b.y - b.z) * TILE), BALL);
  }
}
const idleKid = (p) => !p.task || p.task.k === 'idle' || p.task.k === 'gather';
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
function link(id) {
  const o = w.people.find((q) => q.id === id), k = known.get(id);
  if (o) return `<a data-id="${id}">${esc(o.name)}</a>`;
  return k ? `<span class="m">${esc(k.name)} †</span>` : '';
}
// the card: who they are, what they're doing, their family, and the last things the island said of them
function drawWho() {
  const el = $('who');
  if (follow == null) { el.hidden = true; return; }
  const p = w.people.find((q) => q.id === follow);
  if (!p) {
    if (!gone) { const k = known.get(follow); gone = k ? k.name : 'They'; }
    const last = mentions(gone, 1)[0];
    const g = (w.graves || []).find((o) => o.id === follow);
    el.innerHTML = `<div class="hd">Following <span class="x" data-close>✕</span></div><b>${esc(gone)}</b><div class="m">is no longer among the living.</div>` +
      (g ? `<div class="do">${esc(graveText(g))}; lies in the burying ground since ${when(g.d)}.</div>` : '') +
      (g && g.dd ? `<div class="kin"><span class="m">in life</span> ${esc(g.dd)}</div>` : '') +
      (g ? `<div class="kin"><a class="tree" data-tree="${g.id}">family tree</a></div>` : '') +
      (last ? `<div class="ev"><span class="when">${last.s}</span>${esc(last.text)}</div>` : '');
    el.hidden = false; return;
  }
  const a = Math.floor(S.ageY(w, p));
  const kin = [];
  const parents = [p.mother, p.father].filter((id) => id != null).map(link).filter(Boolean);
  if (parents.length) kin.push(['child of', parents.join(' &amp; ')]);
  if (p.partner != null) kin.push([p.sex === 'f' ? 'wife of' : 'husband of', link(p.partner)]);
  const kids = w.people.filter((o) => o.mother === p.id || o.father === p.id).sort((x, y) => x.born - y.born);
  if (kids.length) kin.push([kids.length === 1 ? 'child' : 'children', kids.map((o) => link(o.id)).join(', ')]);
  if (p.home != null) {
    const mates = w.people.filter((o) => o.home === p.home && o.id !== p.id && o.id !== p.partner && !kids.includes(o) && o.fo !== p.id);
    if (mates.length) kin.push(['shares a roof with', mates.map((o) => link(o.id)).join(', ')]);
    const pt = p.partner != null && w.people.find((o) => o.id === p.partner);
    if (pt && pt.home != null && pt.home !== p.home) kin.push(['home', `<span class="bad">apart from ${esc(pt.name)}${p.wants || pt.wants ? ', waiting for a house' : ''}</span>`]);
    else if (p.wants) kin.push(['home', '<span class="bad">waiting for a house of their own</span>']);
  } else kin.push(['home', '<span class="bad">none yet</span>']);
  const fw0 = S.friendWords(w, p);
  if (fw0) kin.push(['friend', `${fw0.o ? link(fw0.o.id) : esc(fw0.nm)}${fw0.d != null ? ` <span class="m">died ${when(fw0.d)}` : `${fw0.o ? '' : ', gone over the sea'} <span class="m">`} · from ${esc(fw0.mn)}'s door, since year ${fw0.y}</span>`]);
  if (p.lv) kin.push(['left home', `in year ${p.lv}, to make room for a cradle`]);
  if (p.fo != null) { const by = link(p.fo); kin.push(['taken in', `${by ? `by ${by} ` : ''}in year ${p.fy}, with nobody grown left at home`]); }
  const fos = w.people.filter((o) => o.fo === p.id && o.home === p.home);
  if (fos.length) kin.push(['fostering', fos.map((o) => link(o.id)).join(', ')]);
  if (S.wordFor(w) === p.id) kin.push(['waiting', '<span class="fest">word has gone to the far isle: nobody here to marry</span>']);
  const wife = p.sex === 'f' ? p : p.partner != null && w.people.find((o) => o.id === p.partner);
  const bw = wife ? S.birthWait(w, wife) : 0;
  if (bw) kin.push(['waiting', `<span class="bad">${bw === 2 ? 'for a fuller bin at home' : 'for fuller stores'} before ${wife.lastBirth >= 0 ? 'another' : 'a first'} child${bw === 2 ? '; the granaries would do, but not their own sacks' : w.harvest < 0.8 ? '; the spring was dry and the elders fear a thin harvest' : ''}</span>`]);
  const ev = mentions(p.name, 3), by = S.byname(p), deeds = S.deedsText(p.dd);
  if (deeds) kin.push(['so far', esc(deeds)]);
  const el0 = S.eldestWords(w, p);
  if (el0) kin.push(['eldest', el0.now ? `<span class="fest">${esc(el0.text)}</span>` : esc(el0.text)]);
  const bl = S.bloodWords(w, p);
  if (bl) kin.push(['blood', bl]);
  if (w.seat && w.seat.id === p.id) kin.push(['seat', `the old one's, by the hearth${S.seated(w) === p ? ' <span class="fest">· sitting there now</span>' : ''}`]);
  if (p.home != null && S.coopAt(w, p.home) && S.hensAt(w, p.home) && S.coopKeeper(w, p.home) === p) kin.push(['hens', `shuts the henhouse at dusk${S.coopForgot(w, p) ? ' <span class="m">· forgot it once, and goes back to look every night since</span>' : ''}`]);
  else if (S.coopForgot(w, p)) kin.push(['hens', '<span class="m">once left the henhouse open to the fox</span>']);
  const wish = S.wishWords(w, p), wasW = S.wishWas(w, p);
  if (wish) kin.push(['wishes', `<span class="fest">${esc(wish)}</span>`]);
  if (wasW) kin.push(['once', wasW.ok ? esc(wasW.text) : `<span class="m">${esc(wasW.text)}</span>`]);
  const xd = S.crossedOf(w, p);
  if (xd) kin.push(['far isle', `rowed over and back in year ${xd[1]}, ${xd[2]} ${xd[2] === 1 ? 'night' : 'nights'} there${xd[3] ? ` <span class="m">under ${esc(xd[3])}'s roof</span>` : ''}${xd[4] ? ` <span class="m">· ${esc(xd[4])} kept a fire on the beach${xd[5] ? `, and ${p.sex === 'f' ? 'she' : 'he'} steered home by it in the dark` : ''}</span>` : ''}`]);
  const dog = w.dogs && w.dogs.d.find((d) => d.own === p.id && w.t - d.b >= S.TICKS_PER_YEAR);
  if (dog) kin.push(['dog', esc(dog.nm)]);
  if (p.fi) kin.push(['came', `over from the far isle in year ${p.fi}`]);
  const dyd = p.home != null && w.dye && S.houseDye(w, p.home);
  if (dyd) kin.push(['wears', `<span style="color:${dyeCol(p.home)}">■</span> ${dyd.faded ? 'faded ' : ''}${dyd.n}, the colour of the house <span class="m">· ${dyd.of}, dyed in year ${dyd.y}</span>`]);
  if (p.am) kin.push(['wears', 'a string of amber from the far isle, given at her joining or handed down by her mother']);
  if (p.cw) { const fr = S.wreckFrom(p); kin.push(['came', `out of the sea in a wreck, ${when(p.cw)}${fr ? `, from ${esc(fr)}` : ' · has few island words yet'}`]); }
  const tw = a >= 3 && S.temperWord(p), tc = a >= 3 && S.temperWas(p);
  if (tc) kin.push(['temper', `${tw || 'nothing to speak of now'} <span class="m">was ${esc(tc.was)} until year ${tc.y}: ${esc(tc.why)}</span>`]);
  else if (tw) { const lk = S.temperLike(w, p); kin.push(['temper', `${tw}${lk ? ` <span class="m">like ${p.sex === 'f' ? 'her' : 'his'} ${lk.id === p.mother ? 'mother' : 'father'}, ${link(lk.id)}</span>` : ''}`]); }
  const vg = a >= 13 && S.vigilWas(p), vb = vg && S.besideWords(w, p);
  if (vg) kin.push(['the stones', (p.vg ? esc(vg) : `<span class="bad">${esc(vg)}</span>${p.vr > 1 && !(p.task && p.task.k === 'vigil') ? ' <span class="m">· somebody will go with ' + (p.sex === 'f' ? 'her' : 'him') + '</span>' : ''}`) + (vb ? ` <span class="m">· ${esc(vb)}</span>` : '')]);
  for (const T of S.TRADES) {
    const o = T.of(w);
    if (!o) continue;
    const sk = Math.floor(S.skillOf(p, T.k));
    if (o.id === p.id) kin.push(['trade', `${T.who}, ${S.skillWord(sk)} <span class="m">(${sk})</span>${o.ap != null ? ` · teaching ${link(o.ap)}` : ''}`]);
    else if (o.ap === p.id) kin.push(['learning', `the ${T.who}'s trade from ${link(o.id)} <span class="m">(${sk})</span>`]);
    else if (sk >= 15) kin.push(['knows', `the ${T.who}'s work, ${S.skillWord(sk)} <span class="m">(${sk})</span>`]);
  }
  if (w.lore) { // the sky over the sea, read at the evening fire
    const sk = Math.floor(S.skillOf(p, 'sky'));
    if (w.lore.ri === p.id) kin.push(['sky', `reads it at the evening fire, ${S.skillWord(sk)} <span class="m">(${sk})</span>${w.lore.ap != null ? ` · teaching ${link(w.lore.ap)}` : ''}`]);
    else if (w.lore.ap === p.id) kin.push(['sky', `learning the signs from ${link(w.lore.ri)} <span class="m">(${sk})</span>`]);
    else if (sk >= 15) kin.push(['sky', `knows the signs, ${S.skillWord(sk)} <span class="m">(${sk})</span>`]);
    const sh = w.lore.sh.find((e) => e[0] === p.id);
    if (S.roofBare(w, p.home)) kin.push(['roof', '<span class="bad">left bare: this house does not believe in the storm</span>']);
    else if (sh) kin.push(['roof', `lost to a gale in year ${sh[1]} after not listening; roped at every call since`]);
  }
  if (w.land) { // haggling with the far isle at the jetty
    const sk = Math.floor(S.skillOf(p, 'trade'));
    if (w.land.tr === p.id) kin.push(['jetty', `does the trading with the far isle, ${S.skillWord(sk)} <span class="m">(${sk})</span>`]);
    else if (sk >= 15) kin.push(['jetty', `has haggled with the far isle, ${S.skillWord(sk)} <span class="m">(${sk})</span>`]);
  }
  const tr = S.tradeOf(w, p);
  if (tr && !tr.craft) {
    const sk = Math.floor(tr.sk), by = p.skb && p.skb[tr.k];
    kin.push(['trade', `${tr.who}, ${S.skillWord(sk)} <span class="m">(${sk}) · since year ${p.ty}${by ? ` · went into it with ${esc(by)}` : ''}${a >= 65 ? ' · too old for the work now' : ''}</span>`]);
  }
  const dr = !p.tr && a < 14 && S.doorOf(w, p, 30);
  if (dr && S.JOBS[dr.k]) { // a little one picking up the minder's trade at the door
    const yet = dr.d >= S.DOOR_DAYS;
    kin.push(['door', `${yet ? 'has heard' : 'hears'} the ${S.JOBS[dr.k].who}'s work at ${esc(dr.nm)}'s door <span class="m">(${dr.d} days${yet ? ' · will lean that way at 14' : ''})</span>`]);
  }
  for (const k of Object.keys(S.JOBS)) { const sk = Math.floor(S.skillOf(p, k)); if (k !== p.tr && sk >= 15) kin.push(['knows', `the ${S.JOBS[k].who}'s work, ${S.skillWord(sk)} <span class="m">(${sk})</span>`]); }
  const ht = p.home != null && S.houseTrade(w, w.buildings.find((b) => b.id === p.home));
  if (ht) kin.push(['lives in', `the ${ht.now ? '' : 'old '}${ht.n >= 2 ? ht.T.house + "'" : ht.T.who + "'s"} house`]);
  const mwh = S.midwifeOf(w);
  if (mwh && w.heal.id === p.id) kin.push(['births', `${mwh.mh} at ${p.sex === 'f' ? 'her' : 'his'} own hands, ${mwh.word}${mwh.ap ? ` <span class="m">· teaching ${esc(mwh.ap)}</span>` : ''}`]);
  else if (mwh && mwh.apId === p.id) kin.push(['births', `holds the lamp for ${esc(w.heal.nm)} <span class="m">· ${mwh.an} ${mwh.an === 1 ? 'birth' : 'births'} watched</span>`]);
  if (p.cl) kin.push(['wears', esc(`the pelt of ${p.cl.nm}` + (p.cl.by !== p.name ? `, killed by ${p.cl.by} in year ${p.cl.y}` : `, killed in year ${p.cl.y}`))]);
  el.innerHTML = `<div class="hd">Following <span class="x" data-close>✕</span></div>` +
    `<b>${esc(p.name)}</b>${by ? ` <span class="by">${esc(by)}</span>` : ''}${tr && tr.sk != null ? `, ${tr.who}, ${S.skillWord(Math.floor(tr.sk))}` : ''} <span class="m">${p.sex === 'f' ? 'woman' : 'man'}${a < 14 ? ' (child)' : ''}, ${a} yrs</span>` +
    (w.heal && w.heal.id === p.id ? ` <span class="herb">${p.sex === 'f' ? 'herb-woman' : 'herb-man'}</span>` : '') +
    (w.goats && w.goats.hid === p.id ? ' <span class="goat">goatherd</span>' : '') +
    `<div class="do">${doing(p)}${!track ? ' · <a data-id="' + p.id + '">find</a>' : ''} · <a class="tree" data-tree="${p.id}">family tree</a></div>` +
    kin.map(([l, v]) => `<div class="kin"><span class="m">${l}</span> ${v}</div>`).join('') +
    diaryHtml(p) +
    ev.map((e) => `<div class="ev"><span class="when">${e.s}</span>${esc(e.text)}</div>`).join('');
  el.hidden = false;
}
function mentions(name, n) {
  const re = new RegExp(`\\b${name.replace(/[^\w]/g, '')}\\b`), out = [], seen = new Set();
  for (const e of [...w.log].reverse()) {
    if (out.length >= n) break;
    if (re.test(e.text) && !seen.has(e.text + e.t)) { seen.add(e.text + e.t); out.push(e); }
  }
  return out;
}

// ---------- terrain ----------
// Smooth motion (render-only). The scene is drawn SUB_K times finer than the art, so sprites can sit between art
// pixels and glide instead of hopping a whole art pixel at a time.
let SUB_K = 1;
const sub = (v) => Math.round(v * SUB_K) / SUB_K;
// Walkers keep a steady pace: a short last leg is walked at that pace and they then stand, instead of
// creeping across the whole hour. ref = tiles per hour.
function fw(o, frac, ref = 3) {
  if ((o.task && o.task.k === 'bier') || (o.vg != null && !o.lie)) return frac; // in step with the bier all the hour
  const d = Math.hypot(o.x - o.px, o.y - o.py);
  return d > 0 && d < ref ? Math.min(1, (frac * ref) / d) : frac;
}
// Work at the spot (render-only): tools swing in a steady rhythm, each islander a little out of step with the next,
// and chips, seed, clods or dust fly on the beat. X, Y = top-left of an adult standing sprite; tools on the right.
const BOWED = ['#3a2a1c', '#7a4a24', '#1f1a18', '#b58440']; // hair, seen when the head is bent
const WOOD = '#8a5a32', IRON = '#c8c8c8';
const WEED = '#3e4a1e', WEED_LT = '#6a6a2a'; // storm wrack: olive-black bladderwrack, a lighter tangle of kelp
const COUGH_COL = '#c3d0d8'; // a whooping child's shirt: washed-out, bluish
function work(k, id, X, Y, now) {
  const ph = (n) => Math.floor(now / n + id * 0.37);
  if (k === 'chop' || k === 'clear') { // an axe (or a mattock for stumps) over the shoulder and down, chips on the blow
    const f = ph(170) % 4, up = f < 2, clr = k === 'clear';
    if (up) { px(sc, X + 3, Y - 2, WOOD, 1, 3); px(sc, X + 3, Y - 3, IRON, clr ? 2 : 1, 1); if (!clr) px(sc, X + 4, Y - 2, IRON); }
    else { px(sc, X + 3, Y + 1, WOOD); px(sc, X + 4, Y + 2, WOOD); px(sc, X + 5, Y + 2 + (f === 3 ? 1 : 0), IRON, 1, clr ? 2 : 1); }
    if (f === 3) { // the blow lands: chips (or clods) jump
      const c = clr ? '#6b4a2e' : '#e3b878';
      px(sc, X + 6, Y + 1, c); px(sc, X + 5 + (ph(170) % 2 ? 2 : 1), Y, c);
    }
  } else if (k === 'harvest' || k === 'rogue' || k === 'hay') { // stooped, a sickle sweeping low; a cut stalk flicks up
    const f = ph(220) % 3;
    px(sc, X + 3, Y + 2 + (f === 1 ? 1 : 0), IRON); px(sc, X + 4, Y + 1 + f, IRON);
    if (f === 2) px(sc, X + 5, Y, k === 'rogue' ? '#b5652e' : k === 'hay' ? '#8fc25a' : '#f2cd4c', 1, 2);
    if (k === 'hay') px(sc, X - 1, Y + 6, '#c9b46a', 3, 1); // the cut swathe lying behind
  } else if (k === 'plant') { // seed scattered from the hand in a little fan, falling to the furrow
    const t = (now / 900 + id * 0.37) % 1;
    px(sc, X + 3, Y + 1, '#f1c9a5');
    if (t < 0.6) { const d = Math.floor(t * 6); px(sc, X + 4 + (d >> 1), Y + 1 + d, '#d9c27a'); px(sc, X + 3 + d, Y + 2 + (d >> 1), '#d9c27a'); }
  } else if (k === 'haul') { // at the lip, hand over hand on the rope, a basket of clay coming up
    const f = ph(260) % 4;
    px(sc, X + 3, Y + 1 + (f >> 1), '#f1c9a5'); px(sc, X + 4, Y + 2 - (f >> 1), '#f1c9a5');
    px(sc, X + 4, Y + 3, '#cfc3a0', 1, 3 - (f % 3)); // the rope
    px(sc, X + 3, Y + 6 - (f % 3), '#8a6a44', 3, 2); px(sc, X + 4, Y + 6 - (f % 3), '#6b4a2e'); // the basket, clay heaped in it
  } else if (k === 'pond') { // first a digging stick and clods; then up and down in the wet clay, knees high
    const t = w.people.find((o) => o.id === id), f = ph(t && t.task && t.task.q ? 260 : 200) % 3;
    if (t && t.task && t.task.q) { px(sc, X + (f === 1 ? 2 : 0), Y + 3, '#a08a62'); if (f === 2) { px(sc, X - 1, Y + 2, '#b39b70'); px(sc, X + 3, Y + 3, '#b39b70'); } }
    else { px(sc, X + 3, Y - (f ? 0 : 2), WOOD, 1, 3); px(sc, X + 3, Y + (f ? 3 : 1), IRON); if (f === 2) { px(sc, X + 5, Y + 1, '#6b4a2e'); px(sc, X + 6, Y, '#6b4a2e'); } }
  } else if (k === 'build' || k === 'fence' || k === 'hedge' || k === 'lay' || k === 'dig' || k === 'crowman' || k === 'pit' || k === 'well' || k === 'ditch') { // a mallet (spade, for digging) rising and falling
    const f = ph(200) % 3, spade = k === 'dig' || k === 'pit' || k === 'well' || k === 'ditch';
    if (k === 'ditch') px(sc, X + 1, Y + 7, '#24180f', 6, 1); // the trench at their feet
    else if (k !== 'build' && k !== 'pit' && k !== 'well') px(sc, X + 4, Y, k === 'hedge' ? '#5f9a3e' : WOOD, 1, 4); // the stake or the slip being set
    if (k === 'lay') { px(sc, X + 5, Y + 1, '#6e625a'); px(sc, X + 6, Y + 2, '#6e625a'); px(sc, X + 7, Y + 3, '#5f9a3e'); } // a bent stem laid along the line
    if (k === 'crowman') { px(sc, X + 2, Y + 1, '#7a5a36', 5, 1); px(sc, X + 4, Y - 1, '#d9c79a', 1, 1); } // the cross going up, its straw head on top
    if (f === 0) { px(sc, X + 3, Y - 2, WOOD, 1, 2); px(sc, X + 2, Y - 3, spade ? IRON : WOOD, 3, 1); }
    else { px(sc, X + 3, Y, WOOD, 1, 2); px(sc, X + 3, Y + 2, spade ? IRON : WOOD, 2, 1); }
    if (f === 2) px(sc, X + 5 + (ph(200) % 2), Y + 2, spade ? '#6b4a2e' : 'rgba(230,230,230,0.7)'); // dust or a clod
  } else if (k === 'thorn') { // a tangle of blackthorn dragged by the butts, then forked up onto the heap
    const f = ph(240) % 3;
    px(sc, X + 4, Y + 1 + (f === 1 ? -1 : 0), '#3a3028', 3, 2); px(sc, X + 5, Y + (f === 1 ? -1 : 0), '#2b2620'); px(sc, X + 7, Y + 2, '#4a3c2e');
    if (f === 2) px(sc, X + 6, Y - 1, '#5a4a3a');
  } else if (k === 'muck' || k === 'wrack') { // a wooden fork dug into the basket and swung out over the furrow, a dark clod (or a rag of weed) flying off it
    const f = ph(260) % 3, cl = k === 'wrack' ? WEED : '#3d2a19';
    px(sc, X - 1, Y + 2, WOOD, 2, 2); px(sc, X - 1, Y + 1, cl, 2, 1); // the basket at the feet
    if (f === 0) { px(sc, X + 3, Y + 1, WOOD, 1, 2); px(sc, X + 3, Y + 3, cl); }
    else { px(sc, X + 3, Y, WOOD); px(sc, X + 4, Y - 1, WOOD); px(sc, X + 5, Y - 1, '#e6dccb'); if (f === 2) px(sc, X + 6 + (ph(260) % 2), Y + 1, cl); }
  } else if (k === 'cheese') { // a wicker basket of curd at the feet, both hands pressing the stone down; whey drips out
    const f = ph(300) % 3;
    px(sc, X + 3, Y + 3, '#a8904e', 3, 2); px(sc, X + 3, Y + 2 + (f === 0 ? 0 : 1), '#8f8b82', 3, 1);
    if (f === 2) px(sc, X + 4, Y + 5, 'rgba(220,230,200,0.7)');
  } else if (k === 'brew') { // a long paddle worked round and round in the vat, steam coming off it
    const f = ph(320) % 4;
    px(sc, X + 3 + (f === 1 ? 1 : f === 3 ? -1 : 0), Y, WOOD, 1, 4);
    if (f === 0) px(sc, X + 4, Y - 2, 'rgba(230,225,210,0.5)');
  } else if (k === 'weave') { // facing the loom, the weft passed from hand to hand across the threads, then beaten up
    const f = ph(380) % 4;
    px(sc, X + (f < 2 ? -1 : 3), Y + 1, '#f1c9a5');
    if (f === 1 || f === 2) px(sc, X + (f === 1 ? 0 : 2), Y + 1, '#c9bfa8'); // the ball of yarn going through
  } else if (k === 'dye') { // over the pot: the cloth pushed under with a stick and lifted out dripping; or bent to pull weld
    const t = w.people.find((o) => o.id === id), q = t && t.task && t.task.q, f = ph(420) % 4, col = DYE_COL[q || 1];
    if (!q) { px(sc, X + 3, Y + 2 + (f < 2 ? 1 : 0), '#f1c9a5'); px(sc, X + 3, Y + (f < 2 ? 0 : -1), '#6f9a3e', 1, 2); px(sc, X + 3, Y - (f < 2 ? 1 : 2), col); }
    else {
      px(sc, X + 3, Y + 2, '#7a4a30', 4, 2); px(sc, X + 4, Y + 2, col, 2, 1); px(sc, X + 4, Y + 4, f % 2 ? '#f0742b' : '#ffc23d', 2, 1);
      px(sc, X + 4, Y - (f === 2 ? 2 : 0), WOOD, 1, 2); if (f === 2) px(sc, X + 4, Y, col, 2, 2);
      if (f === 0) px(sc, X + 5, Y - 1, 'rgba(230,225,210,0.45)');
    }
  } else if (k === 'tie') { // a stone on a rope swung up and over the eaves
    const f = ph(300) % 3;
    px(sc, X + 3, Y - f, '#4a3826', 1, 1 + f); px(sc, X + 3, Y - 1 - f, '#8f8b82', 2, 1);
  } else if (k === 'glean') { // an old one bent over the stubble, an ear lifted into the gathered apron
    const f = ph(420) % 4;
    px(sc, X, Y + 2, '#d9c38a', 2, 1);
    px(sc, X + 3, Y + (f === 1 ? 4 : f === 2 ? 3 : 2), '#f1c9a5'); if (f > 1) px(sc, X + 3, Y + (f === 2 ? 2 : 1), '#f2cd4c');
  } else if (k === 'forage' || k === 'gather') { // a basket on the hip, a hand reaching down and coming up full
    const f = ph(380) % 4;
    px(sc, X - 1, Y + 2, WOOD, 1, 2);
    if (f === 1) px(sc, X + 3, Y + 3, '#f1c9a5');
    else if (f === 2) { px(sc, X + 3, Y + 2, '#f1c9a5'); px(sc, X + 3, Y + 1, k === 'forage' ? '#c08ae8' : '#9a7a4e'); }
  }
}
function px(c, x, y, col, wdt = 1, hgt = 1) { c.fillStyle = col; c.fillRect(x, y, wdt, hgt); }
function sprite(c, rows, ox, oy, map) {
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    const k = rows[y][x]; if (k !== '.' && map[k]) px(c, ox + x, oy + y, map[k]);
  }
}
function drawTree(c, x, y, size, pal, h) {
  const [mid, lit, dark] = pal.tree;
  const autumnMix = pal === PAL[2] && h < 0.35 ? PAL[1].tree : pal.tree;
  const [m2, l2, d2] = autumnMix;
  if (size < 0.5) { // sapling
    px(c, x + 3, y + 4, m2, 2, 2); px(c, x + 3, y + 6, '#4a3020', 1, 1); return;
  }
  px(c, x + 3, y + 6, '#4a3020', 1, 2);
  px(c, x + 1, y + 2, d2, 6, 4); px(c, x + 2, y + 1, m2, 4, 5); px(c, x + 1, y + 3, m2, 6, 2);
  px(c, x + 2, y + 1, l2, 2, 1); px(c, x + 1, y + 2, l2, 1, 1); px(c, x + 3, y + 2, l2, 1, 1);
  if (pal.snow) { px(c, x + 2, y + 1, '#eef3f7', 3, 1); px(c, x + 1, y + 2, '#eef3f7', 1, 1); if (pile.deep > 0.3) { px(c, x + 4, y + 2, SNOW_COL, 2, 1); px(c, x + 1, y + 3, SNOW_COL, 2, 1); } }
}
// a coppice stool: a low stump cut flat, with a fan of straight hazel poles that grow taller and thicker
// until they are cut back to the stump again; leaves at the tips (bare in winter), a rail of dead hedge
// along the foot to keep the goats off
function drawStool(X, Y, size, pal, h) {
  const [mid, lit] = pal.tree, pole = '#8a7550', bark = '#5e4630';
  px(tc, X + 2, Y + 6, bark, 4, 2); px(tc, X + 3, Y + 6, '#a88a5c', 2, 1); // the cut face
  px(tc, X, Y + 7, '#4a3a28', 1, 1); px(tc, X + 7, Y + 7, '#4a3a28', 1, 1); // brash stacked at the corners
  const n = size < 0.1 ? 0 : 2 + Math.min(3, Math.floor(size * 4));
  if (!n) { px(tc, X + 2, Y + 5, '#7fbf5a'); if (h > 0.5) px(tc, X + 5, Y + 5, '#7fbf5a'); return; } // new shoots
  const tall = 1 + Math.round(size * 5);
  const xs = [3, 4, 2, 5, 1].slice(0, n).sort((a, b) => a - b);
  for (const x of xs) {
    const lean = x < 3 ? -1 : x > 4 ? 1 : 0, top = Y + 6 - tall;
    px(tc, X + x, top + 1, pole, 1, tall);
    if (pal.snow) { px(tc, X + x, top, '#eef3f7'); continue; }
    px(tc, X + Math.max(0, Math.min(7, x + lean)), top, size >= 0.5 ? lit : mid); px(tc, X + x, top, mid);
  }
}
// footpaths: trampled grass shows scuffs of earth; a real path is a ragged bare track that joins up
// with the paths, houses, beach and fields around it. Under snow it is churned grey slush.
const isWay = (x, y) => {
  if (x < 0 || y < 0 || x >= N || y >= N) return false;
  const i = y * N + x, t = w.tiles[i];
  return t === S.T.BUILD || t === S.T.SAND || t === S.T.FIELD || t === S.T.ROAD || (t === S.T.GRASS && w.wear[i] >= S.PATH_AT);
};
// the street: beaten earth a whole tile wide, cart-rut scuffs along it, beach pebbles set along both edges
function drawRoad(x, y, X, Y, pal) {
  const St = w.street, ew = !!(St && St.dx !== 0);
  const dirt = pal.snow ? '#a59d90' : '#7a6446', dk = pal.snow ? '#948c80' : '#665238', kerb = pal.snow ? '#d4d0c8' : '#a09a8e';
  px(tc, X, Y, dirt, 8, 8);
  for (let k = 0; k < 4; k++) { const hh = S.hash(x * 4 + k, y * 3 + k, 313); px(tc, X + 1 + ((hh * 6) | 0), Y + 1 + ((hh * 60) | 0) % 6, dk, ew ? 2 : 1, ew ? 1 : 2); }
  for (let k = 0; k < 4; k++) {
    const o = k * 2 + (S.hash(x, y, 317 + k) < 0.5 ? 0 : 1);
    if (ew) { px(tc, X + o, Y, kerb); px(tc, X + o, Y + 7, kerb); } else { px(tc, X, Y + o, kerb); px(tc, X + 7, Y + o, kerb); }
  }
}
// the long hall beside the street: a thatched roof twice the length of a house with a smoke hole on the ridge,
// plank walls on oak posts, two shutters and a wide door. Going up: posts first, then the ridge beam, then thatch
const HALL = ['..tttttttttttt..', '.tTTTTTsTTTTTTt.', 'tTTTTTTTTTTTTTTt', 'tttttttttttttttt', '.wpwwwwwwwwwwpw.', '.wpwyywddwyywpw.', '.wpwwwwddwwwwpw.', '................'];
const HALL_COL = { t: '#8a7040', T: '#b89a5a', s: '#2e2218', w: '#c8b48a', p: '#6e4a2a', y: '#3a3326', d: '#5a3a22' };
function drawHallBase(pal) {
  const St = w.street;
  if (!St) return;
  const X = St.hx * TILE, Y = St.hy * TILE, f = St.hb / S.HALL_WORK;
  if (f >= 1) {
    sprite(tc, HALL, X, Y, HALL_COL);
    if (pal.snow) { px(tc, X + 2, Y, '#eef3f7', 12, 1); px(tc, X + 1, Y + 1, '#eef3f7', 6, 1); px(tc, X + 8, Y + 1, '#eef3f7', 6, 1); }
    if (pal.snow && pile.deep > 0) { px(tc, X, Y + 2, SNOW_COL, 16, 1); if (pile.deep >= 0.5) px(tc, X + 1, Y + 3, SNOW_SHADE, 14, 1); }
    if (pile.ice) for (const k of [3, 6, 9, 12]) px(tc, X + k, Y + 4, ICICLE);
    return;
  }
  for (const [cx, cy] of [[0, 1], [15, 1], [0, 6], [15, 6]]) px(tc, X + cx, Y + cy, POST, 1, 2); // the plot staked out at the corners
  if (!St.hp) return;
  const posts = Math.min(6, Math.ceil(f * 12)); // the oak posts stand up one by one along the front
  for (let k = 0; k < posts; k++) px(tc, X + 1 + k * 3 - (k === 5 ? 1 : 0), Y + 3, '#6e4a2a', 1, 4);
  if (f > 0.5) { px(tc, X + 2, Y + 1, '#8a5a32', 12, 1); px(tc, X + 1, Y + 2, '#9a6a3c', 1, 1); px(tc, X + 14, Y + 2, '#9a6a3c', 1, 1); } // ridge beam and rafters
  if (f > 0.7) sprite(tc, HALL.slice(0, Math.ceil((f - 0.7) * 13)), X, Y, HALL_COL); // thatch working down from the ridge
}
// on the longest night the whole island is inside: firelight in the shutters and the door, smoke from the ridge
function drawHall(now) {
  const St = w.street;
  if (!St) return null;
  const X = St.hx * TILE, Y = St.hy * TILE, lc = S.clock(Math.max(0, w.t - 1));
  const full = S.hallBuilt(w) && (S.taleNow(w, lc) || S.wakeNow(w, lc)); // the longest night, or a wake
  const bench = !full && S.hallBuilt(w) && S.benchTonight(w, lc) && (lc.hour >= 20 || lc.hour < 7); // a bitter night: the frail asleep by the banked fire
  if (bench) { // a low red glow in the shutters, a thin steady smoke
    const f = Math.floor(now / 900) % 2, glow = ['#c8642a', '#b0522a'];
    for (const wx of [4, 5, 10, 11]) px(sc, X + wx, Y + 5, glow[(f + (wx >> 2)) % 2]);
    px(sc, X + 7, Y + 7, 'rgba(220,120,60,0.18)', 2, 1);
    for (let i = 0; i < 3; i++) {
      const life = 3600, t = ((now + i * 1200) % life) / life;
      px(sc, X + 7 + Math.round(Math.sin(now / 900 + i) * t * 1.5), Y - Math.round(t * 7), `rgba(180,180,180,${(0.4 * (1 - t)).toFixed(2)})`);
    }
  }
  if (full) {
    const f = Math.floor(now / 170) % 3, glow = ['#ffcf6a', '#f5a640', '#ffe08a'];
    for (const wx of [4, 5, 10, 11]) px(sc, X + wx, Y + 5, glow[(f + wx) % 3]);
    px(sc, X + 7, Y + 5, glow[f], 2, 2); px(sc, X + 7, Y + 7, 'rgba(255,190,90,0.35)', 2, 1); // light out of the door onto the street
    for (let i = 0; i < 4; i++) { // smoke from the long fire, out through the hole in the ridge
      const life = 2600, t = ((now + i * 650) % life) / life;
      px(sc, X + 7 + Math.round(Math.sin(now / 700 + i) * t * 2), Y - Math.round(t * 9), `rgba(190,190,190,${(0.5 * (1 - t)).toFixed(2)})`);
    }
  }
  return { hall: true, full, bench, x: St.hx + 1, y: St.hy + 0.5 };
}
function drawPath(x, y, X, Y, v, pal) {
  const dirt = pal.snow ? '#a1998c' : '#6f5a3e', edge = pal.snow ? '#b3ada3' : '#7f6a4a', stone = pal.snow ? '#8d8579' : '#8f8170';
  if (v < S.PATH_AT) { // scuffed: a few patches of earth, more the more it is walked
    const k = Math.min(7, 1 + ((v - S.WEAR_SEEN) / 3) | 0);
    for (let j = 0; j < k; j++) { const hh = S.hash(x * 7 + j, y, 41); px(tc, X + 1 + ((hh * 6) | 0), Y + 1 + ((hh * 360) | 0) % 6, j & 1 ? edge : dirt, 2, 1); }
    return;
  }
  px(tc, X + 2, Y + 2, dirt, 4, 4);
  const n = isWay(x, y - 1), s = isWay(x, y + 1), e = isWay(x + 1, y), we = isWay(x - 1, y);
  if (n) px(tc, X + 2, Y, dirt, 4, 2);
  if (s) px(tc, X + 2, Y + 6, dirt, 4, 2);
  if (we) px(tc, X, Y + 2, dirt, 2, 4);
  if (e) px(tc, X + 6, Y + 2, dirt, 2, 4);
  // diagonal tracks, where the walk cuts a corner
  for (const [ax, ay] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    if (!isWay(x + ax, y + ay) || isWay(x + ax, y) || isWay(x, y + ay)) continue;
    px(tc, X + (ax > 0 ? 6 : 0), Y + (ay > 0 ? 6 : 0), dirt, 2, 2);
  }
  // ragged verges and a pebble or two, so it reads as worn ground rather than paving
  const h = S.hash(x, y, 43);
  px(tc, X + 2 + ((h * 4) | 0), Y + 2 + ((h * 40) | 0) % 4, stone);
  if (!n) px(tc, X + 2 + ((h * 90) | 0) % 4, Y + 1, edge, 2, 1);
  if (!s) px(tc, X + 2 + ((h * 70) | 0) % 4, Y + 6, edge, 2, 1);
  if (!we) px(tc, X + 1, Y + 2 + ((h * 50) | 0) % 4, edge, 1, 2);
  if (!e) px(tc, X + 6, Y + 2 + ((h * 30) | 0) % 4, edge, 1, 2);
}
// a storm tide: grey sea water over the low ground for a day, then a line of weed and sticks where it stopped
let tideOf = '', tideLv = null;
function drawTide() {
  const T = w.surge;
  if (!T || !T.last) return;
  const age = w.t - T.last, wet = S.surgeWet(w);
  if (age >= 24 * 20) return;
  const R = S.seaReach(w);
  if (tideOf !== T.last + ':' + T.lv + ':' + T.wd) { // the sea stands higher on the shore the gale blew onto
    tideOf = T.last + ':' + T.lv + ':' + T.wd; tideLv = new Int16Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tideLv[y * N + x] = S.tideLevel(T.lv, T.wd, w.fire.x, w.fire.y, x, y);
  }
  const above = (x, y) => x >= 0 && y >= 0 && x < N && y < N && R[y * N + x] > tideLv[y * N + x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (w.tiles[i] === S.T.WATER || R[i] > tideLv[i]) continue;
    const X = x * TILE, Y = y * TILE, h = S.hash(x, y, 71);
    const edge = above(x + 1, y) || above(x - 1, y) || above(x, y + 1) || above(x, y - 1);
    if (wet) {
      px(tc, X, Y, '#16304a', 8, 8);
      px(tc, X + ((h * 6) | 0), Y + ((h * 64) | 0) % 8, '#2c5172', 3, 1);
      if (edge) px(tc, X + ((h * 40) | 0) % 6, Y + ((h * 90) | 0) % 7, '#c8d8e0', 2, 1); // foam where the water stops
    } else if (edge) { // the wrack line: weed and driftwood, thinning as it is picked over and dries
      for (let k = 0; k < (age < 24 * 8 ? 4 : 2); k++) { const hh = S.hash(x * 4 + k, y * 4 + k, 73); px(tc, X + ((hh * 7) | 0), Y + ((hh * 56) | 0) % 8, k & 1 ? '#7a5a36' : '#2f3a22', k & 1 ? 3 : 2, 1); }
    }
  }
}
// shore ice: grey-white along the rocks, out one to three tiles; cracked, and dark in patches once the cold breaks
let iceRing = null, iceRingOf = null; // water tiles by steps out from the land (1..ICE_WIDE), worked out once a map
function iceRings() {
  if (iceRingOf === w.tiles) return iceRing;
  const R = new Uint8Array(N * N), W = S.T.WATER;
  for (let ring = 1; ring <= S.ICE_WIDE; ring++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (w.tiles[i] !== W || R[i]) continue;
    const near = (xx, yy) => xx >= 0 && yy >= 0 && xx < N && yy < N && (ring === 1 ? w.tiles[yy * N + xx] !== W : R[yy * N + xx] === ring - 1);
    if (near(x + 1, y) || near(x - 1, y) || near(x, y + 1) || near(x, y - 1)) R[i] = ring;
  }
  iceRing = R; iceRingOf = w.tiles;
  return R;
}
function drawIce() {
  const I = w.ice;
  if (!I || !I.on) return;
  const R = iceRings(), thin = wxNow() === 'clear' || wxNow() === 'fog';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = R[y * N + x];
    if (!r || r > I.wd) continue;
    const X = x * TILE, Y = y * TILE, h = S.hash(x, y, 141);
    px(tc, X, Y, r === 1 ? 'rgba(178,198,212,0.85)' : r === 2 ? 'rgba(150,172,190,0.6)' : 'rgba(120,144,166,0.4)', 8, 8);
    if (h < 0.6) px(tc, X + ((h * 90) | 0) % 6, Y + ((h * 300) | 0) % 7, 'rgba(235,244,250,0.7)', 2, 1); // a glint
    if (h > 0.55) { const a = (h * 50) | 0; px(tc, X + (a % 5), Y + 1 + (a % 4), 'rgba(60,80,100,0.6)', 3, 1); px(tc, X + (a % 5) + 3, Y + 2 + (a % 4), 'rgba(60,80,100,0.6)', 1, 2); } // a crack
    if (thin && r === I.wd && h > 0.35) px(tc, X + 1 + ((h * 70) | 0) % 4, Y + 1 + ((h * 130) | 0) % 4, 'rgba(20,40,60,0.75)', 3, 3); // dark, rotten patches at the outer edge
  }
}
// a bare tile beside snowy ground: the drift's edge creeps a pixel or three in, ragged, so patches read as one
function snowFringe(x, y, X, Y, cover) {
  const col = PAL[3].grass[0], hi = PAL[3].grass[1];
  const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let s = 0; s < 4; s++) {
    const [a, b] = sides[s], xx = x + a, yy = y + b;
    if (xx < 0 || yy < 0 || xx >= N || yy >= N || w.tiles[yy * N + xx] === S.T.WATER || !snowAt(cover, xx, yy)) continue;
    for (let k = 0; k < 8; k++) {
      const d = (S.hash(x * 8 + k, y * 4 + s, 133) * 3.2) | 0; // how far in at this pixel
      for (let j = 0; j < d; j++) {
        const px0 = s === 1 ? X + 7 - j : s === 3 ? X + j : X + k, py0 = s === 0 ? Y + j : s === 2 ? Y + 7 - j : Y + k;
        px(tc, px0, py0, j === d - 1 ? hi : col);
      }
    }
  }
}
function mownGround() { // stubble: cut in the last month, or cut a second time; older first-cut ground has grown back green
  if (!w.hay || !w.hay.m.length) return null;
  const mown = new Set(w.hay.m2 || []), mt = w.hay.mt || [];
  for (let k = 0; k < w.hay.m.length; k++) if (mt[k] == null || w.t - mt[k] < S.AFTER_TICKS) mown.add(w.hay.m[k]);
  return mown;
}
function drawTerrain() {
  const c = clockNow(), cover = snowCover();
  const pal = scenePal(c.season, cover), lived = new Set(w.people.map((p) => p.home));
  pile = snowPile();
  tc.clearRect(0, 0, PX, PX);
  surf = [];
  ashAt = new Map();
  if (w.blaze) for (const a of w.blaze.ash) ashAt.set(a[0], a);
  if (S.blazeOn(w)) for (const [i] of w.blaze.cur.b) ashAt.set(i, 'lit');
  scrubAt = new Map();
  for (const e of S.scrubOf(w)) scrubAt.set(e[0], e[1]);
  const mown = mownGround();
  const swaths = new Map();
  if (w.hay && w.hay.w) for (const s of w.hay.w) swaths.set(s.i, s);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, t = w.tiles[i], X = x * TILE, Y = y * TILE;
    const h = S.hash(x, y, 3);
    if (t === S.T.WATER) {
      const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => x + a >= 0 && x + a < N && y + b >= 0 && y + b < N && w.tiles[(y + b) * N + x + a] !== S.T.WATER);
      if (land.length) {
        px(tc, X, Y, '#0b1a2b', 8, 8); if (h < 0.5) px(tc, X + ((h * 80) | 0) % 7, Y + ((h * 300) | 0) % 7, '#1d3550', 2, 1);
        for (const [a, b] of land) surf.push({ X, Y, a, b, h: S.hash(x * 2 + a, y * 2 + b, 51) });
      }
      continue;
    }
    const tp = tilePal(c.season, cover, x, y); // this tile under snow, or bare
    if (t === S.T.SAND) {
      px(tc, X, Y, tp.sand[0], 8, 8);
      for (let k = 0; k < 4; k++) { const hh = S.hash(x * 4 + k, y, 11); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, tp.sand[1]); }
      continue;
    }
    // grass base for everything else
    px(tc, X, Y, tp.grass[0], 8, 8);
    for (let k = 0; k < 5; k++) { const hh = S.hash(x * 5 + k, y, 17); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, k < 3 ? tp.grass[1] : tp.grass[2]); }
    if (!tp.snow && cover > 0) snowFringe(x, y, X, Y, cover);
    const ash = ashAt.get(i);
    if (ash) drawAsh(X, Y, x, y, ash, tp);
    const scr = t === S.T.GRASS && scrubAt.get(i);
    if (scr) drawScrub(X, Y, x, y, scr, tp, c.season);
    if (t === S.T.FOREST && S.isStool(w, i)) drawStool(X, Y, w.wood[i] / 12, tp, h);
    else if (t === S.T.FOREST) drawTree(tc, X, Y, w.wood[i] / 12, tp, h);
    else if (t === S.T.GRASS && w.wear && w.wear[i] >= S.WEAR_SEEN) drawPath(x, y, X, Y, w.wear[i], tp);
    else if (t === S.T.GRASS && mown && mown.has(i) && !tp.snow) { // mown for hay: short pale stubble in the sickle's rows
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) if (S.hash(x * 3 + k, y * 4 + r, 89) < 0.7) px(tc, X + k * 3 + (r & 1), Y + r * 2 + 1, '#a9b86a', 2, 1);
      const sw = swaths.get(i);
      if (sw) { // the cut grass lying in two long rows: green when fresh, straw-coloured once it has had sun, dark where rain got it
        const col = sw.s && sw.d === 0 ? '#5e6a3a' : sw.d >= 1 ? '#cdbb72' : '#7fa54a', hi = sw.d >= 1 ? '#e2d494' : '#97bd5c';
        for (let r = 0; r < 2; r++) { px(tc, X + 1, Y + 2 + r * 4, col, 6, 1); px(tc, X + 1 + ((S.hash(x, y + r, 90) * 5) | 0), Y + 2 + r * 4, hi, 2, 1); }
        if (sw.t) for (let r = 0; r < 2; r++) px(tc, X + 1, Y + 1 + r * 4, '#e8dca0', 6, 1); // turned today: the rows tossed up loose and fluffy, the sunny side out
      }
    }
    else if (t === S.T.ROAD) drawRoad(x, y, X, Y, tp);
  }
  // fields
  const ears = new Map(w.glean ? w.glean.l.map((e) => [e[0], e[3]]) : []); // grain lying in the stubble
  for (const f of w.fields) {
    const X = f.x * TILE, Y = f.y * TILE, fp = tilePal(c.season, cover, f.x, f.y);
    px(tc, X, Y, fp.snow ? snowMix('#8a7f74', fp.grass[2], pile.deep) : '#5a3d24', 8, 8); // deep snow buries the furrows
    for (let r = 0; r < 4; r++) px(tc, X, Y + r * 2 + 1, fp.snow ? snowMix('#b9b2a8', fp.grass[1], pile.deep) : '#6e4b2c', 8, 1);
    // tired soil: the grain stands thin, gaps in the rows and shorter, paler ears (more gaps the more worn)
    const sl = S.soilOf(f), gap = sl < S.SOIL_TIRED ? (S.SOIL_TIRED + 5 - sl) / 40 : 0;
    const thin = (r, k) => gap > 0 && S.hash(f.x * 4 + k, f.y * 4 + r, 59) < gap;
    if (f.flat && (f.stage === 'planted' || f.stage === 'ripe')) { // laid by the storm: stalks lying slant across the rows, darker the longer they lie wet
      const rip = f.stage === 'ripe', spoilt = (f.lost || 0) >= 0.55;
      const stalk = rip ? (spoilt ? '#8a7a3e' : '#c9a845') : spoilt ? '#6f8a3a' : '#7fae3c', ear = rip ? (spoilt ? '#4a4a2a' : '#e6c14a') : '#9bbf3c';
      for (let r = 0; r < 4; r++) {
        const o = (S.hash(f.x * 4, f.y * 4 + r, 61) * 2) | 0;
        px(tc, X + o, Y + r * 2 + 1, stalk, 5, 1); px(tc, X + o + 5, Y + r * 2, ear, 2, 1);
      }
    } else if (f.stage === 'planted') {
      const g = Math.max(1, Math.round(f.growth * 3));
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) if (!thin(r, k)) px(tc, X + k * 2, Y + r * 2 + 2 - g, f.growth > 0.7 ? '#9bbf3c' : '#5fae47', 1, g);
    } else if (f.stage === 'ripe') {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        if (thin(r, k)) { px(tc, X + k * 2, Y + r * 2 + 1, '#c9a845'); continue; } // a short, light ear
        px(tc, X + k * 2, Y + r * 2, '#e6c14a', 1, 2); px(tc, X + k * 2, Y + r * 2, '#f7dc78');
      }
      const sp = S.ergotShare(f); // ergot after a wet summer: black spurs poking out of the ears, more the worse it is
      for (let k = 0; sp > 0 && k < 2 + Math.round(sp * 20); k++) { const hh = S.hash(f.x * 13 + k, f.y * 13 + k, 71); px(tc, X + ((hh * 4) | 0) * 2 + 1, Y + ((((hh * 64) | 0) % 4) * 2), '#1c1418', 1, 2); }
    } else if (f.stage === 'harvested') {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) if (!fp.snow || S.hash(f.x * 4 + k, f.y * 4 + r, 137) >= pile.deep * 0.8) px(tc, X + k * 2, Y + r * 2 + 1, '#b59b5c');
      const lie = fp.snow ? 0 : Math.min(7, Math.ceil((ears.get(f.id) || 0) / 2)); // dropped ears, bright in the rows until they are gleaned
      for (let k = 0; k < lie; k++) { const hh = S.hash(f.x * 9 + k, f.y * 7 + k, 101); px(tc, X + ((hh * 7) | 0), Y + ((hh * 61) | 0) % 4 * 2, '#f2cd4c', 2, 1); }
    } else if (f.flat) { // storm-flattened grain lying in the mud
      for (let r = 0; r < 4; r++) px(tc, X + (r & 1), Y + r * 2 + 1, '#8f7a3e', 6, 1);
    }
    if (f.rs != null && f.stage === 'fallow' && !fp.snow) { // resting this year: low clover and grass over the old furrows, white heads in summer
      const lg = f.lg || 0, cropped = lg >= 40; // grazed: the clover bitten short, the heads eaten, dark droppings in it
      const thick = (c.season === 0 ? 0.45 : 0.8) * (cropped ? 0.7 : 1);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        const hh = S.hash(f.x * 4 + k, f.y * 4 + r, 93);
        if (hh >= thick) continue;
        const cx = X + k * 2 + (hh < 0.2 ? 1 : 0), cy = Y + r * 2 + 1;
        px(tc, cx, cy, c.season === 2 ? '#4f7a35' : '#5f9a45', 2, 1);
        if (c.season === 1 && hh < (cropped ? 0.08 : 0.25)) px(tc, cx + (r & 1), cy - 1, hh < 0.08 ? '#d9a0b8' : '#e8ece0');
      }
      const dots = Math.min(5, Math.floor(lg / 150));
      for (let k = 0; k < dots; k++) { const hh = S.hash(f.x * 5 + k, f.y * 5 + k, 97); px(tc, X + 1 + ((hh * 6) | 0), Y + 1 + ((hh * 61) | 0) % 6, '#3a2a1c'); }
    }
    if (f.mk && (f.stage === 'fallow' || f.stage === 'harvested') && !fp.snow) { // mucked: a few dark flecks of muck in the furrows (olive rags of weed from the strand)
      for (let k = 0; k < (f.wk ? 5 : 4); k++) { const hh = S.hash(f.x * 7 + k, f.y * 3 + k, 83); px(tc, X + ((hh * 8) | 0), Y + ((((hh * 64) | 0) % 4) * 2) + 1, f.wk ? (k & 1 ? WEED : WEED_LT) : k & 1 ? '#2e2014' : '#3d2a19', f.wk && k < 2 ? 2 : 1, 1); }
    } else if (f.mk && f.stage === 'planted' && f.growth > 0.15) { // and the shoots on it come up a darker, richer green
      const g = Math.max(1, Math.round(f.growth * 3));
      for (let r = 0; r < 4; r++) px(tc, X + 1 + (r & 1) * 4, Y + r * 2 + 2 - g, f.growth > 0.7 ? '#86ad2e' : '#3f9a3a', 1, g);
    }
    if (sl > 100 && !fp.snow) { // broken on burnt ground: grey-black ash flecks in the furrows, more the richer it still is
      const n = 2 + Math.round((sl - 100) / 10);
      for (let k = 0; k < n; k++) { const hh = S.hash(f.x * 5 + k, f.y * 11 + k, 87); px(tc, X + ((hh * 8) | 0), Y + ((((hh * 64) | 0) % 4) * 2) + 1, k & 1 ? '#5c5650' : '#1f1a16', f.stage === 'fallow' ? 2 : 1, 1); }    }
    if (f.burnt && f.stage === 'fallow') { // the grain went up in the fire: black stubble
      px(tc, X, Y, '#1c1714', 8, 8);
      for (let r = 0; r < 4; r++) px(tc, X + (r & 1), Y + r * 2 + 1, '#3a2e26', 7, 1);
    }
    if (f.fr != null && f.stage === 'fallow') { // killed by a late frost: rows of black, bent-over shoots, rimed while the cold holds
      const rime = w.wx && w.wx.k === 'cold';
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        const hh = S.hash(f.x * 4 + k, f.y * 4 + r, 41);
        px(tc, X + k * 2, Y + r * 2 + 1, '#2a2620'); px(tc, X + k * 2 + 1, Y + r * 2 + (hh < 0.5 ? 1 : 2), '#3b3428');
        if (rime && hh > 0.55) px(tc, X + k * 2 + (hh > 0.8 ? 1 : 0), Y + r * 2, '#dde6ea');
      }
    }
    if (f.sa != null) { // drowned by a storm tide: standing sea water for a day, then grey earth crusted white with salt and strewn with weed
      const wet = w.t - f.sw < 30;
      px(tc, X, Y, wet ? '#2c4d68' : pal.snow ? '#9a958c' : '#6d6558', 8, 8);
      for (let k = 0; k < 9; k++) {
        const hh = S.hash(f.x * 9 + k, f.y * 9 + k, 67), xx = X + ((hh * 8) | 0), yy = Y + ((hh * 64) | 0) % 8;
        if (wet) px(tc, xx, yy, k < 5 ? '#4a7090' : '#c8d8e0', k < 5 ? 2 : 1, 1);
        else px(tc, xx, yy, k < 6 ? '#e4e2da' : '#3b4a2a', k < 6 ? 1 : 2, 1);
      }
    }
    if (f.wl != null && f.sa == null) { // rain standing on low, flat ground: a sheet of brown water in the furrows, the sky in it,
      // the grain poking through in rows (yellow at the tips once it has stood too long)
      const deep = f.wl >= S.WET_DROWN, sown = f.stage === 'planted' || f.stage === 'ripe';
      for (let r = 0; r < 4; r++) px(tc, X, Y + r * 2 + 1, deep ? '#38454b' : '#3f4f56', 8, 1);
      if (!sown) px(tc, X, Y, deep ? '#38454b' : '#3f4f56', 8, 8);
      for (let k = 0; k < 4; k++) {
        const hh = S.hash(f.x * 5 + k, f.y * 5 + k, 101);
        px(tc, X + ((hh * 7) | 0), Y + ((((hh * 64) | 0) % 4) * 2) + 1, k < 2 ? '#7d96a3' : '#a9bcc6', k < 2 ? 2 : 1, 1);
      }
      if (sown && deep) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) if (S.hash(f.x * 4 + k, f.y * 4 + r, 103) < 0.4) px(tc, X + k * 2, Y + r * 2, '#b8b04a');
    }
    if (f.dt != null && f.sa == null) drawDitch(f, X, Y, fp.snow);
    if (f.rg != null && f.ru != null && (f.stage === 'planted' || f.stage === 'ripe')) { // rogued: gaps in the rows where the spotted plants came out, a heap of them smouldering at the edge
      for (let k = 0; k < 5; k++) { const hh = S.hash(f.x * 8 + k, f.y * 8 + k, 61); px(tc, X + ((hh * 4) | 0) * 2, Y + ((((hh * 64) | 0) % 4) * 2), '#5a3d24', 1, 2); }
      const fresh = w.t - f.rg < 24;
      px(tc, X + 5, Y + 6, fresh ? '#a07034' : '#6a5a48', 3, 2); px(tc, X + 6, Y + 5, fresh ? '#c08a3e' : '#7d6b56', 2, 1);
      if (fresh) { px(tc, X + 6, Y + 3, 'rgba(200,200,200,0.55)'); px(tc, X + 7, Y + 1, 'rgba(200,200,200,0.35)'); }
    } else if (f.ru != null && (f.stage === 'planted' || f.stage === 'ripe')) { // grain rust: orange flecks on the leaves, thicker the more it has taken
      const n = 3 + Math.round((f.rl || 0) * 20);
      for (let k = 0; k < n; k++) { const hh = S.hash(f.x * 16 + k, f.y * 16 + k, 57); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, k & 1 ? '#c8641e' : '#e08a2c'); }
    }
    if (f.root) { // boars have been at it: torn-up clods and bare black earth
      for (let k = 0; k < 6; k++) { const hh = S.hash(f.x * 6 + k, f.y, 23); px(tc, X + ((hh * 7) | 0), Y + ((hh * 56) | 0) % 7, k < 3 ? '#2a1a10' : '#7a5636', 2, 1); }
    }
  }
  drawBalks(c.season, cover);
  drawTide();
  drawIce();
  drawYard(pal);
  drawPen(pal);
  drawKiln(pal);
  drawWoodyard(pal);
  drawHives(pal);
  drawPit(pal);
  drawSpring(pal);
  drawPond(pal);
  drawTracks(c, cover);
  drawSnowmen();
  drawWrack();
  drawWhales();
  drawWrecks();
  // wattle fences: woven hazel on the outer edges of each fenced block, with a stake at every corner
  const fenced = new Set();
  for (const f of w.fields) if (f.fence) fenced.add(f.y * S.MAP + f.x);
  for (const f of w.fields) {
    if (!f.fence) continue;
    const X = f.x * TILE, Y = f.y * TILE, rod = pal.snow ? '#a89a86' : '#9a7a4e', stake = '#5e4026';
    const open = (ax, ay) => !fenced.has((f.y + ay) * S.MAP + f.x + ax);
    if (open(0, -1)) { px(tc, X, Y, rod, 8, 1); px(tc, X + 3, Y, stake); }
    if (open(0, 1)) { px(tc, X, Y + 7, rod, 8, 1); px(tc, X + 4, Y + 7, stake); }
    if (open(-1, 0)) { px(tc, X, Y, rod, 1, 8); px(tc, X, Y + 4, stake); }
    if (open(1, 0)) { px(tc, X + 7, Y, rod, 1, 8); px(tc, X + 7, Y + 3, stake); }
    for (const [cx, cy] of [[0, 0], [7, 0], [0, 7], [7, 7]]) px(tc, X + cx, Y + cy, stake);
  }
  drawHedges(pal, c.season);
  drawScarecrows(pal);
  drawStones(pal);
  // fire ring, stores
  const fx = w.fire.x * TILE, fy = w.fire.y * TILE;
  px(tc, fx - 8, fy, '#7d6a4e', 24, 8);
  for (let k = 0; k < 6; k++) px(tc, fx + [1, 6, 1, 6, 3, 4][k], fy + [2, 2, 5, 5, 1, 6][k], '#9b9b9b', 1, 1);
  const sacks = Math.min(4, Math.ceil(w.food / 400));
  for (let k = 0; k < sacks; k++) { px(tc, fx + 9 + (k % 2) * 3, fy + 2 + ((k / 2) | 0) * 3, '#d9c08a', 3, 3); px(tc, fx + 10 + (k % 2) * 3, fy + 2 + ((k / 2) | 0) * 3, '#b49a64'); }
  const logs = Math.min(4, Math.ceil((w.wy ? w.wy.fw : w.timber) / 60)); // an armful of firewood by the hearth
  for (let k = 0; k < logs; k++) { px(tc, fx - 7, fy + 6 - k * 2, '#8a5a32', 6, 2); px(tc, fx - 7, fy + 6 - k * 2, '#c09060', 1, 2); }
  // drying rack above the hearth: one stretched hide per pelt in store, up to three
  if (w.techs.includes('hunting')) {
    const rx = fx - 6, ry = fy - 7;
    px(tc, rx, ry, '#6e4a2a', 1, 6); px(tc, rx + 10, ry, '#6e4a2a', 1, 6); px(tc, rx, ry, '#8a5a32', 11, 1);
    const hides = Math.min(3, w.hides || 0);
    for (let k = 0; k < hides; k++) { px(tc, rx + 1 + k * 3, ry + 1, k === 1 ? '#8a6c4c' : '#a4825a', 3, 4); px(tc, rx + 2 + k * 3, ry + 2, '#6e5238', 1, 2); }
  }
  // the harvest home: a little straw figure made from the last sheaf, hung on a stake by the hearth until the next one
  if (w.ale && w.ale.hh) {
    const dx = fx + 14, dy = fy - 6, straw = pal.snow ? '#c9b98a' : '#e0c070';
    px(tc, dx + 1, dy - 1, '#6e4a2a', 1, 8); px(tc, dx, dy - 1, '#6e4a2a', 3, 1); // stake and crosspiece
    px(tc, dx + 1, dy, straw); px(tc, dx, dy + 1, straw, 3, 1); px(tc, dx + 1, dy + 2, straw, 1, 2); px(tc, dx, dy + 4, straw, 3, 1); // head, arms, body, skirt
    px(tc, dx + 1, dy + 1, '#b8483a'); // a red thread round the waist
  }
  // the healer's house: bundles of herbs hang drying under the eaves, one for every ten in store
  const healer = w.heal && w.heal.id != null ? w.people.find((p) => p.id === w.heal.id) : null;
  const herbHome = healer && healer.home != null ? healer.home : null;
  let jarsLeft = w.pot ? w.pot.j : 0; // one jar drawn for every ten in the stores
  const feudAt = S.quarrelHouses(w); // two houses at odds: a thorn branch across each doorstep
  // grain the stores cannot hold: heaped on the grass beside a granary under sacking, grey with mould
  grainHeap = null;
  const openHeap = w.food - S.storeCap(w);
  if (openHeap >= 500) for (const b of w.buildings) {
    if (b.kind !== 'granary' || b.progress < 1) continue;
    const at = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([a, c]) => b.x + a >= 0 && b.x + a < N && b.y + c >= 0 && b.y + c < N && w.tiles[(b.y + c) * N + b.x + a] === S.T.GRASS);
    if (!at) continue;
    const tx = b.x + at[0], ty = b.y + at[1], X = tx * TILE, Y = ty * TILE;
    const k = Math.min(3, Math.ceil(openHeap / 4000)); // one mound for every 4,000 lying out
    grainHeap = { tx, ty };
    for (let m = 0; m < k; m++) {
      const mx = X + [2, 0, 4][m], my = Y + [3, 5, 5][m];
      px(tc, mx, my + 1, '#9c8344', 4, 2); px(tc, mx + 1, my, '#c4a85e', 2, 1); // the grain
      px(tc, mx, my + 1, '#7a6a4c', 2, 1); // a corner of sacking pulled over it
      const hh = S.hash(tx * 3 + m, ty, 59);
      px(tc, mx + 1 + ((hh * 3) | 0) % 2, my + 1, pal.snow ? '#e6ece9' : '#6f776a'); px(tc, mx + 3, my + 2, '#5c6356'); // mould
    }
    break;
  }
  const spurAt = S.spurHeap(w); // spurred grain waiting to be picked over
  const wealth = w.hh ? S.hhWealth(w) : null; // each house's grain, ground and debts, for how it looks
  const first = S.firstIn(w); // the house that had its harvest in first
  const eaves = S.eavesNow(w), eaveAt = eaves != null ? new Set(w.people.map((p) => p.home)) : null; // jars out for the rain
  // houses
  for (const b of w.buildings) {
    if (b.kind === 'granary') {
      const rows = b.progress >= 1 ? GRANARY : b.progress > 0.5 ? GRANARY.slice(3) : GRANARY.slice(6);
      sprite(tc, rows, b.x * TILE, b.y * TILE + 8 - rows.length, GCOL);
      if (pal.snow && b.progress >= 1) snowCap(b.x * TILE, b.y * TILE);
      if (b.tie && b.progress >= 1) roped(b.x * TILE, b.y * TILE);
      if (b.progress >= 1 && jarsLeft > 0) { // sealed jars stand in the shade under the raised floor
        for (let k = 0; k < 2 && jarsLeft > 0; k++, jarsLeft -= 10) {
          const jx = b.x * TILE + 2 + k * 2, jy = b.y * TILE + 6;
          px(tc, jx, jy, JAR, 2, 2); px(tc, jx, jy, JAR_HI, 1, 1); px(tc, jx, jy - 1, '#7a3e22', 2, 1);
        }
      }
      if (spurAt && spurAt.x === b.x && spurAt.y === b.y) { // spurred grain heaped on a hide below the floor, black specks in it
        const hx = b.x * TILE + 1, hy = (b.y + 1) * TILE, big = spurAt.n > 300 ? 2 : 1;
        px(tc, hx - 1, hy, '#7a5a3a', 8, 2);
        px(tc, hx + 1, hy - big + 1, '#cdb35a', 4, big); px(tc, hx + 2, hy - big, '#d9c06a', 2, 1);
        px(tc, hx + 2, hy, '#2a1630'); px(tc, hx + 4, hy - big + 1, '#2a1630');
      }
      continue;
    }
    if (b.dmg) { // storm took the roof: walls stand, rafters show through
      sprite(tc, HOUSE, b.x * TILE, b.y * TILE, HCOL);
      for (const [hx, hy] of [[3, 1], [4, 1], [2, 2], [4, 2], [5, 2], [3, 3]]) px(tc, b.x * TILE + hx, b.y * TILE + hy, '#2a1c14');
      px(tc, b.x * TILE + 1, b.y * TILE + 3, '#9a6a3c', 6, 1);
      if (b.burnt === 2) { // the hook dragged the burning thatch off: a black mat of it on the ground, the hook leaning on the eaves
        const X = b.x * TILE, Y = b.y * TILE;
        px(tc, X + 1, Y + 8, '#2a2420', 6, 1); px(tc, X + 2, Y + 9, '#3c3228', 4, 1);
        px(tc, X + 3, Y + 8, '#5a5048'); px(tc, X + 5, Y + 9, '#6a5a40');
        for (let k = 0; k < 6; k++) px(tc, X + 8 - k, Y + 7 - k, '#b8a27a'); // the ash pole, leaning up to the ridge
        px(tc, X + 2, Y + 1, '#8a6a4a'); px(tc, X + 2, Y, '#8a6a4a'); // the hawthorn crook at its tip
      }
      if (b.dmg >= 2 && !b.burnt) { // the thatch went with the gale: wisps strewn downwind of the walls, thinning out
        const [vx, vy] = WIND_V[b.dmg - 2], X = b.x * TILE + 3, Y = b.y * TILE + 4;
        const straw = pal.snow ? '#cbbd94' : '#c9a85a';
        for (let k = 0; k < 6; k++) {
          const d = 6 + k * 2 + (k > 3 ? k : 0), j = Math.round((S.hash(b.id, k, 83) - 0.5) * (3 + k));
          px(tc, X + vx * d + (vy ? j : 0), Y + vy * d + (vx ? j : 0), k < 3 ? straw : '#a88c4c', vx ? 2 : 1, vy ? 2 : 1);
        }
      }
      continue;
    }
    if (b.progress >= 1) { sprite(tc, HOUSE, b.x * TILE, b.y * TILE, HCOL); houseDrift(b.x * TILE, b.y * TILE, lived.has(b.id)); if (wealth) houseWealth(b, wealth.get(b.id), pal); houseHens(b, pal); }
    else {
      sprite(tc, FRAME, b.x * TILE, b.y * TILE, HCOL);
      if (b.progress > 0.5) sprite(tc, HOUSE.slice(0, 4), b.x * TILE, b.y * TILE, HCOL);
    }
    if (pal.snow && b.progress >= 1) {
      snowCap(b.x * TILE, b.y * TILE);
      if (pile.ice && lived.has(b.id)) for (const k of pile.ice > 0.5 ? [2, 3, 5, 6] : [2, 5]) px(tc, b.x * TILE + k, b.y * TILE + 4, ICICLE, 1, k === 3 && pile.ice > 0.7 ? 2 : 1); // the hearth melts the snow on the thatch, and it freezes again at the eaves
    }
    if (b.tie && b.progress >= 1) roped(b.x * TILE, b.y * TILE);
    if (feudAt && feudAt.includes(b.id) && b.progress >= 1) thorn(b.x * TILE, b.y * TILE, pal);
    if (b.id === herbHome && b.progress >= 1) {
      const n = Math.min(3, Math.ceil(w.heal.s / 10));
      for (let k = 0; k < n; k++) {
        const hx = b.x * TILE + [1, 6, 3][k], hy = b.y * TILE + 4;
        px(tc, hx, hy, '#6e5238', 1, 1); px(tc, hx, hy + 1, ['#7aa860', '#a5b86a', '#6e9a58'][k], 1, 2);
      }
    }
    if (first && first.h === b.id && b.progress >= 1) firstSheaf(b.x * TILE, b.y * TILE);
    if (b.sw != null) swornMark(b, b.x * TILE, b.y * TILE);
    if (b.progress >= 1 && !b.dmg && w.dye) { const dc = dyeCol(b.id); if (dc) px(tc, b.x * TILE + 1, b.y * TILE + 4, dc, 1, 2); } // a strip of the house's dyed cloth on the wall
    if (eaveAt && eaveAt.has(b.id) && b.progress >= 1) eaveJar(b.x * TILE, b.y * TILE, eaves);
    if (b.progress >= 1 && b.tr) tradeSign(b, b.x * TILE, b.y * TILE, pal);
    if (b.progress >= 1 && b.gd && b.gd.j && b.id !== herbHome) { px(tc, b.x * TILE + 6, b.y * TILE + 6, JAR, 1, 2); px(tc, b.x * TILE + 6, b.y * TILE + 6, JAR_HI); } // the house's own crock by the door
  }
  drawHallBase(pal);
  drawLoom(pal);
  drawVat(pal);
  drawShed(pal);
}
// a house one islander has sworn to raise alone: four pegs with a green rag on each while it goes up, a bough over the
// door once it stands and waits for two
function swornMark(b, X, Y) {
  if (b.progress < 1) { for (const [x, y] of [[0, 0], [7, 0], [0, 7], [7, 7]]) { px(tc, X + x, Y + y, '#6fd08c'); if (!y) px(tc, X + x, Y + 1, '#9a6a3c'); } return; }
  px(tc, X + 2, Y + 3, '#4f9a5a', 5, 1); px(tc, X + 3, Y + 4, '#6fd08c', 3, 1); px(tc, X + 1, Y + 4, '#4f9a5a'); px(tc, X + 7, Y + 4, '#4f9a5a'); px(tc, X + 4, Y + 3, '#a6ecb4');
}
// its words, for both looks: whose vow it is, or who raised it alone once
function swornTip(b) {
  const o = S.swornHouse(w, b);
  if (o && !o.ready) return `<br><span class="fest">${esc(o.nm)} swore to raise a roof before taking a match, and is building this one alone</span> <span class="m">· ${o.up}% up</span>`;
  if (o) return `<br><span class="fest">${esc(o.nm)} raised it alone, and it stands ready for a match</span> <span class="m">· since year ${b.rz ? b.rz[1] : ''}</span>`;
  return b.rz ? `<br><span class="m">raised by ${esc(b.rz[0])}, alone, in year ${b.rz[1]}</span>` : '';
}
// in a dry spell: a jar on the ground under the drip of the eaves, dark when empty, water at the brim after rain
function eaveJar(X, Y, n) {
  px(tc, X, Y + 5, JAR, 2, 3); px(tc, X, Y + 6, JAR_HI); px(tc, X, Y + 5, n ? '#8fc4ec' : '#3a1e12', 2, 1);
}
const eavesTip = (n) => n == null ? '' : n ? '<br><span class="fest">a jar of rainwater stands under the eaves</span>' : '<br><span class="m">an empty jar stands under the eaves, waiting for rain</span>';
// the first sheaf of the harvest, hung ears down over the door with a red thread round it
function firstSheaf(X, Y) {
  px(tc, X + 3, Y + 1, '#d9a93c', 3, 1); px(tc, X + 4, Y + 2, '#e8493a');
  px(tc, X + 3, Y + 3, '#f2cc5a', 3, 1); px(tc, X + 3, Y + 4, '#ffe48a'); px(tc, X + 4, Y + 4, '#d9a93c'); px(tc, X + 5, Y + 4, '#ffe48a');
}
// how a house is doing, at a glance: a rich one (t 2) has a fresh straw ridge on its roof, sacks stacked by the door
// (one more for every 500 days of grain a mouth); a poor one (t 0) has a sagging,
// patched roof gone grey in places. Most houses (t 1) look as they always did.
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const RIDGE = '#e0b070', RIDGE_LO = '#c45a4c', HEN = '#ece6d8', HEN_BROWN = '#a8784a', PATCH = ['#5a2a20', '#6e6252', '#4a2418'];
function houseWealth(b, e, pal) {
  if (!e || b.dmg) return;
  const X = b.x * TILE, Y = b.y * TILE;
  if (e.t === 2) {
    px(tc, X + 3, Y, RIDGE, 2, 1); px(tc, X + 3, Y + 1, RIDGE_LO, 2, 1);
    const n = Math.min(3, 1 + Math.floor(e.d / 500));
    const spots = [[0, 6, 1, 2], [1, 7, 2, 1], [7, 6, 1, 2]];
    for (let k = 0; k < n; k++) { const [sx, sy, sw, sh] = spots[k]; px(tc, X + sx, Y + sy, '#d9c08a', sw, sh); px(tc, X + sx, Y + sy, '#b49a64'); }
  } else if (e.t === 0) {
    const sp = [[3, 2], [5, 3], [2, 3], [4, 1]];
    for (let k = 0; k < 3; k++) { const [hx, hy] = sp[(k + b.id) % sp.length]; px(tc, X + hx, Y + hy, PATCH[k]); }
    px(tc, X, Y + 3, PATCH[0]); // the eave sags at one end
  }
}
// a house's hens by its door, for both looks: out scratching by day, shut out of sight by night and in snow; feathers
// on the ground where the fox has been
const henOut = (snow) => { const h = clockNow().hour; return !snow && h >= 6 && h < 20 && wxNow() !== 'storm'; };
const henSpots = (b) => { const h = clockNow().hour; return Array.from({ length: S.hensAt(w, b.id) }, (_, k) => ({ x: S.hash(b.id, h + k * 7, 61), y: S.hash(b.id, h + k * 11, 67), brown: k % 2 })); };
const hatchOpen = (id, snow) => henOut(snow) || S.coopOpen(w, id);
function coopTip(id, n) {
  const o = S.coopAt(w, id);
  if (!o) return '';
  const q = S.coopKeeper(w, id), h = clockNow().hour, night = h >= 20 || h < 6;
  return S.coopOpen(w, id) && night ? '<br><span class="bad">the hatch of the henhouse was left open tonight</span>'
    : `<br><span class="m">a wattle henhouse, woven by ${esc(o[2])} in year ${S.clock(o[1]).year}${!n ? ', empty' : q ? night ? ` · shut for the night by ${esc(q.name)}` : ` · ${esc(q.name)} shuts it at dusk` : ''}</span>`;
}
function houseHens(b, pal) {
  const X = b.x * TILE, Y = b.y * TILE;
  if (S.coopAt(w, b.id)) { // the henhouse at the right-hand corner: a wattle box with a thatch lid, the hatch dark when it stands open
    px(tc, X + 7, Y + 5, pal.snow ? '#eef3f7' : '#e0b070', 4, 1);
    px(tc, X + 7, Y + 6, '#b0804c', 4, 2); px(tc, X + 7, Y + 7, '#8a6038'); px(tc, X + 10, Y + 6, '#8a6038');
    px(tc, X + 8, Y + 6, hatchOpen(b.id, pal.snow) ? '#1a100a' : '#ecd9a8', 2, 2);
    px(tc, X + 7, Y + 8, '#5a3e26'); px(tc, X + 10, Y + 8, '#5a3e26');
  }
  if (henOut(pal.snow)) for (const o of henSpots(b)) px(tc, X + Math.floor(o.x * 8), Y + 7 + Math.floor(o.y * 2.99), o.brown ? HEN_BROWN : HEN);
  if (S.feathersAt(w, b.id)) for (const [x, y] of [[2, 8], [4, 9], [5, 8], [7, 9], [3, 10]]) px(tc, X + x, Y + y, pal.snow ? '#a8784a' : '#f4efe2');
}
const henTip = (id) => { const n = S.hensAt(w, id), f = S.feathersAt(w, id); return (n ? `<br><span class="m">${n} ${n === 1 ? 'hen' : 'hens'} by the door</span>` : '') + coopTip(id, n) + (f ? '<br><span class="bad">feathers on the ground: the fox was here</span>' : ''); };
// the fox: 6x3 and low, brush out behind with a white tip; curled up in its thicket by day
const FOX = ['....o.', 'wooooc', '.d..d.'], FOX_RUN = ['....o.', 'wooooc', 'd....d'], FOX_BED = ['.ooo.', 'wooco'], FXCOL = { o: '#d9682a', w: '#f4efe2', c: '#f4efe2', d: '#3a1e12' };
const foxPos = (frac) => { const o = w.hens && w.hens.fox; if (!o) return null; const k = Math.min(1, Math.max(0, frac)); return { b: { ...o, k: 'fox', took: o.k }, x: o.px + (o.x - o.px) * k, y: o.py + (o.y - o.py) * k, moving: o.x !== o.px || o.y !== o.py, face: o.x < o.px ? -1 : 1 }; };
function drawFox(frac, now) {
  const o = foxPos(frac);
  if (!o) return null;
  const rows = o.b.st === 'bed' && !o.moving ? FOX_BED : o.moving && Math.floor(now / 130) % 2 ? FOX_RUN : FOX, n = rows[0].length;
  const X = sub(o.x * TILE) - 3, Y = sub(o.y * TILE) - 2;
  for (let r = 0; r < rows.length; r++) for (let k = 0; k < n; k++) { const ch = rows[r][k]; if (ch !== '.') px(sc, o.face > 0 ? X + k : X + n - 1 - k, Y + r, FXCOL[ch]); }
  return { ...o, X, Y };
}
const foxTip = (b) => `<b>Fox</b><br>${{ in: 'trotting in off the sea ice', bed: 'curled up asleep in its thicket', out: `<span class="bad">on its way to ${esc(midTitle(w.buildings.find((o) => o.id === b.h) || { id: -1 }))}</span>`, eat: '<span class="bad">among the hens</span>', back: 'slipping back to the trees', off: 'heading out over the ice' }[b.st]}<br><span class="m">${b.took} ${b.took === 1 ? 'hen' : 'hens'} taken${b.dv ? ` · driven off ${b.dv} ${b.dv === 1 ? 'time' : 'times'}` : ''}</span>`;
// the balks: a strip of unploughed turf wherever the fields of two houses meet. Where one house holds both sides there
// is none, so as the houses swap ground the small patches run together into broad fields
const BALK_COL = ['#7d9a4c', '#86a04e', '#94894a', '#7f7550'];
function drawBalks(season, cover) {
  if (!w.hh) return;
  const at = new Map(w.fields.map((f) => [f.y * N + f.x, f]));
  for (const f of w.fields) {
    if (f.ho == null || f.sa != null) continue;
    const X = f.x * TILE, Y = f.y * TILE, up = f.y > 0 && at.get((f.y - 1) * N + f.x), left = f.x > 0 && at.get(f.y * N + f.x - 1);
    const col = tilePal(season, cover, f.x, f.y).snow ? '#eef3f7' : BALK_COL[season];
    if (up && up.ho !== f.ho) px(tc, X, Y, col, 8, 1);
    if (left && left.ho !== f.ho) px(tc, X, Y, col, 1, 8);
  }
}
// ---------- whose ground is whose ----------
// Every field belongs to a house. Point at a house or at one of its fields and all its ground is ringed in white, with
// a dashed line from the door to each piece of it; click and it stays ringed, with a card that says who lives there.
// The ground of whoever is followed is ringed faintly too. Works in both looks; nothing here is saved.
let landPin = null, landOf = new Map(), landW = null, landT = -1;
function land(id) { // a house's fields, their outer edges (tile corners) and where the line to each block ends
  if (landW !== w || landT !== w.t) { landW = w; landT = w.t; landOf = new Map(); }
  if (landOf.has(id)) return landOf.get(id);
  const b = w.buildings.find((o) => o.id === id), fs = b && w.hh ? w.fields.filter((f) => f.ho === id) : [];
  let L = null;
  if (b) {
    const left = new Map(fs.map((f) => [f.y * N + f.x, f])), own = new Set(left.keys()), edges = [], ties = [];
    let pieces = 0;
    const has = (x, y) => x >= 0 && y >= 0 && x < N && y < N && own.has(y * N + x);
    for (const { x, y } of fs) {
      if (!has(x, y - 1)) edges.push([x, y, x + 1, y]);
      if (!has(x, y + 1)) edges.push([x, y + 1, x + 1, y + 1]);
      if (!has(x - 1, y)) edges.push([x, y, x, y + 1]);
      if (!has(x + 1, y)) edges.push([x + 1, y, x + 1, y + 1]);
    }
    for (const f of fs) { // one line to each block of touching fields, to the field in it nearest the door
      if (!left.delete(f.y * N + f.x)) continue;
      const todo = [f];
      let near = f, nd = Infinity;
      while (todo.length) {
        const o = todo.pop(), d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2;
        if (d < nd) { nd = d; near = o; }
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = (o.y + c) * N + o.x + a;
          if (has(o.x + a, o.y + c) && left.has(k)) { todo.push(left.get(k)); left.delete(k); }
        }
      }
      pieces++;
      if (nd > 1) ties.push([near.x + 0.5, near.y + 0.5]);
    }
    L = { b, fs, edges, ties, pieces };
  }
  landOf.set(id, L);
  return L;
}
// the house whose roof or field lies under a point of the canvas, in whichever look is up
function landAt(sx, sy) {
  if (!w.hh || thenOn) return null;
  let x, y, b;
  if (isoOn) {
    b = w.buildings.find((o) => Math.hypot(isoX(o.x + 0.5, o.y + 0.5) - sx, isoY(o.x + 0.5, o.y + 0.5, 0.45) - sy) < ISO.a * 0.7);
    const u = (sx - ISO.ox) / ISO.a, v = ((sy - ISO.oy) * 2) / ISO.a;
    x = Math.floor((u + v) / 2); y = Math.floor((v - u) / 2);
  } else {
    x = Math.floor((sx - view.ox) / (TILE * view.s)); y = Math.floor((sy - view.oy) / (TILE * view.s));
    b = w.buildings.find((o) => o.x === x && o.y === y);
  }
  if (b) return b.kind !== 'granary' && b.progress >= 1 ? b.id : null;
  const f = w.fields.find((o) => o.x === x && o.y === y);
  return f && f.ho != null && land(f.ho) ? f.ho : null;
}
function ringLand(id, al) {
  const L = id != null && land(id);
  if (!L) return;
  const { x, y } = L.b, door = screenOf(x + 0.5, y + 0.5);
  const roof = [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x + 1, y + 1, x, y + 1], [x, y + 1, x, y]];
  const trace = (es) => { ctx.beginPath(); for (const [x0, y0, x1, y1] of es) { ctx.moveTo(...screenOf(x0, y0)); ctx.lineTo(...screenOf(x1, y1)); } };
  ctx.save(); ctx.lineCap = 'round';
  trace([...L.edges, ...roof]); // a dark line under the white one, so it shows on ripe grain and on snow
  ctx.strokeStyle = `rgba(4,7,13,${(al * 0.6).toFixed(3)})`; ctx.lineWidth = 3.5 * dpr; ctx.stroke();
  ctx.strokeStyle = `rgba(240,240,240,${al.toFixed(3)})`; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
  ctx.beginPath();
  for (const [tx, ty] of L.ties) { ctx.moveTo(...door); ctx.lineTo(...screenOf(tx, ty)); }
  ctx.setLineDash([2 * dpr, 4 * dpr]); ctx.strokeStyle = `rgba(240,240,240,${(al * 0.7).toFixed(3)})`; ctx.lineWidth = dpr; ctx.stroke();
  const fresh = L.fs.filter((f) => S.fieldWas(w, f));
  if (fresh.length) { // a green stake in each field that came to it at the New Year
    ctx.setLineDash([]); ctx.beginPath();
    for (const f of fresh) { const [sx, sy] = screenOf(f.x + 0.5, f.y + 0.5); ctx.moveTo(sx, sy + 3 * dpr); ctx.lineTo(sx, sy - 3 * dpr); }
    ctx.strokeStyle = `rgba(4,7,13,${(al * 0.7).toFixed(3)})`; ctx.lineWidth = 4 * dpr; ctx.stroke();
    ctx.strokeStyle = `rgba(125,255,155,${al.toFixed(3)})`; ctx.lineWidth = 2 * dpr; ctx.stroke();
  }
  ctx.restore();
}
function drawLand(over) { // over: the house pointed at, if any
  if (!w.hh || thenOn) return;
  const p = follow != null && w.people.find((q) => q.id === follow), home = p && p.home;
  if (home != null && home !== over) ringLand(home, 0.35);
  if (landPin != null && landPin !== over) ringLand(landPin, 0.9);
  if (over != null) ringLand(over, over === landPin ? 0.9 : 0.7);
}
function houseTitle(b) { // plain text: by its trade, or by the eldest under the roof
  const sw = S.swornHouse(w, b);
  if (sw) return `${sw.nm}'s roof`;
  const ht = S.houseTrade(w, b), eld = w.people.filter((p) => p.home === b.id).sort((x, y) => x.born - y.born || x.id - y.id)[0];
  return ht ? `The ${ht.now ? '' : 'old '}${ht.n >= 2 ? ht.T.house + "'" : ht.T.who + "'s"} house` : eld ? `${eld.name}'s house` : 'Empty house';
}
const midTitle = (b) => houseTitle(b).replace(/^(The|Empty) /, (m) => (m === 'The ' ? 'the ' : 'an empty '));
function landTip(f) { // the last line of a field's words: whose it is
  const L = w.hh && f.ho != null && land(f.ho);
  if (!L) return w.hh ? '<br><span class="m">no house holds this field yet</span>' : '';
  return `<br><span class="m">${L.fs.length === 1 ? 'the only field' : `one of the ${L.fs.length} fields`} of</span> ${esc(midTitle(L.b))}${wasTip(f)}`;
}
function wasTip(f) { // and whose it was before the New Year's share
  const o = S.fieldWas(w, f);
  return o ? `<br><span class="m">${o.nm ? `from ${esc(o.nm)}'s house at the New Year` : 'idle ground, handed over at the New Year'}</span>` : '';
}
function pinLand(id) { landPin = id; drawLandCard(); }
function drawLandCard() {
  const el = $('land'), L = landPin != null && land(landPin);
  if (!L) { landPin = null; el.hidden = true; return; }
  const b = L.b, folk = w.people.filter((p) => p.home === b.id).sort((x, y) => x.born - y.born || x.id - y.id);
  const n = (k) => L.fs.filter((f) => f.stage === k).length, days = folk.length ? Math.floor((b.gp || 0) / folk.length) : 0;
  const rest = L.fs.filter((f) => f.rs != null && f.stage === 'fallow').length, got = L.fs.filter((f) => S.fieldWas(w, f)).length;
  const say = [n('planted') && `${n('planted')} growing`, n('ripe') && `${n('ripe')} ripe`, rest && `${rest} resting`, n('harvested') && `${n('harvested')} cut`, n('fallow') - rest && `${n('fallow') - rest} bare`].filter(Boolean);
  el.innerHTML = `<div class="hd">Ground of <span class="x" data-close>✕</span></div><b>${esc(houseTitle(b))}</b>` +
    `<div class="do">${L.fs.length ? `${L.fs.length} ${L.fs.length === 1 ? 'field' : 'fields'}${L.fs.length > 1 ? L.pieces === 1 ? ' in one piece' : ` in ${L.pieces} pieces` : ''}${say.length ? ` <span class="m">· ${say.join(', ')}</span>` : ''}` : 'no fields of its own'}${got ? `<br><span class="m">${got} came to it at the New Year</span>` : ''}` +
    `${folk.length ? `<br>${days < 1 ? '<span class="bad">the grain bin is bare</span>' : `<span class="${days < 30 ? 'bad' : ''}">${days.toLocaleString()} ${days === 1 ? 'day' : 'days'} of grain in the bin</span>`}` : ''}</div>` +
    (folk.length ? `<div class="kin"><span class="m">under this roof</span> ${folk.map((p) => `<a data-id="${p.id}">${esc(p.name)}</a> <span class="m">${Math.floor(S.ageY(w, p))}</span>`).join(', ')}</div>` : '<div class="kin m">nobody lives here now</div>');
  el.hidden = false;
}
// the potter's shed: a lean-to of thatch on two posts against the potter's wall, sloping away from it, with a plank
// shelf underneath where the coiled jars stand to stiffen before the firing
const SHED_THATCH = '#b08a4a', SHED_DARK = '#8a6a3a', SHED_POST = '#6e4a2a';
function shedRect() {
  const at = w.pot && S.potShed(w);
  return at ? { x: at.x * TILE, y: at.y * TILE, at } : null;
}
function drawShed(pal) {
  const r = shedRect();
  if (!r) return;
  const { x: X, y: Y } = r, s = r.at.s, roof = pal.snow ? '#eef3f7' : SHED_THATCH;
  if (s) { // against a side wall: the roof drops away from the house
    for (let k = 0; k < 8; k++) { const xx = s === 1 ? X + k : X + 7 - k, yy = Y + 1 + (k >> 2); px(tc, xx, yy, roof); px(tc, xx, yy + 1, SHED_DARK); }
    px(tc, s === 1 ? X + 7 : X, Y + 3, SHED_POST, 1, 5);
  } else { px(tc, X, Y + 1, roof, 8, 1); px(tc, X, Y + 2, SHED_DARK, 8, 1); px(tc, X, Y + 3, SHED_POST, 1, 5); px(tc, X + 7, Y + 3, SHED_POST, 1, 5); }
  px(tc, X + 1, Y + 7, '#8a5a32', 6, 1); // the shelf
  const wet = Math.min(3, w.pot.wet);
  for (let k = 0; k < wet; k++) { const jx = X + 1 + k * 2 + (s === -1 ? 1 : 0); px(tc, jx, Y + 5, JAR_WET, 2, 2); px(tc, jx, Y + 5, '#d4c4aa'); }
}
// a master's skill and apprentice, for the stats rows: " (skilled, Bamor learning)"
function craftBit(s, k) {
  const c = s.crafts && s.crafts[k];
  return c ? ` (${c.word}${c.ap ? `, ${esc(c.ap)} learning` : ''})` : '';
}
function tradeSpotAt(mx, my) {
  const tx = Math.floor(mx), ty = Math.floor(my), r = shedRect();
  if (r && r.at.x === tx && r.at.y === ty) return 'shed';
  return w.pot && w.pot.kx === tx && w.pot.ky === ty ? 'kiln' : null;
}
function houseAt(mx, my) {
  const tx = Math.floor(mx), ty = Math.floor(my);
  return w.buildings.find((b) => b.x === tx && b.y === ty && b.kind !== 'granary' && (b.progress >= 1 || b.sw != null)) || null;
}
// the sign of a trade hung from the eaves: a little jar for the potters, a hank of cloth for the weavers and a green
// bough on a stick for the brewers (an ale-stake: there is ale in this house)
function tradeSign(b, X, Y, pal) {
  const ht = S.houseTrade(w, b);
  if (!ht) return;
  const k = ht.T.k, sx = X, sy = Y + 4;
  px(tc, sx, sy, '#3e2e1e'); // the peg
  if (k === 'pot') { px(tc, sx, sy + 1, JAR, 2, 2); px(tc, sx, sy + 1, JAR_HI); }
  else if (k === 'loom') { px(tc, sx, sy + 1, LOOM_CLOTH[0], 2, 3); px(tc, sx + 1, sy + 2, LOOM_CLOTH[1]); }
  else { px(tc, sx, sy + 1, pal.snow ? '#9aa890' : '#4f7a3a', 2, 2); px(tc, sx, sy + 3, pal.snow ? '#b8c2b0' : '#6e9a58'); }
}
// the ale vat: a hollowed log tub against the brewer's wall, banded with withies; pale froth on top while a brew is
// working, dark ale when it is still; stoppered jugs in a row beside it, one for every fifteen in store
const ALE_CUP_COL = '#8a6a44', ALE_FROTH = '#efe6cc', ALE_DARK = '#5a3a1c';
function vatRect() {
  const at = w.ale && S.aleAt(w);
  return at ? { x: at.x * TILE + 1, y: at.y * TILE + 2, at } : null;
}
function drawVat(pal) {
  const r = vatRect();
  if (!r) return;
  const { x, y } = r, A = w.ale;
  px(tc, x, y + 1, '#6b4a2e', 5, 4); px(tc, x, y + 1, '#8a6a44', 1, 4); px(tc, x + 4, y + 1, '#4f3620', 1, 4); // the staves
  px(tc, x, y + 2, '#3d2a19', 5, 1); // a withy band
  px(tc, x + 1, y, pal.snow ? '#eef3f7' : A.v ? ALE_FROTH : A.a >= 1 ? ALE_DARK : '#2a1d13', 3, 1); // what is in it
  const jugs = Math.min(2, Math.ceil(Math.floor(A.a) / 20));
  for (let k = 0; k < jugs; k++) { px(tc, x + 6, y + 3 - k * 3, '#a4532e', 1, 2); px(tc, x + 6, y + 3 - k * 3, '#d4c4aa'); } // stoppered jugs
}
function vatAt(mx, my) {
  const r = vatRect();
  return r && Math.floor(mx) === r.at.x && Math.floor(my) === r.at.y ? r : null;
}
// while a brew is working the froth heaves: bubbles rise and burst on top of the vat
function drawVatFroth(now) {
  const r = vatRect();
  if (!r || !w.ale.v) return;
  for (let i = 0; i < 3; i++) {
    const ph = (now / 1300 + i / 3) % 1;
    if (ph < 0.6) px(sc, r.x + 1 + ((i * 7 + Math.floor(now / 1300)) % 3), Math.round(r.y - ph * 3), `rgba(239,230,204,${(0.8 * (1 - ph)).toFixed(2)})`);
  }
}
// the loom: two poles leaning on the weaver's wall with a beam across the top, the cloth hanging from the beam
// and growing down, bare warp threads below it pulled straight by a row of weights; a finished blanket folded
// on the ground beside it now and then
const LOOM_CLOTH = ['#8d8172', '#7a6e60'], LOOM_WARP = '#d8d0bc';
function loomRect() {
  const at = w.loom && S.loomAt(w);
  if (!at) return null;
  return { x: at.x * TILE + (at.s === 1 ? 0 : at.s === -1 ? 2 : 1), y: at.y * TILE, at };
}
function drawLoom(pal) {
  const r = loomRect();
  if (!r) return;
  const L = w.loom, { x, y } = r, pole = '#6e4a2a';
  px(tc, x, y, pole, 1, 8); px(tc, x + 5, y, pole, 1, 8); px(tc, x, y, '#8a5a32', 6, 1); // poles and the beam
  const cloth = L.wv ? L.wv + 1 : L.y >= 3 ? 1 : 0; // rows of woven cloth on the web now
  for (let k = 0; k < cloth; k++) px(tc, x + 1, y + 1 + k, LOOM_CLOTH[k % 2], 4, 1);
  for (let k = 1; k <= 4; k++) px(tc, x + k, y + 1 + cloth, pal.snow ? '#f4f4f0' : LOOM_WARP, 1, 5 - cloth);
  for (let k = 1; k <= 4; k++) px(tc, x + k, y + 6 + (k % 2), w.pot ? '#a4532e' : '#8f8b82'); // the weights, staggered
  if (L.b && !pal.snow && r.at.s !== 0) px(tc, r.at.s === 1 ? x + 6 : x - 2, y + 6, LOOM_CLOTH[0], 2, 2); // a folded blanket
}
function loomAt(mx, my) {
  const r = loomRect();
  if (!r) return null;
  const X = mx * TILE, Y = my * TILE;
  return X >= r.x - 1 && X < r.x + 7 && Y >= r.y && Y < r.y + TILE ? r : null;
}
const wxNow = () => (w.wx ? w.wx.k : 'clear');
// the wind of the day as a unit step on the map: the way smoke, rain, snow and fog are carried (w.wx.wd, as in the sim)
const WIND_V = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const windV = () => WIND_V[(w && w.wx && w.wx.wd) || 0];
const WIND_FROM = ['west', 'north', 'east', 'south']; // where the wind of WIND_V[wd] comes from (WIND_NAME in the sim)
// the wind vane: a hazel pole by the hearth with a streamer on top (undyed goat hair once there is a loom, a strip of
// hide before) that streams down the wind of the day: long and snapping in a gale, lifting in a breeze, hanging in fog.
// A north or south wind is seen end-on from above, so the streamer looks shorter and lies along the pole.
const VANE_POLE = '#6e4a2a';
function vaneRect() { return w.fire ? { x: w.fire.x * TILE + 8, y: w.fire.y * TILE - 11 } : null; }
function drawVane(wx, dark, now) {
  const r = vaneRect();
  if (!r) return;
  const { x, y } = r, [vx, vy] = windV(), a = (1 - dark * 0.55).toFixed(3);
  sc.fillStyle = VANE_POLE; sc.fillRect(x, y, 1, 14);
  sc.fillStyle = w.loom ? `rgba(216,208,188,${a})` : `rgba(164,130,90,${a})`;
  if (wx === 'fog') { sc.fillRect(x + 1, y + 1, 1, 3); return; } // no wind to lift it: it hangs straight down
  const len = wx === 'storm' ? 7 : wx === 'rain' || wx === 'snow' ? 5 : 4, sp = wx === 'storm' ? 90 : 260;
  for (let k = 1; k <= len; k++) {
    const flap = ((Math.floor(now / sp) + k) & 1) && k > 1 ? 1 : 0, sag = wx === 'storm' ? 0 : (k * k) / 12; // a breeze lets the tail droop
    if (vx) sc.fillRect(x + vx * k, Math.round(y + 1 + flap + sag), 1, k < len ? 2 : 1);
    else sc.fillRect(x + 1 + flap, Math.round(y + 1 + vy * k * 0.5 + (vy < 0 ? 1 : 0) + sag * 0.5), k < len ? 2 : 1, 1);
  }
}
function vaneAt(mx, my) {
  const r = vaneRect();
  if (!r) return false;
  const X = mx * TILE, Y = my * TILE;
  return X >= r.x - 3 && X < r.x + 5 && Y >= r.y - 2 && Y < r.y + 7;
}
// the seat by the hearth: a split oak log with a back pegged to it, kept for the oldest islander once past S.SEAT_AGE
const SEAT_COL = '#7a5232', SEAT_HI = '#a87848';
function drawSeat(snow) {
  if (!w.seat) return;
  const X = w.seat.x * TILE + 3, Y = w.seat.y * TILE + 1;
  px(sc, X - 1, Y - 1, SEAT_COL, 1, 6); px(sc, X + 3, Y - 1, SEAT_COL, 1, 6);
  px(sc, X, Y, SEAT_HI, 3, 1); px(sc, X, Y + 1, SEAT_COL, 3, 1);
  px(sc, X - 1, Y + 3, SEAT_HI, 5, 1);
  if (snow && !S.seated(w)) px(sc, X, Y + 2, '#eef3f7', 3, 1);
}
const seatAt = (mx, my) => !!w.seat && mx >= w.seat.x + 0.1 && mx < w.seat.x + 0.95 && my >= w.seat.y && my < w.seat.y + 0.8;
function seatTip() {
  const s = S.summary(w).seat;
  return `<b>The old one's seat</b><br>${s.nm ? `kept for ${esc(s.nm)}, the oldest on ${esc(w.name)}${s.now ? ` · <span class="fest">sitting in it now${s.kids ? `, with ${s.kids} ${s.kids === 1 ? 'child' : 'children'} listening` : ''}</span>` : ''}` : `empty: nobody is past ${S.SEAT_AGE - 1} now`}` +
    `<br><span class="m">${s.by ? `made by ${esc(s.by)} ` : 'made '}for ${esc(s.first)} ${when(w.seat.at)}${s.n > 1 ? ` · ${s.n} have had it` : ''}</span>`;
}
const sitsOld = (p) => !!w.seat && w.seat.id === p.id && p.x === p.px && p.y === p.py && S.seated(w) === p;
const withStick = (p, age, moving) => age >= S.STICK_AGE && !p.sick && !p.lg && (!p.task || p.task.k === 'idle' || (moving && (p.task.k === 'gather' || p.task.k === 'tale' || p.task.k === 'mourn' || p.task.k === 'mind')));
const wrap = (v, m) => ((v % m) + m) % m;
// sky lore: two ropes thrown over the thatch before a storm, a stone hanging from each end below the eaves
function roped(X, Y) {
  for (const rx of [2, 5]) {
    px(tc, X + rx, Y + 1, '#3e2e1e', 1, 3); // the rope over the thatch
    px(tc, X + rx, Y + 4, '#8f8b82'); px(tc, X + rx, Y + 5, '#6a675f'); // the stone at its end
  }
}
// a feud: a blackthorn branch laid across the doorstep, spiky, with a few red haws on it
function thorn(X, Y, pal) {
  const Yb = Y + 7;
  px(tc, X + 1, Yb, '#2e2016', 6, 1); // the branch
  for (const k of [1, 3, 5]) px(tc, X + k + 1, Yb - 1, '#4a3424'); // thorns sticking up
  for (const k of [2, 6]) px(tc, X + k, Yb, pal.snow ? '#b0303a' : '#9b2a22'); // haws
}
// ---------- the island as it was ----------
// The oldest map the island keeps (10-15 years back once it has been kept that long), drawn over the live scene while
// the Then button is on. Thin white lines ring every tile that has changed since.
let thenOn = false, thenEdges = [];
const thenCv = document.createElement('canvas'); thenCv.width = thenCv.height = PX;
const thc = thenCv.getContext('2d');
function buildThen() {
  const was = S.landThen(w), season = clockNow().season;
  thc.clearRect(0, 0, PX, PX);
  thenEdges = [];
  if (!was) return;
  const old = (i) => was.s.charCodeAt(i) - 48, same = (x, y) => x < 0 || y < 0 || x >= N || y >= N || old(y * N + x) === w.tiles[y * N + x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, t = old(i), X = x * TILE, Y = y * TILE;
    if (t !== w.tiles[i]) [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b], d) => { if (same(x + a, y + b)) thenEdges.push([x, y, d]); });
    if (t === S.T.WATER) continue;
    const tp = tilePal(season, 0, x, y);
    if (t === S.T.SAND) {
      px(thc, X, Y, tp.sand[0], 8, 8);
      for (let k = 0; k < 4; k++) { const hh = S.hash(x * 4 + k, y, 11); px(thc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, tp.sand[1]); }
      continue;
    }
    px(thc, X, Y, tp.grass[0], 8, 8);
    for (let k = 0; k < 5; k++) { const hh = S.hash(x * 5 + k, y, 17); px(thc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, k < 3 ? tp.grass[1] : tp.grass[2]); }
    if (t === S.T.FOREST) drawTree(thc, X, Y, w.tiles[i] === S.T.FOREST ? w.wood[i] / 12 : 1, tp, S.hash(x, y, 3));
    else if (t === S.T.FIELD) { px(thc, X, Y, '#5a3d24', 8, 8); for (let r = 0; r < 4; r++) px(thc, X, Y + r * 2 + 1, '#6e4b2c', 8, 1); }
    else if (t === S.T.ROAD) px(thc, X + 1, Y + 1, '#6f5a3e', 6, 6);
    else if (t === S.T.BUILD) { px(thc, X + 1, Y + 2, '#7a2f24', 6, 3); px(thc, X + 2, Y + 5, '#b8a884', 4, 2); }
  }
}
function drawThen() {
  ctx.drawImage(thenCv, view.ox, view.oy, PX * view.s, PX * view.s);
  const s = TILE * view.s, at = (v) => Math.round(v) + 0.5;
  ctx.strokeStyle = 'rgba(240,240,240,0.85)'; ctx.lineWidth = dpr;
  ctx.beginPath();
  for (const [x, y, d] of thenEdges) {
    const X = view.ox + x * s, Y = view.oy + y * s;
    if (d === 0) { ctx.moveTo(at(X + s), at(Y)); ctx.lineTo(at(X + s), at(Y + s)); }
    else if (d === 1) { ctx.moveTo(at(X), at(Y + s)); ctx.lineTo(at(X + s), at(Y + s)); }
    else if (d === 2) { ctx.moveTo(at(X), at(Y)); ctx.lineTo(at(X), at(Y + s)); }
    else { ctx.moveTo(at(X), at(Y)); ctx.lineTo(at(X + s), at(Y)); }
  }
  ctx.stroke();
}
function thenCaption() {
  const was = S.landThen(w);
  if (!was) return 'No map of the island has been kept yet.';
  const yrs = clockNow().year - was.y, o = S.landSince(w, was), n = S.scrubOf(w).length, ac = (k) => `${k} ${k === 1 ? 'acre' : 'acres'}`;
  const bits = [o.wood && `woods back over ${ac(o.wood)}`, o.felled && `${ac(o.felled)} of trees felled`, o.plough && `${o.plough} new ${o.plough === 1 ? 'field' : 'fields'}`,
    o.wild && `${o.wild} gone back to brambles`, o.sand && `dunes over ${ac(o.sand)}`, o.turf && `marram over ${ac(o.turf)}`].filter(Boolean);
  return `<b>${esc(w.name)} in year ${was.y}</b>${yrs ? `, ${yrs} ${yrs === 1 ? 'year' : 'years'} ago` : ', this spring'} · white lines ring the land that has changed since` +
    `<br><span class="m">${bits.length ? bits.join(' · ') : 'nothing has changed yet'}${n ? ` · ${n} ${n === 1 ? 'patch' : 'patches'} of scrub going back to woods today` : ''}</span>`;
}
function showThen(on) {
  if (!w) return;
  thenOn = on; $('thenbtn').classList.toggle('on', on); $('then').hidden = !on;
  if (on) { buildThen(); $('then').innerHTML = thenCaption(); }
}
// rough ground going back to the woods: low bramble, then gorse and thorn bushes (yellow in spring), then a thicket
// with a pale birch stem coming up through it
let scrubAt = new Map();
function drawScrub(X, Y, x, y, st, pal, season) {
  const snow = pal.snow, dark = snow ? '#5d6a5c' : season === 2 ? '#4f4a24' : season === 3 ? '#353a28' : '#2c5226', mid = snow ? '#7d8a7a' : season === 2 ? '#6a5a2a' : season === 3 ? '#454a32' : '#386a2e';
  const h = S.hash(x, y, 113);
  if (st === 1) { // bramble: low arching tufts
    for (let k = 0; k < 3; k++) { const hh = S.hash(x * 3 + k, y, 114); px(tc, X + ((hh * 6) | 0), Y + 2 + ((hh * 50) | 0) % 5, k & 1 ? mid : dark, 2, 1); }
    if (season === 2 && !snow) px(tc, X + 1 + ((h * 6) | 0), Y + 3 + ((h * 30) | 0) % 4, '#3a1630'); // blackberries
    return;
  }
  const bush = (bx, by) => {
    px(tc, bx, by + 1, dark, 3, 2); px(tc, bx + 1, by, mid, 1, 1);
    if (snow) px(tc, bx, by, '#e4e8ec', 2, 1);
    else if (season <= 1 && S.hash(bx, by, 115) < (season === 0 ? 0.8 : 0.4)) px(tc, bx + (S.hash(by, bx, 116) < 0.5 ? 0 : 2), by + 1, '#e8c83a'); // gorse in flower
  };
  bush(X + ((h * 3) | 0), Y + 1 + ((h * 20) | 0) % 2);
  bush(X + 4 + ((h * 7) | 0) % 2, Y + 4);
  if (st === 3) {
    bush(X + ((h * 11) | 0) % 2, Y + 5);
    const sx = X + 4 + ((h * 13) | 0) % 2; // a young birch through the thorn
    px(tc, sx, Y + 1, '#d8d4c8', 1, 4); px(tc, sx - 1, Y, season === 2 ? '#d0a43a' : season === 3 ? '#5a5248' : '#6aa64a', 3, 1);
  }
}
// burnt ground: black with grey ash and charred stumps for a season, then dark patches in the new grass,
// then a scatter of fireweed. Trees that were saved stand over singed black earth for half a year.
let ashAt = new Map();
let grainHeap = null; // { tx, ty } the tile where the grain the stores cannot hold is heaped, or null
function drawAsh(X, Y, x, y, a, pal) {
  if (a === 'lit') { px(tc, X, Y, '#2a1a12', 8, 8); return; }
  const [, t, k] = a, age = (w.t - t) / S.TICKS_PER_DAY;
  if (k === 2) {
    if (age > 180) return;
    for (let n = 0; n < 6; n++) { const hh = S.hash(x * 6 + n, y, 61); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, n < 4 ? '#1c1714' : '#3a2e26', 2, 1); }
    return;
  }
  if (age < 90 && !pal.snow) {
    px(tc, X, Y, '#1c1714', 8, 8);
    for (let n = 0; n < 6; n++) { const hh = S.hash(x * 6 + n, y, 62); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, n < 4 ? '#4a4540' : '#6a645c'); }
    if (age > 30) for (let n = 0; n < 3; n++) { const hh = S.hash(x * 3 + n, y, 64); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, pal.grass[1]); } // first green shoots
  } else if (age < 360) {
    for (let n = 0; n < 7; n++) { const hh = S.hash(x * 7 + n, y, 63); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, pal.snow ? '#9a948c' : '#241d18', 2, 1); }
  } else if (!pal.snow) {
    for (let n = 0; n < 3; n++) { const hh = S.hash(x * 3 + n, y, 65); px(tc, X + ((hh * 8) | 0), Y + ((hh * 64) | 0) % 8, n ? '#2e2620' : '#c86aa8'); } // fireweed
  }
  if (k === 1 && age < 360) { // charred stumps
    const hh = S.hash(x, y, 66);
    px(tc, X + 1 + ((hh * 5) | 0), Y + 4, '#0d0a08', 1, 2); px(tc, X + 5 - ((hh * 3) | 0), Y + 2, '#0d0a08', 1, 2);
  }
}
// flames on every burning tile, smoke streaming downwind; returns the points that glow at night
function drawBlaze(now) {
  const out = drawYardFire(now).concat(drawRoofFire(now));
  if (!S.blazeOn(w)) return out;
  const C = w.blaze.cur, wind = [[1, 0], [0, 1], [-1, 0], [0, -1]][C.wd];
  for (const [i, h] of C.b) {
    const x = i % N, y = (i - x) / N, X = x * TILE, Y = y * TILE, big = w.tiles[i] === S.T.FOREST;
    for (let k = 0; k < (big ? 4 : 2); k++) {
      const hh = S.hash(x * 4 + k, y, 71), fx = X + 1 + ((hh * 6) | 0), ph = Math.floor(now / (110 + k * 23) + hh * 7) % 3;
      const tall = (big ? 3 : 2) + (ph === 1 ? 1 : 0) - (h <= 1 ? 1 : 0);
      px(sc, fx, Y + 7 - tall, '#e0521f', 1, tall); px(sc, fx, Y + 8 - tall - (ph === 2 ? 1 : 0), '#ffc23d', 1, 1);
      if (ph === 0) px(sc, fx, Y + 6 - tall, '#ffe48a');
    }
    for (let k = 0; k < (big ? 3 : 1); k++) {
      const ph = ((now / 90 + k * 13 + S.hash(x, y, 72) * 40) % 40) / 40;
      const sx = X + 4 + wind[0] * ph * 14 + Math.sin(ph * 5 + k) * 1.5, sy = Y + 2 - ph * 10 + wind[1] * ph * 14;
      sc.fillStyle = `rgba(120,110,100,${((1 - ph) * 0.5).toFixed(3)})`;
      sc.fillRect(Math.round(sx), Math.round(sy), ph > 0.35 ? 2 : 1, ph > 0.35 ? 2 : 1);
    }
    out.push({ x: X + 4, y: Y + 5, big });
  }
  return out;
}
// a roof alight on the street: flames along the ridge (lower once it has fallen in), sparks and smoke going downwind
function drawRoofFire(now) {
  if (!S.hfOn(w)) return [];
  const C = w.hf.cur, out = [], [vx, vy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][C.wd];
  for (const [id, h, , fallen] of C.b) {
    const b = w.buildings.find((o) => o.id === id);
    if (!b) continue;
    const X = b.x * TILE, Y = b.y * TILE, top = fallen ? Y + 4 : Y + 1, n = fallen ? 3 : h ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const hh = S.hash(id, k, 91), fx = X + 1 + ((k * 6) / Math.max(1, n - 1) | 0), ph = Math.floor(now / (95 + k * 27) + hh * 7) % 3;
      const tall = (fallen ? 2 : 2 + (h >= 2 ? 1 : 0)) + (ph === 1 ? 1 : 0);
      px(sc, fx, top - tall + 1, '#e0521f', 1, tall); px(sc, fx, top - (ph === 2 ? 1 : 0), '#ffc23d', 1, 1);
      if (ph === 0) px(sc, fx, top - tall, '#ffe48a');
    }
    for (let k = 0; k < 3; k++) { // smoke and burning straw carried off downwind
      const ph = ((now / 85 + k * 13 + S.hash(id, k, 92) * 40) % 40) / 40;
      const sx = X + 4 + vx * ph * 16 + Math.sin(ph * 5 + k) * 1.5, sy = top - 2 - ph * 9 + vy * ph * 16;
      sc.fillStyle = `rgba(118,108,98,${((1 - ph) * 0.55).toFixed(3)})`;
      sc.fillRect(Math.round(sx), Math.round(sy), ph > 0.35 ? 2 : 1, ph > 0.35 ? 2 : 1);
      if (k === 0 && ph < 0.5) px(sc, Math.round(X + 4 + vx * ph * 10), Math.round(top - 1 - ph * 4 + vy * ph * 10), '#ffb03a');
    }
    out.push({ x: X + 4, y: top, big: !fallen });
  }
  for (const [id, n] of C.wt) { // soaked thatch: dark and dripping, wetter with every bucket
    const b = w.buildings.find((o) => o.id === id);
    if (!b) continue;
    const X = b.x * TILE, Y = b.y * TILE, k = Math.min(4, Math.ceil(n));
    sc.fillStyle = `rgba(40,58,78,${(0.18 + 0.07 * k).toFixed(2)})`;
    sc.fillRect(X + 1, Y + 1, 6, 3);
    for (let j = 0; j < k; j++) {
      const ph = Math.floor(now / 140 + S.hash(id, j, 93) * 9) % 4;
      px(sc, X + 1 + ((j * 5) % 6), Y + 4 + ph, '#7fb6d8');
    }
  }
  return out;
}
// the woodyard alight: flames along the top of every stack that is burning, a thick column of smoke going straight up
function drawYardFire(now) {
  if (!S.yardFire(w)) return [];
  const Y = w.wy, F = Y.fi, out = [], B = Y.y * TILE + 7;
  const tops = [ // [tile along the row, height of what is on it]
    [0, Math.min(WY_MAXH / 2, Math.ceil(Y.lg / WY_LOG)) * 2],
    [1, Math.min(WY_MAXH, Math.ceil(Y.fw / WY_FW))],
    [2, Math.min(WY_MAXH, Y.gr.reduce((s, g) => s + Math.max(1, Math.ceil(g[1] / WY_TM)), 0))],
    [3, F.h >= 3 ? Math.min(WY_MAXH, Math.ceil(w.timber / WY_TM)) : 0],
  ];
  for (const [k, h] of tops) {
    if (h <= 0 && k !== 1) continue;
    const X = Y.x * TILE + k * TILE, top = B - Math.max(1, h);
    for (let j = 0; j < 3; j++) {
      const hh = S.hash(Y.x * 4 + k, j, 74), fx = X + 1 + j * 2 + ((hh * 2) | 0), ph = Math.floor(now / (100 + j * 31) + hh * 7) % 3;
      const tall = 3 + (ph === 1 ? 2 : 0) + (k === 1 ? 1 : 0);
      px(sc, fx, top - tall, '#e0521f', 1, tall); px(sc, fx, top - 1 - (ph === 2 ? 1 : 0), '#ffc23d', 1, 1);
      if (ph === 0) px(sc, fx, top - tall - 1, '#ffe48a');
    }
    for (let j = 0; j < 2; j++) { // smoke rising straight up off the stack, spreading as it goes
      const ph = ((now / 110 + j * 19 + k * 7) % 40) / 40, sx = X + 3 + Math.sin(ph * 6 + k + j) * (1 + ph * 3), sy = top - 4 - ph * 22;
      sc.fillStyle = `rgba(110,100,92,${((1 - ph) * 0.55).toFixed(3)})`;
      sc.fillRect(Math.round(sx), Math.round(sy), ph > 0.3 ? 2 : 1, ph > 0.3 ? 2 : 1);
    }
    out.push({ x: X + 4, y: top - 2, big: k === 1 });
  }
  return out;
}
function blazeAt(mx, my) {
  const x = Math.floor(mx), y = Math.floor(my);
  if (x < 0 || y < 0 || x >= N || y >= N) return null;
  const a = ashAt.get(y * N + x);
  if (a === 'lit') return { lit: true };
  if (!a) return null;
  const age = (w.t - a[1]) / S.TICKS_PER_DAY;
  if (a[2] === 2 ? age > 180 : age > 720) return null;
  return { a, age };
}
function scrubTip(mx, my) {
  const x = Math.floor(mx), y = Math.floor(my);
  if (x < 0 || y < 0 || x >= N || y >= N || w.tiles[y * N + x] !== S.T.GRASS) return null;
  const st = scrubAt.get(y * N + x);
  return st ? { st, n: scrubAt.size } : null;
}
// the burying ground: a low dry-stone wall with a gap toward the hearth, graves in rows inside.
// A new grave is bare earth under a wooden stake, with flowers for the first weeks; within a year
// it has grassed over and a grey stone stands at its head.
// The later grounds (w.yard.m) are a tile wider, for the yew in the corner.
const yardPlots = () => (w.yard ? [{ x: w.yard.x, y: w.yard.y, w: S.YARD_W, o: null }, ...w.yard.m.map((o) => ({ x: o.x, y: o.y, w: S.YARD2_W, o }))] : []);
const yewAge = (o) => (w.t - o.t) / S.TICKS_PER_YEAR;
const yewSize = (o) => Math.min(1, 0.12 + yewAge(o) / 28); // full grown after some 25 years
function yardGate(Y) {
  const dx = Y.x + Y.w / 2 - w.fire.x, dy = Y.y + S.YARD_H / 2 - w.fire.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'w' : 'e') : dy > 0 ? 'n' : 's'; // the wall that faces the village
}
function drawYew(Y, pal) { // dark all year, with red berries in autumn; as tall as a child after some years, over the wall in the end
  const k = yewSize(Y.o), cx = (Y.x + 4) * TILE + 3, foot = (Y.y + 2) * TILE - 1, h = 2 + Math.round(k * 10), r = Math.round(k * 3.4);
  px(tc, cx, foot - Math.max(1, Math.round(h * 0.3)), '#5a3a28', k > 0.6 ? 2 : 1, Math.max(1, Math.round(h * 0.3)) + 1);
  for (let j = 0; j < h; j++) {
    const half = Math.round(r * Math.min(1, (j + 1) / (h * 0.6)) * (j > h * 0.8 ? 0.7 : 1)), y = foot - h + j;
    if (j >= h - Math.round(h * 0.2)) break;
    px(tc, cx - half, y, '#1f4a33', half * 2 + 1, 1);
    if (half > 1) px(tc, cx - half, y, '#2f6446', half, 1);
  }
  if (pal.snow) px(tc, cx - Math.min(1, r), foot - h, '#eef3f7', Math.min(1, r) * 2 + 1, 1);
  else if (clockNow().season === 2 && r > 1) for (let j = 0; j < 4; j++) px(tc, cx - r + 1 + ((j * 3) % (r * 2)), foot - Math.round(h * (0.35 + j * 0.13)), '#d0463c');
}
function drawYard(pal) {
  const Y = w.yard;
  if (!Y) return;
  for (const P of yardPlots()) {
    const X0 = P.x * TILE, Y0 = P.y * TILE, W = P.w * TILE, H = S.YARD_H * TILE;
    const wall = pal.snow ? '#c4c0b8' : '#8d8a80', dark = pal.snow ? '#9a968e' : '#5f5c55', gate = yardGate(P);
    for (let k = 0; k < W; k++) {
      const gap = k >= W / 2 - 2 && k < W / 2 + 2;
      if (!(gate === 'n' && gap)) px(tc, X0 + k, Y0, k % 3 ? wall : dark);
      if (!(gate === 's' && gap)) px(tc, X0 + k, Y0 + H - 1, k % 3 ? wall : dark);
    }
    for (let k = 1; k < H - 1; k++) {
      const gap = k >= H / 2 - 2 && k < H / 2 + 2;
      if (!(gate === 'w' && gap)) px(tc, X0, Y0 + k, k % 3 ? wall : dark);
      if (!(gate === 'e' && gap)) px(tc, X0 + W - 1, Y0 + k, k % 3 ? wall : dark);
    }
    if (P.o) drawYew(P, pal);
  }
  for (const g of w.graves) {
    const p = S.gravePos(Y, g.s), cx = Math.round(p.x * TILE), cy = Math.round(p.y * TILE);
    const age = w.t - g.d;
    if (S.graveOpen(w, g)) { // dug, and waiting: a dark pit, the spoil heaped beside it
      px(tc, cx - 1, cy - 1, '#1c130c', 2, 2); px(tc, cx + 1, cy - 1, '#7a5636', 1, 2); px(tc, cx + 1, cy - 2, '#8f6a44');
    } else if (age < S.TICKS_PER_YEAR) {
      px(tc, cx - 1, cy - 1, pal.snow ? '#d9dde2' : '#6e4b2c', 2, 1); px(tc, cx - 1, cy, '#5a3d24', 2, 1);
      px(tc, cx - 1, cy - 2, '#9a6a3c', 1, 1); // a stake until the stone is cut
      if (age < 20 * S.TICKS_PER_DAY && !pal.snow) px(tc, cx, cy - 1, (g.id & 1) ? '#f28ab0' : '#f7d34a');
    } else {
      px(tc, cx - 1, cy - 1, pal.snow ? '#eef3f7' : pal.grass[2], 2, 2);
      px(tc, cx - 1, cy - 2, age > 20 * S.TICKS_PER_YEAR ? '#7d7a72' : '#b8b8b0', 2, 1);
    }
    const gv = giftIn(g); // what was laid in with them: in the open pit, then its sign on the marker
    if (gv) { if (S.graveOpen(w, g)) px(tc, cx - 1, cy, gv.c); else px(tc, cx, cy - 2, gv.c); }
    if (g.dg) px(tc, cx, cy, '#b8b8b0'); // a small stone at the foot: their dog
  }
}
// the goat pen: trodden earth and straw inside a wattle fence, a gap toward the village, and a
// lean-to of bark against the back wall where the herd beds down
// the muck heap beside the pen, in map pixels: against the east wall (gate north or south) or the south wall
function heapRect() {
  const G = w.goats;
  if (!G || !w.muck || w.muck.h < 10) return null;
  const X0 = G.pen.x * TILE, Y0 = G.pen.y * TILE, W = S.PEN_W * TILE, H = S.PEN_H * TILE;
  const dx = X0 + W / 2 - (w.fire.x * TILE + 4), dy = Y0 + H / 2 - (w.fire.y * TILE + 4);
  const side = Math.abs(dx) <= Math.abs(dy); // the gate faces north or south
  const r = Math.min(1, w.muck.h / (S.MUCK_FIELD * S.MUCK_CAP)), mw = 3 + Math.round(r * 4), mh = 1 + Math.round(r * 2);
  return { x: side ? X0 + W : X0 + W - 3 - mw, y: side ? Y0 + H - 4 - mh : Y0 + H, mw, mh, side };
}
function heapAt(mx, my) {
  const r = heapRect();
  if (!r) return null;
  const x = mx * TILE, y = my * TILE;
  return x >= r.x - 2 && x <= r.x + r.mw + 2 && y >= r.y - 3 && y <= r.y + r.mh + 3 ? r : null;
}
function muckAt(mx, my) { // a mucked or worn field under the pointer
  if (!w.muck && !w.blaze && !w.laid) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.fields.find((f) => (f.mk || S.ergotShare(f) > 0 || laidUp(f) || (f.sl != null && (w.muck || f.sl > 100))) && f.x === x && f.y === y) || null;
}
function laidRow(s) { // the Fields row: storm-laid grain still to be cut, and what cutting it has saved this year
  return (s.laidNow ? ` <span class="bad">${s.laidNow} laid flat by the storm</span>` : '') + (s.laidYear ? ` <span class="m">· ${s.laidYear.toLocaleString()} grain cut where it lay this year</span>` : '');
}
function laidUp(f) { return !!f.flat && (f.stage === 'planted' || f.stage === 'ripe'); }
function laidTip(f) { // the storm-laid grain under the pointer
  if (!laidUp(f)) return '';
  const l = Math.round((f.lost || 0) * 100);
  return `<br><span class="bad">laid flat by the storm</span> · ${f.stage === 'ripe' ? 'cut where it lies, bent double' : 'still filling, lying in the mud'}` +
    `<br><span class="m">about ${l}% of it spoilt · each wet day it lies there spoils more${f.stage === 'ripe' ? ', the grain sprouting in the ear' : ''}</span>`;
}
function soilWord(sl) { return sl > 100 ? 'rich with ash' : sl >= 97 ? 'in good heart' : sl >= S.SOIL_TIRED ? 'a little worn' : sl >= 75 ? 'tired' : 'worn out'; }
function drawPen(pal) {
  const G = w.goats;
  if (!G) return;
  const X0 = G.pen.x * TILE, Y0 = G.pen.y * TILE, W = S.PEN_W * TILE, H = S.PEN_H * TILE;
  px(tc, X0, Y0, pal.snow ? '#a59d90' : '#6f5c40', W, H);
  for (let k = 0; k < 18; k++) { const h = S.hash(G.pen.x * 3 + k, G.pen.y, 71); px(tc, X0 + 1 + ((h * 14) | 0), Y0 + 1 + ((h * 131) | 0) % 14, pal.snow ? '#d9dde2' : k % 3 ? '#c9b06a' : '#a8904e', 2, 1); }
  const dx = X0 + W / 2 - (w.fire.x * TILE + 4), dy = Y0 + H / 2 - (w.fire.y * TILE + 4);
  const gate = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'w' : 'e') : dy > 0 ? 'n' : 's';
  const back = { n: 's', s: 'n', e: 'w', w: 'e' }[gate];
  const rod = pal.snow ? '#a89a86' : '#9a7a4e', stake = '#5e4026', roof = pal.snow ? '#e4e8ec' : '#7a5232';
  // lean-to along the back wall
  if (back === 'n') px(tc, X0 + 2, Y0 + 1, roof, W - 4, 3);
  if (back === 's') px(tc, X0 + 2, Y0 + H - 4, roof, W - 4, 3);
  if (back === 'w') px(tc, X0 + 1, Y0 + 2, roof, 3, H - 4);
  if (back === 'e') px(tc, X0 + W - 4, Y0 + 2, roof, 3, H - 4);
  // a wolf tore through the back wall: a ragged hole until someone weaves it back
  const torn = (side, k, n) => G.gap && back === side && k >= n / 2 - 3 && k < n / 2 + 2;
  for (let k = 0; k < W; k++) {
    const gap = k >= W / 2 - 2 && k < W / 2 + 2;
    if (!(gate === 'n' && gap) && !torn('n', k, W)) px(tc, X0 + k, Y0, k % 4 === 0 ? stake : rod);
    if (!(gate === 's' && gap) && !torn('s', k, W)) px(tc, X0 + k, Y0 + H - 1, k % 4 === 0 ? stake : rod);
  }
  for (let k = 0; k < H; k++) {
    const gap = k >= H / 2 - 2 && k < H / 2 + 2;
    if (!(gate === 'w' && gap) && !torn('w', k, H)) px(tc, X0, Y0 + k, k % 4 === 0 ? stake : rod);
    if (!(gate === 'e' && gap) && !torn('e', k, H)) px(tc, X0 + W - 1, Y0 + k, k % 4 === 0 ? stake : rod);
  }
  const hr = heapRect();
  if (hr) { // the muck heap against the side wall, bigger as it builds; a wisp of steam on cold days
    const { x: hx, y: hy, mw, mh, side } = hr;
    const top = pal.snow ? '#e4e8ec' : '#4a3421';
    for (let k = 0; k < mh; k++) px(tc, hx + k, hy + mh - 1 - k + (side ? 0 : 1), k === mh - 1 ? top : '#3a2818', mw - k * 2, 1 + (k === 0 ? 1 : 0));
    if (!pal.snow) { px(tc, hx + 1, hy + mh, '#5c4129'); px(tc, hx + mw - 2, hy + mh - 1, '#6b4c2e'); } // straw in it
    if (S.clock(w.t).season >= 2 || (w.wx && w.wx.k === 'cold')) { px(tc, hx + (mw >> 1), hy - 2, 'rgba(225,225,225,0.35)'); px(tc, hx + (mw >> 1) + 1, hy - 4, 'rgba(225,225,225,0.22)'); }
  }
  if (G.gap) { // snapped rods splayed out from the hole
    const bx = back === 'w' ? X0 - 1 : back === 'e' ? X0 + W : X0 + W / 2 - 1;
    const by = back === 'n' ? Y0 - 1 : back === 's' ? Y0 + H : Y0 + H / 2 - 1;
    px(tc, bx, by, rod); px(tc, bx + (back === 'n' || back === 's' ? 2 : 0), by + (back === 'w' || back === 'e' ? 2 : 0), rod);
  }
  drawThorn(pal);
  drawFold(pal, rod, stake);
  drawRack(pal, rod, stake);
  drawHay(pal);
  drawSty(pal, rod, stake);
}
// the pig sty: a square of wattle on a floor of trodden mud, a low bark lean-to along the top for the sows to lie under,
// and a hollowed log trough along the bottom, pale with sour grain when there is swill in it
function drawSty(pal, rod, stake) {
  const P = w.pigs;
  if (!P) return;
  const X = P.x * TILE, Y = P.sy * TILE;
  px(tc, X, Y, pal.snow ? '#9c9286' : '#4e3b28', 8, 8);
  for (let k = 0; k < 5; k++) { const h = S.hash(P.x * 5 + k, P.sy, 97); px(tc, X + 1 + ((h * 6) | 0), Y + 3 + ((h * 37) | 0) % 4, pal.snow ? '#b8b0a4' : '#3a2a1c', 2, 1); } // wallow
  px(tc, X, Y, pal.snow ? '#e4e8ec' : '#7a5232', 8, 2); // the lean-to
  for (let k = 0; k < 8; k++) { px(tc, X + k, Y + 7, k % 3 === 0 ? stake : rod); if (k > 1) { px(tc, X, Y + k, k % 3 === 0 ? stake : rod); px(tc, X + 7, Y + k, k % 3 === 0 ? stake : rod); } }
  px(tc, X + 2, Y + 6, '#3b2a1a', 4, 1); // the trough
  if (P.fd > 0.35 && !pal.snow) px(tc, X + 3, Y + 6, '#b8a878', 2, 1);
}
function styAt(mx, my) {
  const P = w.pigs;
  return P && Math.floor(mx) === P.x && Math.floor(my) === P.sy ? P : null;
}
// pigs: sows 5x3, pinkish grey with a dark snout; the young 4x2, striped brown like their wild kin while small, plain as
// they fatten. By day they root about just outside the sty; at night they lie in a heap under the lean-to. A pig that
// has got out stands on the field it is rooting up, snout down.
const SOW = ['.e..t', 'bbbb.', 'l.l..'];
const SOW_ROOT = ['.....', 'ebbbt', 's.l.l'];
const PIGLET = ['ebbt', 'l.l.'];
function drawPigs(now) {
  const P = w.pigs;
  if (!P) return;
  const c = S.clock(w.t), day = c.hour >= 7 && c.hour < 19 && !(w.wx && (w.wx.k === 'storm' || w.wx.k === 'snow'));
  const X0 = P.x * TILE, Y0 = P.sy * TILE;
  const young = Math.min(6, P.y), all = P.s.length + young;
  const sowC = { b: '#c8a89c', e: '#9c7c70', t: '#9c7c70', l: '#5a443a', s: '#3a2a24' };
  const plain = P.f >= 45, yC = plain ? { b: '#b8968a', e: '#8a6a5e', t: '#8a6a5e', l: '#4a362c', s: '#3a2a24' } : { b: '#8a6440', e: '#5a4028', t: '#5a4028', l: '#3a2a1c', s: '#2a1e14' };
  const draw = (rows, map, X, Y, face, striped) => {
    const n = rows[0].length;
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < n; k++) {
      const ch = rows[r][k];
      if (ch === '.') continue;
      px(sc, face > 0 ? X + k : X + n - 1 - k, Y + r, striped && ch === 'b' && k % 2 ? '#c9a46a' : map[ch]);
    }
  };
  // boar-blooded ones: the newest sows and the first of the young, darker and striped even when grown
  const wildS = Math.min(P.ws || 0, P.s.length), wildY = P.y ? Math.min(young, Math.round(young * Math.min(1, (P.w || 0) / P.y))) : 0;
  const wildC = { b: '#5e4230', e: '#3a2818', t: '#3a2818', l: '#2a1d15', s: '#1e140e' };
  // a ringed snout: a pale twist of withy at the end of the nose
  const ringC = { ...wildC, e: '#cdb98a', s: '#cdb98a' }, ringFrac = P.rl && P.w + P.ws ? Math.max(0, P.w + P.ws - (P.ru || 0)) / (P.w + P.ws) : 0;
  // pannage: the swineherd has them out in the oaks; acorns scattered brown on the ground under the trees
  const herd = day && S.mastOut(w), oaks = !!herd, OX = oaks ? Math.round(herd.x * TILE) : 0, OY = oaks ? Math.round(herd.y * TILE) : 0;
  if (oaks) for (let k = 0; k < 14; k++) { const h = S.hash(k, P.pt, 96); px(sc, OX - 10 + ((h * 22) | 0), OY - 5 + ((h * 131) | 0) % 13, k % 3 ? '#6b4a26' : '#8a6a3a'); }
  for (let i = 0; i < all; i++) {
    const sow = i < P.s.length, wild = sow ? i >= P.s.length - wildS : i - P.s.length < wildY, h = S.hash(P.x * 13 + i, P.sy * 7 + Math.floor(now / 2600 + i * 0.37), 98), h2 = S.hash(i, Math.floor(now / 2600 + i * 0.37), 99);
    let X, Y;
    if (oaks) { // out under the oaks with the swineherd, spread through the trees nosing for acorns
      X = OX - 9 + ((h2 * 20) | 0); Y = OY - 5 + ((h * 37) | 0) % 11;
    } else if (day) { // rooting about in the trodden ground round the sty
      const a = Math.floor(h * 4);
      X = X0 - 4 + ((h2 * 14) | 0); Y = a < 2 ? Y0 + 8 + ((h * 31) | 0) % 4 : Y0 + 2 + ((h * 19) | 0) % 5;
      if (a >= 2) X = a === 2 ? X0 - 6 + ((h2 * 3) | 0) : X0 + 9 + ((h2 * 3) | 0);
    } else { X = X0 + 1 + (i % 3) * 2; Y = Y0 + 2 + ((i / 3) | 0) * 2; }
    const face = h2 < 0.5 ? 1 : -1, rootNow = day && Math.floor(now / 900 + i) % 3 === 0;
    const wc = wild && ((i * 7) % 10) / 10 < ringFrac ? ringC : wildC;
    if (sow) draw(rootNow ? SOW_ROOT : SOW, wild ? wc : sowC, X - 2, Y - 2, face, false);
    else draw(PIGLET, wild ? wc : yC, X - 2, Y - 1, face, wild || !plain);
  }
  if (P.o) { // one out on the field, snout in the furrows
    const X = P.o.x * TILE + 2 + Math.floor(now / 700) % 3, Y = P.o.y * TILE + 3;
    draw(Math.floor(now / 400) % 2 ? SOW_ROOT : SOW, P.o.w ? wildC : plain ? yC : sowC, X, Y, Math.floor(now / 2100) % 2 ? 1 : -1, !!P.o.w);
    px(sc, X + 1, Y + 3, '#2e2014', 3, 1); // the torn earth behind it
  }
  if (P.bn > w.t) { // the wild boar at the wattle in the night, tusks under the bottom rod, shoving
    const X = X0 + 9 + Math.floor(now / 300) % 2, Y = Y0 + 3;
    const rows = Math.floor(now / 600) % 2 ? BOAR_ROOT : BOAR;
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < rows[r].length; k++) {
      const ch = rows[r][k];
      if (ch !== '.' && BCOL[ch]) px(sc, X + rows[r].length - 1 - k, Y + r, BCOL[ch]); // facing the sty
    }
  }
}
// the thorn fold: cut blackthorn heaped against the outside of the back wall and round both corners,
// a band up to 3 px deep that thins as it rots or is dragged out; sloes on it in autumn, snow on top in winter
function thornRect() {
  const G = w.goats;
  if (!G || !w.thorn || w.thorn.b < 0.5) return null;
  const X0 = G.pen.x * TILE, Y0 = G.pen.y * TILE, W = S.PEN_W * TILE, H = S.PEN_H * TILE;
  const dx = X0 + W / 2 - (w.fire.x * TILE + 4), dy = Y0 + H / 2 - (w.fire.y * TILE + 4);
  const gate = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'w' : 'e') : dy > 0 ? 'n' : 's';
  const back = { n: 's', s: 'n', e: 'w', w: 'e' }[gate], d = 3;
  if (back === 'n') return { x: X0 - d, y: Y0 - d, w: W + 2 * d, h: d, back };
  if (back === 's') return { x: X0 - d, y: Y0 + H, w: W + 2 * d, h: d, back };
  if (back === 'w') return { x: X0 - d, y: Y0 - d, w: d, h: H + 2 * d, back };
  return { x: X0 + W, y: Y0 - d, w: d, h: H + 2 * d, back };
}
function drawThorn(pal) {
  const r = thornRect();
  if (!r) return;
  const share = Math.min(1, w.thorn.b / S.THORN_FULL), long = r.w > r.h, n = long ? r.w : r.h;
  const autumn = S.clock(w.t).season === 2;
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < 3; j++) {
      const h = S.hash(r.x + k * 3 + j, r.y + j * 7, 113);
      if (h > share * (j === 0 ? 1.15 : j === 1 ? 0.95 : 0.7)) continue; // the outer edge goes first as it thins
      const outer = r.back === 'n' || r.back === 'w' ? j : 2 - j; // j = 0 against the wattle
      const X = long ? r.x + k : r.x + outer, Y = long ? r.y + outer : r.y + k;
      px(tc, X, Y, pal.snow && h < 0.25 ? '#dfe3e8' : h * 31 % 1 < 0.35 ? '#4d3f31' : h * 17 % 1 < 0.5 ? '#2b2620' : '#3a3028');
      if (autumn && !pal.snow && h * 53 % 1 < 0.06) px(tc, X, Y, '#3e3f78'); // sloes, bloomed blue-black
    }
  }
}
function thornAt(mx, my) {
  const r = thornRect();
  if (!r) return null;
  const X = mx * TILE, Y = my * TILE;
  return X >= r.x - 1 && X < r.x + r.w + 1 && Y >= r.y - 1 && Y < r.y + r.h + 1 ? r : null;
}
// the cheese rack: two shelves of hazel rods on four stakes under a strip of bark roof, the rounds
// set out along the shelves (one dot for every few), pale when fresh, darker as the rind hardens
function rackRect() {
  const C = w.cheese, G = w.goats;
  if (!C || !G) return null;
  return C.r ? { x: C.r.x * TILE, y: C.r.y * TILE } : { x: (G.pen.x + S.PEN_W - 1) * TILE, y: G.pen.y * TILE };
}
function drawRack(pal, rod, stake) {
  const r = rackRect();
  if (!r) return;
  const { x, y } = r, C = w.cheese;
  px(tc, x, y + 1, pal.snow ? '#e4e8ec' : '#7a5232', 8, 1); // bark roof
  px(tc, x + 1, y + 2, stake, 1, 6); px(tc, x + 6, y + 2, stake, 1, 6);
  px(tc, x + 1, y + 4, rod, 6, 1); px(tc, x + 1, y + 7, rod, 6, 1);
  const shown = Math.min(6, Math.ceil((C.c / S.CHEESE_RACK) * 6));
  for (let k = 0; k < shown; k++) {
    const sx = x + 2 + (k % 3) + (k % 3 === 2 ? 1 : 0), sy = k < 3 ? y + 3 : y + 6;
    px(tc, sx, sy, k % 2 ? '#d9c48a' : '#e8dcae');
  }
  if (C.p >= S.CHEESE_MILK && !pal.snow) px(tc, x + 7, y + 6, '#efe9da', 1, 2); // a pail of milk waiting by the stake
}
// the haystack: a bed of brushwood beside the pen and a dome of hay on it, taller the fuller it is (against the
// winter's want), streaked darker where it has been rained on; thatched with rushes once it is full, snow on top in winter
function drawHay(pal) {
  const H = w.hay;
  if (!H || !H.s) return;
  const X = H.s.x * TILE, Y = H.s.y * TILE, want = S.hayWant(w);
  px(tc, X + 1, Y + 7, '#5e4026', 6, 1); px(tc, X, Y + 6, '#4a3421'); px(tc, X + 7, Y + 6, '#4a3421'); // the brushwood bed
  const full = want ? Math.min(1, H.h / want) : 0, ht = H.h >= 1 ? Math.max(1, Math.round(full * 6)) : 0;
  for (let r = 0; r < ht; r++) {
    const wd = Math.max(2, 6 - 2 * Math.max(0, r - ht + 3)), x0 = X + 1 + ((6 - wd) >> 1);
    px(tc, x0, Y + 6 - r, r === ht - 1 && pal.snow ? '#e4e8ec' : '#c9b46a', wd, 1);
    if (r < ht - 1 && !pal.snow) px(tc, x0 + ((r * 3) % wd), Y + 6 - r, '#a8924e');
  }
  if (ht >= 5 && !pal.snow && S.clock(w.t).season >= 2) px(tc, X + 3, Y + 6 - ht + 1, '#7a6a3a', 2, 1); // the rush thatch on top
  if (H.ft >= 0 && w.t - H.ft < S.TICKS_PER_DAY * 60 && !pal.snow) { // a burnt stack: black ground round the bed for a season
    for (let k = 0; k < 6; k++) { const hh = S.hash(H.s.x * 6 + k, H.s.y, 91); px(tc, X + ((hh * 8) | 0), Y + 5 + ((hh * 30) | 0) % 3, k & 1 ? '#2a2420' : '#3b302a', 2, 1); }
  }
}
// a stack burning in the night, or steam curling off a stack put up damp; returns the points that glow at night
function drawHayHeat(now) {
  const H = w.hay;
  if (!H || !H.s) return [];
  const X = H.s.x * TILE, B = H.s.y * TILE + 6, want = S.hayWant(w);
  const ht = H.h >= 1 ? Math.max(1, Math.round((want ? Math.min(1, H.h / want) : 0) * 6)) : 1, top = B - ht;
  if (S.hayFire(w)) {
    for (let j = 0; j < 4; j++) {
      const hh = S.hash(H.s.x * 4 + j, H.s.y, 92), fx = X + 1 + j + ((hh * 2) | 0), ph = Math.floor(now / (90 + j * 27) + hh * 7) % 3;
      const tall = 3 + (ph === 1 ? 2 : 0) + (j === 1 || j === 2 ? 1 : 0);
      px(sc, fx, top - tall + 1, '#e0521f', 1, tall); px(sc, fx, top - (ph === 2 ? 1 : 0), '#ffc23d');
      if (ph === 0) px(sc, fx, top - tall, '#ffe48a');
    }
    for (let j = 0; j < 3; j++) { // a pillar of thick smoke
      const ph = ((now / 100 + j * 13) % 40) / 40, sx = X + 4 + Math.sin(ph * 6 + j) * (1 + ph * 3), sy = top - 4 - ph * 24;
      sc.fillStyle = `rgba(120,108,96,${((1 - ph) * 0.6).toFixed(3)})`;
      sc.fillRect(Math.round(sx), Math.round(sy), ph > 0.3 ? 2 : 1, ph > 0.3 ? 2 : 1);
    }
    return [{ x: X + 4, y: top - 2, big: true }];
  }
  if (S.hayHeating(w) && H.h >= 1) { // thin wisps of steam, clearest in the cool of the morning
    const hr = S.clock(w.t).hour, a = hr < 10 || hr >= 18 ? 0.5 : 0.25;
    for (let j = 0; j < 2; j++) {
      const ph = ((now / 160 + j * 20) % 40) / 40, sx = X + 3 + j * 2 + Math.sin(ph * 5 + j) * (1 + ph * 2), sy = top - 1 - ph * 10;
      sc.fillStyle = `rgba(220,224,228,${((1 - ph) * a).toFixed(3)})`;
      sc.fillRect(Math.round(sx), Math.round(sy), 1, 1);
    }
  }
  return [];
}
function hayAt(mx, my) {
  const H = w.hay;
  return H && H.s && Math.floor(mx) === H.s.x && Math.floor(my) === H.s.y ? H : null;
}
function rackAt(mx, my) {
  const r = rackRect();
  if (!r) return null;
  const X = mx * TILE, Y = my * TILE;
  return X >= r.x && X < r.x + TILE && Y >= r.y && Y < r.y + TILE ? r : null;
}
// the sick fold: a square of woven hurdles on a floor of clean dry straw, against the pen wall, or a
// hurdle across the pen's corner if there was no room outside. A flint and a bark bowl by the hurdle
// while someone is paring.
function foldRect() {
  const P = w.pare, G = w.goats;
  if (!P || !G) return null;
  return P.f ? { x: P.f.x * TILE, y: P.f.y * TILE, s: TILE, out: true } : { x: G.pen.x * TILE, y: G.pen.y * TILE, s: 7, out: false };
}
function drawFold(pal, rod, stake) {
  const r = foldRect();
  if (!r) return;
  const { x, y, s, out } = r;
  if (out) px(tc, x + 1, y + 1, pal.snow ? '#d9dde2' : '#c9b06a', s - 2, s - 2);
  else px(tc, x + 1, y + 1, pal.snow ? '#d9dde2' : '#cdb872', s - 2, s - 2);
  if (!pal.snow) for (let k = 0; k < 5; k++) { const h = S.hash(x + k, y, 97); px(tc, x + 1 + ((h * (s - 3)) | 0), y + 1 + ((h * 53) | 0) % (s - 2), '#e0cc88', 2, 1); }
  for (let k = 0; k < s; k++) {
    const c = k % 3 === 0 ? stake : rod;
    if (out) { px(tc, x + k, y, c); px(tc, x + k, y + s - 1, c); px(tc, x, y + k, c); px(tc, x + s - 1, y + k, c); }
    else { px(tc, x + k, y + s - 1, c); px(tc, x + s - 1, y + k, c); } // two hurdles close off the corner
  }
  if (w.people.some((p) => p.task && p.task.k === 'pare' && !p.dead)) { px(tc, x + s, y + s - 2, '#6e6a62'); px(tc, x + s + 1, y + s - 1, '#7a5232', 2, 1); }
}
function foldAt(mx, my) {
  const r = foldRect();
  if (!r) return null;
  const X = mx * TILE, Y = my * TILE;
  return X >= r.x && X < r.x + r.s && Y >= r.y && Y < r.y + r.s ? r : null;
}
// the woodyard, four tiles in a row: the oak block with the logs waiting beside it, the firewood stack, the green
// timber seasoning (fresh stacks greener, older ones paler, oldest at the bottom) and the seasoned timber. Every
// stack is its real size: one row of pixels for so much wood, up to the eaves of the shed
const WY_LOG = 8, WY_FW = 40, WY_TM = 30, WY_MAXH = 20;
function drawWoodyard(pal) {
  const Y = w.wy;
  if (!Y) return;
  const X = Y.x * TILE, B = Y.y * TILE + 7, snow = pal.snow, rot = !(Y.sh >= 1) && Y.yw > 0;
  px(tc, X, B - 1, '#6b5638', S.WY_W * TILE, 2); // chips and bark trodden into the ground
  const burnt = Y.fl != null && Y.fl >= 0 ? (w.t - Y.fl) / S.TICKS_PER_DAY : 1e9;
  if (Y.fi || burnt < 120) for (let k = 0; k < S.WY_W * TILE; k += 2) if (S.hash(Y.x * 8 + k, Y.y, 75) < (Y.fi ? 0.4 : 0.7 - burnt / 200)) px(tc, X + k, B - 1, '#1c1612', 2, 2); // scorched ground
  if (Y.fb) { px(tc, X - 6, B - 2, '#4a3322', 6, 3); px(tc, X - 5, B - 2, pal.snow ? '#dfe8ee' : '#5d8fb0', 4, 1); } // the water trough at the end of the row
  px(tc, X + 1, B - 3, '#5e4026', 3, 3); px(tc, X + 1, B - 3, '#a07850', 3, 1); // the block
  const logs = Math.min(WY_MAXH / 2, Math.ceil(Y.lg / WY_LOG));
  for (let k = 0; k < logs; k++) { const lx = X + 4 - (k & 1), ly = B - 2 - k * 2; px(tc, lx, ly, '#7a4e2a', 4, 2); px(tc, lx + 3, ly, '#c09060', 1, 2); }
  // firewood: split billets end-on, bark and pale wood
  const fh = Math.min(WY_MAXH, Math.ceil(Y.fw / WY_FW));
  if (fh) {
    const fx = X + TILE, top = B - fh;
    px(tc, fx, top, '#6e4a2a', 7, fh);
    for (let r = 0; r < fh; r++) for (let c = (r & 1); c < 7; c += 2) px(tc, fx + c, top + r, r === fh - 1 && rot ? '#4a3a2a' : '#c8a070');
    if (snow) px(tc, fx, top - 1, '#eef3f7', 7, 1);
  }
  // green timber, a band per stack, oldest at the bottom, paling as it seasons
  const day = Math.floor(w.t / S.TICKS_PER_DAY);
  let gy = B;
  for (const [d, n] of Y.gr) {
    const h = Math.max(1, Math.ceil(n / WY_TM)), age = Math.min(1, (day - d) / S.SEASON_DAYS);
    const h2 = Math.min(h, gy - (B - WY_MAXH));
    if (h2 <= 0) break;
    gy -= h2;
    px(tc, X + TILE * 2, gy, age < 0.33 ? '#7d8a4a' : age < 0.66 ? '#9a9258' : '#b4a06a', 7, h2);
    px(tc, X + TILE * 2, gy, 'rgba(0,0,0,0.25)', 7, 1);
    if (gy + h2 === B && rot) px(tc, X + TILE * 2, B - 1, '#4a3a2a', 7, 1);
  }
  if (gy < B) { px(tc, X + TILE * 2 + 1, gy, '#3d2a19', 1, B - gy); px(tc, X + TILE * 2 + 5, gy, '#3d2a19', 1, B - gy); if (snow) px(tc, X + TILE * 2, gy - 1, '#eef3f7', 7, 1); }
  // seasoned timber: pale planks with a dark line between
  const th = Math.min(WY_MAXH, Math.ceil(w.timber / WY_TM));
  if (th) {
    const sx = X + TILE * 3;
    for (let r = 0; r < th; r++) px(tc, sx, B - 1 - r, r % 3 === 2 ? '#a8926a' : '#d2bf94', 7, 1);
    px(tc, sx + 1, B - th, '#6e5238', 1, th); px(tc, sx + 5, B - th, '#6e5238', 1, th);
    if (snow) px(tc, sx, B - th - 1, '#eef3f7', 7, 1);
  }
  // the shed: corner posts, and once it is finished a long thatched roof over the stacks
  if (Y.sh != null) {
    const W = S.WY_W * TILE, top = B - WY_MAXH - 2;
    px(tc, X - 1, top, '#4a3322', 1, B - top + 1); px(tc, X + W, top, '#4a3322', 1, B - top + 1);
    const done = Math.min(W + 2, Math.round((W + 2) * Y.sh));
    if (done) { px(tc, X - 1, top - 2, '#b89a5a', done, 2); px(tc, X - 1, top, '#7a6038', done, 1); if (snow && Y.sh >= 1) px(tc, X - 1, top - 3, '#eef3f7', done, 1); }
  }
}
function woodyardAt(mx, my) {
  const Y = w.wy, x = Math.floor(mx), y = Math.floor(my);
  return Y && x >= Y.x && x < Y.x + S.WY_W && y <= Y.y && y >= Y.y - 3 ? Y : null;
}
// the kiln and the clay bank above the beach where the potter digs
function drawKiln(pal) {
  const P = w.pot;
  if (!P) return;
  const CX = P.cx * TILE, CY = P.cy * TILE; // dug-out hollows of grey clay in the sand
  for (let k = 0; k < 4; k++) { const h = S.hash(P.cx * 4 + k, P.cy, 83); px(tc, CX + 1 + ((h * 5) | 0), CY + 1 + ((h * 41) | 0) % 5, k % 2 ? '#6b665e' : '#857e72', 2, 2); }
  const X = P.kx * TILE, Y = P.ky * TILE;
  sprite(tc, KILN, X, Y, KCOL);
  if (pal.snow) px(tc, X + 2, Y, '#eef3f7', 4, 1);
  const wet = S.potShed(w) ? 0 : Math.min(4, P.wet); // shaped jars set out to stiffen beside the kiln (on the shed shelf once there is one)
  for (let k = 0; k < wet; k++) { const jx = X + 8 + (k % 2) * 3, jy = Y + 2 + ((k / 2) | 0) * 4; px(tc, jx, jy, JAR_WET, 2, 3); px(tc, jx, jy, '#d4c4aa', 1, 1); }
}
// the bee garden: hollow logs stood on end with a flat stone on top and a dark slit for the bees;
// an empty log has moss on its stone and nothing at the door
const HIVE = ['..ssss..', '.sSSSSs.', '..lLLl..', '..lLlL..', '..lLLl..', '..lmml..', '..lLLl..', '........'];
const HCOLS = { s: '#77746b', S: '#9a978d', l: '#5e4630', L: '#8a6a44', m: '#1a120c' };
// a log the bear knocked over: lying split in the grass, the stone rolled off and torn comb about it
const HIVE_DOWN = ['........', '........', '........', '.sS.....', 'lLLlLLLm', 'mlmmlLlm', '.c.cc..c', '........'];
const HDCOLS = { ...HCOLS, c: '#c9a23a' };
function drawHives(pal) {
  if (!w.bees) return;
  for (const h of w.bees.h) {
    const X = h.x * TILE, Y = h.y * TILE;
    if (h.tp != null && !h.a) { sprite(tc, HIVE_DOWN, X, Y, HDCOLS); if (pal.snow) px(tc, X + 1, Y + 4, '#eef3f7', 6, 1); continue; }
    sprite(tc, HIVE, X, Y, HCOLS);
    if (pal.snow) px(tc, X + 2, Y, '#eef3f7', 4, 1);
    else if (!h.a) { px(tc, X + 2, Y + 1, '#4f7a3a', 2, 1); px(tc, X + 5, Y, '#4f7a3a'); }
    if (h.a && !pal.snow) px(tc, X + 3, Y + 5, '#c9a23a'); // a guard bee in the doorway
  }
}
// the bear pit: a heap of spoil and a dark hole while it is dug; a wattle hurdle over it while no bear is about;
// staked and hidden it is only a square of turf a shade off the grass round it; with a bear in it, torn rods and the black hole
function drawPit(pal) {
  const P = w.bear && w.bear.pit;
  if (!P) return;
  const X = P.x * TILE, Y = P.y * TILE, snow = pal.snow;
  if (P.s === 2) { // turf laid over rods: nearly the grass, a few wilted edges
    px(tc, X + 1, Y + 1, snow ? '#d9e0e4' : pal.grass[2], 6, 6);
    px(tc, X + 1, Y + 1, snow ? '#c9d0d4' : '#6d6a3a', 6, 1); px(tc, X + 1, Y + 6, snow ? '#c9d0d4' : '#6d6a3a', 6, 1);
    if (!snow) { px(tc, X + 2, Y + 3, '#7a5a36', 3, 1); px(tc, X + 4, Y + 5, '#7a5a36', 2, 1); } // a rod end showing through
    return;
  }
  const deep = P.s > 0 ? 1 : Math.min(1, P.d / S.PIT_DIG);
  const hw = 2 + Math.round(deep * 4), hh = 2 + Math.round(deep * 3);
  px(tc, X + 1, Y + 1, '#3d2a19', 6, 6); // the cut edge
  px(tc, X + 4 - (hw >> 1), Y + 2, '#0e0a07', hw, hh); // the hole
  if (P.s === 0) { px(tc, X + 6, Y + 6, '#6b4a2e', 2, 2); px(tc, X + 7, Y + 5, '#7a5636'); } // spoil at the lip
  if (P.s === 1) { // the hurdle laid over it: woven hazel
    for (let k = 0; k < 3; k++) px(tc, X + 1, Y + 2 + k * 2, '#8a6a44', 6, 1);
    for (let k = 0; k < 3; k++) px(tc, X + 2 + k * 2, Y + 1, '#6b4f30', 1, 6);
  }
  if (P.s === 3) { px(tc, X, Y + 1, '#7a5a36', 2, 1); px(tc, X + 6, Y + 6, '#7a5a36', 2, 1); px(tc, X + 1, Y + 7, pal.grass[2], 3, 1); } // torn rods and turf
}
function pitAt(mx, my) {
  const P = w.bear && w.bear.pit;
  return P && P.x === Math.floor(mx) && P.y === Math.floor(my) ? P : null;
}
function hiveAt(mx, my) {
  if (!w.bees) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.bees.h.find((h) => h.x === x && h.y === y) || null;
}
// the spring: a ring of grey stones round a pool that shrinks as the level falls, cracked mud when it fails,
// with the skins and jars carried in from the woods set down beside it. Out in the woods, once someone has
// had to find it, the deep pool where the deer drink, with reeds along one side.
function drawSpring(pal) {
  const P = w.spring;
  if (!P) return;
  const X = P.x * TILE, Y = P.y * TILE, r = P.l / S.SPRING_FULL;
  const ice = pal.snow, stone = ice ? '#c9ced4' : '#7d7a72', stone2 = ice ? '#e4e8ec' : '#9a978d';
  const W = w.well, rings = W ? W.d : 0, digging = !!(W && w.res && w.res.wl0 != null);
  if (digging) { // the shaft open, a dark hole with the clay heaped at the lip
    px(tc, X + 2, Y + 2, '#3d2a19', 4, 4); px(tc, X + 3, Y + 3, '#0e0a07', 2, 2);
    px(tc, X + 1, Y + 7, '#8a7a5a', 3, 1); px(tc, X, Y + 6, '#a08a62', 2, 1);
  } else if (rings && !P.dry && P.l < 0) { // down the well: the water a dark glint far below the stones
    px(tc, X + 2, Y + 2, '#1c1712', 4, 4);
    px(tc, X + 3, Y + 3, ice ? '#8a9aa6' : '#1d3346', 2, 2);
  } else if (P.dry) { // cracked mud between the stones
    px(tc, X + 2, Y + 2, '#6e5638', 4, 4);
    px(tc, X + 2, Y + 3, '#3e2e1e', 2, 1); px(tc, X + 4, Y + 4, '#3e2e1e', 2, 1); px(tc, X + 3, Y + 5, '#3e2e1e'); px(tc, X + 5, Y + 2, '#3e2e1e');
  } else {
    px(tc, X + 2, Y + 2, ice ? '#9aa9b4' : '#5a4630', 4, 4); // muddy bottom showing as it falls
    const n = r > 0.6 ? 4 : r > 0.3 ? 3 : 2, o = (4 - n) >> 1;
    px(tc, X + 2 + o, Y + 2 + o, ice ? '#b8cfdc' : r > 0.3 ? '#3d6f9e' : '#2c4a63', n, n);
    if (r > 0.6 && !ice) px(tc, X + 3, Y + 3, '#7fb0d8');
  }
  for (const [a, b] of [[1, 1], [3, 1], [5, 1], [6, 2], [6, 4], [6, 6], [4, 6], [2, 6], [1, 5], [1, 3]]) px(tc, X + a, Y + b, (a + b) & 2 ? stone : stone2);
  if (rings) { // the well head: the beach stones built up into a low wall round the shaft, closer set for each ring
    const st3 = ice ? '#aeb4ba' : '#5f5c55';
    for (const [a, b] of [[2, 1], [4, 1], [6, 3], [6, 5], [5, 6], [3, 6], [1, 4], [1, 2]]) px(tc, X + a, Y + b, rings >= 2 ? stone2 : stone);
    for (let k = 0; k < Math.min(rings, 4); k++) px(tc, X + 1 + k, Y, st3, 1, 1); // a row of capstones, one for each ring
  }
  if (W && W.sp) { // the sweep: a forked post, a long pole with a stone lashed on the low end and the bucket rope at the other
    px(tc, X - 1, Y + 1, WOOD, 1, 6);
    for (let k = 0; k <= 7; k++) px(tc, X - 4 + k, Y + 5 - Math.floor(k * 0.75), '#a07448');
    px(tc, X - 5, Y + 5, stone, 2, 2);
    px(tc, X + 3, Y, '#cfc3a0', 1, 3); px(tc, X + 3, Y + 3, '#6b4a2e', 2, 1);
  }
  if (!ice && !digging) px(tc, X + 7, Y + 5, P.dry ? '#8a6a3c' : '#4f9a48'); // cress on the bank, brown when the spring fails
  if (P.dry && P.c) { // the day's water, set down in a row by the stones
    const jar = w.techs.includes('pottery');
    for (let k = 0; k < Math.min(4, P.c); k++) px(tc, X + k * 2, Y + 7, jar ? '#a0623a' : '#5a3d24', 1, 1);
  }
  if (P.px != null) {
    const PX0 = P.px * TILE, PY0 = P.py * TILE;
    px(tc, PX0 + 1, PY0 + 2, ice ? '#b8cfdc' : '#1f3f5e', 6, 4); px(tc, PX0 + 2, PY0 + 1, ice ? '#b8cfdc' : '#1f3f5e', 4, 1); px(tc, PX0 + 2, PY0 + 6, ice ? '#b8cfdc' : '#1f3f5e', 4, 1);
    if (!ice) { px(tc, PX0 + 3, PY0 + 3, '#2f5a80', 2, 1); px(tc, PX0 + 6, PY0 + 1, '#5f8f3a', 1, 2); px(tc, PX0 + 7, PY0 + 2, '#6fa044', 1, 3); px(tc, PX0, PY0 + 4, '#5f8f3a', 1, 2); }
  }
}
// the pond beside it: a bowl of bare earth that grows as it is dug, grey with clay while it is trodden, then water that
// draws in from the clay rim as it falls, green when it stands low in the warm, white when it freezes
function pondRows(k, draw) { // an oval filling k of the plot, row by row: (x, y, width)
  const W = S.POND_W * TILE / 2, H = S.POND_H * TILE / 2;
  for (let j = 0; j < H * 2; j++) { const v = (j + 0.5 - H) / (H * k); if (Math.abs(v) < 1) { const hw = Math.round(W * k * Math.sqrt(1 - v * v)); if (hw) draw(W - hw, j, hw * 2); } }
}
function drawPond(pal) {
  const P = w.spring && w.spring.pd;
  if (!P) return;
  const X = P.x * TILE, Y = P.y * TILE, snow = pal.snow, oval = (k, col) => pondRows(k, (x, y, n) => px(tc, X + x, Y + y, col, n, 1));
  if (P.s === 0) { // the scratched ring, then the hole widening inside it, spoil thrown up at the rim
    const k = Math.min(1, S.summary(w).pond.pct / 100);
    oval(1, '#7a6a48'); oval(0.9, pal.grass[0]);
    if (k > 0.03) { oval(0.3 + k * 0.62, '#6b4a2e'); oval(0.2 + k * 0.5, '#4a3220'); }
    for (let i = 0; i < Math.round(k * 9); i++) px(tc, X + Math.floor(S.hash(i, 1, 81) * 22), Y + (i % 2 ? 0 : 15), '#8a6440', 2, 1);
    return;
  }
  const c = clockNow(), r = P.l / S.POND_FULL, stale = S.pondStale(w, c);
  oval(1, snow ? '#d9dde2' : '#8f7c58'); oval(0.9, P.s === 1 ? '#a08a62' : '#6e5c40');
  if (P.s === 1) { for (let i = 0; i < 14; i++) px(tc, X + 4 + Math.floor(S.hash(i, 2, 81) * 16), Y + 3 + Math.floor(S.hash(i, 3, 81) * 10), i % 2 ? '#8a7650' : '#b39b70', 2, 1); return; } // footprints in the clay
  if (r <= 0.01) { for (let i = 0; i < 6; i++) px(tc, X + 6 + Math.floor(S.hash(i, 4, 81) * 11), Y + 4 + Math.floor(S.hash(i, 5, 81) * 8), '#3e2e1e', 2, 1); return; } // cracked mud
  const k = 0.36 + 0.5 * r;
  if (P.ic) { oval(k, '#c4d8e2'); oval(k * 0.7, '#d6e6ee'); px(tc, X + 7, Y + 7, '#f4f9fc', 9, 1); px(tc, X + 9, Y + 10, '#eef5f9', 6, 1); return; }
  oval(k, stale ? '#4a6a3c' : '#2f5a80'); oval(k * 0.68, stale ? '#56783f' : '#3d6f9e');
  if (!stale) { px(tc, X + 9, Y + 5, '#7fb0d8', 3, 1); px(tc, X + 13, Y + 9, '#6a9cc6', 2, 1); }
  if (w.t - P.dn > S.TICKS_PER_YEAR / 2 && !snow) for (const [a, b] of [[2, 4], [3, 3], [20, 11], [21, 10], [19, 13]]) px(tc, X + a, Y + b - 1, c.season === 3 || c.season === 2 ? '#a8935a' : '#5f8f3a', 1, 2); // reeds have found it
}
// every duck on the pond, at the pool or on the walk between them, in tiles: k 0 drake, 1 duck, 2 duckling, still on the
// nest or not, and which way it looks. Both looks draw from this.
function duckSpots(frac, now) {
  const o = S.ducksAt(w), out = [];
  if (!o) return out;
  const nests = o.st === 'nest' ? o.d >> 1 : 0, P = w.spring.pd;
  if (o.st === 'walk') { // the duck first, the ducklings in a line, the drake last
    const f = Math.min(1, frac), dx = o.x - o.px, dy = o.y - o.py, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, x0 = o.px + dx * f, y0 = o.py + dy * f, n = o.k + o.d;
    for (let i = 0; i < n; i++) {
      const back = i * 0.26, wag = Math.sin(now / 160 + i * 1.7) * 0.05;
      out.push({ x: x0 - ux * back - uy * wag, y: y0 - uy * back + ux * wag, k: i === 0 ? 1 : i <= o.k ? 2 : (i - o.k) % 2 ? 0 : 1, dir: ux < 0 ? -1 : 1, walk: true });
    }
    return out;
  }
  const rx = o.st === 'pool' ? 0.3 : 0.62, ry = o.st === 'pool' ? 0.18 : 0.31, low = o.st === 'pool' ? 1 : 0.45 + 0.55 * Math.min(1, P.l / S.POND_FULL);
  for (let i = 0; i < o.d; i++) {
    if (i % 2 && i >> 1 < nests) { out.push({ x: P.x + 0.3 + (i >> 1) * 2.15, y: P.y + 0.55 + (i >> 1) * 0.9, k: 1, dir: 1, nest: true }); continue; } // in the reeds
    const q = now / 9000 - i * (o.d > 4 ? 6.28 / o.d : 0.55), r = low * (1 + (i % 3) * 0.25);
    out.push({ x: o.x + Math.cos(q) * rx * r, y: o.y + Math.sin(q) * ry * r, k: i % 2, dir: Math.sin(q) > 0 ? -1 : 1 });
  }
  for (let i = 0; i < o.k; i++) { const q = now / 9000 - 1.2 - i * 0.42, r = low * (i % 2 ? 1.2 : 0.95); out.push({ x: o.x + Math.cos(q) * rx * r, y: o.y + Math.sin(q) * ry * r, k: 2, dir: Math.sin(q) > 0 ? -1 : 1 }); }
  return out;
}
const ducksOut = (hf) => hf >= 5 && hf <= 21;
function drawDucks(frac, hf, now) {
  if (!ducksOut(hf)) return;
  for (const o of duckSpots(frac, now)) {
    const x = Math.round(o.x * TILE), y = Math.round(o.y * TILE);
    if (o.k === 2) { px(sc, x, y, '#e8cf6a'); continue; }
    if (o.nest) px(sc, x - 2, y + 1, '#a8935a', 5, 1);
    px(sc, x - 1, y, o.k ? '#8a6a44' : '#b9b4aa', 3, 1); px(sc, x + o.dir, y - 1, o.k ? '#7a5a36' : '#2f7a4a'); px(sc, x + o.dir * 2, y - 1, '#e0a63a');
  }
}
// what the ducks are doing, in a line; '' when there are none
function duckWords() {
  const o = S.ducksAt(w);
  if (!o) return '';
  const D = w.spring.pd.du, kids = o.k ? ` and ${o.k} ${o.k === 1 ? 'duckling' : 'ducklings'}` : '';
  return o.st === 'walk' ? `<span class="fest">${o.d} ducks${kids} walking to the pool in the woods</span>`
    : o.st === 'pool' ? `<span class="fest">${o.d} ducks${kids}, walked over from the pond when it ran dry</span>`
    : o.st === 'nest' ? `<span class="fest">${o.d > 2 ? 'two ducks sitting' : 'a duck sitting'} on ${D.e} eggs in the reeds</span>` : `<span class="fest">${o.d} ducks${kids} on the water</span>`;
}
const duckStory = () => { const D = w.spring.pd.du; return D.n ? ` · ducks since ${when(D.at)}${D.nm ? `, first seen by ${esc(D.nm)}` : ''}${D.fl ? ` · ${D.fl} raised here` : ''}${D.mt ? ` · they ate the midges on ${D.mt} ${D.mt === 1 ? 'night' : 'nights'}` : ''}` : ''; };
const duckWalkAt = (mx, my, frac) => { const o = S.ducksAt(w); return !!o && o.st === 'walk' && Math.hypot(o.px + (o.x - o.px) * frac - mx, o.py + (o.y - o.py) * frac - my) < 1; };
const duckWalkTip = () => `<b>Ducks</b><br>${duckWords()}<br><span class="m">the pond is down to the mud</span>`;
const pondWork = (P) => `<span class="fest">${P.s ? 'treading clay into' : 'digging'} the pond (${P.pct}%)</span>`;
const pondAt = (mx, my) => { const P = w.spring && w.spring.pd; return !!P && mx >= P.x && mx < P.x + S.POND_W && my >= P.y && my < P.y + S.POND_H; };
function pondTip() {
  const s = S.summary(w), P = s.pond, by = P.by ? `thought of by ${esc(P.by)} ${when(P.at)}` : `begun ${when(P.at)}`;
  if (P.s < 2) return `<b>${P.s ? 'Pond, being lined with clay' : 'Pond, being dug'}</b><br><span class="fest">${P.pct}% ${P.s ? 'trodden' : 'dug'}${P.hands ? ` · ${P.hands} at it` : ''}</span><br><span class="m">${by}</span>`;
  const now = P.l < 1 && !P.drawn ? 'new clay, waiting for the rain' : P.l < 1 ? '<span class="bad">drawn down to the mud</span>' : P.ice ? `<span class="fest">frozen over${P.sliders ? ` · ${P.sliders} sliding on it` : ''}</span>` : P.stale ? (P.ducks.s > 0 && P.ducks.s < 4 ? '<span class="fest">low and green, but the ducks eat the midges out of it</span>' : '<span class="bad">low and green, and the midges are in it</span>') : s.springDry ? '<span class="fest">the jars are filled here while the well is dry</span>' : 'rain kept for the dry of the year';
  const du = S.ducksAt(w), dw = du && du.st !== 'pool' && du.st !== 'walk' ? `${duckWords()}<br>` : '';
  return `<b>The pond</b> · ${P.full}% full<br>${now}<br>${dw}<span class="m">${by} · ${P.drawn.toLocaleString()} ${P.drawn === 1 ? 'load' : 'loads'} drawn in dry spells${P.emptied ? ` · drawn empty ${P.emptied}x` : ''}${duckStory()}</span>`;
}
// the spring and well in a line: right-now trouble or digging first, then how full it is and its story
function waterNow(s) {
  const P = w.spring, floor = -s.wellRings * S.WELL_RING;
  const full = Math.max(0, Math.min(100, Math.round(((P.l - floor) / (S.SPRING_FULL - floor)) * 100)));
  const now = P.dry ? `<span class="bad">${s.wellRings ? 'the well is dry' : 'the spring is dry'}${s.springCarrying ? ` · ${s.springCarrying} carrying from the ${s.pond && s.pond.l >= 1 && s.pond.s === 2 ? 'pond' : 'pool'}` : ''}</span>${s.eaves && s.eaves.now ? ` · <span class="fest">${s.eaves.now} ${s.eaves.now === 1 ? 'load' : 'loads'} of rain under the eaves</span>` : ''}${s.pond && s.pond.s < 2 ? ` · ${pondWork(s.pond)}` : ''}`
    : s.wellDigging ? `<span class="fest">${s.wellDigging} digging ring ${s.wellRings + 1} of the well (${s.wellDug}%)</span>` : s.pond && s.pond.s < 2 ? pondWork(s.pond) : s.pond && s.pond.sliders ? `<span class="fest">${s.pond.sliders} sliding on the pond</span>` : s.pond && (s.pond.ducks.cur || s.pond.ducks.k) ? duckWords() : '';
  const story = `${P.dry ? '' : `${full}% full · `}${s.wellRings ? `well ${s.wellRings} ${s.wellRings === 1 ? 'ring' : 'rings'} deep (${S.WELL_DEPTHS[s.wellRings]})` : s.well ? 'to be dug down into a well' : 'no well'}` +
    `${s.pond && s.pond.s === 2 ? ` · pond ${s.pond.full}% full${s.pond.drawn ? `, ${s.pond.drawn.toLocaleString()} loads drawn` : ''}` : ''} · failed ${s.springFailed}x${s.springDryYear ? ` · ${s.springDryYear} dry ${s.springDryYear === 1 ? 'day' : 'days'} this year` : ''}${s.springLoads ? ` · ${s.springLoads.toLocaleString()} loads carried` : ''}${s.eaves ? ` · ${s.eaves.all.toLocaleString()} caught under the eaves since ${esc(s.eaves.nm)} held out a jar` : ''}${s.wellCaves ? ` · ${s.wellCaves} ${s.wellCaves === 1 ? 'cave-in' : 'cave-ins'}` : ''}${s.wellHit ? ` · struck water ${s.wellHit}x in a drought` : ''}`;
  return { now, story };
}
function springAt(mx, my) {
  const P = w.spring;
  if (!P) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return x === P.x && y === P.y ? 'spring' : P.px != null && x === P.px && y === P.py ? 'pool' : null;
}
// on warm days the bees go in and out: a few circling the door, the rest flying off to the flowers and back.
// While someone is taking the honey, smoke drifts off the brand and the bees boil out round the log.
function drawBees(hf, now) {
  for (const b of beeSpots(hf, now)) {
    if (b.wisp != null) px(sc, Math.round(b.x), Math.round(b.y), `rgba(200,200,195,${(0.7 * (1 - b.wisp)).toFixed(2)})`, 2, 1);
    else px(sc, Math.round(b.x), Math.round(b.y), b.col);
  }
}
function beeSpots(hf, now) { // every bee on the wing and every wisp of smoke, in px, with the log h it belongs to
  const out = [];
  if (!w.bees) return out;
  const c = clockNow(), wx = wxNow();
  const takers = w.people.filter((p) => p.task && p.task.k === 'honey');
  const fly = c.season < 3 && c.doy >= 20 && c.doy <= 230 && hf >= 8 && hf < 19 && (wx === 'clear' || wx === 'heat');
  for (let k = 0; k < w.bees.h.length; k++) {
    const h = w.bees.h[k];
    if (!h.a) continue;
    const X = h.x * TILE + 4, Y = h.y * TILE + 5;
    const smoke = takers.some((p) => Math.abs(p.x - h.x - 0.5) < 1.5 && Math.abs(p.y - h.y - 0.5) < 1.5);
    if (smoke) for (let i = 0; i < 4; i++) { // grey wisps rising off the brand
      const ph = ((now / 900 + i / 4) % 1);
      out.push({ h, x: X + 4 + Math.sin(now / 300 + i) * 1.5, y: Y - 1 - ph * 9, wisp: ph });
    }
    if (!fly && !smoke) continue;
    const n = smoke ? 10 : 3 + Math.min(4, Math.floor(h.c / 15));
    for (let i = 0; i < n; i++) {
      const s1 = S.hash(k, i, 61), s2 = S.hash(k, i, 62);
      let bx, by;
      if (smoke || i < 3) { // circling close to the door
        const r = smoke ? 3 + s1 * 6 : 1.5 + s1 * 2.5, a = now / (smoke ? 160 : 260 + s2 * 200) + s2 * 6.28;
        bx = X + Math.cos(a) * r; by = Y - 1 + Math.sin(a * 1.3) * r * 0.6;
      } else { // out to the flowers along a wavering line, and back
        const per = 3000 + s1 * 3000, ph = ((now + s2 * per) % per) / per, out = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        const a = s2 * 6.28, d = (10 + s1 * 18) * out;
        bx = X + Math.cos(a) * d + Math.sin(now / 90 + i) * 0.8; by = Y - 2 + Math.sin(a) * d * 0.7 + Math.cos(now / 110 + i) * 0.8;
      }
      out.push({ h, x: bx, y: by, col: (i + Math.floor(now / 120)) % 3 ? '#f2cd4c' : '#3a2a10' });
    }
  }
  return out;
}
// midges: on warm evenings and at first light a cloud of specks dances over water that has stood long enough to go stale
function drawMidges(hf, now) {
  if (!w.wet || !w.wet.on) return;
  const c = clockNow(), wx = wxNow();
  if (!S.agueSeason(c) || !((hf >= 17.5 && hf < 22) || (hf >= 4.5 && hf < 8)) || wx === 'rain' || wx === 'storm' || wx === 'cold' || wx === 'snow') return;
  for (const f of w.fields) {
    if (f.wl == null || f.wl < S.AGUE_BREEDS || f.sa != null) continue;
    const X = f.x * TILE + 4, Y = f.y * TILE + 2;
    for (let i = 0; i < 9; i++) {
      const s1 = S.hash(f.id, i, 71), s2 = S.hash(f.id, i, 72);
      const a = now / (420 + s1 * 380) + s2 * 6.28, r = 1 + s1 * 2.5;
      const mx = X + Math.cos(a) * r + Math.sin(now / 70 + i * 2) * 0.6, my = Y + Math.sin(a * 1.7) * r * 0.5 - (i % 3) - Math.sin(now / 900 + s2 * 5);
      px(sc, Math.round(mx), Math.round(my), i % 3 ? 'rgba(20,24,22,0.85)' : 'rgba(150,160,150,0.55)');
    }
  }
}
// snowmen on the green: three stacked balls with pebble eyes, a carrot-brown stick nose and twig arms;
// one named after a hunter holds a spear, after the wolf-slayer wears a cloak of bracken. In spring
// they lean, lose their heads and shrink into a dark wet patch.
const SNOW_W = '#eef3f7', SNOW_SH = '#c4cdd6', TWIG = '#6e4a2a';
function drawSnowmen() {
  if (!w.snow) return;
  for (const m of w.snow.men) {
    if (m.s < 1) continue;
    const X = m.x * TILE, Y = m.y * TILE, lean = m.m ? 1 : 0;
    if (m.m) px(tc, X, Y + 7, '#5d6a74', 7, 1); // meltwater
    px(tc, X + 2, Y + 5, SNOW_W, 3, 1); px(tc, X + 1, Y + 6, SNOW_W, 5, 1); px(tc, X + 2, Y + 7, SNOW_SH, 3, 1);
    if (m.s >= 2) {
      px(tc, X + 2 + lean, Y + 3, SNOW_W, 3, 2); px(tc, X + 4 + lean, Y + 4, SNOW_SH);
      if (!m.m) { px(tc, X + 1, Y + 3, TWIG); px(tc, X, Y + 2, TWIG); px(tc, X + 5, Y + 3, TWIG); px(tc, X + 6, Y + 2, TWIG); }
      if (m.nm && m.nm.endsWith('Wolf-slayer')) px(tc, X + 2 + lean, Y + 3, '#7a6a4a', 3, 1);
    }
    if (m.s >= 3) {
      px(tc, X + 3 + lean * 2, Y + 1, SNOW_W, 2, 2);
      px(tc, X + 3 + lean * 2, Y + 1, '#2a2a2a'); px(tc, X + 5 + lean * 2, Y + 2, '#c8743a');
      if (m.nm && /Hunter|Finder/.test(m.nm)) px(tc, X + 6, Y, m.nm.endsWith('Finder') ? '#5a3a22' : '#8a6a44', 1, 6);
      if (m.nm && m.nm.endsWith('Reaper')) px(tc, X + 3, Y, '#d2b25a', 2, 1);
    }
  }
}
// a stranded whale lies along the shore, half in the surf: a dark grey back, a pale belly and a tail fluke.
// As it is cut up the flesh shows red from the head end, with white ribs through it; once it turns, it goes
// a sickly green. Afterwards only the ribs stand on the sand, a spine with curved bones off it, greying with the years.
const WHALE = [
  '....GGGGGGGG...',
  '..GGggggggggG.T',
  '.Gegggggggggggt',
  'Gwwwwgggggggg.T',
  '.wwwwwwwwwGG...',
];
const WHALE_COL = { G: '#323b46', g: '#4f5a67', w: '#8f99a3', t: '#323b46', T: '#2a323c', e: '#11151a' };
const WHALE_ROT = { G: '#3c4636', g: '#5a644a', w: '#8e9478', t: '#3c4636', T: '#343d30', e: '#11151a' };
const RIBS = [
  '....b.b.b.b....',
  '..b.b.b.b.b.b..',
  '.BB.b.b.b.b.b..',
  'BBBbbbbbbbbbbbb',
  '.B..........b.b',
];
function whaleSpots() { // [x, y, dx, dy, ...] of the whale and every skeleton, in map pixels at the top-left of the sprite
  const out = [];
  const at = (o) => {
    const vert = o.dx !== 0, X = o.x * TILE + 4 + o.dx * 3, Y = o.y * TILE + 4 + o.dy * 2;
    return vert ? { X: X - 2, Y: Y - 7, vert } : { X: X - 7, Y: Y - 2, vert };
  };
  if (w.whale) {
    for (const b of w.whale.bones) out.push({ ...at(b), o: b, bone: true });
    if (w.whale.cur) out.push({ ...at(w.whale.cur), o: w.whale.cur, bone: false });
  }
  return out;
}
function drawWhales() {
  for (const s of whaleSpots()) {
    const o = s.o, flip = (o.x + o.y) & 1; // which way the head points
    const put = (rows, colOf) => {
      for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) {
        const sk = flip ? 14 - k : k, ch = rows[r][sk]; // sk counts from the head
        const col = ch !== '.' && colOf(ch, sk, r);
        if (!col) continue;
        if (s.vert) px(tc, s.X + r, s.Y + k, col); else px(tc, s.X + k, s.Y + r, col);
      }
    };
    if (s.bone) {
      const old = (w.t - o.t) / S.TICKS_PER_YEAR, c = old > 20 ? '#8f8c80' : old > 6 ? '#b4ae9c' : '#d8d0bc';
      put(RIBS, () => c);
      continue;
    }
    const pal = o.rot ? WHALE_ROT : WHALE_COL, cut = Math.round((1 - o.m / o.m0) * 13); // columns flensed from the head end
    put(WHALE, (ch, k) => (k < cut + 1 && ch !== 'e' ? ((k & 1) && ch !== 'w' ? '#e2d8c2' : o.rot ? '#6e4a36' : '#9a3a30') : pal[ch]));
  }
}
// storm weed heaped along the tide line of the strand by the fields: more clumps the more is lying there
function wrackTiles() {
  const R = w.muck && w.muck.wr;
  if (!R || R.a < 0.5 || !w.shore) return null;
  const out = [];
  for (const i of w.shore) { const x = i % S.MAP, y = (i - x) / S.MAP; if ((x - R.x) ** 2 + (y - R.y) ** 2 <= 6.5) out.push([x, y]); }
  out.sort((a, b) => ((a[0] - R.x) ** 2 + (a[1] - R.y) ** 2) - ((b[0] - R.x) ** 2 + (b[1] - R.y) ** 2) || a[1] - b[1] || a[0] - b[0]);
  return out.length ? { R, out } : null;
}
function drawWrack() {
  const t = wrackTiles();
  if (!t) return;
  const n = Math.min(36, Math.ceil(t.R.a * 3));
  for (let k = 0; k < n; k++) {
    const [x, y] = t.out[k % t.out.length], hh = S.hash(x * 5 + k, y * 3 + k, 97);
    const X = x * TILE + ((hh * 7) | 0), Y = y * TILE + (((hh * 97) | 0) % 7);
    px(tc, X, Y, k % 3 ? WEED : WEED_LT, k % 4 ? 2 : 1, 1);
    if (k % 5 === 0) px(tc, X + 1, Y + 1, '#2c3414');
  }
}
function wrackAt(mx, my) {
  const t = wrackTiles();
  if (!t) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return t.out.some(([a, b]) => a === x && b === y) ? t.R : null;
}
function whaleAt(mx, my) {
  const X = mx * TILE, Y = my * TILE;
  return whaleSpots().reverse().find((s) => X >= s.X && Y >= s.Y && X < s.X + (s.vert ? 5 : 15) && Y < s.Y + (s.vert ? 15 : 5)) || null;
}
// a wreck on the sand: the split sides of a plank boat with its ribs showing, a snapped mast and a rag of hide sail.
// While it is fresh someone may lie in the surf beside it, face down. Once the planks are dragged up only the keel and
// the ribs stay, greying with the years.
const HULL = [
  '..r..r..r..',
  '.PPPPPPPPm.',
  'PpppppppPPm',
  '.PPPPPPP..s',
];
const HULK = [
  '..r..r..r..',
  '.r..r..r..r',
  'KKKKKKKKKK.',
  '.r..r..r...',
];
const HULL_COL = { P: '#6a4a2c', p: '#3a281a', r: '#8a6a44', m: '#5a3e26', s: '#b8ad92', K: '#5a3e26' };
const HULK_AGE = [{ r: '#8a6a44', K: '#5a3e26' }, { r: '#8a7a64', K: '#5e5044' }, { r: '#8f8a80', K: '#6a655e' }]; // weathering grey
function wreckSpots() {
  const W = w.wreck, out = [];
  if (!W) return out;
  const at = (o) => {
    const vert = o.dx !== 0, X = o.x * TILE + 4 + o.dx * 2, Y = o.y * TILE + 4 + o.dy * 2;
    return vert ? { X: X - 2, Y: Y - 5, vert } : { X: X - 5, Y: Y - 2, vert };
  };
  for (const h of W.hulks) out.push({ ...at(h), o: h, old: true });
  if (W.cur) out.push({ ...at(W.cur), o: W.cur, old: false });
  return out;
}
// tracks in the snow: a dotted line of prints behind every beast since the snow stopped, fading over a day and
// a half. Wolves leave staggered pads, deer neat paired slots, a boar a dragged trough, a bear big blots.
const TRACK_COL = [[66, 76, 90], [84, 66, 50], [104, 88, 74], [66, 76, 90], [58, 50, 44]];
function drawTracks(c, cover) {
  eachPrint(cover, (X, Y, ox, oy, side, k, col) => {
    if (k === 4) px(tc, X + ox, Y + oy, col, 2, 2);
    else if (k === 1) px(tc, X, Y, col, side ? 3 : 1, side ? 1 : 3);
    else if (k === 2) { px(tc, X + ox, Y + oy, col); px(tc, X + ox + (side ? 1 : 0), Y + oy + (side ? 0 : 1), col); }
    else px(tc, X + ox, Y + oy, col);
  });
}
function eachPrint(cover, draw) {
  if (!w.trk || !w.trk.pr.length || !S.trkFresh(w)) return;
  for (const e of w.trk.pr) {
    const [, x0, y0, x1, y1, k, t] = e, age = w.t - t;
    const [r, g, b] = TRACK_COL[k], al = age < 12 ? 0.7 : age < 24 ? 0.48 : 0.28;
    const col = `rgba(${r},${g},${b},${al})`;
    const X0 = x0 * 2, Y0 = y0 * 2, dx = x1 * 2 - X0, dy = y1 * 2 - Y0; // quarter tiles to pixels
    const len = Math.sqrt(dx * dx + dy * dy), n = Math.floor(len / (k === 2 ? 2.5 : 3));
    const side = Math.abs(dx) > Math.abs(dy); // stagger the prints across the line of travel
    for (let s = 1; s <= n; s++) {
      const X = Math.round(X0 + (dx * s) / n), Y = Math.round(Y0 + (dy * s) / n);
      const tx = X >> 3, ty = Y >> 3;
      if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
      const tt = w.tiles[ty * N + tx];
      if (tt !== S.T.GRASS && tt !== S.T.SAND) continue; // under the trees and on the fields the snow is broken anyway
      if (!snowAt(cover, tx, ty)) continue; // bare ground keeps no print
      const o = (s + e[0]) & 1 ? 1 : -1;
      draw(X, Y, side ? 0 : o, side ? o : 0, side, k, col);
    }
  }
}
function drawWrecks() {
  for (const s of wreckSpots()) {
    const o = s.o, flip = (o.x * 3 + o.y) & 1, rows = s.old ? HULK : HULL;
    const yrs = s.old ? (w.t - o.t) / S.TICKS_PER_YEAR : 0, pal = s.old ? HULK_AGE[yrs > 12 ? 2 : yrs > 4 ? 1 : 0] : HULL_COL;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) {
      const ch = rows[r][flip ? 10 - k : k];
      if (ch === '.') continue;
      const col = pal[ch];
      if (s.vert) px(tc, s.X + r, s.Y + k, col); else px(tc, s.X + k, s.Y + r, col);
    }
    if (s.old || o.id != null || o.st === 'done') continue;
    // the castaway, face down at the edge of the surf, one arm flung out
    const X = Math.round(o.cx * TILE) - 2, Y = Math.round(o.cy * TILE) - 1, dead = !o.live;
    px(tc, X, Y, dead ? '#b8b4a8' : '#d9b89a'); px(tc, X + 1, Y, '#2e2620');
    px(tc, X + 1, Y + 1, '#3e5566', 3, 1); px(tc, X + 4, Y + 1, '#2e3a44', 2, 1); px(tc, X - 1, Y + 1, dead ? '#b8b4a8' : '#d9b89a');
    px(tc, X - 2, Y + 2, 'rgba(235,242,250,0.55)', 8, 1); // the wash running up round them
  }
}
function wreckAt(mx, my) {
  const X = mx * TILE, Y = my * TILE;
  return wreckSpots().reverse().find((s) => X >= s.X - 2 && Y >= s.Y - 2 && X < s.X + (s.vert ? 6 : 13) && Y < s.Y + (s.vert ? 13 : 6)) || null;
}
// scarecrows in the fields: a pole with a crossbar, a straw head under a dark hat and an old hide (or a straw
// coat) hung on the arms, tufts of straw at the ends. One the rooks have found out has a rook sitting on its head.
function drawScarecrows(pal) {
  const C = w.crow;
  if (!C || !C.m) return;
  for (const s of C.m) {
    if (s.x == null) continue;
    const X = s.x * TILE, Y = s.y * TILE, coat = s.hd ? '#8a6a44' : '#c9ad62';
    px(tc, X + 4, Y + 2, '#6e4a2a', 1, 6); // the upright, driven into the earth
    px(tc, X + 1, Y + 3, '#7a5a36', 7, 1); // the arms
    px(tc, X + 1, Y + 4, '#e0c878'); px(tc, X + 7, Y + 4, '#e0c878'); // straw hands
    px(tc, X + 3, Y + 4, coat, 3, 2); px(tc, X + 2, Y + 4, coat, 1, 1); px(tc, X + 6, Y + 4, coat, 1, 1);
    px(tc, X + 3, Y + 6, coat); px(tc, X + 5, Y + 6, coat); // ragged hem
    px(tc, X + 3, Y + 1, '#d9c79a', 3, 2); px(tc, X + 4, Y + 2, '#2a2a2a'); // the straw head
    px(tc, X + 2, Y + 1, pal.snow ? '#e8eef2' : '#3a2c20', 5, 1); px(tc, X + 3, Y, pal.snow ? '#e8eef2' : '#3a2c20', 3, 1); // a hat (white with snow)
    if (s.d <= 0) { px(tc, X + 3, Y - 2, ROOK, 3, 2); px(tc, X + 4, Y - 2, ROOK_HI); px(tc, X + 6, Y - 2, ROOK); px(tc, X + 7, Y - 1, ROOK_BILL); } // a rook on the hat
  }
}
// the standing stones: grey boulders heaped on the shore, a ring of stakes on the grass, and each raised stone
// a tall grey slab with a lit edge, a shadowed edge and a spot of lichen (a cap of snow in winter). The stone on
// the move is drawn over the terrain each frame (drawHaul) so it slides between the hours.
const STONE_LT = '#c4bfb4', STONE_MID = '#97928a', STONE_DK = '#66625c';
function drawStones(pal) {
  const R = w.stones;
  if (!R) return;
  const BX = R.sx * TILE, BY = R.sy * TILE;
  px(tc, BX + 1, BY + 4, STONE_DK, 3, 2); px(tc, BX + 1, BY + 4, STONE_MID, 2, 1);
  px(tc, BX + 5, BY + 5, STONE_DK, 2, 2); px(tc, BX + 5, BY + 5, STONE_LT);
  if (R.s.length + (R.cur ? 1 : 0) < S.STONE_RING.length - 1) { px(tc, BX + 3, BY + 1, STONE_MID, 3, 2); px(tc, BX + 3, BY + 1, STONE_LT); } // the heap goes down as the ring fills
  const up = new Map(R.s.map((o) => [o.k, o]));
  for (let k = 0; k < S.STONE_RING.length; k++) {
    const [ox, oy] = S.STONE_RING[k], X = (R.cx + ox) * TILE, Y = (R.cy + oy) * TILE;
    if (!up.has(k)) { // a stake where a stone will stand (the open pit, once this one is on its way)
      if (R.cur && R.cur.k === k) { px(tc, X + 2, Y + 5, '#4a3a28', 4, 2); px(tc, X + 6, Y + 5, '#7a6448', 2, 2); }
      else { px(tc, X + 4, Y + 4, '#7a5a36', 1, 3); px(tc, X + 4, Y + 4, '#a07c4e'); }
      continue;
    }
    const tall = 5 + (k % 3), top = Y + 7 - tall;
    px(tc, X + 2, Y + 7, 'rgba(0,0,0,0.28)', 6, 1); // its shadow on the grass
    px(tc, X + 3, top, STONE_MID, 3, tall); px(tc, X + 3, top, STONE_LT, 1, tall); px(tc, X + 5, top + 1, STONE_DK, 1, tall - 1);
    px(tc, X + 4, top - 1, STONE_MID); // a rounded crown
    px(tc, X + 4, top + 2 + (k % 2), '#9aa36a'); // lichen
    if (pal.snow) px(tc, X + 3, top - (k % 2 ? 0 : 1), '#eef3f7', 3, 1);
  }
}
function drawHaul(frac) {
  const C = w.stones && w.stones.cur;
  if (!C) return null;
  const x = C.px + (C.x - C.px) * frac, y = C.py + (C.y - C.py) * frac;
  const X = sub(x * TILE), Y = sub(y * TILE);
  const raising = C.x === S.stoneSlot(w.stones, C.k)[0] && C.y === S.stoneSlot(w.stones, C.k)[1] && C.up > 0;
  if (raising) { // tipped into the pit and coming up on the ropes and props
    const tall = 2 + Math.round((C.up / S.STONE_UP) * 4);
    px(sc, X - 3, Y + 1, '#4a3a28', 3, 2); // the spoil from the pit
    px(sc, X, Y + 2 - tall, STONE_MID, 3, tall); px(sc, X, Y + 2 - tall, STONE_LT, 1, tall);
    px(sc, X + 3, Y + 1 - tall, '#7a5a36', 1, tall + 1); // a prop
  } else { // lying on its side on two log rollers
    px(sc, X - 3, Y + 1, '#6e4a2a', 1, 2); px(sc, X + 3, Y + 1, '#6e4a2a', 1, 2);
    px(sc, X - 4, Y - 2, STONE_MID, 9, 3); px(sc, X - 4, Y - 2, STONE_LT, 8, 1); px(sc, X - 4, Y, STONE_DK, 9, 1);
    if (C.w < S.STONE_LEVER) px(sc, X + 4, Y - 4, '#8a6a44', 1, 4); // a lever under it
  }
  // ropes out to everyone leaning on them
  for (const p of w.people) {
    if (!p.task || p.task.k !== 'stone' || !p.task.pull || p.asleep) continue;
    const hx = p.px + (p.x - p.px) * fw(p, frac), hy = p.py + (p.y - p.py) * fw(p, frac);
    const dx = hx - x, dy = hy - y, n = Math.min(12, Math.ceil(Math.sqrt(dx * dx + dy * dy) * 4));
    for (let i = 1; i < n; i++) px(sc, sub((x + (dx * i) / n) * TILE), sub((y + (dy * i) / n) * TILE) - 1, 'rgba(214,196,150,0.75)');
  }
  return { x, y };
}
// the dead on the way to the burying ground: a woven hurdle on the bearers' shoulders and a figure wrapped in pale
// cloth on it, a sprig laid on top in the green months. A baby is a small bundle in someone's arms.
const SHROUD = '#e6dcc6', SHROUD_DK = '#b8ab90';
function bierSpots(frac) { // where each of the dead is now, in tiles
  const B = w.street && w.street.bi;
  if (!B || !B.be.length || B.st === 3 && B.x === B.px && B.y === B.py) return [];
  const x = B.px + (B.x - B.px) * frac, y = B.py + (B.y - B.py) * frac;
  return B.dead.map((D, i) => ({ bier: D, x: x - B.ux * i * 1.1, y: y - B.uy * i * 1.1, flat: Math.abs(B.ux) > Math.abs(B.uy) }));
}
function drawBier(frac) {
  const spots = bierSpots(frac), green = clockNow().season < 2;
  for (const o of spots) {
    if (o.bier.a < 2) continue; // drawn over the one who carries it
    const X = sub(o.x * TILE), Y = sub(o.y * TILE) - 1, L = o.bier.a < 12 ? 2 : 3;
    if (o.flat) {
      px(sc, X - L - 1, Y, '#7a5a36', L * 2 + 2, 2); px(sc, X - L, Y - 1, SHROUD, L * 2, 1); px(sc, X - L, Y, SHROUD_DK, L * 2, 1);
      if (green) px(sc, X, Y - 1, '#7fb45a');
    } else {
      px(sc, X - 1, Y - L - 1, '#7a5a36', 2, L * 2 + 2); px(sc, X - 1, Y - L, SHROUD, 1, L * 2); px(sc, X, Y - L, SHROUD_DK, 1, L * 2);
      if (green) px(sc, X - 1, Y, '#7fb45a');
    }
  }
  return spots;
}
// lovers across the thorn branch: out after dark (21:00 to midnight) while both houses sleep, sat close under one
// cloak among the standing stones or on the beach; now and then one head comes down on the other's shoulder
function trystNow() {
  const L = S.loveNight(w);
  if (!L) return null;
  const c = S.clock(Math.max(0, w.t - 1));
  if (c.day !== L.on || c.hour < 21) return null;
  const f = w.people.find((p) => p.id === L.f), m = w.people.find((p) => p.id === L.m);
  return f && m && f.asleep && m.asleep ? { L, f, m } : null;
}
function drawTryst(shown, now) {
  const T = trystNow();
  if (!T) return;
  const { L, f, m } = T, X = sub(L.x * TILE), Y = sub(L.y * TILE);
  const lean = Math.floor(now / 3200 + L.f) % 3 === 0 ? 1 : 0;
  px(sc, X - 2, Y, '#f1c9a5'); px(sc, X + 1 - lean, Y + lean, '#f1c9a5'); // two heads, close
  px(sc, X - 3, Y + 1, '#5e4e40', 6, 1); px(sc, X - 3, Y + 2, '#4e4034', 6, 1); // one cloak round both
  px(sc, X - 3, Y + 3, '#3a3026', 6, 1);
  shown.push({ p: f, x: L.x - 0.2, y: L.y }); shown.push({ p: m, x: L.x + 0.2, y: L.y });
}
function stoneAt(mx, my) {
  const R = w.stones;
  if (!R) return null;
  for (const o of R.s) { const [sx, sy] = S.stoneSlot(R, o.k); if (Math.abs(mx - sx) < 0.5 && my > sy - 1.2 && my < sy + 0.5) return { o }; }
  if (Math.abs(mx - (R.sx + 0.5)) < 0.6 && Math.abs(my - (R.sy + 0.5)) < 0.6) return { shore: true };
  if (Math.hypot(mx - R.cx - 0.5, my - R.cy - 0.5) < 2.6) return { ring: true };
  return null;
}
function scarecrowAt(mx, my) {
  const C = w.crow;
  if (!C || !C.m) return null;
  return C.m.find((s) => s.x != null && mx >= s.x && mx < s.x + 1 && my >= s.y - 0.25 && my < s.y + 1) || null;
}
function snowmanAt(mx, my) {
  if (!w.snow) return null;
  return w.snow.men.find((m) => m.s >= 1 && mx >= m.x && mx < m.x + 1 && my >= m.y && my < m.y + 1) || null;
}
// hawthorn hedges on the outer edges of each hedged block: a row of twigs the first year, then little
// bushes, then a thick dark wall two pixels deep. Grown thorn flowers white in late spring, carries red
// haws in autumn and stands bare and purple-brown in winter.
function drawHedges(pal, season) {
  if (!w.hedge) return;
  const hedged = new Set();
  for (const f of w.fields) if (f.hg != null) hedged.add(f.y * S.MAP + f.x);
  if (!hedged.size) return;
  const doy = S.clock(w.t).doy;
  for (const f of w.fields) {
    if (f.hg == null) continue;
    const X = f.x * TILE, Y = f.y * TILE, age = (w.t - f.hg) / S.HEDGE_GROW;
    const open = (ax, ay) => !hedged.has((f.y + ay) * S.MAP + f.x + ax);
    const edges = [];
    if (open(0, -1)) edges.push([0, 0, 1, 0, 0, 1]);   // x0, y0, step x, step y, inward x, inward y
    if (open(0, 1)) edges.push([0, 7, 1, 0, 0, -1]);
    if (open(-1, 0)) edges.push([0, 0, 0, 1, 1, 0]);
    if (open(1, 0)) edges.push([7, 0, 0, 1, -1, 0]);
    const bare = season === 3, leaf = bare ? '#4a3a3e' : age < 1 ? '#5e8a3e' : '#2f5a2a', dark = bare ? '#33282c' : '#22421e';
    const holey = f.gp != null && w.t >= f.gp;
    const laid = f.ly != null && w.t - f.ly < S.HEDGE_GROW / 3; // the first year after laying: bent stems and stakes
    for (const [x0, y0, sx, sy, ix, iy] of edges) {
      for (let k = 0; k < 8; k++) {
        const ex = X + x0 + sx * k, ey = Y + y0 + sy * k, hh = S.hash(f.x * 8 + k, f.y * 8 + x0 + y0, 41);
        if (laid) { // stems bent down along the line, a stake every few, green shoots once the leaf is out
          if (k % 3 === 1) { px(tc, ex, ey, '#8a6a44'); px(tc, ex + ix, ey + iy, '#8a6a44'); continue; }
          px(tc, ex, ey, (k % 3 === 0) === (season !== 3 && hh > 0.5) ? '#5a4a40' : season === 3 ? '#4a3a3e' : '#4e7a34');
          if (k % 3 === 2) px(tc, ex + ix, ey + iy, '#5a4a40');
          if (pal.snow && hh > 0.5) px(tc, ex, ey, '#e8eef0');
          continue;
        }
        if (age < 1 / 3) { if (k % 2 === 0) px(tc, ex, ey, '#6a5a3a'); continue; }      // bare slips heeled in a row
        if (age < 1) { if (k % 2 === 0 || age > 2 / 3) px(tc, ex, ey, k % 2 ? leaf : '#4e7a34'); continue; } // little bushes
        // an old hedge gone thin: holes two or three pixels wide where only grey stems stand
        if (holey && S.hash(f.x * 8 + (k >> 1), f.y * 8 + x0 * 3 + y0, 43) < 0.45) { if (k % 2 === 0) px(tc, ex, ey, '#6e625a'); continue; }
        px(tc, ex, ey, hh < 0.5 ? leaf : dark);
        if (hh > 0.3) px(tc, ex + ix, ey + iy, dark);
        if (pal.snow && hh > 0.4) px(tc, ex, ey, '#e8eef0');
        else if (season === 0 && doy >= 55 && hh > 0.55) px(tc, ex, ey, '#f2f0e4');       // may blossom
        else if (season === 2 && hh > 0.7) px(tc, ex + ix * (hh > 0.85 ? 1 : 0), ey + iy * (hh > 0.85 ? 1 : 0), '#b0302a'); // haws
      }
    }
  }
}
function hedgeAt(mx, my) { // a hedged field whose edge is under the pointer
  if (!w.hedge) return null;
  const x = Math.floor(mx), y = Math.floor(my), fx = mx - x, fy = my - y;
  if (Math.min(fx, fy, 1 - fx, 1 - fy) > 0.25) return null;
  return w.fields.find((f) => f.hg != null && f.x === x && f.y === y) || null;
}
function rustAt(mx, my) { // a rusted field under the pointer
  if (!w.rust) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.fields.find((f) => f.ru != null && (f.stage === 'planted' || f.stage === 'ripe') && f.x === x && f.y === y) || null;
}
function saltAt(mx, my) { // a field the sea came over, under the pointer
  if (!w.surge) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.fields.find((f) => f.sa != null && f.x === x && f.y === y) || null;
}
function wetAt(mx, my) { // a field with rain standing on it, under the pointer
  if (!w.wet || !w.wet.on) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.fields.find((f) => f.wl != null && f.sa == null && f.x === x && f.y === y) || null;
}
function ditchAt(mx, my) { // a ditched field, the pointer near its ditch edge
  if (!w.wet || !(w.wet.dat >= 0)) return null;
  const x = Math.floor(mx), y = Math.floor(my), f = w.fields.find((o) => o.dt != null && o.sa == null && o.x === x && o.y === y && w.t - o.dt < S.DITCH_GONE);
  if (!f) return null;
  const fx = mx - x, fy = my - y, sd = S.ditchSide(w, f); // the outer quarter of the field on the ditch side
  return (sd === 0 ? fx > 0.75 : sd === 1 ? fx < 0.25 : sd === 2 ? fy > 0.75 : fy < 0.25) ? f : null;
}
// a ditch along the low side of a field: a dark cut with a raised spoil bank inside it, brown water in it once the ground
// is sodden; a silted one is shallower and broken up with grass
function drawDitch(f, X, Y, snow) {
  const age = w.t - f.dt;
  if (age >= S.DITCH_GONE) return;
  const silt = age >= S.DITCH_SILT, sd = S.ditchSide(w, f), full = w.wet && w.wet.r >= 10;
  const cut = snow ? '#5a544c' : silt ? '#4a3c28' : '#24180f', water = silt ? '#5b6a5a' : '#4b6878', bank = snow ? '#cfc8be' : '#7a5a3a';
  for (let k = 0; k < 8; k++) {
    if (silt && S.hash(f.x * 8 + k, f.y * 8 + sd, 113) < 0.35) continue; // grassed over in places
    const col = full && !snow && S.hash(f.x * 8 + k, f.y * 8, 117) < 0.8 ? water : cut;
    if (sd === 0) { px(tc, X + 7, Y + k, col); if (!silt) px(tc, X + 6, Y + k, bank); }
    else if (sd === 1) { px(tc, X, Y + k, col); if (!silt) px(tc, X + 1, Y + k, bank); }
    else if (sd === 2) { px(tc, X + k, Y + 7, col); if (!silt) px(tc, X + k, Y + 6, bank); }
    else { px(tc, X + k, Y, col); if (!silt) px(tc, X + k, Y + 1, bank); }
  }
  if (full && !snow && !silt && S.hash(f.x, f.y, 119) < 0.5) { // a glint of sky on the running water
    const k = 2 + ((S.hash(f.x, f.y, 121) * 4) | 0);
    if (sd < 2) px(tc, sd === 0 ? X + 7 : X, Y + k, '#a9bcc6'); else px(tc, X + k, sd === 2 ? Y + 7 : Y, '#a9bcc6');
  }
}
function frostAt(mx, my) { // a frost-killed field under the pointer
  if (!w.frost) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  return w.fields.find((f) => f.fr != null && f.stage === 'fallow' && f.x === x && f.y === y) || null;
}
function stoolAt(mx, my) { // the stool tile under the pointer, or null
  if (!w.copse) return null;
  const x = Math.floor(mx), y = Math.floor(my);
  if (x < 0 || y < 0 || x >= N || y >= N) return null;
  const i = y * N + x;
  return w.tiles[i] === S.T.FOREST && S.isStool(w, i) ? i : null;
}
function graveAt(mx, my) {
  if (!w.yard) return null;
  let best = null, bd = 0.3;
  for (const g of w.graves) {
    const p = S.gravePos(w.yard, g.s), d = Math.max(Math.abs(p.x - mx) * 1.6, Math.abs(p.y - 0.12 - my));
    if (d < bd) { bd = d; best = g; }
  }
  return best;
}
function yewAt(mx, my) { // the yew's corner of a later ground
  const P = yardPlots().find((o) => o.o && mx >= o.x + 4 && mx < o.x + 5 && my >= o.y && my < o.y + S.YARD_H);
  return P ? P.o : null;
}
function yewTip(o) {
  const n = 1 + w.yard.m.indexOf(o), a = Math.floor(yewAge(o)), lie = w.graves.filter((g) => Math.floor(g.s / 50) === n).length;
  return `<b>${['', 'Second', 'Third', 'Fourth'][n]} burying ground</b><br>${lie} ${lie === 1 ? 'lies' : 'lie'} here · the yew ${a < 1 ? 'is no higher than a hand' : `is ${a} ${a === 1 ? 'year' : 'years'} old`}<br><span class="m">${o.nm ? `paced out by ${esc(o.nm)}` : 'opened'} ${when(o.t)}</span>`;
}
const when = (t) => { const c = S.clock(t); return `Y${c.year} ${S.SEASONS[c.season]}`; };
// pelt colours of the lone wolves (sim.js LONE_NAMES)
const CLOAK_FUR = { 'One-Ear': '#8a8d93', Greyback: '#a9abaf', 'Pale-Eye': '#d2d4d8', Longshank: '#9c8a70', 'Scar-Muzzle': '#77797e' };
const graveText = (g) => `${g.n}${g.by ? ' ' + g.by : ''} ${g.why}, aged ${Math.floor((g.d - g.b) / S.TICKS_PER_YEAR)}${g.cl ? `, buried in the pelt of ${g.cl}` : ''}${giftIn(g) ? `, with ${giftIn(g).t} laid in by ${g.gv.by}` : ''}${g.dg ? `, and ${g.dg} the dog at ${g.x === 'f' ? 'her' : 'his'} feet` : ''}${g.st ? `; ${g.st} stood still along the way` : ''}`;
// the dog keeping watch over its dead owner: words for its own tooltip
function dogWatchText(d) {
  const g = w.graves.find((o) => o.id === d.vg);
  if (!g) return '';
  const p = S.gravePos(w.yard, g.s), open = S.graveOpen(w, g);
  if (open && !d.lie) return `walking beside ${esc(g.n)}'s bier`;
  if (Math.hypot(d.x - p.x, d.y - p.y) < 0.5) return `lying on ${esc(g.n)}'s grave${w.people.some((q) => q.id === d.own) ? ' for a few nights' : d.vu - w.t < 5 * S.TICKS_PER_DAY ? ', and looking up when somebody passes' : ', and will not come away'}`;
  return open ? `waiting for ${esc(g.n)} by the hall door` : `on the way to ${esc(g.n)}'s grave`;
}
function graveDogText(g) { // and for the grave: the dog lying on it, or in it
  const d = w.dogs && w.dogs.d.find((o) => o.vg === g.id);
  return (d && !S.graveOpen(w, g) ? `<br>${esc(d.nm)} the dog keeps watch here` : '') + (g.dg ? `<br>${esc(g.dg)} the dog lies at ${g.x === 'f' ? 'her' : 'his'} feet` : '');
}
const giftIn = (g) => (g.gv && g.gv.by ? S.GRAVE_GIFTS[g.gv.k] : null);

// ---------- time ----------
function nowTickF() { return (Date.now() - w.epoch) / S.TICK_MS; }
function clockNow() { return S.clock(w.t); }
function darkness(hf) { // hf = fractional hour
  if (hf >= 7 && hf <= 17) return 0;
  if (hf > 17 && hf < 21) return ((hf - 17) / 4) * 0.62;
  if (hf >= 21 || hf < 4) return 0.62;
  return ((7 - hf) / 3) * 0.62;
}

// ---------- frame ----------
function redWord() { // for the Moon row: what the moon is doing in the hour on screen
  const c = S.clock(Math.max(0, w.t - 1)), k = S.eclShade(w, c.day, c.hour + 0.5);
  return k > 0 ? `<span class="${w.ecl.fr ? 'bad' : 'fest'}">the moon is ${k >= 1 ? 'red' : c.hour > 21 ? 'coming back' : 'going dark'}</span> · ` : '';
}
let redK = 0, redOut = false; // the red moon: how much of it is in shadow this frame, and whether it is on the way out
const sparks = Array.from({ length: 260 }, (_, i) => ({ x: S.hash(i, 1, 5), y: S.hash(i, 2, 5), p: S.hash(i, 3, 5) * 6.28, s: S.hash(i, 4, 5) }));

// ---------- ambience: surf on the beach, smoke from the roofs, gulls over the shallows ----------
// Render-only: none of this is saved or touches the simulation.
let surf = []; // water tiles that touch land: { X, Y, a, b } with (a, b) pointing at the land
const gulls = [];
function ambience(c, hf, now, layer) {
  const wx = wxNow(), storm = wx === 'storm', dark = darkness(hf);
  if (layer === 'below') {
    // waves run up the sand and draw back; storms throw up a wide white fringe
    // in fog the sea lies flat: a faint, slow lap at the sand
    const fog = wx === 'fog';
    const reach = storm ? 4 : wx === 'rain' ? 3 : fog ? 1 : 2, period = storm ? 1500 : fog ? 4200 : 2600;
    for (const s of w.ice && w.ice.on ? [] : surf) { // no waves break on the shore while it is iced
      const ph = ((now / period + s.h) % 1), k = ph < 0.6 ? ph / 0.6 : (1 - ph) / 0.4; // in fast, out slow
      const d = reach - Math.round(k * reach), a = (0.25 + 0.45 * k) * (1 - dark * 0.6) * (fog ? 0.5 : 1);
      sc.fillStyle = `rgba(220,235,245,${a.toFixed(3)})`;
      const gap = ((s.h * 64) | 0) % 8; // a break in the foam, so it does not read as a ruled line
      for (let j = 0; j < 8; j++) {
        if (j === gap || j === (gap + 1) % 8) continue;
        const o = 7 - d; // distance in from the far side of the tile
        if (s.a) sc.fillRect(s.X + (s.a > 0 ? o : 7 - o), s.Y + j, 1, 1);
        else sc.fillRect(s.X + j, s.Y + (s.b > 0 ? o : 7 - o), 1, 1);
      }
      if (storm && k > 0.7) { sc.fillStyle = 'rgba(240,248,255,0.5)'; sc.fillRect(s.X + 2 + ((s.h * 40) | 0) % 4, s.Y + 2 + ((s.h * 90) | 0) % 4, 2, 1); }
    }
    return;
  }
  // smoke: every lived-in house keeps a fire. In winter and on cold days it smokes all day;
  // in spring and autumn mornings and evenings; in summer only while supper cooks.
  const cold = wx === 'cold' || wx === 'snow';
  const lit = c.season === 3 || cold ? 1 : c.season === 1 ? (hf >= 18 && hf < 21 ? 0.6 : 0) : (hf < 9 || hf >= 17 ? 0.8 : 0.25);
  if (lit > 0) {
    const homes = new Set();
    for (const p of w.people) if (p.home != null) homes.add(p.home);
    const wind = storm ? 1.6 : wx === 'rain' ? 0.6 : wx === 'fog' ? 0.1 : 0.3, rise = storm ? 6 : 14, [vx, vy] = windV();
    const col = dark > 0.3 ? '170,170,180' : '205,205,210';
    for (const b of w.buildings) {
      if (b.kind === 'granary' || b.progress < 1 || b.dmg || !homes.has(b.id)) continue;
      const n = lit >= 0.8 ? 5 : 3, X0 = b.x * TILE + 5, Y0 = b.y * TILE + 1;
      for (let i = 0; i < n; i++) {
        const t = (now / 3400 + i / n + S.hash(b.id, 3, 61)) % 1;
        // it leans down the wind of the day (WIND: a south-going wind lays it toward the bottom of the map)
        const y = Y0 - t * rise + t * t * rise * wind * vy * 0.8, x = X0 + t * t * rise * wind * vx + Math.sin(now / 900 + b.id + i * 2) * t * 1.5;
        const r = t < 0.35 ? 1 : 2;
        sc.fillStyle = `rgba(${col},${((1 - t) * 0.45 * lit).toFixed(3)})`;
        sc.fillRect(Math.round(x), Math.round(y), r, r);
      }
    }
  }
  drawVane(wx, dark, now);
  for (const g of gullSpots(c, dark, now)) {
    const X = Math.round(g.x), Y = Math.round(g.y) - 6;
    sc.fillStyle = `rgba(240,240,240,${(0.9 - dark).toFixed(3)})`;
    if (g.flap) { sc.fillRect(X, Y, 1, 1); sc.fillRect(X + 2, Y, 1, 1); sc.fillRect(X + 1, Y + 1, 1, 1); }
    else sc.fillRect(X, Y + 1, 3, 1);
  }
}
// gulls: a few wheel over the shallows by day, drawn to whoever is fishing; gone at night and in storms
function gullSpots(c, dark, now) {
  const wx = wxNow(), storm = wx === 'storm', out = [];
  const carcass = w.whale && w.whale.cur, base = c.season === 3 ? 2 : 4; // a whale on the sand brings a crowd of them
  const want = dark > 0.3 || storm || wx === 'fog' || !surf.length ? 0 : base + (carcass ? 7 : 0);
  const fishers = w.people.filter((p) => !p.asleep && p.task && p.task.k === 'fish');
  for (let g = 0; g < want; g++) {
    const f = fishers.length ? fishers[g % fishers.length] : null;
    const s = surf[Math.floor(S.hash(g, 5, 71) * surf.length)];
    const onWhale = carcass && g >= base;
    const ax = onWhale ? carcass.x * TILE + 4 + carcass.dx * 3 : f ? f.x * TILE + 6 : s.X + 4, ay = onWhale ? carcass.y * TILE + 6 + carcass.dy * 2 : f ? f.y * TILE - 2 : s.Y + 4;
    let o = gulls[g];
    if (!o) o = gulls[g] = { x: ax, y: ay };
    o.x += (ax - o.x) * 0.01; o.y += (ay - o.y) * 0.01; // drift over to a new fisher, never jump
    const r = onWhale ? 5 + (g - base) * 2 : 7 + g * 3, sp = (g & 1 ? -1 : 1) / (1400 + g * 300);
    out.push({ x: o.x + Math.cos(now * sp + g * 2) * r, y: o.y + Math.sin(now * sp + g * 2) * r * 0.6, flap: Math.floor(now / 220 + g * 3) % 4 < 2 });
  }
  gulls.length = Math.min(gulls.length, want);
  return out;
}

// ---------- the far ground ----------
// Out past the ordinary grounds, where only the bold paddle: a patch of darker water with silver turning in it, and a
// knot of gulls wheeling over it. The thicker the fish, the more glints and gulls; fished down, the sea there goes plain.
// A bold paddler out on it pulls the gulls down low and tight over the dugout. Render-only.
let farSpot = null;
const farGulls = [];
function farWater(now) {
  farSpot = S.farGround(w);
  const F = farSpot;
  if (!F) return;
  const k = F.fd / F.cap, cx = F.x * TILE + 4, cy = F.y * TILE + 4;
  for (let i = 0; i < 26; i++) { // the dark water: a loose oval of deeper blue, a little more of it the more fish there are
    if (S.hash(i, F.x, 401) > 0.55 + k * 0.45) continue;
    const a = S.hash(i, 1, 403) * 6.283, r = Math.sqrt(S.hash(i, 2, 405)) * 13;
    const X = Math.round(cx + Math.cos(a) * r), Y = Math.round(cy + Math.sin(a) * r * 0.6);
    const tx = Math.floor(X / TILE), ty = Math.floor(Y / TILE);
    if (tx < 0 || ty < 0 || tx >= S.MAP || ty >= S.MAP || w.tiles[ty * S.MAP + tx] !== S.T.WATER) continue;
    sc.fillStyle = `rgba(8,26,44,${(0.28 + 0.2 * k).toFixed(3)})`;
    sc.fillRect(X, Y, 2 + (i % 2), 1);
  }
  const glints = F.fd >= 12 ? 1 + Math.round(k * 4) : 0; // a fish turning just under the surface, here and gone
  for (let i = 0; i < glints; i++) {
    const ph = Math.floor(now / 700 + i * 3.7);
    if (ph % 3) continue;
    const X = Math.round(cx + (S.hash(ph, i, 407) - 0.5) * 20), Y = Math.round(cy + (S.hash(ph, i, 409) - 0.5) * 10);
    const tx = Math.floor(X / TILE), ty = Math.floor(Y / TILE);
    if (tx < 0 || ty < 0 || tx >= S.MAP || ty >= S.MAP || w.tiles[ty * S.MAP + tx] !== S.T.WATER) continue;
    sc.fillStyle = 'rgba(200,214,224,0.55)'; sc.fillRect(X, Y, 2, 1);
  }
}
function farBirds(c, hf, now) {
  const F = farSpot;
  const wx = wxNow(), dark = darkness(hf);
  const out = F && w.people.find((p) => p.task && p.task.far && p.task.sea && !p.task.sw && p.x === p.px && p.y === p.py);
  // one gull keeps watch over a fished-down ground; more gather as the fish come back, and a flock follows the dugout
  const want = !F || dark > 0.3 || wx === 'storm' || wx === 'fog' ? 0 : out ? 5 : F.fd >= 12 ? 2 + Math.round((F.fd / F.cap) * 4) : c.season === 3 ? 0 : 1;
  const ax = F ? (out ? out.x * TILE : F.x * TILE + 4) : 0, ay = F ? (out ? out.y * TILE - 2 : F.y * TILE + 2) : 0;
  for (let g = 0; g < want; g++) {
    let o = farGulls[g];
    if (!o) o = farGulls[g] = { x: ax, y: ay };
    o.x += (ax - o.x) * 0.02; o.y += (ay - o.y) * 0.02; // drift over to the dugout and back, never jump
    const r = (out ? 3 : 6) + g * (out ? 1.5 : 2.5), sp = (g & 1 ? -1 : 1) / (1100 + g * 260);
    const dip = out && Math.floor(now / 1500 + g * 1.3) % 5 === 0 ? 4 : 0; // one drops to the water now and then
    const X = Math.round(o.x + Math.cos(now * sp + g * 2.4) * r), Y = Math.round(o.y + Math.sin(now * sp + g * 2.4) * r * 0.55) - (out ? 5 : 9) + dip;
    const flap = Math.floor(now / 200 + g * 5) % 4 < 2;
    sc.fillStyle = `rgba(240,240,240,${(0.85 - dark).toFixed(3)})`;
    if (flap) { sc.fillRect(X, Y, 1, 1); sc.fillRect(X + 2, Y, 1, 1); sc.fillRect(X + 1, Y + 1, 1, 1); }
    else sc.fillRect(X, Y + 1, 3, 1);
  }
  farGulls.length = Math.min(farGulls.length, want);
}
function farAt(mx, my) {
  const F = farSpot;
  return F && Math.hypot(F.x + 0.5 - mx, (F.y + 0.5 - my) / 0.6) < 1.8 ? F : null;
}
function farWord(fd, cap, F) {
  if (F && F.rest != null) return `<span class="fest">left to rest</span> for ${Math.max(0, Math.floor((w.t - F.rest) / S.TICKS_PER_DAY))} days: ${fd} fish, the bold go back at ${F.to}`;
  return fd >= cap * 0.7 ? 'thick with fish, gulls over it all day' : fd >= cap * 0.35 ? 'fish enough for the bold' : fd >= 12 ? 'fished thin, but worth the paddle' : 'fished down: the bold go out again as soon as the fish come back';
}

// ---------- hover words shared by the pixel map and the diorama ----------
// people and boats from over the water: traders and the jetty, incomers, raiders, midsummer guests
function visitorTip(guest) {
  if (guest.land) {
    const s = S.landSummary(w), B = w.land.cur, g = guest.g;
    const rate = `<span class="m">${s.year} year over there · a hide ${s.prices.h}, salt ${s.prices.s}, an axe head ${s.prices.x}, amber ${s.prices.a} grain</span>`;
    if (guest.jetty) return !s.built ? `<b>Jetty</b><br>posts going in · ${s.work}% done${s.building ? ` · ${s.building} at work` : ''}<br><span class="m">for the boats of the far isle</span>`
      : `<b>Jetty and lean-to</b><br>${B && B.st === 'moored' ? `<span class="fest">a trading boat tied up</span>${s.cargo ? ` · ${esc(S.landGoods(s.cargo))} laid out` : ''}` : 'where the far isle ties up to trade'}<br>` +
        `<span class="m">${s.boats} ${s.boats === 1 ? 'boat' : 'boats'} · ${s.grain.toLocaleString()} grain, ${s.jars} jars, ${s.jugs} jugs sent over${s.last ? ` · last: ${esc(s.last.txt)}` : ''}</span><br>` +
        (s.season ? `this year: ${esc(s.season.goods)} <span class="m">for ${esc(s.season.pay)}, in ${s.season.n} ${s.season.n === 1 ? 'bargain' : 'bargains'}</span><br>` : '') +
        (s.trader ? `<span class="m">trader: ${esc(s.trader)}, ${S.skillWord(s.traderSkill)} (${s.traderSkill})${s.traderNo > 1 ? ` · trader no. ${s.traderNo}` : ''}${s.haggled ? ` · haggling has ${s.haggled > 0 ? 'saved' : 'cost'} ${Math.abs(s.haggled).toLocaleString()} grain` : ''}</span><br>` : '') + rate;
    else if (guest.boat) return `<b>Trading dugout</b><br><span class="m">from the far isle · ${B && B.st === 'in' ? 'coming in to the jetty' : B && B.st === 'out' ? 'going home' : 'tied up at the jetty'}${guest.n ? ` · ${guest.n} aboard` : ''}</span>`;
    else if (g.wb != null) { const p = w.people.find((o) => o.id === g.wb); return `<b>${esc(g.nm)}</b><br>${g.a} yrs · <span class="fest">come over to meet ${esc(p ? p.name : 'someone')}</span><br><span class="m">from the far isle, sent for by word with the traders</span>`; }
    else return `<b>${esc(g.nm)}</b><br>${g.a} yrs · ${g.k === 'stall' ? (B && B.done ? 'packing up the goods' : B && B.mk ? 'minding the far-isle trestle at the market' : 'minding the goods under the lean-to') : B && B.mk ? 'carrying bundles up to the market' : 'carrying bundles along the jetty'}<br><span class="m">trader from the far isle</span><br>${rate}`;
  }
  if (guest.inc) {
    const B = guest.inc;
    return B.st === 'in' ? `<b>Dugout</b><br>a household from the far isle coming over by day<br><span class="m">${B.gs.length} aboard, with bundles and a pot of embers</span>`
      : `<b>Dugout</b><br>pulled up on the beach<br><span class="m">${esc(B.nm)}'s household came over in it · to be broken up for roof-beams</span>`;
  }
  if (guest.raid) {
    const g = guest.g, C = w.raid.cur;
    if (C && C.bt) return guest.own ? `<b>Dugout</b><br><span class="bad">${esc(w.name)}'s own, going out to sea on a rope</span>`
      : guest.boat ? `<b>Strange dugout</b><br><span class="m">${C.tow ? 'paddling off into the dark' : 'come by night, without a light'}${guest.n ? ` · ${guest.n} aboard` : ''}</span>`
      : '<b>Somebody in the dark</b><br>crouched beside the dugout, whispering<br><span class="m">not very tall</span>';
    const what = guest.chase ? 'running after the raiders with a brand' : g.k === 'run' ? 'running for the boat' : g.k === 'back' ? 'creeping back to the boat with a sack of grain'
      : g.k === 'wait' ? 'crouched at the granary door' : 'creeping up from the beach';
    return guest.boat ? `<b>Dugout</b><br><span class="m">from the far isle · come by night${guest.n ? ` · ${guest.n} aboard` : ' · pulled up on the beach'}${C && C.take ? ` · ${C.take} grain` : ''}</span>`
      : guest.chase ? `<b>${esc(g.nm)}</b><br>${what}` : `<b>Raider</b><br>${what}<br><span class="m">from the far isle</span>`;
  }
  const g = guest.g;
  if (guest.own) return `<b>Dugout</b><br><span class="fest">${esc(w.name)}'s own, coming home on a rope</span>`;
  const what = g.isl ? 'leaving for the far isle' : g.hm === 1 && g.k !== 'boat' ? `home from the far isle to see ${esc(g.kn)}` : g.k === 'boat' ? 'at the paddle' : g.k === 'fest' ? 'dancing at the midsummer fire'
    : g.k === 'sleep' ? 'asleep by the embers' : g.k === 'wait' ? 'waiting by the hearth for the fire' : 'walking';
  return guest.boat ? `<b>Dugout</b><br><span class="m">from the far isle · ${guest.n ? `${guest.n} aboard` : 'pulled up on the beach'}</span>`
    : `<b>${esc(g.nm)}</b><br>${g.a} yrs · ${what}${g.isl ? '' : g.hm === 1 ? `<br><span class="m">born on ${esc(w.name)}, wed on the far isle</span>`
      : g.hm === 2 ? `<br><span class="m">came over with ${esc(g.kn)}</span>` : g.tk ? `<br><span class="m">one of the three who took the dugout</span>` : '<br><span class="m">guest from the far isle</span>'}`;
}
function beastTip(beast) {
  if (beast.k === 'fox') return foxTip(beast);
  const still = beast.x === beast.px && beast.y === beast.py;
  const L = beast.k === 'lone' && w.lone && w.lone.cur;
  const what = beast.k === 'wolf' || beast.k === 'lone'
    ? (beast.prey != null ? 'stalking someone' : beast.goat != null ? 'running at the goats' : still ? 'watching the village' : 'prowling the treeline')
    : beast.k === 'deer' ? (beast.run ? 'bounding away' : still ? 'grazing' : 'wandering the meadow')
    : (beast.f != null && still ? 'rooting in the grain' : 'trotting through the dark');
  const R = beast.k === 'bear' && w.bear && w.bear.cur;
  return R ? `<b>${esc(R.nm)}</b><br><span class="m">bear · ${beast.pit ? '<span class="fest">down in the bear pit among the stakes; the spears come at first light</span>' : beast.vp ? 'coming out of the trees, past the covered pit' : beast.raid && beast.eat ? `<span class="bad">${beast.raid === 'hive' ? 'tearing the comb out of a bee log' : 'pulling the cheese off the rack'}</span>` : beast.raid ? 'coming out of the trees for the village' : 'going back to the trees'}${R.r ? ` · ${R.r} ${R.r === 1 ? 'night' : 'nights'} in the village this year` : ''}</span>`
    : L ? `<b>${esc(L.nm)}</b><br><span class="m">lone wolf · ${what}${L.g || L.b ? ` · ${[L.g && `${L.g} ${L.g === 1 ? 'goat' : 'goats'} taken`, L.b && `${L.b} bitten`].filter(Boolean).join(' · ')}` : ''}</span>`
    : beast.k === 'wolf' && S.fedCubIds(w).includes(beast.id) ? `<b>Wolf cub</b><br><span class="m">${what} · of the litter fed on the mast young</span>`
    : `<b>${beast.k === 'wolf' ? 'Grey wolf' : beast.k === 'deer' ? 'Red deer' : S.mastYoungIds(w).includes(beast.id) ? 'Young boar' : 'Wild boar'}</b><br><span class="m">${what}${beast.k === 'boar' && S.mastYoungIds(w).includes(beast.id) ? ' · striped, from the mast litter' : ''}</span>`;
}

// ---------- which small fires burn now, for both looks ----------
function potFire() { // the potter's kiln: 2 firing, 1 smouldering for half a day after, 0 cold
  const P = w.pot, kp = P && w.people.find((p) => p.id === P.id);
  if (!P) return 0;
  if (kp && kp.task && kp.task.k === 'fire' && kp.x === kp.px && kp.y === kp.py && Math.abs(kp.x - P.kx - 0.5) < 1 && Math.abs(kp.y - P.ky - 1.5) < 1) return 2;
  return P.lf >= 0 && w.t - P.lf < 12 ? 1 : 0;
}
function watchFire() { // the beach watch: 2 burning, 1 down to an ember because the watcher has nodded off, 0 nobody there
  if (!S.watchOn(w) || !w.people.some((p) => p.id === w.watch.hid && Math.hypot(p.px - w.watch.x - 0.5, p.py - w.watch.y - 0.5) < 2)) return 0;
  return w.people.some((p) => S.watchDoze(w, p)) ? 1 : 2;
}

// ---- hover words that both looks share ----
function canoeTip() {
  const K = w.canoe, H = S.boatTaken(w), Wh = w.watch && w.watch.th;
  if (H) return `<b>Empty landing</b><br><span class="bad">the dugout was taken in the night, in year ${H.y}</span><br><span class="m">a groove down the sand, and the prints of small feet · the far isle will be asked at midsummer</span>`;
  return K.ok ? `<b>Dugout</b><br>pulled up on the landing beach<br><span class="m">hollowed by ${esc(K.nm)} · ${K.t} ${K.t === 1 ? 'trip' : 'trips'} · ${K.f.toLocaleString()} fish from the deep${Wh && Wh.n ? ` · taken in the night in year ${Wh.y}${Wh.b === Wh.n ? ' and brought back' : ''}` : ''}</span>`
    : `<b>Dugout</b><br>an oak log being burnt hollow · ${Math.round((K.wk / 40) * 100)}% done<br><span class="m">a little each dry day${K.lost ? ` · ${K.lost} ${K.lost === 1 ? 'boat' : 'boats'} lost before it` : ''}</span>`;
}
function dogTip(dog) {
  const d = dog.d, o = d.own != null && w.people.find((q) => q.id === d.own);
  const yrs = Math.floor((w.t - d.b) / S.TICKS_PER_YEAR);
  const Z = w.mind && w.mind.dz && w.mind.dz.cur, kid = Z && Z.dg === d.id && w.people.find((q) => q.id === Z.id);
  const old = yrs >= S.DOG_DOOR, mind = old && d.lie && o && !o.asleep && w.mind && w.mind.on.length
    ? w.people.find((q) => q.task && q.task.k === 'mind' && Math.hypot(q.x - d.x, q.y - d.y) < 2) : null;
  const what = kid ? `<span class="bad">barking at ${esc(kid.name)}'s heels</span>`
    : d.vg != null ? dogWatchText(d) || 'lying by the hearth'
    : mind ? `<span class="fest">lying by ${esc(mind.name)}'s stool, an eye on the little ones</span>`
    : dog.pup ? (o ? `tumbling after ${esc(o.name)}` : 'tumbling about the hearth') : !o ? 'lying by the hearth' : d.lie ? `asleep across ${esc(o.name)}'s doorway` : `at ${esc(o.name)}'s heels`;
  const bk = w.mind && w.mind.dz && w.mind.dz.db && old ? `<br><span class="m">the old dogs by the doors have barked ${w.mind.dz.db === 1 ? 'once' : `${w.mind.dz.db} times`} when a little one slipped off</span>` : '';
  return `<b>${esc(d.nm)}</b><br>${dog.pup ? 'pup' : `${old ? 'old dog, grey about the muzzle' : 'dog'} · ${yrs} yrs`} · ${what}${bk}`;
}
function stallTip(guest) {
  const s = guest.s, m = s.id != null && w.people.find((q) => q.id === s.id), M = S.mktSummary(w);
  const what = { j: 'jars', c: 'blankets', a: 'jugs of ale', q: 'rounds of cheese off the rack by the pen, for houses with little ones or old ones', h: 'hens in a wicker crate, from the doors that have too many', f: 'hides, salt, axe stone and amber' }[s.k];
  const pr = { j: 12, c: 32, a: 5, q: 8, h: 10 }[s.k], nT = M.tk ? M.tk.j + M.tk.c + M.tk.a + (M.tk.q || 0) + (M.tk.h || 0) : 0;
  return `<b>${s.k === 'f' ? 'Far-isle trestle' : `${esc(m ? m.name : 'A')}'s trestle`}</b><br>${what}${pr ? ` · ${pr} grain each${s.k === 'q' || s.k === 'h' ? '' : ', a fifth off the price at the door'}` : ''}<br>` +
    `<span class="m">market day on the green · ${M.houses} of ${M.homes} houses been so far${nT ? ` · ${nT} sold` : ''}</span>`;
}
function bierTip(guest) {
  const D = guest.bier, B = w.street.bi, before = w.street.nb - (B.st === 3 ? 1 : 0);
  return `<b>${esc(D.nm)}</b>${D.by ? ` <span class="by">${esc(D.by)}</span>` : ''}<br>${B.st === 0 ? 'about to be carried from the hall to the burying ground' : 'on the way to the burying ground'}<br>` +
    `<span class="m">aged ${D.a} · ${B.be.length} carrying, ${B.ids.length} walking behind${B.hu.length ? ` · ${B.hu.length} ${B.hu.length === 1 ? 'stands' : 'stand'} still beside the way` : ''}${B.wt ? ` · kept in the hall ${B.wt === 1 ? 'a day' : 'two days'} by the weather` : ''}${before ? ` · ${before} ${before === 1 ? 'burying' : 'buryings'} walked like this before` : ''}</span>`;
}
function hallTip() {
  const H = S.streetSummary(w);
  return H.hall ? `<b>The hall</b><br>${H.inHall ? `<span class="fest">the longest night: ${H.inHall} inside round the long fire</span>` : H.wake ? `<span class="bad">the wake for ${esc(H.wake.nm.join(' and '))}: ${H.wake.n} sitting up</span>` : H.bed ? `<span class="fest">a bitter night: ${H.bed} of the small and the old asleep by the banked fire</span>` : 'room for the whole island under one roof'}<br>` +
      `<span class="m">${H.nt} longest ${H.nt === 1 ? 'night' : 'nights'} kept here${H.bn ? ` · ${H.bn} bitter ${H.bn === 1 ? 'night' : 'nights'} the frail slept here` : ''}${H.nc ? ` · ${H.nc} ${H.nc === 1 ? 'quarrel' : 'quarrels'} ended at its fire` : ''}${H.nw ? ` · ${H.nw} ${H.nw === 1 ? 'wake' : 'wakes'}${H.wl && !H.wake ? `, the last for ${esc(H.wl.nm)} in year ${H.wl.y}` : ''}` : ''}${H.nb ? ` · ${H.nb} carried from here to the grave` : ''}${H.hm ? ` · the most who ever stood still along the way: ${H.hm.n}, for ${esc(H.hm.nm)} in year ${H.hm.y}` : ''} · ${H.houses} houses along the street${H.nm ? ` · paced out by ${esc(H.nm)}` : ''}</span>`
    : `<b>Hall plot</b><br>${H.hp ? `going up · ${H.work}% done` : 'staked out; waiting for timber'}<br><span class="m">a long hall for the longest night · street ${H.n}/${H.len} laid</span>`;
}
function panTip() {
  const P = S.panSummary(w), wd = panWord(P);
  return `<b>Salt pan</b><br>${P.at ? `<span class="fest">${esc(P.at)} ${P.raking ? 'raking up the crust' : 'digging it out'}</span> · ` : ''}${wd}<br>` +
    `<span class="m">${P.n} ${P.n === 1 ? 'basket' : 'baskets'} of salt raked${P.y ? ` (${P.y} this year)` : ''}${P.lost ? ` · ${P.lost} lost to the rain` : ''}${P.sc ? ` · sanded by ${P.sc} storm ${P.sc === 1 ? 'tide' : 'tides'}` : ''}${P.nm ? ` · thought of by ${esc(P.nm)}` : ''}<br>filled by the spring tides at new and full moon</span>`;
}
function parchTip() {
  const K = S.parchSummary(w);
  return !K.built ? `<b>Drying kiln</b><br>${K.at ? `<span class="fest">${esc(K.at)} laying stones</span> · ` : ''}going up beside the granary · ${K.work}% done<br><span class="m">thought of by ${esc(K.nm || 'the eldest')}</span>`
    : `<b>Drying kiln</b><br>${K.bf ? `<span class="bad">the straw floor burnt out</span>${K.at ? ` · ${esc(K.at)} laying a new one` : ' · cold until it is laid again'}` : K.firing ? `<span class="fest">${esc(K.at)} parching a batch over a low fire</span>` : K.low ? '<span class="bad">cold: the firewood is too low to spare</span>' : K.raw >= 400 ? `${K.raw.toLocaleString()} loose grain still to parch` : 'all the loose grain is parched'}<br>` +
      `<span class="m">${K.g.toLocaleString()} parched grain in the stores · ${K.yy.toLocaleString()} parched this year${K.s ? `, ${K.s.toLocaleString()} kept from the damp` : ''} · ${K.sa.toLocaleString()} kept ever · ${K.n} ${K.n === 1 ? 'firing' : 'firings'}${K.fr ? ` · the floor has caught ${K.fr === 1 ? 'once' : `${K.fr} times`}, ${K.fg.toLocaleString()} grain scorched${K.fc ? `, ${K.fc === 1 ? 'a granary' : `${K.fc} granaries`} set alight` : ''}` : ''} · built by ${esc(K.nm || 'the eldest')}</span>`;
}
function goatTip(goat, hf) {
  const g = goat.g, still = g.x === g.px && g.y === g.py;
  const cx = Math.floor(g.x), cy = Math.floor(g.y), onField = w.tiles[cy * S.MAP + cx] === S.T.FIELD;
  const what = g.lm != null && g.pf != null ? '<span class="bad">lame with foot rot</span>, hoof pared, mending in the dry fold'
    : g.lm != null ? '<span class="bad">lame with foot rot</span>, lying in the straw' : !g.out ? (darkness(hf) > 0.4 ? 'asleep in the pen' : S.fogKept(w) ? 'kept in the pen out of the fog' : 'shut in the pen') : onField ? 'in the young grain' : still ? 'grazing' : 'trotting after the herd';
  const yrs = Math.floor((w.t - g.b) / S.TICKS_PER_YEAR);
  return `<b>${goat.kid ? 'Kid' : 'Goat'}</b><br><span class="m">${what}${goat.kid ? '' : ` · ${yrs} yrs`}</span>`;
}
function sealTip(best) {
  const s = S.summary(w), W = w.seal;
  return `<b>Grey seals</b><br>${s.seals} ${best.wet ? 'in the water off the beach' : 'hauled out on the sand'}${s.sealPups ? ` · ${s.sealPups} white ${s.sealPups === 1 ? 'pup' : 'pups'}` : ''}${s.sealer ? ` · <span class="bad">${esc(s.sealer)} coming with a club</span>` : ''}` +
    `<br><span class="m">${s.sealFishYear.toLocaleString()} deep-water fish eaten this year · ${s.sealing ? `${s.sealsTaken} taken since ${esc(W.hn)} cut the first club` : 'nobody has gone after them yet'} · first seen by ${esc(W.nm || 'the paddler')} ${when(W.at)}</span>`;
}
function wreckTip(best) {
  const o = best.o;
  return best.old
    ? `<b>Wreck</b><br>the keel and ribs of a plank boat, half sunk in the sand<br><span class="m">washed up ${when(o.t)} · ${o.nm ? `${esc(o.nm)} came in on it` : 'nobody on it lived'}</span>`
    : `<b>Wreck</b><br>split planks of a boat from no shore anyone knows${o.id == null && o.st === 'lie' ? ` · <span class="bad">${o.sex === 'f' ? 'a woman' : 'a man'} lying in the surf</span>` : ''}<br><span class="m">${o.fnd ? `found by ${esc(o.fnd)}` : 'washed up'} ${when(o.at)} · ${o.wood} timber in the planks</span>`;
}
function wrackTip(best) {
  const s = S.summary(w), R = best;
  return `<b>Storm weed</b><br>wrack cast up on the strand · ${s.wrackOn ? `enough for ${s.wrackOn} ${s.wrackOn === 1 ? 'field' : 'fields'}` : 'the last of it, rotting'}${s.wracking ? ` · <span class="fest">${s.wracking} carrying it up</span>` : ''}<br><span class="m">${s.wrackYear} ${s.wrackYear === 1 ? 'basket' : 'baskets'} forked into the worn fields this year, ${s.wrackEver} since ${esc(R.nm)} first saw it ${when(R.at)} · it rots if it lies</span>`;
}
function whaleTip(best) {
  const o = best.o, s = S.summary(w);
  return best.bone
    ? `<b>Whale bones</b><br>ribs bleaching on the sand<br><span class="m">stranded ${when(o.t)} · ${o.g.toLocaleString()} meat cut by ${o.n} ${o.n === 1 ? 'islander' : 'islanders'}</span>`
    : `<b>Stranded whale</b><br>${o.rot ? 'starting to stink' : 'fresh from the storm'} · ${s.whaleCutting ? `${s.whaleCutting} cutting` : 'nobody at it'}<br><span class="m">${o.g.toLocaleString()} meat carried up · ${o.nm ? `found by ${esc(o.nm)}` : 'washed up'} ${when(o.at)}</span>`;
}
function hedgeTip(best) {
  const a = (w.t - best.hg) / S.HEDGE_GROW, s = S.summary(w);
  return `<b>Hawthorn hedge</b><br>${a < 1 / 3 ? 'slips just heeled in' : a < 1 ? `young thorn, ${Math.ceil((1 - a) * 3)} ${Math.ceil((1 - a) * 3) === 1 ? 'summer' : 'summers'} from holding` : best.gp != null ? '<span class="bad">grown old and thin at the foot: a boar can get through</span>' : best.ly != null && w.t - best.ly < S.HEDGE_GROW / 3 ? 'newly laid: bent stems staked and bound, the boars turn back' : w.t - (best.ly != null ? best.ly : best.hg) >= S.HEDGE_OLD ? 'old thorn, tall and thinning at the foot' : 'a wall of thorn: the boars turn back'}<br><span class="m">planted ${when(best.hg)}${best.ly != null ? ` · laid ${when(best.ly)}` : ''}${best.gp != null ? ` · gappy since ${when(best.gp)}` : ''} · ${s.hedgesGrown} of ${s.hedges} hedges grown${s.hedgesGappy ? `, ${s.hedgesGappy} gappy` : ''}${s.hedgeTurned ? ` · ${s.hedgeTurned} boars turned` : ''}${s.hedgeGapRaids ? ` · ${s.hedgeGapRaids} fields rooted through holes` : ''}${s.hedgesLaid ? ` · ${s.hedgesLaid} laid` : ''}</span>`;
}
function rustTip(best) {
  const s = S.summary(w), dry = w.wx && w.wx.k === 'heat';
  return best.rg != null ? `<b>Rogued grain</b><br>the spotted plants pulled up and burnt · ${Math.round((best.rl || 0) * 100)}% of the ears lost to rust first<br><span class="m">the rust goes no further from here · pulled ${when(best.rg)}${s.rusted ? ` · ${s.rusted} rusted ${s.rusted === 1 ? 'field' : 'fields'} still to pull` : ''}</span>`
    : `<b>Rusted grain</b><br>orange flecks on the leaves · ${Math.round((best.rl || 0) * 100)}% of the ears lost so far<br><span class="m">${dry ? 'the heat has stopped it for now' : 'wet days carry it to the fields beside it'} · ${s.rusted} ${s.rusted === 1 ? 'field' : 'fields'} rusted · spotted ${when(best.ru)}${s.rogue ? (w.t - best.ru < S.ROGUE_SEEN ? ' · not noticed yet' : ' · waiting to be pulled') : ''}</span>`;
}
function saltTip(best) {
  const s = S.summary(w), wet = w.t - best.sw < 30;
  return `<b>${wet ? 'Flooded field' : 'Salted ground'}</b><br>${wet ? 'sea water lying in the furrows after a storm tide' : 'grey earth crusted white where the sea came over'} · nothing will be sown here until the rain washes it out<br><span class="m">about ${best.sa} wet ${best.sa === 1 ? 'day' : 'days'} to go · ${s.saltNow} ${s.saltNow === 1 ? 'field' : 'fields'} like it · drowned ${when(best.sw)}</span>`;
}
function ditchTip(best) {
  const s = S.summary(w), age = w.t - best.dt, silt = age >= S.DITCH_SILT, yrs = Math.floor(age / (S.TICKS_PER_DAY * 360));
  return `<b>Drainage ditch</b><br>cut along the low side of the field so the rain runs off instead of standing in the furrows · ${silt ? '<span class="bad">silting up: it drains half as well and wants cleaning out</span>' : s.wetSoak >= 10 ? '<span class="fest">running brown and full</span>' : 'dry at the bottom for now'}<br><span class="m">dug ${yrs < 1 ? 'this year' : `${yrs} ${yrs === 1 ? 'year' : 'years'} ago`} · ${s.ditches} ${s.ditches === 1 ? 'field' : 'fields'} ditched${s.ditchesSilted ? `, ${s.ditchesSilted} silting` : ''}${s.ditchHeld ? ` · ${s.ditchHeld.toLocaleString()} field-days kept dry` : ''}</span>`;
}
function wetTip(best) {
  const s = S.summary(w), sown = best.stage === 'planted' || best.stage === 'ripe', young = best.stage === 'planted' && best.growth < 0.3;
  const harm = !sown ? 'nobody can sow it until the water goes down' : young ? (best.wl >= S.WET_DROWN ? '<span class="bad">the young shoots are drowning</span>' : 'the young shoots drown if it stands much longer') : best.wl >= S.WET_DROWN ? '<span class="bad">the grain is yellowing at the root</span>' : 'the grain is tall enough to stand it a few days';
  const stale = best.wl >= S.AGUE_BREEDS && S.agueSeason(S.clock(w.t)) ? '<br><span class="bad">gone stale: midges rise off it at dusk, and the houses near it can take the ague</span>' + (s.agueSmokeKnown ? '<br><span class="m">the houses near it burn damp straw in their doorways at dusk</span>' : '') : '';
  return `<b>Standing water</b><br>rain with nowhere to run, lying on low, flat ground · nothing grows while it stands · ${harm}${stale}<br><span class="m">${best.wl} ${best.wl === 1 ? 'day' : 'days'} under water · ${s.wetNow} ${s.wetNow === 1 ? 'field' : 'fields'} like it${s.wetDrowned ? ` · ${s.wetDrowned.toLocaleString()} fields of young grain drowned so far` : ''}</span>`;
}
function frostTip(best) {
  const s = S.summary(w), cold = w.wx && w.wx.k === 'cold';
  return `<b>Frost-killed grain</b><br>the young shoots went black in a late frost<br><span class="m">${cold ? 'too cold to sow again yet' : 'waiting to be dug over and sown again'} · ${s.frostBlack} ${s.frostBlack === 1 ? 'field' : 'fields'} like it · frosted ${when(best.fr)}</span>`;
}
function vaneTip() {
  const wx = wxNow(), wd = (w.wx && w.wx.wd) || 0, torn = w.buildings.filter((b) => b.dmg >= 2 && !b.burnt);
  const how = wx === 'storm' ? '<span class="bad">a gale</span>' : wx === 'fog' ? 'hardly a breath of air' : wx === 'rain' || wx === 'snow' ? 'a fresh wind' : 'a breeze';
  const sides = [...new Set(torn.map((b) => WIND_FROM[b.dmg - 2]))];
  return `<b>Wind vane</b><br>${how} from the ${WIND_FROM[wd]}${wx === 'fog' ? '' : ` · smoke and sparks go ${WIND_FROM[(wd + 2) % 4]}`}` +
    `${torn.length ? `<br><span class="bad">${torn.length} ${torn.length === 1 ? 'roof' : 'roofs'} down, the thatch strewn downwind of a ${sides.join(' and ')} gale</span>` : ''}` +
    `<br><span class="m">a strip of ${w.loom ? 'goat-hair cloth' : 'hide'} on a hazel pole by the hearth${w.lee && w.lee.n ? ` · ${w.lee.n} ${w.lee.n === 1 ? 'roof' : 'roofs'} kept in the lee in storms` : ''}</span>`;
}
function muckHeapTip() {
  const s = S.summary(w);
  return `<b>Muck heap</b><br>dung from the pen, hearth ash and scraps · enough for ${s.muckHeap} ${s.muckHeap === 1 ? 'field' : 'fields'}${s.mucking ? ` · ${s.mucking} carrying it out` : ''}<br><span class="m">${s.muckYear} ${s.muckYear === 1 ? 'field' : 'fields'} mucked this year · ${s.muckGrain.toLocaleString()} more grain since ${esc(w.muck.nm)} saw it ${when(w.muck.at)}</span>`;
}

function rookeryTip() {
  const R = S.summary(w).rookery;
  return `<b>Rookery</b><br>${R.nests} ${R.nests === 1 ? 'nest' : 'nests'} in the tall trees, where the flock of ${w.crow.b} lives${R.up ? ` · <span class="fest">${R.up} ${R.up === 1 ? 'child' : 'children'} up the trees</span>` : ''}` +
    `<br><span class="m">${R.robbing ? `${R.season ? `${R.robbedYear} of ${R.reach} nests in reach robbed this spring · ` : ''}${R.robbed} robbed since ${esc(R.by || 'a child')} first went up ${when(R.at)} · ${R.food} food in eggs and young birds` : 'nobody has thought to go up after the eggs yet'}${R.moved ? ` · moved ${R.moved}x when its trees came down` : ''}</span>`;
}
function scarecrowTip(best) {
  const C = w.crow, full = best.hd ? 30 : 20;
  return `<b>Scarecrow</b><br>${best.d <= 0 ? '<span class="bad">found out: a rook sits on its hat</span>' : best.d < full / 3 ? 'the rooks are getting used to it' : 'keeping the rooks off the rows round it'}` +
    `<br><span class="m">${best.hd ? 'an old hide' : 'straw'} on a cross of poles · made by ${esc(best.by || 'the village')} ${when(best.t)} · turned ${best.n} ${best.n === 1 ? 'flock' : 'flocks'} here · ${C.mt} in all</span>`;
}
function snowmanTip(best) {
  const b = known.get(best.by) || w.people.find((q) => q.id === best.by);
  return `<b>${best.nm ? esc(best.nm) : 'Snowman'}</b><br>${best.m ? 'melting into the mud' : best.s < 3 ? 'half rolled' : 'standing by the hearth'}<br><span class="m">${best.nm ? 'a snowman · ' : ''}${b ? `begun by ${esc(b.name)}` : 'rolled by the children'}</span>`;
}
function blazeTip(best) {
  const C = w.blaze.cur, s = S.summary(w);
  return best.lit ? `<b>Wildfire</b><br>${s.blazeAlight} ${s.blazeAlight === 1 ? 'tile' : 'tiles'} alight · ${s.blazeFighting ? `${s.blazeFighting} beating at the flames` : 'nobody near it'}<br><span class="m">lit ${when(C.at)} · ${C.t} burnt so far</span>`
    : best.a[2] === 2 ? `<b>Scorched trees</b><br><span class="m">saved from the fire ${when(best.a[1])}</span>`
    : `<b>Burnt ground</b><br>${best.age < 90 ? 'black ash' : best.age < 360 ? 'new grass through the ash' : 'fireweed and young grass'}<br><span class="m">${best.a[2] ? 'woods' : 'grass'} burnt ${when(best.a[1])}</span>`;
}
function scrubWords(best) {
  return `<b>${['Bramble', 'Gorse and thorn', 'Thicket'][best.st - 1]}</b><br>${['rough ground nobody walks or mows', 'the brambles have thickened into bushes', 'birch coming up through the thorn: young wood within a year or so'][best.st - 1]}` +
    `<br><span class="m">a path trodden over it, a scythe or a plough would keep it open · ${best.n} ${best.n === 1 ? 'patch' : 'patches'} on ${esc(w.name)}</span>`;
}
function vatTip() {
  const s = S.summary(w);
  return `<b>Ale vat</b><br>${s.brewingNow ? '<span class="fest">' + esc(s.brewer) + ' is mashing a brew</span>' : s.aleVat ? 'a brew frothing under the cloth' : s.aleJugs >= s.aleCap - 20 ? 'scrubbed out, the jugs are full' : 'scrubbed out, waiting for spare grain'} · ${s.aleJugs} ${s.aleJugs === 1 ? 'jug' : 'jugs'} in store<br><span class="m">${s.brews} brews (${s.aleGrain.toLocaleString()} grain) since ${esc(w.ale.by)} sprouted the first ${when(w.ale.at)} · ${s.harvestHomes} harvest ${s.harvestHomes === 1 ? 'home' : 'homes'} kept${s.aleWater ? ` · ${s.aleWater} cups drunk for want of water` : ''}${s.aleSour ? ` · ${s.aleSour} jugs gone sour` : ''}${s.brewerAlive ? ` · ${esc(s.brewer)}${craftBit(s, 'ale')}` : ''}</span>`;
}
function loomTip() {
  const s = S.summary(w);
  return `<b>Loom</b><br>${s.weaving ? '<span class="fest">' + esc(s.weaver) + ' at the loom</span>' : s.onLoom ? 'a blanket half woven on the frame' : s.yarn >= 3 ? 'warped up, waiting for a wet day' : 'bare warp, waiting for yarn'} · ${s.yarn} yarn · ${s.hair} hair to spin<br><span class="m">${s.blankets} ${s.blankets === 1 ? 'blanket' : 'blankets'} on the beds (${Math.round(s.blanketCover * 100)}% of beds covered) · ${s.woven} woven since ${esc(w.loom.by)} spun the first thread ${when(w.loom.at)}${s.weaverAlive ? ` · ${esc(s.weaver)}${craftBit(s, 'loom')}` : ''}</span>`;
}
function rackTip() {
  const s = S.summary(w);
  return `<b>Cheese rack</b><br>${s.cheeseRack ? `${s.cheeseRack} ${s.cheeseRack === 1 ? 'round' : 'rounds'} drying on the rods` : 'the rods are bare'}${s.cheesePail ? ` · ${s.cheesePail} milk in the pails` : ''}${s.cheeseMaking ? ' · someone pressing curd' : ''}${s.cheeseFed ? ' · <span class="fest">cheese by the fire today</span>' : ''}<br><span class="m">${s.cheeseYear} pressed this year · ${s.cheeseMade.toLocaleString()} since ${esc(w.cheese.nm)} found the milk turned ${when(w.cheese.at)} · eaten on ${s.cheeseDays} bitter ${s.cheeseDays === 1 ? 'day' : 'days'}</span>`;
}
function hayTip() {
  const s = S.summary(w), pct = s.hayWant ? Math.min(100, Math.round((s.hayStack / s.hayWant) * 100)) : 0;
  return `<b>Haystack</b><br>${s.hayStack ? `hay for ${s.hayStack} goat-days · ${pct}% of a winter for the herd` : 'only the bed of brushwood'}${s.haying ? ` · <span class="fest">${s.haying} mowing</span>` : ''}${s.haySwath ? ` · ${s.haySwath} ${s.haySwath === 1 ? 'swath' : 'swaths'} drying` : ''}${s.hayTurning ? ` · <span class="fest">${s.hayTurning} ${s.hayTurning === 1 ? 'child' : 'children'} turning it</span>` : ''}${s.hayFire ? ' · <span class="bad">on fire</span>' : s.hayHeat ? (s.haySalted ? ' · <span class="fest">stacked damp, salted against the heat</span>' : ' · <span class="bad">heating inside: stacked damp</span>') : s.haySalted ? ' · stacked damp, salted' : ''}${s.hayOut ? ' · <span class="bad">eaten to the ground</span>' : ''}<br><span class="m">${s.hayYear} goat-days cut this year${s.hayAfter ? `, ${s.hayAfter} of it from the second cut` : ''}${s.hayTurned ? ` · ${s.hayTurned} ${s.hayTurned === 1 ? 'swath' : 'swaths'} turned by the children` : ''}${s.haySoaked ? ` · ${s.haySoaked} lost to rain in the swath` : ''}${s.hayFires ? ` · ${s.hayFires === 1 ? 'one fire' : `${s.hayFires} fires`}, ${s.hayBurnt} burnt` : ''}${s.haySaltEver ? ` · ${s.haySaltEver} ${s.haySaltEver === 1 ? 'basket' : 'baskets'} of salt strewn in the damp hay${s.haySaltCooled ? `, ${s.haySaltCooled === 1 ? 'one stack' : `${s.haySaltCooled} stacks`} cooled sound` : ''}` : ''} · ${s.hayGrain.toLocaleString()} grain kept out of the goats since ${esc(w.hay.nm)} first cut the grass ${when(w.hay.at)}</span>`;
}
function styTip() {
  const s = S.summary(w);
  return `<b>Pig sty</b><br>${s.pigSows} ${s.pigSows === 1 ? 'sow' : 'sows'}${s.pigYoung ? ` · ${s.pigYoung} young, ${s.pigFat}% fat` : ''} · ${s.pigFed >= 90 ? 'the trough full' : s.pigFed >= 60 ? 'fed well enough' : '<span class="bad">hungry: the trough is dry</span>'}${s.pigOut ? ' · <span class="bad">one is out in the grain</span>' : ''}${s.pigBoarNow ? ' · <span class="bad">a wild boar at the wattle</span>' : ''}${s.pigPanOut ? ` · out under the oaks with ${esc(s.pigPanOut)}` : ''}` +
    `${s.pigPanKnown ? `<br>${s.pigMast >= 0 ? ['few acorns on the oaks this autumn', 'acorns down under the oaks', 'a mast year: the oaks bowed with acorns'][s.pigMast] : 'out to the oaks again when the acorns fall'}${s.pigPanHerd ? ` · ${esc(s.pigPanHerd)} is the swineherd` : ''}${s.pigPanDays ? ` · ${s.pigPanDays} ${s.pigPanDays === 1 ? 'day' : 'days'} under the trees this year` : ''}${s.pigPanLost ? ` · <span class="bad">${s.pigPanLost} lost in the woods</span>` : ''}` : ''}` +
    `${s.pigWild || s.pigServed ? `<br>${s.pigWild ? `${s.pigWild} boar-blooded${s.pigWildSows ? ` (${s.pigWildSows} ${s.pigWildSows === 1 ? 'sow' : 'sows'})` : ''}: lean, and through the wattle in any season` : ''}${s.pigServed ? `${s.pigWild ? ' · ' : ''}the sows went to the wild boar: wild litters in spring` : ''}` : ''}` +
    `${s.pigBoarVisits ? `<br><span class="m">the boar has come ${s.pigBoarVisits === 1 ? 'once' : `${s.pigBoarVisits} times`}${s.pigBoarDriven ? ` · ${s.pigBoarDriven} driven off by the dogs` : ''}${s.pigSowsLost ? ` · ${s.pigSowsLost} ${s.pigSowsLost === 1 ? 'sow' : 'sows'} gone to the woods` : ''}${s.pigGored ? ` · ${s.pigGored} gored` : ''}${s.pigBoarSpeared ? ` · ${s.pigBoarSpeared} speared on its trail` : ''}${s.pigWildOut ? ` · ${s.pigWildOut} wild break-outs` : ''}${s.pigRingKnown ? ` · ${s.pigRinged} ${s.pigRinged === 1 ? 'snout' : 'snouts'} ringed${s.pigWild > s.pigRinged ? `, ${s.pigWild - s.pigRinged} to do` : ''}${s.pigRingHeld ? `, the rings kept them in ${s.pigRingHeld === 1 ? 'once' : `${s.pigRingHeld} times`}` : ''}` : ''}</span>` : ''}` +
    `<br><span class="m">${s.pigSwill.toLocaleString()} spoilt grain in the trough this year · killing day in ${s.pigKillIn} ${s.pigKillIn === 1 ? 'day' : 'days'}${s.pigRooted ? ` · ${s.pigRooted} ${s.pigRooted === 1 ? 'field' : 'fields'} rooted this year` : ''} · ${s.pigPork.toLocaleString()} pork in all since ${esc(w.pigs.nm)} brought the piglets home ${when(w.pigs.at)}</span>`;
}
function stoolTip(best) {
  const v = w.wood[best], K = w.copse;
  return `<b>Coppice stool</b><br>${v < 1 ? 'cut back to the stump · new shoots' : v < 6 ? 'young poles growing from the stump' : 'a stand of poles ready to cut'}<br><span class="m">${K.s.length} ${K.s.length === 1 ? 'stool' : 'stools'} kept near the village · first left by ${esc(K.nm)}</span>`;
}
function hiveTip(best) {
  const s = S.summary(w), B = w.bees, c = clockNow();
  const state = !best.a && best.tp != null ? `<span class="bad">knocked over and split open by ${esc((w.bear && w.bear.cur && w.bear.cur.nm) || 'the bear')} ${when(best.tp)}</span>` : !best.a ? 'an empty log: the bees died in it' : c.season === 3 || c.doy < 20 ? 'the bees are clustered inside for the winter'
    : best.c >= 50 ? 'a strong hive, heavy with comb' : best.c >= 20 ? 'a busy hive' : 'a weak hive, little comb';
  return `<b>${best.a ? 'Bee log' : 'Empty bee log'}</b><br>${state}<br><span class="m">${s.hives} ${s.hives === 1 ? 'hive' : 'hives'} · ${s.honey} honey kept · ${s.honeyEver.toLocaleString()} taken in all${s.swarms ? ` · ${s.swarms} ${s.swarms === 1 ? 'swarm' : 'swarms'} caught` : ''} · first found by ${esc(B.nm)} ${when(B.at)}</span>`;
}
function pitTip(best) {
  const s = S.summary(w), B = w.bear;
  const state = best.s === 0 ? `<span class="fest">being dug · ${s.pitDug}% down${s.pitDigging ? ` · ${s.pitDigging} at it` : ''}</span>`
    : best.s === 1 ? 'open, a wattle hurdle laid over it until a bear comes'
    : best.s === 2 ? `<span class="bad">staked and hidden under rods and turf${B.cur ? ` · ${esc(B.cur.nm)} lies up in the woods` : ''}</span>`
    : `<span class="bad">${esc((B.cur && B.cur.nm) || 'a bear')} is down in it among the stakes</span>`;
  return `<b>Bear pit</b><br>${state}<br><span class="m">first sod cut by ${esc(best.nm)} ${when(best.at)}${s.bearsTaken ? ` · ${s.bearsTaken} ${s.bearsTaken === 1 ? 'bear' : 'bears'} taken` : ''}${best.sk ? ` · gone round ${best.sk}x` : ''}${best.ch ? ` · ${best.ch} ${best.ch === 1 ? 'child' : 'children'} fell in` : ''}</span>`;
}
function springTip(best) {
  const s = S.summary(w), v = waterNow(s), P = w.spring;
  return best === 'pool'
    ? `<b>Pool in the woods</b><br>${P.dry ? '<span class="bad">every cup on the island comes from here while the spring is dry</span>' : 'where the deer drink'}<br>${P.pd && P.pd.du.s === 4 ? duckWords() + '<br>' : ''}<span class="m">found by ${esc(P.nm || 'the eldest')} ${when(P.at)} · ${s.springLoads.toLocaleString()} loads carried home</span>`
    : `<b>${s.wellRings ? 'The well' : 'The spring'}</b><br>${v.now ? v.now + '<br>' : ''}<span class="m">${v.story}${s.wellBy ? ` · first sod cut by ${esc(s.wellBy)} ${when(w.well.at)}` : ''}</span>`;
}
function graveTip(best) {
  const kin = [best.m, best.f].map((id) => id != null && known.get(id)).filter(Boolean).map((k) => k.name);
  return `<b>${esc(best.n)}</b>${best.by ? ` <span class="by">${esc(best.by)}</span>` : ''}<br>${esc(best.why)}, aged ${Math.floor((best.d - best.b) / S.TICKS_PER_YEAR)}<br><span class="m">${S.graveOpen(w, best) ? 'the grave is dug; not buried yet' : `laid to rest ${when(best.d)}`}${giftIn(best) ? `<br><span style="color:${giftIn(best).c}">▪</span> ${esc(giftIn(best).t)}, laid in by ${esc(best.gv.by)}` : ''}${graveDogText(best)}${kin.length ? `<br>child of ${kin.map(esc).join(' &amp; ')}` : ''}</span>`;
}
function woodyardTip(best) {
  const s = S.summary(w), Yd = s.yard, c = clockNow(), Y = w.wy;
  const ready = Y.gr.length ? Math.max(0, S.SEASON_DAYS - (c.day - Y.gr[0][0])) : null;
  const low = Yd.firewood < Yd.fuelWant / 2 && c.season >= 2;
  const busy = [Yd.splitting && `${Yd.splitting} at the block`, Yd.carrying && `${Yd.carrying} bringing logs in`].filter(Boolean).join(' · ');
  const fire = Yd.fire ? `<span class="bad">on fire for ${Yd.fire.hours} ${Yd.fire.hours === 1 ? 'hour' : 'hours'} · ${Yd.fire.lost} wood burnt so far · ${Yd.fire.beating ? `${Yd.fire.beating} fighting it` : 'nobody there yet'}</span><br>` : '';
  return `<b>${Y.sh >= 1 ? 'Woodshed' : 'Woodyard'}</b><br>${fire}${busy ? `<span class="fest">${busy}</span><br>` : ''}` +
    `${Yd.logs} logs by the block · ${low ? '<span class="bad">' : ''}${Yd.firewood} firewood of ${Yd.fuelWant} wanted for the winter${low ? '</span>' : ''}<br>` +
    `${Yd.green} timber seasoning${Yd.stacks ? ` in ${Yd.stacks} ${Yd.stacks === 1 ? 'stack' : 'stacks'}, the oldest dry in ${ready} days` : ''} · ${s.timber} seasoned for building<br>` +
    `<span class="m">${Yd.carried.toLocaleString()} logs carried in · ${Yd.split.toLocaleString()} split · ${Yd.seasoned.toLocaleString()} seasoned` +
    `${Yd.rotted ? ` · ${Yd.rotted} rotted in the rain` : ''}${Y.sh == null ? ' · open to the weather' : Y.sh < 1 ? ` · shed going up, ${Yd.shed}%` : ' · under a thatched roof'}${Yd.timberBurnt ? ` · ${Yd.timberBurnt} building timber burnt in cold winters` : ''}` +
    `${Yd.fires ? ` · ${Yd.fires} ${Yd.fires === 1 ? 'fire' : 'fires'}, ${Yd.fireBurnt.toLocaleString()} wood lost${Yd.lastFire >= 0 && !Yd.fire ? `, last ${when(Yd.lastFire)}` : ''}` : ''}${Yd.trough ? ' · a water trough at the end' : ''}</span>`;
}

function frame() {
  if (!w) return requestAnimationFrame(frame);
  // The island is worked out one hour ahead of the clock, so there is always a 'from' and a 'to' for every walker:
  // during real hour h we show the move from the end of hour h-1 to the end of hour h (frac runs 0 -> 1).
  const target = S.tickAt(w, Date.now()) + 1;
  if (w.t < target) {
    const fx = [];
    const behind = target - w.t;
    S.advanceTo(w, target, fx, 3000);
    if (behind <= 3) for (const f of fx) popups.push({ ...f, born: performance.now() });
    if (w.t < target) { $('catch').hidden = false; $('catch').textContent = `The island stirs… ${Math.ceil((target - w.t) / S.TICKS_PER_DAY)} days to catch up`; }
    else $('catch').hidden = true;
  }
  const tf = nowTickF();
  const frac = Math.max(0, Math.min(1, tf - (w.t - 1)));
  if (w.t !== lastTerrTick) {
    drawTerrain(); lastTerrTick = w.t; computeView(); noteDiaries(); updatePanels(); if (w.t >= target) live();
    if (thenOn) { buildThen(); $('then').innerHTML = thenCaption(); }
    const dd = Math.floor(w.t / S.HOURS_PER_DAY);
    if (!$('hist').hidden && dd !== stripDay && !stripHover) { stripDay = dd; drawHardYears(); } // this year's column grows a day at a time
  }

  const now = performance.now();
  const c = S.clock(Math.max(0, w.t - 1));
  const hf = c.hour + frac;
  const dark = darkness(hf);
  // the moon by night: how much light it gives (0..1) when the sky is open
  const nightDay = hf < 12 ? c.day - 1 : c.day; // after midnight it is still the evening's moon
  const skyOpen = { clear: 1, heat: 1, cold: 1 }[wxNow()] || 0;
  const moonL = dark > 0 ? (S.moonLight(Math.max(0, nightDay)) / 15) * skyOpen * (1 - S.eclShade(w, nightDay, hf) * 0.8) : 0;
  redK = S.eclShade(w, nightDay, hf); redOut = hf >= 22;

  if (isoOn && !thenOn) { // the other look: diorama.js
    isoFrame(now, c, frac, hf, dark, moonL);
    if (dark > 0.12 && skyOpen) drawMoon(Math.max(0, nightDay), Math.min(1, (dark - 0.12) * 3));
    spiritMarks(now);
    return requestAnimationFrame(frame);
  }

  // background sea: near-black with drifting glints; silver under a bright moon
  ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, cv.width, cv.height);
  const fogged = wxNow() === 'fog';
  if (fogged) { ctx.fillStyle = `rgba(120,130,138,${(0.16 * (1 - dark * 0.7)).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  const silver = moonL * Math.min(1, dark * 2);
  for (const s of sparks) {
    if (fogged && s.s < 0.8) continue; // fog swallows all but the brightest glints
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(now / 1400 + s.p));
    ctx.fillStyle = silver > 0.05 ? `rgba(${Math.round(150 + 80 * silver)},${Math.round(180 + 50 * silver)},${Math.round(220 + 15 * silver)},${Math.min(1, a * (0.25 + s.s * 0.5) * (1 + silver * 0.7)).toFixed(3)})`
      : `rgba(150,180,220,${(a * (0.25 + s.s * 0.5)).toFixed(3)})`;
    const sz = s.s > 0.85 ? 2 : 1;
    ctx.fillRect(Math.floor(s.x * cv.width), Math.floor(s.y * cv.height), sz * dpr, sz * dpr);
  }

  // scene at native resolution
  const k = view.s >= 2 ? Math.min(4, Math.floor(view.s)) : 1;
  if (scene.width !== PX * k) { SUB_K = k; scene.width = scene.height = PX * k; }
  sc.setTransform(SUB_K, 0, 0, SUB_K, 0, 0);
  sc.imageSmoothingEnabled = false;
  sc.clearRect(0, 0, PX, PX);
  sc.drawImage(terr, 0, 0);
  ambience(c, hf, now, 'below');
  farWater(now);
  // fire
  const fx0 = w.fire.x * TILE, fy0 = w.fire.y * TILE;
  const fl = Math.floor(now / 140) % 3;
  const fest = festNow(c), tale = S.taleNow(w, c), aleNow = S.aleNight(w, c);
  const RC = fest && w.fest.race && w.fest.race.d === c.day && c.hour >= 17 ? w.fest.race : null; // the midsummer race and its wreath
  const spin = S.spinning(w); // goat hair waiting to be spun: the children and the old twirl spindles when idle
  if (RC) raceStake(RC, now);
  if (fest) bonfire(fx0, fy0, now);
  else { px(sc, fx0 + 3, fy0 + 3, '#f0742b', 2, 3); px(sc, fx0 + 3 + (fl === 1 ? 1 : 0), fy0 + 2 - (fl === 2 ? 1 : 0), '#ffc23d', 1, 2); px(sc, fx0 + 4 - (fl === 0 ? 1 : 0), fy0 + 4, '#ffe48a', 1, 1); }
  if (tale) { // the fire is kept high all evening: logs crossed under it, flames on either side
    px(sc, fx0 + 1, fy0 + 6, '#6e4a2a', 6, 1);
    px(sc, fx0 + 2, fy0 + 4 - (fl === 1 ? 1 : 0), '#e0521f', 1, 2 + (fl === 1 ? 1 : 0)); px(sc, fx0 + 5, fy0 + 4 - (fl === 2 ? 1 : 0), '#e0521f', 1, 2 + (fl === 2 ? 1 : 0));
  }
  // the kiln while it is fired: flames in the mouth, smoke rolling off the dome; it smoulders for half a day after
  let kiln = null;
  if (w.pot) {
    const P = w.pot, lit = potFire(), firing = lit === 2;
    if (lit) {
      const KX = P.kx * TILE, KY = P.ky * TILE;
      if (firing) {
        px(sc, KX + 2, KY + 5, '#e0521f', 4, 2); px(sc, KX + 3, KY + 4, '#f0742b', 2, 1);
        px(sc, KX + 2 + ((now / 130) | 0) % 4, KY + 5, '#ffc23d'); if (fl === 2) px(sc, KX + 3, KY + 4, '#ffe48a');
      } else px(sc, KX + 3, KY + 6, '#7a2a14', 2, 1);
      for (let k = 0; k < (firing ? 4 : 2); k++) {
        const ph = ((now / (firing ? 70 : 120) + k * 17) % 40) / 40;
        const sx = KX + 3.5 + Math.sin(ph * 6 + k) * 1.5 + ph * 4, sy = KY - ph * 12;
        sc.fillStyle = `rgba(${firing ? '150,140,130' : '170,170,170'},${((1 - ph) * (firing ? 0.55 : 0.3)).toFixed(3)})`;
        sc.fillRect(Math.round(sx), Math.round(sy), firing && ph > 0.4 ? 2 : 1, firing && ph > 0.4 ? 2 : 1);
      }
      kiln = { x: KX + 4, y: KY + 5, firing };
    }
  }
  // the beach watch: a small driftwood fire above the tide line, banked low
  const watLit = watchFire(), wat = watLit ? { x: w.watch.x * TILE + 6, y: w.watch.y * TILE + 3 } : null;
  const watLow = watLit === 1; // the watcher has nodded off and nobody feeds it
  if (w.watch && w.watch.off != null) { // the watch was given up: a ring of stones round old ash
    const X = w.watch.x * TILE + 6, Y = w.watch.y * TILE + 3;
    px(sc, X, Y, '#8f8f8a', 2, 1); px(sc, X - 1, Y + 1, '#74746f', 1, 2); px(sc, X + 2, Y + 1, '#8f8f8a', 1, 2); px(sc, X, Y + 3, '#74746f', 2, 1);
    px(sc, X, Y + 1, '#2b2926', 2, 2); px(sc, X + 1, Y + 2, '#4a4742');
  }
  if (watLow) {
    px(sc, wat.x - 1, wat.y + 3, '#8a7a62', 4, 1);
    px(sc, wat.x, wat.y + 2, '#3a2a22', 2, 1); px(sc, wat.x + (Math.floor(now / 900) & 1), wat.y + 2, '#a83a18'); // the last ember
  } else if (wat) {
    const f2 = Math.floor(now / 170 + 1) % 3;
    px(sc, wat.x - 1, wat.y + 3, '#8a7a62', 4, 1); // bleached driftwood
    px(sc, wat.x, wat.y + 1, '#e0521f', 2, 2); px(sc, wat.x + (f2 === 1 ? 1 : 0), wat.y - (f2 === 2 ? 1 : 0), '#ffc23d', 1, 2);
    if (f2 === 0) px(sc, wat.x + 1, wat.y - 1, '#ffe48a');
  }
  // a fire on the landing beach, for one of their own who is over the water
  const kf = S.kinFire(w), kin = kf ? { x: sub(kf.x * TILE) - 1, y: sub(kf.y * TILE) - 1 } : null;
  if (kin) {
    const f2 = Math.floor(now / 180) % 3;
    px(sc, kin.x - 1, kin.y + 2, '#8a7a62', 4, 1);
    px(sc, kin.x, kin.y, '#e0521f', 2, 2); px(sc, kin.x + (f2 === 1 ? 1 : 0), kin.y - 1 - (f2 === 2 ? 1 : 0), '#ffc23d', 1, 2);
    for (let k = 0; k < 3; k++) px(sc, kin.x + ((Math.floor(now / 620) + k) % 2), kin.y - 4 - k * 2, `rgba(200,200,200,${0.35 - k * 0.1})`);
  }
  // the night at the stones: a small fire of sticks in the middle of the ring, lit from dusk to first light
  const vf = S.vigilFire(w, c), vig = vf ? { x: sub(vf.x * TILE) - 1, y: sub(vf.y * TILE) - 1 } : null;
  if (vig) {
    const f2 = Math.floor(now / 190 + 2) % 3;
    px(sc, vig.x - 1, vig.y + 2, '#5a3a22', 4, 1); // a few sticks
    px(sc, vig.x, vig.y + 1, '#c8461c', 2, 1); px(sc, vig.x + (f2 === 1 ? 1 : 0), vig.y - (f2 === 2 ? 1 : 0), '#ffb23d', 1, 2);
  }
  // smudge fires: a heap of damp straw smouldering between the rows, more smoke than flame
  const smudges = S.smudgeOn(w) ? w.smudge.on.map((o) => ({ x: o.x * TILE + 3, y: o.y * TILE + 4, id: o.id })) : [];
  // doorway smudges against the midges: a cracked pot of damp straw on the doorstep of each house near stale water,
  // smoking from dusk until the midges go down; its smoke joins the low drift of the field smudges below
  const doorSmoke = S.agueSmoking(w);
  if (doorSmoke && hf >= 17.5 && hf < 22.5) for (const id of doorSmoke) {
    const b = w.buildings.find((o) => o.id === id);
    if (!b) continue;
    const X = b.x * TILE + 1, Y = b.y * TILE + 7, f2 = Math.floor(now / 230 + id) % 4;
    px(sc, X, Y, '#7a4a2a', 2, 1); px(sc, X, Y - 1, '#a08a52', 2, 1); // the pot and the straw in it
    if (!f2) px(sc, X + (id & 1), Y - 1, '#c8461c');
    smudges.push({ x: X - 3, y: Y - 2, id: id * 7 + 3, door: true });
  }
  for (const o of smudges) {
    if (o.door) continue;
    const f2 = Math.floor(now / 210 + o.id) % 3;
    px(sc, o.x - 1, o.y + 2, '#6e5a3a', 4, 1); px(sc, o.x, o.y + 1, '#a08a52', 2, 1); // the straw heap
    px(sc, o.x + (f2 === 1 ? 1 : 0), o.y + 1, f2 ? '#c8461c' : '#ff8a2a');
  }
  const flames = drawBlaze(now);
  for (const o of drawHayHeat(now)) flames.push(o);
  const canoe = drawCanoe(now);
  const jetty = drawJetty(now);
  const pan = drawSaltPan(now);
  const dryKiln = drawParch(now);
  const market = drawMarket(now);
  const hall = drawHall(now);
  const seals = drawSeals(hf, now);
  const haul = drawHaul(frac);
  const biers = drawBier(frac);
  if (w.seat) drawSeat(snowAt(snowCover(), w.seat.x, w.seat.y));
  const board = drawBoard(now);
  // people
  const shown = [];
  let horner = null;
  const fcx = w.fire.x + 0.5, fcy = w.fire.y + 0.5, WC = S.wreckNow(w);
  const dyeOf = new Map(w.dye ? w.dye.h.map((e) => [e[0], dyeCol(e[0])]) : []); // each house in its own colour
  for (const p of w.people) {
    if (p.asleep) continue;
    if (hall && hall.full && p.task && (p.task.k === 'tale' || p.task.k === 'wake') && p.x >= w.street.hx && p.x <= w.street.hx + 2 && p.y >= w.street.hy && p.y <= w.street.hy + 1) continue; // indoors
    if (WC && WC.id === p.id && WC.st !== 'done') { // the castaway: on the sand wrapped in a cloak, or carried up slung in it between two
      let x = p.px + (p.x - p.px) * frac, y = p.py + (p.y - p.py) * frac;
      const up = WC.st === 'carry' ? 3 : 0, vert = Math.abs(WC.uy) > Math.abs(WC.ux), X = sub(x * TILE), Y = sub(y * TILE) - up;
      if (vert) { px(sc, X, Y - 2, '#d9b89a'); px(sc, X, Y - 1, '#7d6a52', 1, 3); px(sc, X + 1, Y - 1, '#5e4c38', 1, 3); px(sc, X, Y + 2, '#2e3a44'); }
      else { px(sc, X - 2, Y, '#d9b89a'); px(sc, X - 1, Y, '#7d6a52', 3, 1); px(sc, X - 1, Y + 1, '#5e4c38', 3, 1); px(sc, X + 2, Y, '#2e3a44'); }
      shown.push({ p, x, y });
      continue;
    }
    let x = p.px + (p.x - p.px) * fw(p, frac), y = p.py + (p.y - p.py) * fw(p, frac);
    const moving = (p.x !== p.px || p.y !== p.py) && fw(p, frac) < 1;
    const dancing = fest && p.task && p.task.k === 'fest' && !moving;
    let hop = 0;
    if (dancing) { // the ring turns around the bonfire, each ring the other way, everyone skipping
      const dx = x - fcx, dy = y - fcy, r = Math.hypot(dx, dy) || 1;
      const a = Math.atan2(dy, dx) + ((p.task.r || 0) % 2 ? -1 : 1) * (now / (2400 * r));
      x = fcx + Math.cos(a) * r; y = fcy + Math.sin(a) * r;
      hop = Math.floor(now / 240 + p.id) % 2;
    }
    const X = sub(x * TILE) - 1, Y = sub(y * TILE) - 3 - hop;
    const age = S.ageY(w, p);
    const racing = p.task && p.task.k === 'race' && moving;
    const step = moving || dancing ? Math.floor(now / (racing ? 80 : 180) + p.id) % 2 : 0;
    if (p.sick && !moving) { // lying in the doorway under a blanket, a pale face, now and then a shiver
      const sh = Math.floor(now / 700 + p.id) % 5 === 0 ? 1 : 0;
      px(sc, X - 1 + sh, Y + 2, '#c9d4a8'); px(sc, X + sh, Y + 2, '#7d6a52', 4, 2); px(sc, X + 1 + sh, Y + 2, '#a08868', 2, 1);
      if (p.eg === 1) { // the cold fire: a flushed face, a fit of twitching now and then, hands and feet burning red at the blanket's ends
        const fit = Math.floor(now / 300 + p.id * 1.3) % 9 < 2 ? (Math.floor(now / 90) & 1) : 0;
        px(sc, X - 1 + sh + fit, Y + 2, '#d98a7a'); px(sc, X + 4 + sh, Y + 3, '#c4503c'); px(sc, X + 4 + sh, Y + 2, '#e06a48');
      } else if (Math.floor(now / 2600 + p.id * 0.7) % 3 === 0) px(sc, X - 1, Y, 'rgba(183,201,138,0.7)'); // breath in the cold
      shown.push({ p, x, y });
      continue;
    }
    if (p.ag != null && !moving && S.agueFit(w, p, c)) { // an ague fit: huddled in the doorway under a blanket, shaking hard, grey-blue in the face
      const sh = Math.floor(now / 110 + p.id) & 1;
      px(sc, X + sh, Y + 1, '#7d6a52', 3, 3); px(sc, X + 1 + sh, Y + 1, '#9a8466', 1, 2);
      px(sc, X + 1 + sh, Y, '#a9b8bf');
      shown.push({ p, x, y });
      continue;
    }
    if (!moving && !p.task && w.cough && S.coughKept(w, p)) { // on the doorstep: a whooping child doubled over in a fit, or a parent sat beside one
      const y0 = Y + (age < 14 ? 2 : 1), fit = p.cg ? Math.floor(now / 420 + p.id * 1.7) % 11 : -1;
      const bend = fit >= 0 && fit < 5 ? fit % 2 : 0; // a run of hacking coughs, then the whoop
      px(sc, X + 1, y0 + bend, '#f1c9a5'); px(sc, X, y0 + 1, p.cg ? COUGH_COL : '#d9d9d9', 3, 1); px(sc, X, y0 + 2, '#5a4a3a', 3, 1);
      if (fit >= 0 && fit < 5) px(sc, X + 3 + (fit >> 1), y0 - 1 + bend, 'rgba(230,236,240,0.7)'); // breath forced out
      else if (fit === 5) { px(sc, X + 1, y0 - 1, '#f1c9a5'); px(sc, X + 3, y0 - 2, 'rgba(230,236,240,0.45)', 2, 1); } // head thrown back for the whooping gasp
      else if (!p.cg && Math.floor(now / 900 + p.id) % 4 === 0) px(sc, X + 3, y0, '#f1c9a5'); // a hand on the child's back
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.sea && p.task.sw) { // rolled out of the dugout in a squall: a head in the swell, arms flailing, white water round it
      const BX = sub(x * TILE), BY = sub(y * TILE), bob = Math.floor(now / 260 + p.id) % 2, arm = Math.floor(now / 200) % 2;
      const Q = w.squall && w.squall.cur;
      if (Q && Q.w) sprite(sc, ['.bbbbbbb.', 'bbbbbbbbb'], BX + 4, BY + 2 + (1 - bob), OWN_DCOLS); // the upturned hull wallowing just off
      px(sc, BX - 2, BY + 1, 'rgba(235,242,250,0.7)', 5, 1); // the splash round the swimmer
      px(sc, BX - 1, BY - 1 + bob, '#f1c9a5', 2, 2);
      if (floatIn()) { px(sc, BX + 1, BY - bob, FLOAT_COL, 3, 2); px(sc, BX + 1, BY - bob, FLOAT_HI); px(sc, BX + 1, BY + 1 - bob, '#f1c9a5'); } // both arms round the float
      else px(sc, arm ? BX - 3 : BX + 2, BY - 1, '#f1c9a5'); // an arm comes over
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.isl === 2) { // over on the far isle: only their fire shows, at the edge of the sea
      const BX = sub(x * TILE), BY = sub(y * TILE), f = Math.floor(now / 190) % 3;
      px(sc, BX - 1, BY + 1, 'rgba(120,110,100,0.5)', 4, 1); px(sc, BX, BY, f ? '#e0521f' : '#ffc23d', 2, 1); px(sc, BX + (f === 1 ? 1 : 0), BY - 1, '#ffc23d');
      for (let k = 0; k < 3; k++) px(sc, BX + ((Math.floor(now / 600) + k) % 2), BY - 3 - k * 2 - (Math.floor(now / 400) % 2), `rgba(200,200,200,${0.4 - k * 0.11})`);
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.sea) { // out in the dugout: head and shoulders over the gunwale, paddle dipping, or a line over the side
      const BX = sub(x * TILE) - 4, BY = sub(y * TILE) - 1 + (w.squall && w.squall.cur && w.squall.cur.id === p.id ? Math.floor(now / 230) % 2 : 0); // pitching in a squall
      if (moving) px(sc, BX + (p.x < p.px ? 9 : -2), BY + 1, 'rgba(200,220,240,0.35)', 2, 1); // the wake
      sprite(sc, DUGOUT, BX, BY, OWN_DCOLS);
      if (w.canoe && w.canoe.sa) drawSail(BX + 2, BY, moving && !(w.squall && w.squall.cur && w.squall.cur.id === p.id), now);
      if (floatIn()) { px(sc, BX + 1, BY, FLOAT_COL, 2, 1); px(sc, BX + 1, BY, FLOAT_HI); }
      px(sc, BX + 4, BY - 2, '#f1c9a5'); px(sc, BX + 4, BY - 1, ROLE.fish);
      if (moving) { if (Math.floor(now / 300 + p.id) % 2) px(sc, BX + 5, BY + 1 + (Math.floor(now / 600 + p.id) % 2 ? -2 : 2), '#b49a6a', 1, 2); }
      else { // a hand line over the side, now and then a tug
        const tug = Math.floor(now / 700 + p.id) % 5 === 0 ? 1 : 0;
        px(sc, BX + 5, BY - 2, '#8a5a32'); px(sc, BX + 6, BY - 2 + tug, 'rgba(255,255,255,0.55)', 1, 4 - tug);
      }
      shown.push({ p, x, y });
      continue;
    }
    const col = p.sick ? '#b7c98a' : age < 14 ? '#f4f4f4' : age >= 65 ? '#a3a3a3' : ROLE[p.task ? p.task.k : 'idle'] || '#d9d9d9';
    if (!moving && S.bierSeen(w, p) === 1) { // the dead go by: the tool on the ground, head bent, hands folded
      const y0 = Y + (age < 14 ? 1 : 0), dy = dyeOf.get(p.home);
      px(sc, X + 1, y0, age >= S.WHITE_AGE ? '#f2f2ee' : BOWED[p.id % 4]); // the crown of the head
      px(sc, X, y0 + 1, col, 3, age < 14 ? 1 : 2); if (dy) px(sc, X, y0 + (age < 14 ? 1 : 2), dy, 3, 1);
      px(sc, X + 1, y0 + 1, '#f1c9a5');
      px(sc, X, Y + 3, '#3a3a3a'); px(sc, X + 2, Y + 3, '#3a3a3a');
      if (age >= 14 && p.task && S.JOB_OF[p.task.k]) px(sc, X + 4, Y + 3, WOOD, 3, 1);
      shown.push({ p, x, y });
      continue;
    }
    if (RC && RC.win === p.id && c.hour >= 20) { px(sc, X, Y + (age < 14 ? 0 : -1), OAK, 3, 1); px(sc, X + 1, Y + (age < 14 ? 0 : -1), OAK_HI); } // the winner's oak wreath
    else if (dancing) px(sc, X + (age < 14 ? 1 : 0), Y + (age < 14 ? 0 : -1), CROWN[p.id % CROWN.length], age < 14 ? 1 : 3, 1); // a crown of summer flowers
    if (racing) px(sc, p.x < p.px ? X + 3 : X - 1, Y + 1 + step, '#f1c9a5'); // arms pumping
    const telling = p.task && p.task.k === 'tale' && !moving && w.tale && w.tale.id === p.id;
    if (p.task && p.task.k === 'tale' && !moving && !telling) { // sat on the ground facing the fire, knees drawn up
      const y0 = Y + (age < 14 ? 2 : 1);
      px(sc, X + 1, y0, '#f1c9a5'); px(sc, X, y0 + 1, col, 3, 1); px(sc, X, y0 + 2, '#5a4a3a', 3, 1);
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.k === 'mind' && !moving && S.dozing(w, p)) { // nodded off on the stool: chin on the chest, hands in the lap, a z or two going up
      const g = Math.floor(now / 650 + p.id) % 3;
      px(sc, X, Y + 2, col, 2, 1); px(sc, X + 2, Y + 2, '#f1c9a5'); px(sc, X + 1, Y + 3, '#f1c9a5');
      px(sc, X - 1, Y + 3, MIND_STOOL); px(sc, X + 2, Y + 3, MIND_STOOL, 2, 1); px(sc, X - 1, Y + 4, MIND_STOOL); px(sc, X + 3, Y + 4, MIND_STOOL);
      px(sc, X + 3 + g, Y - g, 'rgba(255,255,255,0.65)'); if (g) px(sc, X + 2 + g, Y + 1 - g, 'rgba(255,255,255,0.3)');
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.k === 'watch' && !moving && S.watchDoze(w, p)) { // the watcher curled up on the sand, a z or two going up
      const g = Math.floor(now / 650 + p.id) % 3;
      px(sc, X - 1, Y + 3, '#f1c9a5'); px(sc, X, Y + 3, col, 2, 1); px(sc, X + 2, Y + 3, '#5a4a3a', 2, 1); px(sc, X, Y + 2, col, 2, 1);
      px(sc, X + 1 + g, Y - g, 'rgba(255,255,255,0.65)'); if (g) px(sc, X + g, Y + 1 - g, 'rgba(255,255,255,0.3)');
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.k === 'eyes' && !moving) { // a big child on the step by the minder, knees up, hands busy with a bit of net; now and then a look up
      const y0 = Y + 2, look = Math.floor(now / 1500 + p.id * 5) % 3 === 0 ? 1 : 0, hand = Math.floor(now / 500 + p.id) % 2;
      px(sc, X + 1, y0 - look, '#f1c9a5'); px(sc, X, y0 + 1, col, 3, 1); px(sc, X, y0 + 2, '#5a4a3a', 3, 1);
      if (!look) px(sc, X + (hand ? 3 : 2), y0 + 1, '#b49a6a');
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.k === 'mind' && !moving && !sitsOld(p)) { // sat on a stool by the door, hands busy with a bit of work; now and then a look round for the little ones
      const look = Math.floor(now / 1900 + p.id * 3) % 4 === 0 ? (p.id & 1 ? -1 : 1) : 0, hand = Math.floor(now / 700 + p.id) % 2;
      px(sc, X + 1 + look, Y + 1, '#f1c9a5'); px(sc, X, Y + 2, col, 3, 1); px(sc, X + (hand ? 0 : 2), Y + 2, '#f1c9a5');
      px(sc, X - 1, Y + 3, MIND_STOOL, 5, 1); px(sc, X - 1, Y + 4, MIND_STOOL); px(sc, X + 3, Y + 4, MIND_STOOL);
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && (p.task.k === 'vigil' || p.task.k === 'kinfire') && !moving && !p.task.ld) { // sat hunched by a stone with a cloak round the shoulders; now and then a look over the shoulder
      const look = Math.floor(now / 2300 + p.id * 7) % 5 === 0 ? (p.id & 1 ? -1 : 1) : 0;
      px(sc, X + 1 + look, Y + 1, '#f1c9a5'); px(sc, X, Y + 2, '#6e5a44', 3, 1); px(sc, X, Y + 3, '#4e4034', 3, 1);
      shown.push({ p, x, y });
      continue;
    }
    if (p.task && p.task.k === 'table' && !moving && p.task.q >= 0 && p.task.q < 10) { // sat on a log at a neighbour's board, a hand going up to the mouth
      const y0 = Y + (age < 14 ? 1 : 0), back = p.task.q & 1, bite = Math.floor(now / 520 + p.id * 1.7) % 5, dy = dyeOf.get(p.home);
      px(sc, X + 1, y0, back ? '#4a3424' : '#f1c9a5'); px(sc, X, y0 + 1, age < 14 && dy ? dy : col, 3, 1); px(sc, X, y0 + 2, dy || col, 3, 1);
      if (bite === 0) px(sc, X + 2, y0, BREAD); else px(sc, X + (bite & 1 ? 2 : 0), y0 + (back ? 0 : 2), '#f1c9a5');
      shown.push({ p, x, y });
      continue;
    }
    if (sitsOld(p)) { // the oldest, in the seat by the hearth: white head, both hands on the stick, one lifted now and then when there is somebody to tell a story to
      const up = Math.floor(now / 800 + p.id) % 5 === 1 && S.seatKids(w).length > 0;
      px(sc, X + 1, Y - 1, '#f2f2ee'); px(sc, X + 1, Y, '#f1c9a5'); px(sc, X, Y + 1, col, 3, 1); px(sc, X, Y + 2, dyeOf.get(p.home) || col, 3, 1); px(sc, X, Y + 3, '#3a3a3a'); px(sc, X + 2, Y + 3, '#3a3a3a');
      px(sc, X + 4, Y + 1, '#b49a6a', 1, 4); px(sc, X + 3, Y + (up ? -1 : 1), '#f1c9a5');
      shown.push({ p, x, y });
      continue;
    }
    if (telling) { // the teller's hands rise and fall with the tale
      const g = Math.floor(now / 650 + p.id) % 4;
      if (g === 1 || g === 2) px(sc, X - 1, Y - 1, '#f1c9a5', 1, 2);
      if (g === 2 || g === 3) px(sc, X + 3, Y - 1, '#f1c9a5', 1, 2);
    }
    if (redK > 0 && p.task && p.task.k === 'gather' && !moving) { // under the red moon: a pot beaten over the head to drive the dark off, or an arm up to point
      const g = Math.floor(now / 210 + p.id * 1.7) % 4, top = age < 14 ? Y + 1 : Y;
      if (w.ecl.fr && p.id % 3) { px(sc, X - 1, top - 1, '#a8643a', 2, 2); px(sc, X + 3, top - (g % 2), '#8a5a32', 1, 2); if (g === 1) px(sc, X + 1, top - 3, 'rgba(255,255,255,0.7)'); }
      else if (p.id % 2) { px(sc, X + 3, top, '#f1c9a5'); px(sc, X + 4, top - 1, '#f1c9a5'); }
    }
    if (aleNow && age >= 14 && p.task && p.task.k === 'gather' && !moving) { // the harvest home: a cup of ale in hand, raised now and then
      const g = Math.floor(now / 900 + p.id * 1.3) % 5;
      px(sc, X + 3, Y + (g === 0 ? 0 : 1), ALE_CUP_COL, 1, 2); if (g === 0) px(sc, X + 3, Y - 1, ALE_FROTH);
    }
    if (age < 14 && p.task && p.task.k === 'climb' && !moving) { // up in the crown of the tree: head and shirt among the leaves, legs dangling, now and then a hand up to the next branch
      const g = Math.floor(now / 520 + p.id * 5) % 6, high = p.tm === 'b' ? 2 : 0;
      const CX = sub((x + p.task.dx * 0.85) * TILE) - 1, CY = sub((y + p.task.dy * 0.85) * TILE) - 6 - high - (g === 3 ? 1 : 0);
      px(sc, CX - 1, CY + 3, '#6e4c2e', 5, 1); // the branch
      px(sc, CX + 1, CY + 1, '#f1c9a5'); px(sc, CX, CY + 2, '#f4f4f4', 3, 1);
      px(sc, CX + (g % 2), CY + 4, '#555'); px(sc, CX + 2 - (g % 2), CY + 4, '#555'); // legs swinging
      if (g === 2 || g === 3) px(sc, CX + ((p.id & 1) ? 3 : -1), CY, '#f1c9a5'); // reaching up
      if (g === 5) px(sc, CX + ((p.id & 1) ? -2 : 4), CY + 1, '#4f8f3a'); // a shaken leaf
      shown.push({ p, x, y });
      continue;
    }
    if (age < 14 && p.task && p.task.k === 'wade' && !moving) { // knee-deep in the surf, a ring of foam round the legs, now and then a splash
      const WX = sub((x + p.task.dx * 0.55) * TILE) - 1, WY = sub((y + p.task.dy * 0.55) * TILE) - 3;
      const g = Math.floor(now / 330 + p.id * 3) % 6, bend = g === 4; // bent double over a cockle
      px(sc, WX + 1, WY + 1 + (bend ? 1 : 0), '#f1c9a5'); px(sc, WX, WY + 2, '#f4f4f4', 3, 1);
      px(sc, WX - 1, WY + 3, 'rgba(235,245,255,0.75)', 5, 1); // foam round the knees
      if (g === 1 || g === 2) { // arms up, water thrown at a neighbour
        const dir = (p.id & 1) ? 1 : -1;
        px(sc, WX + 1 + dir * 2, WY + 1, '#f1c9a5');
        px(sc, WX + 1 + dir * (g + 2), WY - g + 1, 'rgba(220,238,255,0.8)'); px(sc, WX + 1 + dir * (g + 3), WY - g + 2, 'rgba(220,238,255,0.55)');
      }
      shown.push({ p, x, y });
      continue;
    }
    if (age < 14 && p.task && !moving && ((p.task.k === 'slide' && w.ice && w.ice.on) || p.task.k === 'pslide')) { const pond = p.task.k === 'pslide', tdx = pond ? 0 : p.task.dx, tdy = pond ? 0.01 : p.task.dy; // out on the shore ice, or the pond: a run, then a long slide with the arms out, back and forth
      const g = (now / 1600 + p.id * 0.37) % 1, run = g < 0.5 ? g * 2 : 2 - g * 2; // there and back
      const side = (p.id & 1) ? 1 : -1, along = Math.round((run - 0.5) * 8) * side;
      const Q = pond ? w.spring.pd : null, SX = Q ? Math.round((Q.x + S.POND_W / 2) * TILE - 2 + along * 1.5 + S.hash(p.id, 1, 83) * 2) : sub((x + tdx * 0.8) * TILE) - 1 + (tdx ? 0 : along), SY = Q ? Q.y * TILE + 1 + (p.id % 5) * 2 : sub((y + tdy * 0.8) * TILE) - 3 + (tdy ? 0 : along);
      const fallen = Math.floor(now / 1600 + p.id * 0.37) % 7 === 3 && g > 0.45 && g < 0.6; // now and then a bump onto the backside
      if (fallen) { px(sc, SX, SY + 3, col, 3, 1); px(sc, SX + 3, SY + 3, '#f1c9a5'); px(sc, SX - 1, SY + 3, '#555'); }
      else {
        px(sc, SX + 1, SY + 1, '#f1c9a5'); px(sc, SX, SY + 2, col, 3, 1);
        px(sc, SX - 1, SY + 2, '#f1c9a5'); px(sc, SX + 3, SY + 2, '#f1c9a5'); // arms out for balance
        px(sc, SX, SY + 3, '#555'); px(sc, SX + 2, SY + 3, '#555');
        if (run > 0.15 && run < 0.85) px(sc, SX + 1 - side * 2, SY + 4, 'rgba(235,244,250,0.6)', 2, 1); // a scrape in the frost
      }
      shown.push({ p, x, y });
      continue;
    }
    if (age >= 14 && p.task && p.task.k === 'icefish' && !moving && w.ice && w.ice.on) { // hunched on a hide out on the shore ice over a black hole, jigging a line; now and then a fish flips onto the ice
      const out = Math.min(w.ice.wd, 2) * 0.75;
      const HX = sub((x + p.task.dx * out) * TILE) - 1, HY = sub((y + p.task.dy * out) * TILE) - 2;
      const g = Math.floor(now / 450 + p.id * 3) % 12, jig = g % 2;
      px(sc, HX + 4, HY + 3, '#0e1a26', 2, 2); px(sc, HX + 4, HY + 3, 'rgba(120,150,175,0.8)', 2, 1); // the hole, rimmed with chipped ice
      px(sc, HX - 1, HY + 3, '#6e5a44', 4, 1); // the hide sat on
      px(sc, HX + 1, HY, '#f1c9a5'); px(sc, HX, HY + 1, ROLE.fish, 3, 2); // hunched over
      px(sc, HX + 3, HY + 1 + jig, '#8a5a32'); px(sc, HX + 4, HY + 2 + jig, 'rgba(255,255,255,0.6)', 1, 2 - jig); // the stick and the line jigging
      if (g === 11) { px(sc, HX + 6, HY + 2, '#c8d8e0', 2, 1); px(sc, HX + 8, HY + 1, '#c8d8e0'); } // a fish flapping on the ice
      if (Math.floor(now / 2600 + p.id * 0.7) % 3 === 0) px(sc, HX, HY - 1, 'rgba(230,236,240,0.5)'); // breath in the cold
      shown.push({ p, x, y });
      continue;
    }
    if (age < 14) {
      px(sc, X + 1, Y + 1, '#f1c9a5'); px(sc, X, Y + 2, (!p.sick && dyeOf.get(p.home)) || col, 3, 1); px(sc, X + step, Y + 3, '#555', 1, 1); px(sc, X + 2 - step, Y + 3, '#555', 1, 1);
      const rp = idleKid(p) ? S.raidPlay(w, p) : null;
      if (rp === 1) { px(sc, X - 1, Y + 1, '#b49a6a', 1, 2); px(sc, X + 1, Y, '#5a4a3a', 2, 1); } // the raider: a hood, and a stolen sack on the back
      else if (rp === 2) { // the watcher: a stick for a brand, waved overhead
        const g = Math.floor(now / 260 + p.id) % 3;
        px(sc, X + 3, Y + 1 - (g ? 1 : 0), '#f1c9a5'); px(sc, X + 3 + (g === 2 ? 1 : 0), Y - (g ? 2 : 1), '#8a5a32', 1, 2); if (g) px(sc, X + 3 + (g === 2 ? 1 : 0), Y - 3, '#e0521f');
      }
      if (p.task && p.task.k === 'scare') { // the clapper swung over the head, both arms up; a white tick when it claps
        const g = Math.floor(now / 200 + p.id) % 4, sx = g < 2 ? X - 1 : X + 3;
        px(sc, X - 1, Y + 1, '#f1c9a5'); px(sc, X + 3, Y + 1, '#f1c9a5');
        px(sc, sx, Y - 1, '#9a7a4e', 1, 2); px(sc, sx + (g < 2 ? -1 : 1), Y - 1, '#b49a6a', 1, 2);
        if (!moving && (g === 1 || g === 3)) px(sc, sx + (g < 2 ? -2 : 2), Y - 2, 'rgba(255,255,255,0.8)');
      }
      if (p.task && p.task.k === 'turn' && !moving) { // a forked stick dipped under the row and flicked up; a wisp of hay flies
        const g = Math.floor(now / 260 + p.id) % 4, dir = (p.id & 1) ? 1 : -1, sx = dir > 0 ? X + 3 : X - 1;
        px(sc, sx, Y + 2 - (g === 2 ? 1 : 0), WOOD); px(sc, sx + dir, Y + 3 - (g === 2 ? 2 : 0), WOOD);
        if (g === 2) { px(sc, sx + dir * 2, Y, '#d9c98a', 2, 1); px(sc, sx + dir * 3, Y - 1, '#cdbb72'); }
        else px(sc, sx + dir * 2, Y + 3, '#cdbb72', 2, 1);
      }
      if (p.task && p.task.k === 'pond' && !moving) { const g = Math.floor(now / 230 + p.id) % 3; px(sc, X + (g === 1 ? 2 : 0), Y + 3, '#a08a62'); if (g === 2) { px(sc, X - 1, Y + 1, '#f1c9a5'); px(sc, X + 3, Y + 1, '#f1c9a5'); px(sc, X + 3, Y + 3, '#b39b70'); } } // stamping in the clay, arms out
      if (p.task && p.task.k === 'glean' && !moving) { // bent to the stubble for a dropped ear, then up with it into the held-out shirt
        const g = Math.floor(now / 380 + p.id) % 4, sx = (p.id & 1) ? X + 3 : X - 1;
        px(sc, X, Y + 3, '#d9c38a', 3, 1);
        px(sc, sx, Y + (g === 1 ? 4 : g === 2 ? 3 : 2), '#f1c9a5'); if (g > 1) px(sc, sx, Y + (g === 2 ? 2 : 1), '#f2cd4c');
      }
      if (p.task && p.task.k === 'spur' && !moving) { // a hand dips to the heap and lifts a black spur toward the fire
        const g = Math.floor(now / 330 + p.id) % 4, sx = (p.id & 1) ? X + 3 : X - 1;
        px(sc, sx, Y + 3 - (g === 1 ? 1 : 0), '#f1c9a5');
        if (g === 1) px(sc, sx, Y + 1, '#2a1630');
      }
      if (p.task && p.task.k === 'snow' && !moving) {
        if (p.task.o != null) { if (Math.floor(now / 400 + p.id) % 2) px(sc, X + ((p.id & 1) ? -1 : 3), Y + 2, SNOW_W); } // patting snow onto the snowman
        else { // a snowball lobbed across the green
          const k = ((now / 1100 + p.id * 0.37) % 1.6), dir = (p.id & 2) ? 1 : -1;
          if (k < 1) px(sc, Math.round(X + 1 + dir * k * 14), Math.round(Y + 1 - Math.sin(Math.PI * k) * 5), SNOW_W);
          else if (k < 1.12) px(sc, Math.round(X + 1 + dir * 14) - 1, Y + 3, SNOW_SH, 3, 1); // splat
        }
      }
    } else {
      px(sc, X + 1, Y, '#f1c9a5'); px(sc, X, Y + 1, col, 3, 2); if (dyeOf.has(p.home)) px(sc, X, Y + 2, dyeOf.get(p.home), 3, 1); px(sc, X + step * 2, Y + 3, '#3a3a3a', 1, 1); px(sc, X + 2 - step * 2, Y + 3, '#3a3a3a', 1, 1);
      if (age >= S.WHITE_AGE && !dancing) px(sc, X + 1, Y - 1, '#f2f2ee'); // white-haired
      if (withStick(p, age, moving)) px(sc, X - 1, Y + 1 + (step ? 1 : 0), '#b49a6a', 1, step ? 2 : 3); // leaning on a stick
      if (p.task && !moving) work(p.task.k === 'well' && p.task.key === 'wl1' ? 'haul' : p.task.k === 'split' ? 'chop' : p.task.k === 'shed' ? 'build' : p.task.k, p.id, X, Y, now);
      if (p.lg > 0 && moving) { px(sc, X - 2, Y - 1, '#7a4e2a', 7, 2); px(sc, X + 4, Y - 1, '#c09060', 1, 2); px(sc, X - 2, Y - 1, '#c09060'); } // logs on the shoulder
      if (p.task && p.task.k === 'fish' && !moving) { // rod held out toward the water, line bobbing
        const bob = Math.floor(now / 500 + p.id) % 3 === 0 ? 1 : 0;
        px(sc, X + 3, Y, '#8a5a32', 1, 1); px(sc, X + 4, Y - 1, '#8a5a32', 1, 1);
        px(sc, X + 5, Y - 1, 'rgba(255,255,255,0.55)', 1, 3 + bob); px(sc, X + 5, Y + 2 + bob, '#e8e8e8', 1, 1);
      }
      if (p.task && p.task.k === 'hunt') { // an ash spear, flint point up; jabbed forward at the lair
        const jab = !moving && Math.floor(now / 260 + p.id) % 4 === 0 ? 1 : 0;
        px(sc, X + 3 + jab, Y - 2, '#b49a6a', 1, 5); px(sc, X + 3 + jab, Y - 3, '#e8e8e8', 1, 1);
      }
      if (p.task && p.task.k === 'seal') { // a short blackthorn club, knob up; raised high once down among the seals
        const up = !moving && Math.floor(now / 300 + p.id) % 3 !== 0;
        px(sc, X + 3, Y - (up ? 2 : 0), '#4a3322', 1, 3); px(sc, X + 3, Y - (up ? 3 : 1), '#6e4a2a', 2, 1);
      }
      if (p.task && p.task.k === 'crowman' && moving) { px(sc, X + 3, Y - 3, '#6e4a2a', 1, 6); px(sc, X + 2, Y - 2, '#7a5a36', 4, 1); px(sc, X + 3, Y - 4, '#d9c79a'); } // the scarecrow over the shoulder
      if (p.task && p.task.k === 'cheese' && moving) { px(sc, X + 3, Y + 2, '#7a5232', 2, 2); px(sc, X + 3, Y + 2, '#efe9da', 2, 1); } // a pail of milk in the hand
      if (p.task && p.task.k === 'water') { // out with an empty skin over the shoulder; home with a full jar on the head, or a fat skin on the back
        const jar = w.techs.includes('pottery');
        if (!p.task.b) px(sc, X - 1, Y + 1, '#6b4a2c', 1, 2);
        else if (jar) { px(sc, X, Y - 2, '#a0623a', 3, 2); px(sc, X + 1, Y - 3, '#b87444'); px(sc, X, Y - 2, '#c48450'); }
        else { px(sc, X - 1, Y, '#5a3d24', 2, 3); px(sc, X - 1, Y, '#7a5636'); }
      }
      if (p.task && p.task.k === 'muck' && moving) { px(sc, X - 1, Y, WOOD, 2, 3); px(sc, X - 1, Y - 1, '#3d2a19', 2, 1); } // a basket of muck on the back
      if (p.task && p.task.k === 'wrack' && moving) { // an empty basket down to the strand; back up dripping weed over the rim
        px(sc, X - 1, Y, WOOD, 2, 3);
        if (p.task.b) { px(sc, X - 1, Y - 1, WEED, 2, 1); px(sc, X - 2, Y, WEED_LT); if ((now / 400 + p.id) % 2 < 1) px(sc, X - 1, Y + 3, 'rgba(150,190,220,0.6)'); }
      }
      if (p.task && p.task.k === 'swap' && moving) { // over with a basket of grain on the hip; home with the jar, the folded blanket or the jug
        const q = p.task.q;
        if (!p.task.b) { px(sc, X + 3, Y + 1, WOOD, 2, 2); px(sc, X + 3, Y + 1, '#d9c38a', 2, 1); }
        else if (q === 'j') { px(sc, X + 3, Y + 1, JAR, 2, 2); px(sc, X + 3, Y + 1, JAR_HI); }
        else if (q === 'c') { px(sc, X - 1, Y, LOOM_CLOTH[0], 2, 3); px(sc, X - 1, Y + 1, LOOM_CLOTH[1], 2, 1); }
        else if (q === 'h') { const c = p.id % 2 ? HEN_BROWN : HEN, up = Math.floor(now / 260 + p.id) % 4 === 0 ? 1 : 0; px(sc, X + 2, Y + 2, c, 3, 2); px(sc, X + 4, Y + 1 - up, c, 1, 1 + up); px(sc, X + 4, Y - up, '#d8433a'); } // a hen under the arm, craning its neck
        else { px(sc, X + 3, Y + 1, '#a4532e', 1, 2); px(sc, X + 3, Y + 1, '#d4c4aa'); }
      }
      if (p.task && p.task.k === 'haul') { // the kill slung over a shoulder
        const q = p.task.q, fur = q === 'wolf' ? '#8a8d93' : q === 'deer' ? '#9a6a3c' : q === 'seal' ? '#7d7f82' : '#4d3527';
        px(sc, X - 1, Y - 1, fur, 4, 2); px(sc, X - 2, Y, fur, 1, 1); px(sc, X + 3, Y - 1, q === 'wolf' ? '#b4b7bc' : q === 'deer' ? '#efe6d2' : q === 'seal' ? '#55575b' : '#7a5444', 1, 1);
      }
    }
    if (w.heal && w.heal.id === p.id && age >= 14) { // the healer's basket on the hip, green leaves showing
      px(sc, X - 1, Y + 2, '#8a5a32', 1, 2); px(sc, X - 1, Y + 1, '#8fcf7e', 1, 1);
      if (p.task && p.task.k === 'tend' && !moving) { // stooped over the bed with a steaming bowl
        px(sc, X + 3, Y + 2, '#a08868', 2, 1);
        if (Math.floor(now / 400 + p.id) % 3) px(sc, X + 3 + (Math.floor(now / 800) % 2), Y + 1, 'rgba(220,235,210,0.6)', 1, 1);
      }
      if (p.task && p.task.k === 'herb' && !moving && Math.floor(now / 350 + p.id) % 2) px(sc, X + 1, Y + 3, '#8fcf7e', 2, 1); // bent to pick
    }
    if (w.goats && w.goats.hid === p.id && p.task && p.task.k === 'herd') { // the herder's crook, hooked at the top
      const top = age < 14 ? Y - 1 : Y - 2;
      px(sc, X + 3, top, '#9a7a4e', 1, Y + 4 - top); px(sc, X + 4, top, '#9a7a4e'); px(sc, X + 4, top + 1, '#9a7a4e');
    }
    if (p.task && !moving && age >= 14) {
      if (p.task.k === 'shape') { px(sc, X + 3, Y + 2, JAR_WET, 2, 2); if (Math.floor(now / 450 + p.id) % 2) px(sc, X + 3, Y + 1, '#f1c9a5'); } // coiling a jar, hands on the rim
      else if (p.task.k === 'clay' && Math.floor(now / 320 + p.id) % 2) px(sc, X + 3, Y + 3, '#857e72', 2, 1); // digging at the bank
      else if (p.task.k === 'jetty') { const up = Math.floor(now / 260 + p.id) % 2; px(sc, X + 3, Y + (up ? 0 : 2), '#8a6a4a', 1, 2); px(sc, X + 3, Y + (up ? -1 : 1), '#6f6a62', 2, 1); } // a stone maul swung at a post
      else if (p.task.k === 'barter' && Math.floor(now / 700 + p.id) % 3 === 0) px(sc, X + 3, Y + 1, '#f1c9a5'); // a hand out over the goods
      else if (p.task.k === 'kinword') { const k = Math.floor(now / 600 + p.id) % 2; px(sc, X + 3, Y + 1 + k, '#f1c9a5'); px(sc, X + 4, Y + 1 + k, '#e8b04a'); } // a token held out to be carried over
      else if (p.task.k === 'pan') { // a wooden rake drawn across the crust, or a spade into the sand
        const k = Math.floor(now / 380 + p.id) % 2;
        if (p.task.r) { px(sc, X + 3, Y + 1, '#9a7a4e', 1, 3); px(sc, X + 2 + k * 2, Y + 4, '#9a7a4e', 3, 1); }
        else { px(sc, X + 3, Y + (k ? 1 : 2), '#8a6a4a', 1, 2); px(sc, X + 3, Y + (k ? 3 : 4), '#6f6a62', 2, 1); }
      }
      else if (p.task.k === 'parch') { // a wooden shovel turning the grain on the kiln floor, or a stone carried up for the bowl
        const k = Math.floor(now / 520 + p.id) % 3;
        if (p.task.r) { px(sc, X + 3, Y + 1 + (k === 1 ? 1 : 0), '#9a7a4e', 1, 2); px(sc, X + 3 + (k === 2 ? 1 : 0), Y + 3, '#b49a6a', 2, 1); if (k === 2) px(sc, X + 5, Y + 2, '#d2b46a'); }
        else px(sc, X + 2, Y + 2, '#8c8478', 2, 2);
      }
    }    if (spin && !p.task && !moving && !p.sick && ((age >= 7 && age < 14) || age >= 55)) { // a drop spindle twirling on its thread
      const sy = age < 14 ? Y + 2 : Y + 1, g = Math.floor(now / 150 + p.id) % 2;
      px(sc, X + 3, sy - 1, LOOM_WARP, 1, 3); px(sc, X + 3 - g, sy + 2, '#8a6c4c', 2, 1);
    }
    if (p.fi && age >= 4) px(sc, X + 1, Y + 1, '#4f7fa0'); // the shell bead of the far isle, worn for life
    if (p.cw && age >= 4) px(sc, X + 1, Y + 1, '#d08a2a'); // the amber bead the sea brought in on a castaway's neck
    if (p.am) { px(sc, X, Y + 1, '#e0a030'); px(sc, X + 2, Y + 1, '#c07818'); } // a string of far-isle amber, given at her joining
    if (p.fi && age >= 10 && w.inc && w.inc.cur && w.inc.cur.ids.includes(p.id)) { px(sc, X - 1, Y, BUNDLE, 2, 3); px(sc, X - 1, Y, '#c4ad7e'); } // still carrying their bundle about
    if (p.cl && age >= 14) { // the wolf-skin cloak: pelt over the shoulders and down the back, the ears of the hood up
      const fur = CLOAK_FUR[p.cl.nm] || '#9a9ca2';
      px(sc, X, Y + 1, fur, 3, 1); px(sc, X - 1, Y + 1, fur, 1, 2); px(sc, X, Y - 1, fur); px(sc, X + 2, Y - 1, fur);
    }
    if (p.hurt && age >= 14) px(sc, X + 1, Y + 1, '#c8433a'); // a bloodied bandage
    if (p.task && p.task.k === 'search') { // a pitch torch held high, flickering
      const fl = Math.floor(now / 160 + p.id) % 3;
      px(sc, X + 3, Y - 1, '#8a5a32', 1, 3); px(sc, X + 3, Y - 2, fl ? '#ffb43c' : '#ffe48a'); if (fl === 2) px(sc, X + 3, Y - 3, '#f0742b');
    }
    if (p.task && p.task.k === 'horn' && age >= 14) { // the whelk shell: raised to the lips when blown, else at the hip
      if (!moving && hornBlast(now) >= 0) { px(sc, X + 2, Y, '#e9dcc0', 2, 1); px(sc, X + 4, Y - 1, '#d8c39a', 1, 2); horner = { x, y }; }
      else { px(sc, X + 3, Y + 2, '#e9dcc0', 1, 1); px(sc, X + 3, Y + 1, '#d8c39a', 1, 1); }
    }
    if (p.task && p.task.k === 'blaze' && age >= 14) { // a leafy green branch, swung down on the flames
      const sw = !moving && Math.floor(now / 220 + p.id) % 2, bx = X + ((p.task.o % N) + 0.5 < p.x ? -2 : 3); // on the side of the flames
      px(sc, bx + (bx < X ? 1 : 0), Y - 1 + sw, '#6e4a2a', 1, 3);
      px(sc, bx - (bx < X ? 1 : 0), Y - 2 + sw * 3, '#5f9a3e', 2, 2);
    }
    if (p.task && p.task.k === 'yfire' && age >= 14) { // a jar of water flung at the stack, or a green branch
      const sw = !moving && Math.floor(now / 200 + p.id) % 2, up = p.task.y < w.wy.y;
      if (p.id % 2) { px(sc, X + 1, Y - 1 - sw, '#a8643a', 2, 2); if (sw) px(sc, X + 1, Y + (up ? 3 : -4), '#7fb6d8', 2, 2); }
      else { px(sc, X + 3, Y - 1 + sw, '#6e4a2a', 1, 3); px(sc, X + 3, Y - 2 + sw * 3, '#5f9a3e', 2, 2); }
    }
    if (p.task && p.task.k === 'hfire' && age >= 14) { // a jar of water flung up at the eaves, or a wet branch beating at them
      const sw = !moving && Math.floor(now / 190 + p.id) % 2;
      if (p.id % 2) { px(sc, X + 1, Y - 1 - sw, '#a8643a', 2, 2); if (sw) px(sc, X + 1, Y - 4, '#7fb6d8', 2, 2); }
      else { px(sc, X + 3, Y - 2 + sw, '#6e4a2a', 1, 3); px(sc, X + 3, Y - 3 + sw * 3, '#5f9a3e', 2, 2); }
    }
    if (p.task && p.task.k === 'seek' && w.mind && w.mind.dz.cur && w.mind.dz.cur.m === p.id) { // the old minder after the stray, leaning on a stick
      const st = Math.floor(now / 400 + p.id) % 2;
      px(sc, X + 3, Y + 1 + st, '#8a6a46', 1, 4 - st);
    }
    if (p.task && p.task.k === 'dwalk') { px(sc, X - 1, Y + 2, '#f1c9a5'); px(sc, X + 3, Y + 2, '#f1c9a5'); } // arms held out beside the ducklings
    if (p.task && p.task.k === 'ducks' && !moving && w.spring.pd) { // a crust thrown in
      const g = (now / 1400 + p.id * 0.37) % 2, Q = w.spring.pd, tx = (Q.x + S.POND_W / 2) * TILE, ty = (Q.y + S.POND_H / 2) * TILE;
      if (g < 0.6) { const f = g / 0.6; px(sc, Math.round(X + 1 + (tx - X) * f * 0.7), Math.round(Y + (ty - Y) * f * 0.7 - Math.sin(f * Math.PI) * 3), '#e8d8a0'); }
    }
    if (p.task && p.task.k === 'hwet') { // a jar of water carried up and flung onto the downwind thatch
      const sw = !moving && Math.floor(now / 210 + p.id) % 2;
      px(sc, X + 1, Y - 1 - sw, '#a8643a', 2, 2);
      if (sw) { px(sc, X + 1, Y - 4, '#7fb6d8', 2, 1); px(sc, X + 2, Y - 5, '#7fb6d8', 1, 1); }
    }
    if (p.task && p.task.k === 'lost' && !moving && Math.floor(now / 900 + p.id) % 2) px(sc, X - 1, Y + 3, '#f4f4f4', 5, 1); // sat down, arms round the knees
    shown.push({ p, x, y });
  }
  for (const o of biers) if (o.bier.a < 2) { px(sc, sub(o.x * TILE) - 1, sub(o.y * TILE) - 1, SHROUD, 3, 1); px(sc, sub(o.x * TILE) - 1, sub(o.y * TILE), SHROUD_DK, 2, 1); }
  drawTryst(shown, now);
  drawCatch(frac, now);
  lastShown = shown;
  // keep the followed islander in the middle of the screen (at home while they sleep)
  let fpos = null;
  if (follow != null) {
    const o = shown.find((q) => q.p.id === follow);
    if (o) fpos = { x: o.x * TILE, y: o.y * TILE - 1, awake: true };
    else {
      const p = w.people.find((q) => q.id === follow), b = p && p.home != null && w.buildings.find((q) => q.id === p.home);
      if (b) fpos = { x: b.x * TILE + 4, y: b.y * TILE + 4, awake: false };
    }
  }
  if (track && fpos) moveCam(fpos);
  else if (returning) moveCam(null);
  drawRats(hf, now);
  drawRookery(hf, now);
  const rooks = drawRooks(frac, now);
  drawBees(hf, now);
  drawMidges(hf, now);
  drawDucks(frac, hf, now);
  drawVatFroth(now);
  const guests = drawIsle(frac, now, fest).concat(drawRaid(frac, now), drawInc(frac, now), drawLandBoat(frac, now), jetty ? [jetty] : [], pan ? [pan] : [], dryKiln ? [dryKiln] : [], market, board ? [board] : [], hall ? [hall] : [], biers);
  const beasts = drawBeasts(frac, now), fox = drawFox(frac, now);
  if (fox) beasts.push(fox);
  const goats = drawGoats(frac, now);
  drawPigs(now);
  const dogs = drawDogs(frac, now);
  ambience(c, hf, now, 'above');
  farBirds(c, hf, now);
  // the day's sky colours the land
  const wx = wxNow();
  const tint = { rain: 'rgba(18,26,40,0.22)', storm: 'rgba(8,12,22,0.42)', heat: 'rgba(255,170,60,0.09)', cold: 'rgba(150,190,255,0.12)', snow: 'rgba(200,215,235,0.10)', fog: 'rgba(190,198,204,0.30)' }[wx];
  if (tint) { sc.fillStyle = tint; sc.fillRect(0, 0, PX, PX); }
  drawBow(c, hf, dark);
  if (flames.length) { sc.fillStyle = `rgba(90,60,40,${Math.min(0.2, 0.05 + flames.length * 0.004).toFixed(3)})`; sc.fillRect(0, 0, PX, PX); } // smoke over the whole island
  if (horner) hornRings(horner, now);
  // night
  if (dark > 0) {
    sc.fillStyle = moonL > 0 ? `rgba(${Math.round(6 + 10 * moonL)},${Math.round(10 + 12 * moonL)},${Math.round(28 + 14 * moonL)},${(dark * (1 - 0.3 * moonL)).toFixed(3)})` : `rgba(6,10,28,${dark.toFixed(3)})`;
    sc.fillRect(0, 0, PX, PX);
    if (redK > 0) { sc.fillStyle = `rgba(120,24,8,${(0.2 * redK).toFixed(3)})`; sc.fillRect(0, 0, PX, PX); } // the land under a red moon
    sc.globalCompositeOperation = 'lighter';
    for (const b of w.buildings) if (b.progress >= 1 && w.people.some((p) => p.home === b.id)) {
      const lit = S.hash(b.id, Math.floor(w.t / 6), 1) < 0.85;
      if (!lit) continue;
      px(sc, b.x * TILE + 2, b.y * TILE + 5, '#ffcf6a'); px(sc, b.x * TILE + 5, b.y * TILE + 5, '#ffcf6a');
      glow(sc, b.x * TILE + 4, b.y * TILE + 5, 7, `rgba(255,190,90,${(dark * 0.35).toFixed(3)})`);
    }
    for (const o of shown) if (o.p.task && o.p.task.k === 'search') { // the searchers' torches bob through the dark
      glow(sc, o.x * TILE + 2.5, o.y * TILE - 4.5, 6 + (Math.floor(now / 160 + o.p.id) % 3) * 0.6, `rgba(255,170,70,${(dark * 0.55).toFixed(3)})`);
    }
    for (const o of shown) if (o.p.task && o.p.task.isl === 2) glow(sc, o.x * TILE + 1, o.y * TILE, 9 + Math.sin(now / 210), `rgba(255,140,50,${(dark * 0.6).toFixed(3)})`); // a fire on the far shore
    for (const o of guests) if (o.chase) glow(sc, o.x * TILE + 2.5, o.y * TILE - 4.5, 7 + (Math.floor(now / 140 + o.g.id) % 3) * 0.7, `rgba(255,160,60,${(dark * 0.6).toFixed(3)})`);
    glow(sc, fx0 + 4, fy0 + 4, (fest ? 44 : tale ? 32 : 22) + Math.sin(now / 200) * (fest ? 3 : 1.5), `rgba(255,140,50,${(dark * (fest ? 0.75 : tale ? 0.65 : 0.55)).toFixed(3)})`);
    if (fest) glow(sc, fx0 + 4, fy0, 14, `rgba(255,220,120,${(dark * 0.6).toFixed(3)})`);
    if (kiln) glow(sc, kiln.x, kiln.y, kiln.firing ? 10 + Math.sin(now / 170) : 5, `rgba(255,120,40,${(dark * (kiln.firing ? 0.6 : 0.3)).toFixed(3)})`);
    for (let k = 0, st = Math.ceil(flames.length / 60); k < flames.length; k += st) { const o = flames[k]; glow(sc, o.x, o.y, (o.big ? 12 : 7) + Math.sin(now / 150 + o.x) * 1.2, `rgba(255,110,40,${(dark * (o.big ? 0.5 : 0.35)).toFixed(3)})`); }
    if (wat) glow(sc, wat.x + 1, wat.y + 2, watLow ? 5 : 13 + Math.sin(now / 230) * 1.2, `rgba(255,140,50,${(dark * 0.55).toFixed(3)})`);
    if (kin) glow(sc, kin.x + 1, kin.y + 1, 15 + Math.sin(now / 240) * 1.3, `rgba(255,140,50,${(dark * 0.55).toFixed(3)})`);
    if (board) glow(sc, board.x * TILE, board.y * TILE - 1, 13 + Math.sin(now / 260), `rgba(255,180,90,${(dark * 0.5).toFixed(3)})`); // the lamp on the board
    if (vig) glow(sc, vig.x + 1, vig.y + 1, 16 + Math.sin(now / 250) * 1.4, `rgba(255,140,50,${(dark * 0.5).toFixed(3)})`); // just reaches the stones
    for (const o of smudges) glow(sc, o.x + 1, o.y + 1, 6 + Math.sin(now / 260 + o.id) * 0.8, `rgba(255,120,40,${(dark * 0.4).toFixed(3)})`);
    // wolf eyes catch the firelight at the treeline
    if (dark > 0.25) for (const o of beasts) if ((o.b.k === 'wolf' || (o.b.k === 'fox' && o.b.st !== 'bed')) && Math.floor(now / 1700 + o.b.id * 0.37) % 7) {
      const ex = o.X + (o.face > 0 ? 5 : 0), ey = o.Y + 1;
      px(sc, ex, ey, '#ffe36a');
      glow(sc, ex + 0.5, ey + 0.5, 3, `rgba(255,220,90,${(dark * 0.7).toFixed(3)})`);
    }
    sc.globalCompositeOperation = 'source-over';
  }
  // the smoke from the smudge fires lies low and drifts slowly across the young grain, pale in the moonlight
  const [wvx, wvy] = windV();
  for (const o of smudges) for (let k = 0; k < 7; k++) {
    const ph = ((now / 5200 + k / 7 + o.id * 0.13) % 1);
    const sx = o.x + 1 + ph * 15 * wvx + Math.sin(ph * 5 + k + o.id) * 1.5, sy = o.y - ph * 3 + ph * 10 * wvy + (k % 3) - 1;
    sc.fillStyle = `rgba(200,204,210,${((1 - ph) * 0.32).toFixed(3)})`;
    sc.fillRect(Math.round(sx), Math.round(sy), ph > 0.3 ? 3 : 2, ph > 0.5 ? 2 : 1);
  }
  skyFx(wx, now, dark);
  drawSquall(frac, now);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene, view.ox, view.oy, PX * view.s, PX * view.s);
  if (thenOn) drawThen();
  if (dark > 0.12 && skyOpen) drawMoon(Math.max(0, nightDay), Math.min(1, (dark - 0.12) * 3));
  if (fpos) { // thin white corner brackets around whoever is followed; dashed round the house while they sleep
    const sx = view.ox + fpos.x * view.s, sy = view.oy + fpos.y * view.s;
    const r = Math.max(7 * dpr, (fpos.awake ? 4 : 6) * view.s), l = r * 0.45 + Math.sin(now / 300) * dpr;
    ctx.strokeStyle = 'rgba(232,232,232,0.85)'; ctx.lineWidth = dpr;
    if (!fpos.awake) ctx.setLineDash([2 * dpr, 2 * dpr]);
    ctx.beginPath();
    for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = sx + ax * r, cy = sy + ay * r;
      ctx.moveTo(cx - ax * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy - ay * l);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  drawBubbles(now);

  // popups
  const fs = Math.round(11 * dpr);
  ctx.font = `${fs}px "Share Tech Mono", monospace`; ctx.textAlign = 'center';
  popups = popups.filter((q) => now - q.born < 1800);
  for (const q of popups) {
    const k = (now - q.born) / 1800;
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = FX[q.color] || '#fff';
    ctx.fillText(q.text, view.ox + q.x * TILE * view.s, view.oy + q.y * TILE * view.s - k * 18 * dpr);
  }
  ctx.globalAlpha = 1;

  // hover
  let over = null; // the house whose ground is pointed at
  if (mouse) {
    const mx = (mouse.x * dpr - view.ox) / (TILE * view.s), my = (mouse.y * dpr - view.oy) / (TILE * view.s);
    let best = null, bd = 0.6;
    for (const o of shown) { const d = Math.hypot(o.x - mx, o.y - 0.2 - my); if (d < bd) { bd = d; best = o; } }
    let beast = null;
    for (const o of beasts) { const d = Math.hypot(o.x - mx, o.y - my); if (d < bd) { bd = d; beast = o.b; best = null; } }
    let goat = null;
    for (const o of goats) { const d = Math.hypot(o.x - mx, o.y - my); if (d < bd) { bd = d; goat = o; beast = null; best = null; } }
    let dog = null;
    for (const o of dogs) { const d = Math.hypot(o.x - mx, o.y - my); if (d < bd) { bd = d; dog = o; goat = null; beast = null; best = null; } }
    let guest = null;
    for (const o of guests) { const d = Math.hypot(o.x - mx, o.y - 0.2 - my); if (d < bd) { bd = d; guest = o; dog = null; goat = null; beast = null; best = null; } }
    let boat = null;
    if (canoe && Math.hypot(canoe.x - mx, canoe.y - my) < bd) { boat = canoe; guest = null; dog = null; goat = null; beast = null; best = null; }
    const tip = $('tip'), ground = !(boat || guest || dog || goat || beast || best);
    if (ground) over = landAt(mouse.x * dpr, mouse.y * dpr);
    if (boat) {
      tip.innerHTML = canoeTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (dog) {
      tip.innerHTML = dogTip(dog);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.board) {
      tip.innerHTML = boardTip(guest.board);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.mkt) {
      tip.innerHTML = stallTip(guest);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.bier) {
      tip.innerHTML = bierTip(guest);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.hall) {
      tip.innerHTML = hallTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.pan) {
      tip.innerHTML = panTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest && guest.kiln) {
      tip.innerHTML = parchTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (guest) {
      tip.innerHTML = visitorTip(guest);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (goat) {
      tip.innerHTML = goatTip(goat, hf);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (beast) {
      tip.innerHTML = beastTip(beast);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (best) {
      const p = best.p, a = Math.floor(S.ageY(w, p));
      const partner = p.partner != null ? w.people.find((o) => o.id === p.partner) : null;
      const by = S.byname(p);
      tip.innerHTML = `<b>${p.name}</b>${by ? ` <span class="by">${by}</span>` : ''}<br>${a} yrs${a >= 3 && S.temperWord(p) ? `, ${S.temperWord(p)}` : ''} · ${doing(p)}${partner ? `<br><span class="m">partner of ${partner.name}</span>` : ''}` + (p.id !== follow ? '<br><span class="m">click to follow</span>' : '');
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (rooks.some((o) => Math.hypot(o.x + 0.2 - mx, o.y + 0.1 - my) < 0.45)) {
      const s = S.summary(w), pl = !w.crow.cur && w.crow.pl, f = w.fields.find((o) => o.id === (w.crow.cur || w.crow.pl).f), seed = f && f.stage === 'planted';
      if (pl) tip.innerHTML = `<b>Rooks</b><br>${s.crowFlock} walking the new-turned furrows behind the sowers, after the grubs, not the seed<br><span class="m">${s.grubbedYear} ${s.grubbedYear === 1 ? 'field' : 'fields'} walked this spring · ${s.grubSaved.toLocaleString()} grain saved from the grubs${s.grubKnown ? ` · half the nests left alone since ${esc(s.grubBy || 'the eldest')} saw it` : ''}</span>`;
      else tip.innerHTML = `<b>Rooks</b><br>${s.crowFlock} walking the rows · ${seed ? 'digging out the seed' : 'stripping the ripe ears'}${f && f.lost ? ` · ${Math.round(f.lost * 100)}% of this field gone` : ''}${s.scarers ? ` · ${s.scarers} ${s.scarers === 1 ? 'child' : 'children'} coming with clappers` : ''}<br><span class="m">${s.crowYear.toLocaleString()} grain eaten this year · ${s.crowStripped} ${s.crowStripped === 1 ? 'field' : 'fields'} picked bare${s.scaring ? ` · driven off ${s.scared}x since ${esc(w.crow.nm || 'the eldest')} made the first clapper` : ' · nobody has an answer for them yet'}</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (rookeryAt(mx, my)) {
      tip.innerHTML = rookeryTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = seals.find((o) => Math.hypot(o.x + 0.25 - mx, o.y + 0.15 - my) < 0.5))) {
      tip.innerHTML = sealTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = wreckAt(mx, my))) {
      tip.innerHTML = wreckTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = wrackAt(mx, my))) {
      tip.innerHTML = wrackTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = whaleAt(mx, my))) {
      tip.innerHTML = whaleTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((haul && Math.abs(haul.x - mx) < 0.7 && Math.abs(haul.y - 0.1 - my) < 0.45) || (best = stoneAt(mx, my))) {
      const R = w.stones, C = R.cur, s = S.summary(w), left = S.STONE_RING.length - R.s.length;
      const ring = `${R.s.length} of ${S.STONE_RING.length} stones up · ring marked by ${esc(R.nm)} ${when(R.at)}${R.hurt ? ` · ${R.hurt} ${R.hurt === 1 ? 'foot' : 'feet'} crushed` : ''}` +
        (s.vigilNow ? `<br><span class="fest">${esc(s.vigilNow)} sitting the night out by the little fire${s.vigilBeside ? `, ${esc(s.vigilBeside)}` : ''}</span>` : s.vigil ? `<br>${s.vigilSat} sat a night here and came home grown${s.vigilRan ? ` · ${s.vigilRan} ran home in the dark` : ''}${s.besideGrown ? ` · ${s.besideGrown} with somebody beside them` : ''}` : '');
      if (!best || (!best.o && !best.shore && !best.ring)) { // the stone on the move
        const [tx, ty] = S.stoneSlot(R, C.k), d = Math.hypot(tx - C.x, ty - C.y);
        const what = C.w < S.STONE_LEVER ? (C.w ? 'being levered onto the rollers' : 'lying on the shore') : d > 0.01 ? `on the rollers, ${d < 1 ? 'nearly there' : `${Math.ceil(d)} tiles from the ring`}` : 'tipped into its pit, coming upright';
        tip.innerHTML = `<b>Stone for ${esc(C.nm)}</b><br>${what}${s.stoneHauling ? ` · <span class="fest">${s.stoneHauling} on the ropes</span>` : ''}<br><span class="m">${C.ld ? `led by ${esc(C.ld)} · ` : ''}${ring}</span>`;
      } else if (best.o) {
        const o = best.o;
        tip.innerHTML = `<b>Stone for ${esc(o.nm)}</b><br>raised Y${o.y} · ${o.n} on the ropes<br><span class="m">${ring}</span>`;
      } else if (best.shore) {
        tip.innerHTML = `<b>Grey boulders</b><br>${left ? `${left - (C ? 1 : 0)} more to drag up to the ring` : 'the ring took what it needed'}<br><span class="m">${ring}</span>`;
      } else {
        tip.innerHTML = `<b>Ring of standing stones</b><br>${left ? `${left} ${left === 1 ? 'stake' : 'stakes'} still waiting for a stone${C ? ` · <span class="fest">a stone is coming up from the shore</span>` : ' · one is hauled every summer after the harvest'}` : `closed ${when(R.done)}`}<br><span class="m">${ring}</span>`;
      }
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = scarecrowAt(mx, my))) {
      tip.innerHTML = scarecrowTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = snowmanAt(mx, my))) {
      tip.innerHTML = snowmanTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = blazeAt(mx, my))) {
      tip.innerHTML = blazeTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = scrubTip(mx, my))) {
      tip.innerHTML = scrubWords(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = hedgeAt(mx, my))) {
      tip.innerHTML = hedgeTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = rustAt(mx, my))) {
      tip.innerHTML = rustTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = saltAt(mx, my))) {
      tip.innerHTML = saltTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = ditchAt(mx, my))) {
      tip.innerHTML = ditchTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = wetAt(mx, my))) {
      tip.innerHTML = wetTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = frostAt(mx, my))) {
      tip.innerHTML = frostTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (foldAt(mx, my)) {
      const s = S.summary(w);
      tip.innerHTML = `<b>Sick fold</b><br>hurdles and dry straw for goats with pared hooves · ${s.folded ? `<span class="bad">${s.folded} lame inside</span>` : 'empty'}${s.paringNow ? ` · ${s.paringNow} paring a hoof` : ''}<br><span class="m">${s.pared} ${s.pared === 1 ? 'hoof' : 'hooves'} pared since ${esc(w.pare.nm || 'the herder')} put it up ${when(w.pare.at)} · ${s.rotHeld} ${s.rotHeld === 1 ? 'outbreak' : 'outbreaks'} stopped at 3 goats or fewer</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (w.watch && w.watch.off != null && Math.hypot(w.watch.x + 0.6 - mx, w.watch.y + 0.4 - my) < 0.45) {
      const s = S.summary(w);
      tip.innerHTML = `<b>Cold watch fire</b><br>a ring of stones and old ash above the tide line · the beach watch was given up in year ${s.watchOff}` +
        `<br><span class="m">${s.watchNights.toLocaleString()} nights were sat out here · the last raiders came ${s.watchQuiet} years ago · ${s.watchKnows ? `${esc(s.watchKnows)} still remembers them` : 'nobody living remembers them'}${s.watchHeard ? ` · ${s.watchHeard} ${s.watchHeard === 1 ? 'has' : 'have'} heard the tale` : ''}</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (seatAt(mx, my)) {
      tip.innerHTML = seatTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (vaneAt(mx, my)) {
      tip.innerHTML = vaneTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (vatAt(mx, my)) {
      tip.innerHTML = vatTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (loomAt(mx, my)) {
      tip.innerHTML = loomTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (rackAt(mx, my)) {
      tip.innerHTML = rackTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (hayAt(mx, my)) {
      tip.innerHTML = hayTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (styAt(mx, my)) {
      tip.innerHTML = styTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (thornAt(mx, my)) {
      const s = S.summary(w);
      tip.innerHTML = `<b>Thorn fold</b><br>blackthorn heaped against the back of the goat pen · ${s.thornFull < 50 ? `<span class="bad">${s.thornFull}% high, thin</span>` : `${s.thornFull}% high`}${s.thornCutting ? ` · <span class="fest">${s.thornCutting} heaping more on</span>` : ''}<br><span class="m">${s.thornTurned} ${s.thornTurned === 1 ? 'wolf' : 'wolves'} turned${s.thornYear ? ` (${s.thornYear} this year)` : ''} · ${s.thornLoads} ${s.thornLoads === 1 ? 'load' : 'loads'} cut since ${esc(w.thorn.nm || 'someone')} thought of it ${when(w.thorn.at)}</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (grainHeap && Math.floor(mx) === grainHeap.tx && Math.floor(my) === grainHeap.ty) {
      const s = S.summary(w);
      tip.innerHTML = `<b>Open heap</b><br><span class="bad">${(s.food - s.safe).toLocaleString()} grain the granaries cannot hold</span>, under sacking on the grass · it rots ${s.food - s.safe >= 2500 && s.safe < s.pop * 360 ? '2 in every 1,000 a day until another granary goes up' : '2 in every 1,000 a day'}<br><span class="m">${s.granaries} granaries keep ${s.safe.toLocaleString()} dry${s.heapGranaries ? ` · ${s.heapGranaries} raised for the heap since ${esc(s.heapBy)} looked under the sacking ${when(s.heapAt)}` : ''}</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if (heapAt(mx, my)) {
      tip.innerHTML = muckHeapTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = muckAt(mx, my))) {
      const sl = Math.round(S.soilOf(best)), worn = sl < S.SOIL_TIRED;
      tip.innerHTML = best.rs != null && best.stage === 'fallow'
        ? ((dg, gd) => `<b>Resting field</b><br>left unsown this year under clover and grass · soil ${soilWord(sl)}${gd ? ` · ${w.goats && w.goats.at && w.goats.at.f === best.id ? '<span class="fest">the goats are on it</span>' : `grazed by the goats ${gd} ${gd === 1 ? 'day' : 'days'}`}` : ''}<br><span class="m">${sl}% of full strength · the green is dug under next spring for ${S.SOIL_LEA}${dg >= 0.5 ? `, and their dung for ${Math.round(dg)},` : ''} more</span>`)(Math.min(S.LEA_DUNG_MAX, (best.lg || 0) * S.LEA_DUNG), Math.round((best.lg || 0) / 9))
        : sl > 100 && !best.mk
        ? `<b>Field on burnt ground</b><br>soil ${soilWord(sl)}${best.stage === 'ripe' ? ' · fat ears, the straw a hand taller' : best.stage === 'planted' ? ' · the grain comes up thick' : ''}<br><span class="m">${sl}% of full strength · the burn feeds it for a few harvests, then it is plain ground</span>`
        : best.mk
        ? `<b>${best.wk ? 'Weeded field' : 'Mucked field'}</b><br>${best.stage === 'planted' ? 'the grain comes up thick and dark' : best.stage === 'ripe' ? 'heavy ears, ready to cut' : best.wk ? 'forked over with storm weed from the strand' : 'forked over with muck from the pen'} · soil ${soilWord(sl)}<br><span class="m">${sl}% of full strength, ${best.mk} put back by the ${best.wk ? 'weed' : 'muck'}</span>`
        : `<b>${worn ? 'Tired field' : 'Field'}</b><br>soil ${worn ? `<span class="bad">${soilWord(sl)}</span>` : soilWord(sl)}${best.stage === 'ripe' || best.stage === 'planted' ? (worn ? ' · the grain stands thin' : '') : ''}<br><span class="m">${sl}% of full strength · each harvest takes some out; muck or a rest puts it back</span>`;
      tip.innerHTML += laidTip(best);
      if (best.gb && w.crow && best.stage !== 'harvested') tip.innerHTML += best.gb & 2
        ? `<br><span class="fest">the rooks walked it at the sowing</span> <span class="m">· ${best.gb & 1 ? 'the grubs in the turned turf are eaten' : 'a little more grain for it'}</span>`
        : `<br><span class="bad">new-turned turf, full of grubs</span> <span class="m">· ${best.stage === 'fallow' ? 'better sown when the rooks will follow' : 'they will eat a tenth of it'}</span>`;
      if (S.ergotShare(best) > 0 && (best.stage === 'ripe' || best.stage === 'planted')) tip.innerHTML += `<br><span class="bad">black spurs among the ears</span> <span class="m">· stood wet ${best.eg} days in the ear · about ${Math.round(S.ergotShare(best) * 100)}% of its grain</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = stoolAt(mx, my)) != null) {
      tip.innerHTML = stoolTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = hiveAt(mx, my))) {
      tip.innerHTML = hiveTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = pitAt(mx, my))) {
      tip.innerHTML = pitTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = duckWalkAt(mx, my, frac)) || pondAt(mx, my)) {
      tip.innerHTML = best ? duckWalkTip() : pondTip();
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = springAt(mx, my))) {
      tip.innerHTML = springTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = graveAt(mx, my))) {
      tip.innerHTML = graveTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = yewAt(mx, my))) {
      tip.innerHTML = yewTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = woodyardAt(mx, my))) {
      tip.innerHTML = woodyardTip(best);
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = tradeSpotAt(mx, my))) {
      const s = S.summary(w), P = w.pot, cr = s.crafts.pot;
      const who = cr ? `${esc(cr.nm)}, ${cr.word} (${cr.sk})${cr.ap ? ` · ${esc(cr.ap)} learning (${cr.apSk})` : ''}` : 'no potter';
      tip.innerHTML = best === 'shed'
        ? `<b>Potter's shed</b><br>a lean-to against the house wall where the jars are coiled · ${s.jarsWet ? `${s.jarsWet} ${s.jarsWet === 1 ? 'jar' : 'jars'} stiffening on the shelf` : 'the shelf is bare'}<br><span class="m">${who}</span>`
        : `<b>Kiln</b><br>a dome of turf and clay · ${s.firings} ${s.firings === 1 ? 'firing' : 'firings'} · ${s.jars} jars whole in the stores<br><span class="m">${who} · ${P.made} made, ${P.broke} cracked or broken in all</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = houseAt(mx, my))) {
      const b = best, ht = S.houseTrade(w, b), in_ = w.people.filter((p) => p.home === b.id);
      const name = esc(houseTitle(b));
      const cr = ht && ht.now && S.summary(w).crafts[ht.T.k];
      const g = b.gd, has = w.swap ? [g && g.c ? `${g.c} ${g.c === 1 ? 'blanket' : 'blankets'}` : 'no blanket', g && g.j ? 'a crock' : null, g && g.a ? `${g.a === 1 ? 'a jug' : g.a + ' jugs'} of ale` : null,
        b.gp >= 1 && !w.hh ? `${Math.floor(b.gp)} grain put by` : null, b.gq ? `${b.gq} ${b.gq === 1 ? 'cheese' : 'cheeses'} put by` : null].filter(Boolean) : [];
      // its own grain: the fields it holds and how many days the bin by the door would feed everyone under the roof
      const nf = w.hh ? w.fields.reduce((n, f) => n + (f.ho === b.id ? 1 : 0), 0) : 0, gd = in_.length ? Math.floor((b.gp || 0) / in_.length) : 0;
      const bin = w.hh && in_.length ? `<br>${nf ? `${nf} ${nf === 1 ? 'field' : 'fields'}` : 'no fields of its own yet'} · ${gd < 1 ? '<span class="bad">the bin is bare: the little ones eat at the common granary, the grown take the eldest\'s scoop</span>'
        : gd < 30 ? `<span class="bad">${gd} ${gd === 1 ? 'day' : 'days'} of grain left in the bin</span>` : `${gd.toLocaleString()} days of grain in the bin`}` : '';
      // where it stands among the houses by grain and ground, and the last house it came into
      const hw = w.hh && in_.length ? S.hhWealth(w) : null, we = hw && hw.get(b.id);
      const rankWord = we ? `${we.rank === 1 ? 'the richest' : we.rank === hw.size ? 'the poorest' : `${ordinal(we.rank)} richest`} of ${hw.size} houses by grain and ground` : '';
      const stand = we ? `<br>${we.t === 2 ? `<span class="fest">a rich house</span> · ${rankWord}` : we.t === 0 ? `<span class="bad">a poor house</span> · ${rankWord}` : rankWord}${b.ih ? ` <span class="m">· came into ${esc(b.ih[0])}'s house in year ${b.ih[1]}</span>` : ''}` : '';
      const F1 = S.firstIn(w), firstLine = F1 && F1.h === b.id ? `<br><span class="fest">the first sheaf hangs over the door</span> <span class="m">· ${F1.r > 1 ? `first in ${F1.r} harvests running` : `first with the harvest in year ${F1.y}`}, ${F1.n} fields</span>` : '';
      // what it owes and is owed between the houses
      const dt = w.hh && in_.length ? S.hhDebts(w, b.id) : null;
      const debt = dt && (dt.owes.length || dt.owed.length) ? `<br>${dt.owes.length ? `<span class="bad">owes ${dt.owes.map((o) => `${o.n.toLocaleString()} to ${esc(o.to)}`).join(', ')}</span>` : ''}` +
        `${dt.owes.length && dt.owed.length ? ' · ' : ''}${dt.owed.length ? `<span class="m">is owed ${dt.owed.map((o) => `${o.n.toLocaleString()} by ${esc(o.by)}`).join(', ')}</span>` : ''}` : '';
      const thatcher = w.people.find((p) => p.task && p.task.k === 'thatch' && p.task.key === 'rt' + b.id && p.x === p.px && p.y === p.py);
      const roof = b.dmg ? '' : thatcher ? ` · <span class="fest">${esc(thatcher.name)} ${b.tp ? 'pegging new thatch on' : 'stripping the old thatch off'} the roof</span>` : b.th != null ? ` · ${S.thatchFresh(w, b) ? 'new thatch' : 'thatched'} in year ${b.th}` : '';
      const shame = b.dmg ? null : S.roofShame(w, b.id);
      const doubt = b.dmg ? '' : S.roofBare(w, b.id) ? `<br><span class="bad">no stones on the thatch: this house does not believe ${esc(w.lore.rd)}'s call</span>` : b.tie ? `<br><span class="fest">roped and weighted with stones against the storm</span>` : shame ? `<br><span class="m">would not rope the roof in year ${shame} and lost it</span>` : '';
      tip.innerHTML = `<b>${name}</b><br>${in_.length ? `${in_.length} under this roof: ${in_.slice(0, 6).map((p) => esc(p.name)).join(', ')}${in_.length > 6 ? '…' : ''}` : b.sw != null && b.progress < 1 ? 'a house going up' : b.sw != null ? 'nobody lives here yet' : 'nobody lives here now'}${b.dmg ? ` · <span class="bad">${b.dmg >= 2 && !b.burnt ? `roof torn off by a ${WIND_FROM[b.dmg - 2]} gale` : S.hfOn(w) && w.hf.cur.b.some((e) => e[0] === b.id) ? 'the roof is burning' : b.burnt === 2 ? 'thatch dragged off with the fire hook; the rafters stand' : b.burnt ? 'roof burnt' : 'roof down'}</span>` : S.hfOn(w) && w.hf.cur.b.some((e) => e[0] === b.id) ? ' · <span class="bad">the thatch is alight</span>' : S.hfOn(w) && w.hf.cur.wt.some((e) => e[0] === b.id) ? ' · <span class="fest">the thatch is soaked against the sparks</span>' : ''}${roof}${doubt}${b.dmg || b.progress < 1 || !in_.length ? '' : eavesTip(S.eavesNow(w))}${snowTip(b, in_.length > 0)}${henTip(b.id)}${firstLine}${bin}${stand}${debt}${in_.length && w.hh ? tableTip(b.id) : ''}` +
        swornTip(b) + (has.length && in_.length ? `<br><span class="m">${has.join(' · ')}</span>` : '') +
        (in_.length && w.dye && S.houseDye(w, b.id) ? ((d) => `<br><span style="color:${dyeCol(b.id)}">■</span> <span class="m">goes about in ${d.faded ? 'faded ' : ''}${d.n} · ${d.of}, dyed in year ${d.y}</span>`)(S.houseDye(w, b.id)) : '') +
        (ht ? `<br><span class="m">${cr ? `${esc(cr.nm)} is the ${ht.T.who}, ${cr.word}${cr.ap ? ` · ${esc(cr.ap)} learning beside them` : ''} · ` : ''}${ht.n >= 2 ? `${ht.n} ${ht.T.who}s in the family line${ht.now ? '' : ', who worked from here once'}` : ht.now ? `the trade came to this house with ${cr ? esc(cr.nm) : 'the last master'}` : ''}</span>` : '');
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else if ((best = farAt(mx, my))) {
      const F = best, P = w.canoe.at != null && w.people.find((p) => p.id === w.canoe.at && p.task && p.task.far);
      tip.innerHTML = `<b>The far ground</b><br>${P ? `<span class="fest">${esc(P.name)} out on it in the dugout</span> · ` : ''}${farWord(F.fd, F.cap, F)}<br>` +
        `<span class="m">only the bold paddle this far · found by ${esc(F.fn)} · ${F.fw} ${F.fw === 1 ? 'islander has' : 'islanders have'} fished it · ${F.fy.toLocaleString()} fish this year · ${F.ff.toLocaleString()} in ${F.ft} ${F.ft === 1 ? 'trip' : 'trips'} in all${F.rn ? ` · rested ${F.rn} ${F.rn === 1 ? 'time' : 'times'}` : ''}</span>`;
      tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false;
    } else tip.hidden = true;
    const tf = ground && !thenOn && w.fields.find((f) => f.x === Math.floor(mx) && f.y === Math.floor(my));
    if (tf) { // whatever else is said about a field, say whose it is
      if (tip.hidden) { tip.innerHTML = `<b>Field</b><br>${tf.stage === 'planted' ? `growing · ${Math.round((tf.growth || 0) * 100)}%` : tf.stage === 'ripe' ? 'ripe, ready to cut' : tf.stage === 'harvested' ? 'cut to stubble' : 'bare earth'}`; tip.style.left = mouse.x + 14 + 'px'; tip.style.top = mouse.y + 10 + 'px'; tip.hidden = false; }
      tip.innerHTML += landTip(tf);
    }
  }
  drawLand(over);
  if (!thenOn) spiritMarks(now);
  requestAnimationFrame(frame);
}
// ---------- the far isle ----------
// the far isle's own year, at the head of its row: harvest and stores, how many they are, and how they feel about us
function isleFoText(F) {
  if (!F) return '';
  const now = F.shut ? `<span class="bad">sea shut till Y${F.shut}</span> · ` : F.peace ? '<span class="fest">a peace feast this summer</span> · ' : '';
  const yr = F.lean ? '<span class="bad">hungry, barns bare</span>' : `${S.landWord(F.q)} harvest${F.run >= 3 ? ` (${F.run} running)` : ''}, stores ${S.FO_STORE[F.g]}`;
  return `${now}${yr} <span class="m">· ~${F.p} people · ${S.foMoodWord(F.m)}</span> · `;
}
// a dugout, 9x3, and its guests in sea-blue; paddles dip on alternate sides while it moves
const DUGOUT = ['.bbbbbbb.', 'bBBBBBBBb', '.bbbbbbb.'];
const DCOLS = { b: '#5a3a22', B: '#8a5a32' };
const GUEST = '#6fa3c8';
// the island's own dugout, in paler new oak: pulled up on the landing beach, or a half-burnt log while it is
// being hollowed, with a wisp of smoke from the little fires along its back when someone is at work on it
const OWN_DCOLS = { b: '#6e4a2c', B: '#a8784a' };
const LOG = ['.ccccccc.', 'cCCCCCCCc', '.ccccccc.'], LOGCOL = { c: '#5e4026', C: '#7a5636' };
const FLOAT_COL = '#9a948a', FLOAT_HI = '#c4beb2'; // a sealskin blown full
const floatIn = () => !!(w.seal && w.seal.fl != null);
// the sail: a hazel mast in the bow of the dugout (X, Y its foot on the gunwale). Set and moving, a goat-hair cloth
// bellies out the way the wind blows, flapping now and then; otherwise it is furled in a roll at the top of the mast.
const MAST = '#9a7a4e', SAILC = '#b8ab94', SAILD = '#8c8170';
function drawSail(X, Y, set, now) {
  px(sc, X, Y - 6, MAST, 1, 6);
  if (!set) { px(sc, X - 1, Y - 6, SAILC, 3, 1); return; }
  const [vx, vy] = windV(), fl = Math.floor(now / 340) % 4 === 0 ? 1 : 0;
  if (vx) { // blowing across the screen: the cloth swings out downwind of the mast
    const sx = vx > 0 ? X + 1 : X - 3;
    px(sc, sx, Y - 6, SAILC, 3, 4 - fl); px(sc, vx > 0 ? sx + 2 : sx, Y - 5, SAILD, 1, 2); // the belly in shadow
  } else { // blowing up or down the screen: the cloth square on, the belly as a darker middle
    px(sc, X - 1, Y - 6, SAILC, 3, 4 - fl); px(sc, X, Y - (vy > 0 ? 4 : 5), SAILD, 1, 2);
  }
}
function drawCanoe(now) {
  const K = w.canoe;
  if (!K || (K.at != null && K.ok)) return null;
  if (S.boatTaken(w)) { // gone: the groove it left, small prints beside it, and the paddle nobody picked up
    const X = K.bx * TILE, Y = K.by * TILE, ox = K.lx - K.bx, oy = K.ly - K.by;
    for (let k = 0; k < 9; k++) {
      const gx = X + 5 + ox * (k - 3), gy = Y + 5 + oy * (k - 3);
      px(sc, gx, gy, 'rgba(70,52,34,0.6)', oy ? 3 : 1, ox ? 3 : 1);
      if (k % 2 === 0) px(sc, gx + (oy ? (k % 4 ? 5 : 6) : 0), gy + (ox ? (k % 4 ? 5 : 6) : 0), 'rgba(70,52,34,0.75)');
    }
    px(sc, X + 1, Y + 8, '#b49a6a', 3, 1);
    return { x: K.bx + 0.5, y: K.by + 0.6 };
  }
  if (!K.ok && K.wk < 0) return null;
  const X = K.bx * TILE - 1, Y = K.by * TILE + 3;
  if (K.ok) {
    sprite(sc, DUGOUT, X, Y, OWN_DCOLS); px(sc, X + 9, Y + 1, '#b49a6a', 2, 1); // a paddle left lying beside it
    if (K.sa) drawSail(X + 2, Y, false, now);
    if (floatIn()) { px(sc, X + 2, Y, FLOAT_COL, 3, 1); px(sc, X + 2, Y, FLOAT_HI); } // the sealskin float tied in the bottom
  }
  else {
    sprite(sc, LOG, X, Y, LOGCOL);
    const done = Math.round((K.wk / 40) * 7); // the hollow creeps along the trunk
    if (done > 0) px(sc, X + 1, Y + 1, '#1c1714', done, 1);
    const at = w.people.find((p) => p.task && p.task.k === 'dig' && p.x === p.px && p.y === p.py);
    if (at) {
      const f = Math.floor(now / 200) % 3, ex = X + 1 + Math.max(0, done - 1);
      px(sc, ex, Y + 1, f ? '#e0521f' : '#ffc23d');
      for (let k = 0; k < 3; k++) px(sc, ex + ((Math.floor(now / 500) + k) % 2), Y - 1 - k * 2 - (Math.floor(now / 350) % 2), `rgba(200,200,200,${0.35 - k * 0.1})`);
    }
  }
  return { x: K.bx + 0.5, y: K.by + 0.6 };
}
// ---------- seals ----------
// grey seals hauled out on the sand of their quiet beach by day, heads lifting now and then; at night, in a storm
// or with anyone close, they are only round heads bobbing in the swell off it. White pups stay on the sand.
let sealSpots = null;
function sealSand(W) {
  const key = W.x + ',' + W.y;
  if (sealSpots && sealSpots.key === key) return sealSpots.list;
  const list = [];
  for (let y = W.y - 2; y <= W.y + 2; y++) for (let x = W.x - 2; x <= W.x + 2; x++) {
    if (x < 0 || y < 0 || x >= S.MAP || y >= S.MAP || w.tiles[y * S.MAP + x] !== S.T.SAND) continue;
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const X = x + a, Y = y + b; return X < 0 || Y < 0 || X >= S.MAP || Y >= S.MAP || w.tiles[Y * S.MAP + X] === S.T.WATER; });
    if (wet) list.push({ x, y, d: (x - W.x) * (x - W.x) + (y - W.y) * (y - W.y) });
  }
  list.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
  if (!list.length) list.push({ x: W.x, y: W.y, d: 0 });
  sealSpots = { key, list };
  return list;
}
const SEAL_COLS = ['#7d7f82', '#6a6c70', '#8e8a80', '#5f6266'];
function drawSeals(hf, now) {
  const W = w.seal, out = [];
  if (!W || !W.n) return out;
  const spots = sealSand(W), cx = W.x + 0.5, cy = W.y + 0.5;
  const near = w.people.some((p) => !p.asleep && (p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy) < 12);
  const ashore = hf >= 7 && hf < 19 && wxNow() !== 'storm' && !near;
  const pups = Math.min(4, W.p || 0), adults = W.n - (W.p || 0);
  for (let k = 0; k < pups; k++) { // white pups on the sand, a little apart from the rest
    const s = spots[(spots.length - 1 - k) % spots.length], h = S.hash(k, W.x, 71);
    const X = s.x * TILE + 1 + Math.floor(h * 4), Y = s.y * TILE + 2 + Math.floor(S.hash(k, W.y, 73) * 4);
    px(sc, X, Y, '#f2efe6', 3, 2); px(sc, X + (k & 1 ? 2 : 0), Y, '#2a2a2a');
    out.push({ x: X / TILE, y: Y / TILE, pup: true, face: k & 1 ? 1 : -1, k });
  }
  if (ashore) {
    for (let k = 0; k < Math.min(adults, 10); k++) {
      const s = spots[k % spots.length], h = S.hash(k, W.x * 7 + W.y, 79), face = h < 0.5 ? 1 : -1;
      const X = s.x * TILE + Math.floor(S.hash(k, 3, 83) * 3) + (Math.floor(k / spots.length) % 2) * 3, Y = s.y * TILE + 1 + Math.floor(S.hash(k, 5, 89) * 4) - (Math.floor(k / spots.length) % 2) * 2;
      const col = SEAL_COLS[k % SEAL_COLS.length], lift = Math.floor(now / 1300 + k * 1.7) % 5 === 0 ? 1 : 0;
      const hx = face > 0 ? X : X + 5, tx = face > 0 ? X + 6 : X - 1;
      px(sc, X + 1 - (face > 0 ? 0 : 1), Y + 1, col, 5, 2); // the body, lying like a sack
      px(sc, X + 2 - (face > 0 ? 0 : 1), Y + 1, '#a3a29c', 3, 1); // light on the back
      px(sc, hx, Y - lift, col, 1, 2); px(sc, hx, Y - lift, '#1c1c1c'); // the head, lifted now and then
      px(sc, tx, Y + 2 - (Math.floor(now / 900 + k) % 4 === 0 ? 1 : 0), '#4a4c50'); // a tail flipper
      out.push({ x: X / TILE + 0.3, y: Y / TILE + 0.1, face: -face, up: lift, k });
    }
    return out;
  }
  for (let k = 0; k < Math.min(adults, 6); k++) { // heads in the swell off the beach, up for a breath and gone again
    if (Math.floor(now / 1900 + k * 0.7) % 3 === 0) continue;
    const r = 1.3 + S.hash(k, W.x, 97) * 2.2, side = S.hash(k, W.y, 101) * 3 - 1.5;
    const x = cx + W.dx * r + W.dy * side, y = cy + W.dy * r + W.dx * side;
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= S.MAP || ty >= S.MAP || w.tiles[ty * S.MAP + tx] !== S.T.WATER) continue;
    const X = Math.round(x * TILE), Y = Math.round(y * TILE) + (Math.floor(now / 500 + k) % 2);
    px(sc, X - 1, Y + 2, 'rgba(220,235,250,0.4)', 4, 1); // the ring round it
    px(sc, X, Y, '#4f5155', 2, 2); px(sc, X, Y, '#1c1c1c');
    out.push({ x: x, y: y, wet: true, face: 1, k });
  }
  return out;
}
// the island's own dugout on a rope behind a boat B at (bx, by): going out it trails toward the beach, coming in toward the sea
function towed(out, B, bx, by, n) {
  const d = B.st === 'in' ? -1 : 1, x = bx + (B.bx - B.lx) * d * 1.1, y = by + (B.by - B.ly) * d * 1.1;
  const X = sub(x * TILE) - 4, Y = sub(y * TILE) - 1;
  for (let k = 1; k < 4; k++) px(sc, sub((bx + (x - bx) * k / 4) * TILE), sub((by + (y - by) * k / 4) * TILE), '#b8a88a'); // the rope
  sprite(sc, DUGOUT, X, Y, OWN_DCOLS);
  if (n) { px(sc, X + 4, Y - 2, RAIDER_HI); px(sc, X + 4, Y - 1, RAIDER); } // one of them steering
  out.push({ g: {}, boat: true, own: true, raid: !!n, n, x, y });
}
function drawIsle(frac, now, fest) {
  const out = [], B = w.isle && w.isle.boat;
  if (!B) return out;
  const bx = B.px + (B.x - B.px) * frac, by = B.py + (B.y - B.py) * frac, going = B.x !== B.px || B.y !== B.py;
  const X = sub(bx * TILE) - 4, Y = sub(by * TILE) - 1;
  if (going) px(sc, X - 2, Y + 1, 'rgba(200,220,240,0.35)', 1, 1); // a little wake
  sprite(sc, DUGOUT, X, Y, DCOLS);
  const aboard = B.gs.filter((g) => g.k === 'boat');
  if (B.tow) towed(out, B, bx, by, 0);
  aboard.forEach((g, i) => { // heads and shoulders in a row, paddles dipping
    const gx = X + 1 + i * 2;
    px(sc, gx, Y - 2, '#f1c9a5'); px(sc, gx, Y - 1, g.isl || g.hm === 1 ? '#d9d9d9' : GUEST);
    if (g.s) px(sc, gx + 1, Y - 1, SACK); // a gift sack in the bottom of the boat
    if (going && (Math.floor(now / 300) + i) % 2) px(sc, gx + 1, Y + 1 + ((i & 1) ? -2 : 2), '#b49a6a', 1, 2);
  });
  out.push({ g: {}, boat: true, n: aboard.length, x: bx, y: by });
  const fcx = w.fire.x + 0.5, fcy = w.fire.y + 0.5;
  for (const g of B.gs) {
    if (g.k === 'boat') continue;
    let x = g.px + (g.x - g.px) * fw(g, frac, 4), y = g.py + (g.y - g.py) * fw(g, frac, 4);
    const moving = (g.x !== g.px || g.y !== g.py) && fw(g, frac, 4) < 1, h = S.hash(g.nm.length, g.a, 7) * 10;
    if (g.k === 'sleep' && !moving) { // rolled in a cloak by the embers
      const GX = sub(x * TILE) - 1, GY = sub(y * TILE);
      px(sc, GX - 1, GY, '#f1c9a5'); px(sc, GX, GY, GUEST, 4, 1); px(sc, GX + 1, GY - 1, '#4f7fa0', 2, 1);
      if (g.s) px(sc, GX + 4, GY - 1, SACK, 2, 2); // the gift sack at their feet
      out.push({ g, x, y });
      continue;
    }
    let hop = 0;
    if (fest && g.k === 'fest' && !moving) { // the ring turns, and the guests turn with it
      const dx = x - fcx, dy = y - fcy, r = Math.hypot(dx, dy) || 1;
      const a = Math.atan2(dy, dx) + ((g.r || 0) % 2 ? -1 : 1) * (now / (2400 * r));
      x = fcx + Math.cos(a) * r; y = fcy + Math.sin(a) * r;
      hop = Math.floor(now / 240 + h) % 2;
    }
    const GX = sub(x * TILE) - 1, GY = sub(y * TILE) - 3 - hop;
    const step = moving || hop ? Math.floor(now / 180 + h) % 2 : 0;
    px(sc, GX + 1, GY, '#f1c9a5'); px(sc, GX, GY + 1, g.hm === 1 ? '#d9d9d9' : GUEST, 3, 2); px(sc, GX + 1, GY + 1, '#4f7fa0', 1, 1); // a shell bead on the breast
    px(sc, GX + step * 2, GY + 3, '#3a3a3a', 1, 1); px(sc, GX + 2 - step * 2, GY + 3, '#3a3a3a', 1, 1);
    if (g.hm !== 1) px(sc, GX + 1, GY - 1, '#e9dcc0'); // and a white feather in the hair (not on one born here, home to visit)
    if (g.s && !(fest && g.k === 'fest')) { px(sc, GX - 1, GY, SACK, 2, 3); px(sc, GX - 1, GY, '#d6c08a'); } // carrying the gift home
    out.push({ g, x, y });
  }
  return out;
}
// ---------- raiders ----------
// the same dugout, come by night: hooded figures in dark cloaks, grain sacks on their backs, and once the
// village is roused, islanders running after them with brands
const RAIDER = '#2b2a33', RAIDER_HI = '#45434f', SACK = '#b59a62';
function drawRaid(frac, now) {
  const out = [], C = w.raid && w.raid.cur;
  if (!C || C.st === 'gone') return out;
  const bx = C.px + (C.x - C.px) * frac, by = C.py + (C.y - C.py) * frac, going = C.x !== C.px || C.y !== C.py;
  const X = sub(bx * TILE) - 4, Y = sub(by * TILE) - 1;
  sprite(sc, DUGOUT, X, Y, DCOLS);
  if (C.tow) towed(out, C, bx, by, 1);
  const aboard = C.rs.filter((r, i) => r.k === 'boat' && !(C.tow && i === 2)); // the third steers the stolen one
  aboard.forEach((r, i) => {
    const gx = X + 1 + i * 2;
    px(sc, gx, Y - 2, RAIDER_HI); px(sc, gx, Y - 1, RAIDER);
    if (r.s) px(sc, gx + 1, Y - 1, SACK);
    if (going && (Math.floor(now / 260) + i) % 2) px(sc, gx + 1, Y + 1 + ((i & 1) ? -2 : 2), '#b49a6a', 1, 2);
  });
  out.push({ g: {}, boat: true, raid: true, n: aboard.length, x: bx, y: by });
  C.rs.forEach((r, i) => {
    if (r.k === 'boat') return;
    const x = r.px + (r.x - r.px) * fw(r, frac, 5), y = r.py + (r.y - r.py) * fw(r, frac, 5), moving = (r.x !== r.px || r.y !== r.py) && fw(r, frac, 5) < 1;
    const GX = sub(x * TILE) - 1, GY = sub(y * TILE) - 3;
    const step = moving ? Math.floor(now / (r.k === 'run' ? 110 : 200) + i) % 2 : 0;
    if (r.k === 'wait' && !moving) { // crouched at the door, a hand at the bar
      px(sc, GX + 1, GY + 1, RAIDER_HI); px(sc, GX, GY + 2, RAIDER, 3, 2);
      if (Math.floor(now / 400 + i) % 3 === 0) px(sc, GX + 3, GY + 1, '#f1c9a5');
    } else {
      px(sc, GX + 1, GY, RAIDER_HI); px(sc, GX, GY + 1, RAIDER, 3, 2); // a hood pulled low over the face
      px(sc, GX + step * 2, GY + 3, '#1c1b22', 1, 1); px(sc, GX + 2 - step * 2, GY + 3, '#1c1b22', 1, 1);
      if (r.s) { px(sc, GX - 1, GY, SACK, 2, 3); px(sc, GX - 1, GY, '#d6c08a'); } // a bulging sack over the shoulder
    }
    out.push({ g: r, raid: true, x, y });
  });
  for (const o of C.ch) { // islanders with brands from the hearth
    const x = o.px + (o.x - o.px) * fw(o, frac), y = o.py + (o.y - o.py) * fw(o, frac), moving = (o.x !== o.px || o.y !== o.py) && fw(o, frac) < 1;
    const GX = sub(x * TILE) - 1, GY = sub(y * TILE) - 3, step = moving ? Math.floor(now / 120 + o.id) % 2 : 0;
    const fl = Math.floor(now / 140 + o.id) % 3;
    px(sc, GX + 1, GY, '#f1c9a5'); px(sc, GX, GY + 1, '#d9d9d9', 3, 2);
    px(sc, GX + step * 2, GY + 3, '#3a3a3a', 1, 1); px(sc, GX + 2 - step * 2, GY + 3, '#3a3a3a', 1, 1);
    px(sc, GX + 3, GY - 1, '#8a5a32', 1, 3); px(sc, GX + 3, GY - 2, fl ? '#ffb43c' : '#ffe48a'); if (fl === 2) px(sc, GX + 3, GY - 3, '#f0742b');
    if (!moving && Math.floor(now / 300 + o.id) % 2) px(sc, GX - 1, GY, '#f1c9a5'); // a fist shaken at the sea
    out.push({ g: o, raid: true, chase: true, x, y });
  }
  return out;
}
// ---------- incomers ----------
// a household from the far isle paddling over by day, the dugout heaped with bundles and a pot of embers in the bow;
// once they are ashore it lies empty on the sand for a few days before it is broken up for roof-beams
const BUNDLE = '#a08a62';
function drawInc(frac, now) {
  const out = [], B = S.incBoat(w);
  if (!B) return out;
  const going = B.st === 'in' && (B.x !== B.px || B.y !== B.py);
  const bx = B.px + (B.x - B.px) * frac, by = B.py + (B.y - B.py) * frac;
  const X = sub(bx * TILE) - 4, Y = sub(by * TILE) - 1;
  if (going) px(sc, X - 2, Y + 1, 'rgba(200,220,240,0.35)', 1, 1);
  sprite(sc, DUGOUT, X, Y, DCOLS);
  if (B.st === 'in') {
    px(sc, X + 7, Y - 1, '#7a5a3e', 1, 1); if (Math.floor(now / 200) % 2) px(sc, X + 7, Y - 2, '#ffb43c'); // the ember pot in the bow
    B.gs.forEach((g, i) => {
      const gx = X + 1 + i, kid = g.r === 'c';
      if (i % 2 && i > 1) { px(sc, gx, Y - 1, BUNDLE); return; } // bundles between the paddlers
      if (!kid) px(sc, gx, Y - 2, '#f1c9a5');
      px(sc, gx, Y - 1, kid ? '#f1c9a5' : GUEST);
      if (!kid && going && (Math.floor(now / 300) + i) % 2) px(sc, gx + 1, Y + 1 + ((i & 1) ? -2 : 2), '#b49a6a', 1, 2);
    });
  } else px(sc, X + 2, Y, BUNDLE, 2, 1); // a last bundle left in the bottom
  out.push({ g: {}, boat: true, inc: B, n: B.st === 'in' ? B.gs.length : 0, x: bx, y: by });
  return out;
}
// ---------- the trading jetty ----------
// oak posts out from the beach below the hearth with planks pegged along the top (laid a stretch at a time while it
// is being built), and a thatched lean-to at the top of the sand. When a trading dugout is tied up at the end, its
// goods lie under the lean-to: hides, white salt baskets, grey axe heads and a few beads of amber.
const PLANK = '#9a7448', PLANK_DK = '#7a5a36', POST = '#4e3622', THATCH = '#b89a5a', THATCH_DK = '#8a7040';
const GOOD_COLS = { h: ['#7a5232', '#94683e'], s: ['#e6e2d8', '#b8b2a4'], x: ['#6f747a', '#8d9298'], a: ['#e0a030', '#c07818'] };
function drawJetty(now) {
  const L = w.land;
  if (!L) return null;
  const cx = L.bx + 0.5, cy = L.by + 0.5, horiz = L.dx !== 0;
  const n = Math.round(Math.min(1, L.b / S.LAND_WORK) * L.len * TILE), snow = snowCover() > 0.5;
  for (let k = 0; k <= n; k++) { // a plank a pixel at a time out over the water, posts under it every few
    const t = 0.25 + k / TILE, X = Math.round((cx + L.dx * t) * TILE), Y = Math.round((cy + L.dy * t) * TILE);
    const col = snow && k % 5 ? '#d8dde2' : k % 3 === 2 ? PLANK_DK : PLANK;
    if (horiz) { px(sc, X, Y - 1, col, 1, 3); if (k % 4 === 1) { px(sc, X, Y + 2, POST, 1, 2); px(sc, X, Y - 2, POST); } }
    else { px(sc, X - 1, Y, col, 3, 1); if (k % 4 === 1) { px(sc, X - 2, Y, POST); px(sc, X + 2, Y, POST); } }
  }
  if (L.b < S.LAND_WORK) { // the next post, standing alone in the water
    const t = 0.25 + (n + 4) / TILE, X = Math.round((cx + L.dx * t) * TILE), Y = Math.round((cy + L.dy * t) * TILE);
    if (t < L.len + 0.3) px(sc, X, Y - 1, POST, 1, 3);
  }
  const st = S.landStall(L), SX = Math.round(st.x * TILE) - 4, SY = Math.round(st.y * TILE) - 4;
  // the lean-to: two posts in front, the thatch sloping down to the ground at the back
  px(sc, SX, SY + 2, POST, 1, 4); px(sc, SX + 7, SY + 2, POST, 1, 4);
  px(sc, SX - 1, SY + 1, snow ? '#e6eaee' : THATCH, 10, 2); px(sc, SX, SY, snow ? '#f2f4f6' : THATCH_DK, 8, 1);
  px(sc, SX + 1, SY + 3, 'rgba(0,0,0,0.35)', 6, 3); // shade under the roof
  const B = L.cur;
  if (B && B.st === 'moored' && !B.mk && B.gs.some((g) => g.k === 'stall')) {
    let gx = SX + 1;
    for (const k of ['h', 's', 'x', 'a']) {
      const m = Math.min(2, B.done ? 0 : B.br[k]);
      for (let i = 0; i < m && gx < SX + 7; i++, gx += 2) px(sc, gx, SY + 4 + (k === 'h' ? 0 : 1), GOOD_COLS[k][(i + Math.floor(now / 2000)) % 2 && k === 'a' ? 1 : 0], k === 'h' ? 2 : 1, k === 'h' ? 2 : 1);
    }
  }
  return { land: true, jetty: true, x: st.x, y: st.y };
}
// what the pan holds now, in words (the tip and the Jetty row)
function panWord(P) {
  if (!P.built) return `${P.sc ? 'full of storm sand' : 'being dug and clay-lined'}, ${P.work}% done`;
  if (P.st === 0) return clockNow().season === 3 ? 'empty for the winter' : 'empty, waiting for the spring tide';
  if (P.st === 1) return `sea water drying, ${P.dry}% of the way to a crust`;
  return P.full ? 'a crust left lying: the store is full' : 'a crust of salt ready to rake';
}
// ---------- the salt pan ----------
// a shallow clay-lined square on the sand by the jetty: dark wet clay when empty, sea water that pales towards grey as it
// dries, then a white crust with grey flecks waiting for the rake. While it is being dug, a pit with spoil heaped beside it.
const PAN_RIM = '#8a7458', PAN_CLAY = '#5e5040', PAN_SEA = [58, 106, 138], PAN_THICK = [150, 162, 166];
function drawSaltPan(now) {
  const P = w.pan;
  if (!P) return null;
  const X = P.x * TILE + 1, Y = P.y * TILE + 1, snow = snowCover() > 0.5;
  if (P.b < S.PAN_WORK) { // dug a spell at a time: a darker hole growing across the sand, the spoil beside it
    const k = Math.max(1, Math.round((P.b / S.PAN_WORK) * 6));
    px(sc, X, Y, PAN_CLAY, k, 6); px(sc, X + 6, Y + 5, '#c8b07a', 1, 1);
    if (P.b) px(sc, X - 1, Y, PAN_RIM, 1, 6);
    return { pan: true, x: P.x + 0.5, y: P.y + 0.5 };
  }
  px(sc, X - 1, Y - 1, PAN_RIM, 8, 1); px(sc, X - 1, Y + 6, PAN_RIM, 8, 1); px(sc, X - 1, Y, PAN_RIM, 1, 6); px(sc, X + 6, Y, PAN_RIM, 1, 6);
  if (snow) px(sc, X, Y, '#d8dde2', 6, 6);
  else if (P.st === 0) px(sc, X, Y, PAN_CLAY, 6, 6);
  else if (P.st === 1) {
    const f = Math.min(1, P.d / S.PAN_DRY), c = PAN_SEA.map((v, i) => Math.round(v + (PAN_THICK[i] - v) * f));
    px(sc, X, Y, `rgb(${c[0]},${c[1]},${c[2]})`, 6, 6);
    if (f > 0.5) px(sc, X, Y, '#d8d4ca', 6, 1); // salt creeping in from the edges
    if (Math.floor(now / 1400 + P.x) % 5 === 0) px(sc, X + 1 + (Math.floor(now / 7000) % 4), Y + 2, 'rgba(230,240,250,0.7)'); // a glint on the brine
  } else {
    px(sc, X, Y, '#e6e2d8', 6, 6);
    px(sc, X + 1, Y + 2, '#b8b2a4'); px(sc, X + 4, Y + 1, '#b8b2a4'); px(sc, X + 3, Y + 4, '#b8b2a4');
  }
  return { pan: true, x: P.x + 0.5, y: P.y + 0.5 };
}
// ---------- the drying kiln ----------
// a low round bowl of grey shore stones against the granary, a dark flue mouth at its foot and a pale straw floor on
// top; while a batch is on, the flue glows and thin grey smoke rises off the grain. Half-built, a ring of stones.
const DK_STONE = '#7c776e', DK_DARK = '#57534c', DK_STRAW = '#c9b27a', DK_GRAIN = '#d6bd72';
function drawParch(now) {
  const K = w.dk;
  if (!K) return null;
  const X = K.x * TILE + 1, Y = K.y * TILE + 2, snow = snowCover() > 0.5;
  if (K.b < S.PARCH_WORK) { // the bowl going up a course at a time
    const h = 1 + K.b;
    px(sc, X, Y + 5 - h, DK_STONE, 6, h); px(sc, X + 1, Y + 5 - h, DK_DARK, 4, 1);
    px(sc, X + 1, Y + 5, '#8c8478'); px(sc, X + 4, Y + 5, '#8c8478'); // stones waiting on the grass
    return { kiln: true, x: K.x + 0.5, y: K.y + 0.5 };
  }
  const firing = w.people.some((q) => q.task && q.task.k === 'parch' && q.task.r && q.x === q.px && q.y === q.py && q.x === K.x && q.y === K.y);
  px(sc, X + 1, Y, DK_STONE, 4, 1); px(sc, X, Y + 1, DK_STONE, 6, 4); px(sc, X + 1, Y + 5, DK_DARK, 4, 1); // the stone bowl
  px(sc, X + 1, Y + 1, K.bf ? '#2a2420' : snow && !firing ? '#e6ece9' : firing ? DK_GRAIN : DK_STRAW, 4, 1); // the straw floor, grain spread on it while firing, black once it has burnt
  if (K.bf) px(sc, X + 3, Y + 1, '#4a403a'); // a charred rod end
  px(sc, X + 2, Y + 3, '#1c1814', 2, 2); // the flue mouth
  if (firing) {
    const g = Math.floor(now / 260 + K.x) % 3;
    px(sc, X + 2, Y + 4, g ? '#e07a2a' : '#c8541e', 2, 1); if (g === 2) px(sc, X + 3, Y + 3, '#f0a040');
    for (let k = 0; k < 3; k++) { // smoke rising off the grain, drifting a little
      const t = (now / 900 + k / 3) % 1, sy = Y - 1 - Math.floor(t * 9), sx = X + 2 + Math.round(Math.sin(t * 5 + k) * 1.5) + Math.floor(t * 3);
      px(sc, sx, sy, `rgba(200,200,200,${(0.5 * (1 - t)).toFixed(2)})`);
    }
  }
  return { kiln: true, x: K.x + 0.5, y: K.y + 0.5 };
}
function drawLandBoat(frac, now) {
  const out = [], L = w.land, B = L && L.cur;
  if (!B) return out;
  const bx = B.px + (B.x - B.px) * frac, by = B.py + (B.y - B.py) * frac, going = B.x !== B.px || B.y !== B.py;
  const X = sub(bx * TILE) - 4, Y = sub(by * TILE) + (L.dx ? 2 : -1);
  if (going) px(sc, X - 2, Y + 1, 'rgba(200,220,240,0.35)', 1, 1);
  sprite(sc, DUGOUT, X, Y, DCOLS);
  const aboard = B.gs.filter((g) => g.k === 'boat');
  aboard.forEach((g, i) => {
    const gx = X + 1 + i * 2;
    px(sc, gx, Y - 2, '#f1c9a5'); px(sc, gx, Y - 1, GUEST);
    if (going && (Math.floor(now / 300) + i) % 2) px(sc, gx + 1, Y + 1 + ((i & 1) ? -2 : 2), '#b49a6a', 1, 2);
  });
  if (!aboard.length && !B.done) { px(sc, X + 2, Y, '#7a5232', 2, 1); px(sc, X + 5, Y, '#e6e2d8'); } // what is left in the bottom
  if (B.st === 'moored') px(sc, X + 8, Y - 1, '#c4ad7e', 1, 2); // the rope round the end post
  out.push({ land: true, boat: true, n: aboard.length, x: bx, y: by });
  for (const g of B.gs) {
    if (g.k === 'boat') continue;
    const x = g.px + (g.x - g.px) * fw(g, frac, 4), y = g.py + (g.y - g.py) * fw(g, frac, 4);
    const moving = (g.x !== g.px || g.y !== g.py) && fw(g, frac, 4) < 1, h = S.hash(g.nm.length, g.a, 9) * 10;
    const GX = sub(x * TILE) - 1, GY = sub(y * TILE) - 3, step = moving ? Math.floor(now / 180 + h) % 2 : 0;
    px(sc, GX + 1, GY, '#f1c9a5'); px(sc, GX, GY + 1, GUEST, 3, 2); px(sc, GX + 1, GY + 1, '#4f7fa0', 1, 1);
    px(sc, GX + step * 2, GY + 3, '#3a3a3a', 1, 1); px(sc, GX + 2 - step * 2, GY + 3, '#3a3a3a', 1, 1);
    if (moving && !B.done) { px(sc, GX - 1, GY, BUNDLE, 2, 3); px(sc, GX - 1, GY, '#c4ad7e'); } // a bundle of goods up the planks
    else if (!moving && Math.floor(now / 900 + h) % 4 === 0) px(sc, GX + 3, GY + 1, '#f1c9a5'); // pointing at the goods
    out.push({ land: true, g, x, y });
  }
  return out;
}
// ---------- market day ----------
// trestles on the green round the hearth on the day of the full moon: two legs, a board, a striped cloth stretched
// over two poles against the sun, and the goods laid along the board (jars, folded blankets, stoppered jugs, or the
// far isle's hides, salt, axe heads and amber). The board empties as things are bought.
const AWNING = { j: ['#b8643a', '#e8d8b8'], c: ['#5a7fa8', '#e6e2d8'], a: ['#7a5232', '#d8b060'], q: ['#6a8a4a', '#e8dcae'], h: ['#a8443a', '#ece6d8'], f: ['#2a4a66', '#6fa3c8'] };
function drawMarket(now) {
  const M = w.mkt, out = [];
  if (!M || !M.st || !M.st.length) return out;
  const lc = S.clock(Math.max(0, w.t - 1));
  if (M.d !== lc.day || lc.hour < 8 || lc.hour >= 16) return out;
  const snow = snowCover() > 0.5, B = w.land && w.land.cur;
  for (const s of M.st) {
    const X = s.x * TILE, Y = s.y * TILE, [a, b] = AWNING[s.k];
    px(sc, X, Y + 1, POST, 1, 6); px(sc, X + 7, Y + 1, POST, 1, 6); // the poles
    for (let i = 0; i < 8; i++) px(sc, X + i, Y, snow ? '#e6eaee' : (i >> 1) % 2 ? b : a, 1, 2); // the cloth, in stripes
    px(sc, X + 1, Y + 2, 'rgba(0,0,0,0.25)', 6, 1);
    px(sc, X + 1, Y + 5, PLANK, 6, 1); px(sc, X + 1, Y + 6, POST); px(sc, X + 6, Y + 6, POST); // the board on its trestles
    const n = s.k === 'f' ? 0 : 3 - Math.min(2, (M.tk && M.tk[s.k]) || 0); // the board thins as the day goes on
    if (s.k === 'f') {
      if (B && B.mk && !B.done && B.gs.some((g) => g.k === 'stall')) {
        let gx = X + 1;
        for (const k of ['h', 's', 'x', 'a']) for (let i = 0; i < Math.min(2, B.br[k]) && gx < X + 7; i++, gx += 2) px(sc, gx, Y + 4 - (k === 'h' ? 1 : 0), GOOD_COLS[k][(i + Math.floor(now / 2000)) % 2 && k === 'a' ? 1 : 0], k === 'h' ? 2 : 1, k === 'h' ? 2 : 1);
      }
    } else if (s.k === 'h') { // the crate, and the heads that come up through the lid
      px(sc, X + 1, Y + 4, '#8a5f30', 6, 1); for (let i = 0; i < 3; i++) px(sc, X + 1 + i * 2, Y + 4, '#c49556');
      for (let i = 0; i < n; i++) if (Math.floor(now / 500 + i * 1.7) % 4) { px(sc, X + 1 + i * 2, Y + 3, i % 2 ? HEN_BROWN : HEN); px(sc, X + 1 + i * 2, Y + 2, '#d8433a'); }
    } else for (let i = 0; i < n; i++) {
      const gx = X + 1 + i * 2;
      if (s.k === 'j') { px(sc, gx, Y + 3, JAR, 2, 2); px(sc, gx, Y + 3, JAR_HI); }
      else if (s.k === 'c') { px(sc, gx, Y + 4, LOOM_CLOTH[i % 2], 2, 1); px(sc, gx, Y + 3, LOOM_CLOTH[(i + 1) % 2], 2, 1); }
      else if (s.k === 'q') { px(sc, gx, Y + 3, '#e8dcae', 2, 2); px(sc, gx, Y + 4, '#b89a5a', 2, 1); } // a round with its rind
      else { px(sc, gx, Y + 3, '#a4532e', 1, 2); px(sc, gx, Y + 3, '#d4c4aa'); }
    }
    out.push({ mkt: true, s, x: s.x + 0.5, y: s.y + 0.4 });
  }
  return out;
}
// ---------- the open table ----------
// a plank across two logs before the door of a house with too much grain: loaves and bowls along it, a lamp of seal oil in
// the middle, and a log to sit on at either side. The loaves go down once they have begun to eat.
const BREAD = '#d9a441', CRUST = '#a8702a';
const boardLoaves = (B) => (B.e ? Math.max(1, 21 - B.hr) * 2 : 5);
function drawBoard(now) {
  const B = S.tableNow(w);
  if (!B) return null;
  const n = boardLoaves(B), at = { board: B, x: B.x + 0.5, y: B.y + 0.55 };
  if (B.v) { // down the side of the house
    const X = B.x * TILE + 3, Y = B.y * TILE - 4;
    px(sc, X - 2, Y, '#5e4026', 1, 16); px(sc, X + 3, Y, '#5e4026', 1, 16);
    px(sc, X, Y, PLANK, 2, 16); px(sc, X, Y + 16, 'rgba(0,0,0,0.35)', 2, 1);
    for (let i = 0; i < n; i++) { const y = Y + 1 + i * 3 + (i > 2 ? 1 : 0); if (y < Y + 15) { px(sc, X, y, BREAD, 2, 1); px(sc, X, y + 1, CRUST, 2, 1); } }
    px(sc, X + 1, Y + 7, Math.floor(now / 190) % 3 ? '#ffc23d' : '#ffe48a'); px(sc, X + 1, Y + 8, '#8f8f8a');
    return at;
  }
  const X = B.x * TILE - 4, Y = B.y * TILE + 3;
  px(sc, X, Y - 2, '#5e4026', 16, 1); px(sc, X, Y + 5, '#5e4026', 16, 1); // the logs to sit on
  px(sc, X, Y, PLANK, 16, 2); px(sc, X, Y + 2, 'rgba(0,0,0,0.35)', 16, 1); px(sc, X + 2, Y + 2, POST); px(sc, X + 13, Y + 2, POST);
  for (let i = 0; i < n; i++) { const x = X + 1 + i * 3 + (i > 2 ? 1 : 0); if (x < X + 15) { px(sc, x, Y, BREAD, 2, 1); px(sc, x, Y + 1, CRUST, 2, 1); } }
  px(sc, X + 8, Y - 1, Math.floor(now / 190) % 3 ? '#ffc23d' : '#ffe48a'); px(sc, X + 8, Y, '#8f8f8a');
  return at;
}
function boardTip(B) {
  const at = w.people.filter((p) => p.task && p.task.k === 'table' && p.home !== B.h && p.x === p.px && p.y === p.py).length, t = S.tableOf(w, B.h);
  const from = B.g.map((id) => w.buildings.find((b) => b.id === id)).filter(Boolean).map((b) => esc(houseTitle(b)));
  return `<b>${esc(B.nm)}'s table</b><br><span class="fest">${B.e ? `${at} ${at === 1 ? 'neighbour' : 'neighbours'} eating` : 'bread going out on the board'}</span>${from.length ? ` · asked tonight: ${from.join(', ')}` : ''}<br>` +
    `<span class="m">out of a bin too deep to keep${t ? ` · ${t.n === 1 && B.e ? 'the first this house has set out' : `set out ${t.n} ${t.n === 1 ? 'time' : 'times'} by this house`}` : ''}</span>`;
}
// for the words on a house
function tableTip(id) {
  const B = S.tableNow(w), t = S.tableOf(w, id);
  if (B && B.h === id) return '<br><span class="fest">a board set out before the door for the neighbours</span>';
  if (B && B.g.includes(id)) return `<br><span class="fest">asked to ${esc(B.nm)}'s table tonight</span>`;
  return t ? `<br><span class="m">has fed the neighbours at its own table ${t.n === 1 ? 'once' : `${t.n} times`}, last in year ${t.y}</span>` : '';
}
// ---------- midsummer ----------
const CROWN =['#f28ab0', '#f7d34a', '#ffffff', '#b98af0', '#f28ab0'];
const OAK = '#4f8f3a', OAK_HI = '#8fcf6e';
// the hazel stake the runners slap at the far end of the course, a strip of red cloth on top that flicks in the wind
function raceStake(R, now) {
  const X = sub(R.ex * TILE), Y = sub(R.ey * TILE);
  px(sc, X, Y - 5, '#8a6a3a', 1, 6);
  px(sc, X - 1, Y + 1, 'rgba(0,0,0,0.25)', 3, 1);
  const f = Math.floor(now / 260) % 3;
  px(sc, X + 1, Y - 5, '#d0574a', f === 0 ? 2 : 3, 1); px(sc, X + 1, Y - 4, '#a8403a', f === 2 ? 2 : 1, 1);
}
function festNow(c) { return !!(w.fest && w.fest.on === c.day && c.hour >= 16 && c.hour < 23); }
// the midsummer bonfire: a stack of logs, tall flickering flames and sparks drifting up into the dark
function bonfire(X, Y, now) {
  px(sc, X + 1, Y + 6, '#6e4a2a', 6, 1); px(sc, X + 2, Y + 5, '#8a5a32', 4, 1);
  const f = Math.floor(now / 110);
  for (let k = 0; k < 6; k++) { // six tongues of flame, each its own height, licking upward
    const hgt = 4 + Math.floor(S.hash(k, f, 61) * 5) + (k === 2 || k === 3 ? 3 : 0);
    px(sc, X + 1 + k, Y + 6 - hgt, '#e0521f', 1, hgt);
    px(sc, X + 1 + k, Y + 6 - Math.floor(hgt * 0.7), '#f59a2e', 1, Math.floor(hgt * 0.7));
    if (k > 0 && k < 5) px(sc, X + 1 + k, Y + 6 - Math.floor(hgt * 0.4), '#ffe48a', 1, Math.floor(hgt * 0.4));
  }
  for (let i = 0; i < 10; i++) { // sparks rise, drift and wink out
    const life = 1600 + S.hash(i, 3, 62) * 1400, t = ((now + S.hash(i, 4, 62) * life) % life) / life;
    const sx = X + 4 + (S.hash(i, 5, 62) - 0.5) * 6 + Math.sin(now / 400 + i) * 2 * t, sy = Y - 2 - t * 22;
    if (t < 0.85) px(sc, sx | 0, sy | 0, t < 0.4 ? '#ffe48a' : '#f59a2e');
  }
}
// the moon in the top corner of the night sky: a pixel disc, lit from the right while it waxes and from the
// left as it wanes, the dark part a faint grey, so even a new moon shows as a ghost.
function moonSpot() { // its radius in blocks, the block size and the top-left corner, in screen px
  const R = 6, u = Math.max(2, Math.round(2 * dpr));
  const gr = $('graph'), gw = gr && !gr.hidden ? (gr.offsetWidth + 24) * dpr : 12 * dpr; // just left of the graph panel
  return { R, u, X0: Math.round(cv.width - gw - (R * 2 + 4) * u), Y0: Math.round(14 * dpr) };
}
function drawMoon(day, a) {
  const age = S.moonAge(day), { R, u, X0, Y0 } = moonSpot();
  const k = Math.cos((age / S.MOON_DAYS) * Math.PI * 2), wax = age <= 15;
  for (let j = -R; j < R; j++) {
    const yy = (j + 0.5) / R, s = Math.sqrt(Math.max(0, 1 - yy * yy));
    for (let i = -R; i < R; i++) {
      const xx = (i + 0.5) / R;
      if (xx * xx + yy * yy > 1) continue;
      const lit = wax ? xx >= k * s : xx <= -k * s;
      const pit = lit && S.hash(i + 20, j + 20, 13) < 0.12; // a few grey seas on the face
      const eaten = redK > 0 && lit && (redOut ? xx > 1 - 2 * redK : xx < 2 * redK - 1); // the shadow comes in from the left and leaves to the right
      ctx.fillStyle = eaten ? `rgba(${redK >= 1 ? (pit ? '140,52,34' : '182,74,46') : '104,46,38'},${(a * 0.95).toFixed(3)})` : lit ? `rgba(${pit ? '196,200,204' : '236,236,228'},${(a * 0.95).toFixed(3)})` : `rgba(120,130,150,${(a * 0.14).toFixed(3)})`;
      ctx.fillRect(X0 + (i + R) * u, Y0 + (j + R) * u, u, u);
    }
  }
  if (S.moonLight(day) >= 12) { // a soft halo round a near-full moon
    const g = ctx.createRadialGradient(X0 + R * u, Y0 + R * u, R * u, X0 + R * u, Y0 + R * u, R * u * 2.6);
    const hue = redK > 0.5 ? '200,80,50' : '220,226,240';
    g.addColorStop(0, `rgba(${hue},${(a * 0.16).toFixed(3)})`); g.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = g; ctx.fillRect(X0 - R * u * 2, Y0 - R * u * 2, R * u * 6, R * u * 6);
  }
}
// rain, snow and lightning over the scene, at native pixel size so they stay crisp
const drops = Array.from({ length: 900 }, (_, i) => ({ x: S.hash(i, 1, 31), y: S.hash(i, 2, 31), s: S.hash(i, 3, 31) }));
function skyFx(wx, now, dark = 0) {
  const [vx, vy] = windV();
  if (wx === 'fog') { // banks of sea fog drift slowly down the wind and thin out between
    const col = dark > 0.3 ? '120,128,140' : '214,220,224', a = 0.2 * (1 - dark * 0.55);
    for (let i = 0; i < 26; i++) {
      const d = drops[i], r = 18 + d.s * 26, span = PX + r * 2, go = now * (0.0016 + d.s * 0.0018);
      const x = wrap(d.x * span + go * vx, span) - r;
      const y = wrap(d.y * span + go * vy, span) - r + Math.sin(now / 9000 + i) * 4;
      const k = 0.55 + 0.45 * Math.sin(now / 7000 + d.s * 9); // each bank thickens and thins
      glow(sc, x, y, r, `rgba(${col},${(a * k).toFixed(3)})`);
    }
    return;
  }
  if (wx === 'rain' || wx === 'storm') {
    // the rain slants down the wind: sideways for an east or west wind, a steeper, faster fall for a north or south one
    const n = wx === 'storm' ? 900 : 380, slant = (wx === 'storm' ? 2 : 1) * vx, fast = 1 + 0.3 * vy * (wx === 'storm' ? 2 : 1);
    sc.fillStyle = wx === 'storm' ? 'rgba(190,210,235,0.55)' : 'rgba(160,190,225,0.45)';
    for (let i = 0; i < n; i++) {
      const d = drops[i], v = (0.22 + d.s * 0.12) * fast;
      const y = (d.y * PX + now * v) % PX, x = wrap(d.x * PX + (y * slant) / 4, PX);
      sc.fillRect(x | 0, y | 0, 1, 2); sc.fillRect((x + slant / 2) | 0, (y + 2) | 0, 1, 2);
    }
    if (wx === 'storm') { // lightning: a white flash, then a fainter echo
      const k = Math.floor(now / 120), f = S.hash(k, 7, 77) < 0.012 ? 0.5 : S.hash(k - 1, 7, 77) < 0.012 ? 0.2 : 0;
      if (f) { sc.fillStyle = `rgba(230,238,255,${f})`; sc.fillRect(0, 0, PX, PX); }
    }
  } else if (wx === 'snow') {
    for (let i = 0; i < 420; i++) {
      const d = drops[i], v = 0.012 + d.s * 0.014;
      const y = (d.y * PX + now * v * (1 + 0.4 * vy)) % PX, x = wrap(d.x * PX + now * v * 0.8 * vx + Math.sin(now / 1100 + d.s * 6.28) * 3, PX);
      sc.fillStyle = d.s > 0.8 ? '#ffffff' : 'rgba(235,242,250,0.8)';
      sc.fillRect(x | 0, y | 0, d.s > 0.8 ? 2 : 1, d.s > 0.8 ? 2 : 1);
    }
  } else if (wx === 'heat') { // heat haze: faint rising shimmer
    sc.fillStyle = 'rgba(255,230,180,0.10)';
    for (let i = 0; i < 120; i++) {
      const d = drops[i], y = PX - ((d.y * PX + now * 0.01) % PX);
      sc.fillRect((d.x * PX) | 0, y | 0, 3, 1);
    }
  }
}
// a squall on the deep water: a black cloud over the dugout, rain slanting out of it in sheets, white caps on the swell
const SQUALL_R = 52; // px
function squallSpot(frac) {
  const Q = w.squall && w.squall.cur;
  const p = Q && w.people.find((q) => q.id === Q.id && !q.dead);
  if (!p) return null;
  const k = fw(p, frac);
  return { x: (p.px + (p.x - p.px) * k) * TILE, y: (p.py + (p.y - p.py) * k) * TILE };
}
function drawSquall(frac, now) {
  const at = squallSpot(frac);
  if (!at) return;
  const cx = at.x + 10, cy = at.y - 4; // the cloud sits a little seaward and above the boat
  glow(sc, cx, cy, SQUALL_R * 1.3, 'rgba(6,9,16,0.5)');
  glow(sc, cx - 10, cy - 8, SQUALL_R * 0.7, 'rgba(14,18,28,0.45)');
  // white caps on the water under it, each one breaking and gone
  for (let i = 0; i < 70; i++) {
    const d = drops[i], tx = Math.floor((cx + (d.x - 0.5) * SQUALL_R * 2) / TILE), ty = Math.floor((cy + 8 + (d.y - 0.5) * SQUALL_R * 1.6) / TILE);
    if (tx < 0 || ty < 0 || tx >= N || ty >= N || w.tiles[ty * N + tx] !== S.T.WATER) continue;
    const ph = (now / (700 + d.s * 600) + d.s * 5) % 1;
    if (ph > 0.45) continue;
    px(sc, (tx * TILE + d.s * 6) | 0, (ty * TILE + d.x * 6) | 0, `rgba(235,242,250,${(0.75 - ph * 1.5).toFixed(2)})`, ph < 0.2 ? 3 : 2, 1);
  }
  // sheets of rain, driven hard toward the land
  sc.fillStyle = 'rgba(180,200,228,0.6)';
  for (let i = 0; i < 260; i++) {
    const d = drops[i + 300], v = 0.28 + d.s * 0.14, h = SQUALL_R * 1.8;
    const yy = (d.y * h + now * v) % h, xx = (d.x - 0.5) * SQUALL_R * 1.8 - yy * 0.6;
    const rx = cx + xx + SQUALL_R * 0.5, ry = cy - SQUALL_R * 0.7 + yy;
    const dx = rx - cx, dy = ry - cy;
    if (dx * dx + dy * dy > SQUALL_R * SQUALL_R) continue;
    sc.fillRect(rx | 0, ry | 0, 1, 2); sc.fillRect((rx - 1) | 0, (ry + 2) | 0, 1, 2);
  }
  const k = Math.floor(now / 140), f = S.hash(k, 9, 91) < 0.01 ? 0.35 : 0; // now and then a flicker inside the cloud
  if (f) glow(sc, cx, cy - 6, SQUALL_R * 0.8, `rgba(220,230,255,${f})`);
}
// ---------- creatures ----------
// 6x4 sprites facing right; mirrored when heading left. Legs swap while moving.
const WOLF = ['....gG', 'G..gGg', '.gggg.', '.d..d.'];
const WOLF_RUN = ['....gG', 'G..gGg', '.gggg.', 'd....d'];
const WCOL = { g: '#8a8d93', G: '#b4b7bc', d: '#55585e' };
// a cub of a fed litter (the spring after the pack took the mast young): 5x3, round and pale in the face, until next spring
const WCUB = ['G..gG', '.gggg', '.d.d.'];
const WCUB_RUN = ['G..gG', '.gggg', 'd...d'];
// the lone wolf: a size bigger and pale as ash, one ear up; it sits on its haunches to watch the village
const LONE = ['.....G.', 'G...gGG', '.gggggg', '.ggggg.', '.d...d.'];
const LONE_RUN = ['.....G.', 'G...gGG', '.gggggg', '.ggggg.', 'd.....d'];
const LONE_SIT = ['....G..', '...gGG.', '..gggg.', 'Gggggd.', '.dd.d..'];
const LCOL = { g: '#c4c6ca', G: '#e6e7ea', d: '#6c6f75' };
const BOAR = ['.BBB..', 'bbbbbs', 'bbbbbt', '.d..d.'];
const BOAR_RUN = ['.BBB..', 'bbbbbs', 'bbbbbt', 'd....d'];
const BOAR_ROOT = ['.BBB..', 'bbbbb.', 'bbbbbs', '.d..dt'];
const BCOL = { b: '#4d3527', B: '#2e2018', s: '#7a5444', t: '#efe6d2', d: '#2a1d15' };
// the young of a mast litter: a pixel shorter and narrower, pale stripes along the back, no tusks yet
const SQUEAKER = ['.SBS.', 'bbbbs', '.d.d.'];
const SQUEAKER_RUN = ['.SBS.', 'bbbbs', 'd...d'];
const SQUEAKER_ROOT = ['.SBS.', 'bbbb.', '.d.ds'];
const SQCOL = { ...BCOL, b: '#5a3e2c', S: '#a08060' };
// deer stand taller: 6x5, head up and ears pricked, or head down in the grass
const DEER = ['....e.', '....hn', 'tbbbb.', '.bbbb.', '.l..l.'];
const DEER_RUN = ['....e.', '....hn', 'tbbbb.', '.bbbb.', 'l....l'];
const DEER_GRAZE = ['......', '......', 'tbbbb.', '.bbbbh', '.l..ln'];
const DCOL = { b: '#9a6a3c', h: '#8a5c32', e: '#6e4a2a', n: '#2a1d15', t: '#efe6d2', l: '#5a3d22' };
// the bear: 8x5 and heavy, a hump over the shoulders and round ears; at a log or the rack it rears up on its hind legs
const BEAR = ['..hh..e.', '.bhhbbbb', 'bbbbbbbn', '.bbbbbb.', '.dd..dd.'];
const BEAR_RUN = ['..hh..e.', '.bhhbbbb', 'bbbbbbbn', '.bbbbbb.', 'dd....dd'];
const BEAR_UP = ['..e.e.', '..bbb.', '.pbnbp', '..hbb.', '..bbb.', '..bbb.', '..d.d.'];
// down in the pit: only the head and the forepaws over the rim, now and then rearing at the stakes
const BEAR_PIT = ['......', '......', '......', '..ee..', '.bbbb.', 'pbnnbp'];
const BEAR_PIT_UP = ['......', '......', '..ee..', '.bbbb.', 'pbnnbp', '.p..p.'];
const BEARCOL = { b: '#5e4129', h: '#46301d', e: '#3a2818', n: '#1a120c', d: '#2a1d13', p: '#3a2818' };
const facing = new Map();
function drawBeasts(frac, now) {
  const out = [], yb = S.mastYoungIds(w), cb = S.fedCubIds(w);
  for (const b of w.beasts || []) {
    if (!b.out) continue;
    const sq = b.k === 'boar' && yb.length > 0 && yb.includes(b.id);
    const cub = b.k === 'wolf' && cb.length > 0 && cb.includes(b.id);
    const x = b.px + (b.x - b.px) * fw(b, frac), y = b.py + (b.y - b.py) * fw(b, frac);
    const dx = b.x - b.px, moving = (dx !== 0 || b.y !== b.py) && fw(b, frac) < 1;
    let face = facing.get(b.id) || 1;
    if (dx > 0.01) face = 1; else if (dx < -0.01) face = -1;
    facing.set(b.id, face);
    const X = sub(x * TILE) - 3, Y = sub(y * TILE) - 3;
    const stepF = Math.floor(now / 160 + b.id) % 2;
    let rows;
    if (cub) rows = moving && stepF ? WCUB_RUN : WCUB;
    else if (b.k === 'wolf') rows = moving && stepF ? WOLF_RUN : WOLF;
    else if (b.k === 'lone') rows = moving ? (stepF ? LONE_RUN : LONE) : LONE_SIT;
    else if (b.k === 'deer') rows = moving ? (stepF ? DEER_RUN : DEER) : Math.floor(now / 900 + b.id * 1.7) % 4 ? DEER_GRAZE : DEER;
    else if (b.k === 'bear') rows = b.pit ? (Math.floor(now / 700) % 3 ? BEAR_PIT : BEAR_PIT_UP) : !moving && b.raid && b.eat ? BEAR_UP : moving && stepF ? BEAR_RUN : BEAR;
    else if (sq) rows = !moving && b.f != null ? (Math.floor(now / 300 + b.id) % 2 ? SQUEAKER_ROOT : SQUEAKER) : moving && stepF ? SQUEAKER_RUN : SQUEAKER;
    else rows = !moving && b.f != null ? (Math.floor(now / 380 + b.id) % 2 ? BOAR_ROOT : BOAR) : moving && stepF ? BOAR_RUN : BOAR;
    const map = b.k === 'wolf' ? WCOL : b.k === 'lone' ? LCOL : b.k === 'deer' ? DCOL : b.k === 'bear' ? BEARCOL : sq ? SQCOL : BCOL;
    const Yr = b.k === 'lone' ? Y - 1 : b.k === 'bear' ? Y - rows.length + 4 : sq || cub ? Y + 1 : Y, wd = rows[0].length; // the lone wolf stands a pixel taller, the bear reared up three, the young boar a pixel lower
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < wd; k++) {
      const ch = rows[r][k];
      if (ch !== '.' && map[ch]) px(sc, face > 0 ? X + k : X + wd - 1 - k, Yr + r, map[ch]);
    }
    out.push({ b, x, y, X, Y, face });
  }
  return out;
}

// goats: 5x4, horns up; mirrored when heading left. Head down to graze, legs tucked when bedded in
// the pen. Kids are 3x3 and white. Coats vary: white, brown and white, or near black.
const GOAT = ['...h.', 't.wwH', '.www.', '.l.l.'];
const GOAT_STEP = ['...h.', 't.wwH', '.www.', 'l...l'];
const GOAT_GRAZE = ['.....', 't....', '.wwwh', '.l.lH'];
const GOAT_BED = ['.....', '...h.', 't.wwH', 'wwww.'];
const KID = ['..H', 'ww.', 'l.l'];
const KID_BED = ['...', '..H', 'ww.'];
const GCOATS = [{ w: '#ece6d6', H: '#d8d0bc' }, { w: '#8a6a4a', H: '#ece6d6' }, { w: '#3c3632', H: '#5a524c' }];
const LAME_COATS = [{ w: '#a9a08a', H: '#968d78' }, { w: '#65503a', H: '#a9a08a' }, { w: '#2c2824', H: '#423c36' }]; // muddied, dull
function drawGoats(frac, now) {
  const out = [];
  if (!w.goats) return out;
  for (const g of w.goats.herd) {
    const x = g.px + (g.x - g.px) * fw(g, frac), y = g.py + (g.y - g.py) * fw(g, frac);
    const dx = g.x - g.px, moving = (dx !== 0 || g.y !== g.py) && fw(g, frac) < 1;
    let face = facing.get(g.id) || ((g.id & 1) ? 1 : -1);
    if (dx > 0.01) face = 1; else if (dx < -0.01) face = -1;
    facing.set(g.id, face);
    const kid = w.t - g.b < S.TICKS_PER_YEAR;
    const step = Math.floor(now / 170 + g.id) % 2;
    const lame = g.lm != null;
    const rows = kid ? (!g.out && !moving ? KID_BED : KID)
      : !g.out && !moving ? GOAT_BED : moving ? (step && !lame ? GOAT_STEP : GOAT) : Math.floor(now / 1100 + g.id * 1.3) % 3 ? GOAT_GRAZE : GOAT;
    const coat = kid ? GCOATS[0] : GCOATS[g.id % 3];
    // foot rot: a dull, muddied coat and a black hoof held out of the straw
    const mud = lame && LAME_COATS[kid ? 0 : g.id % 3];
    const map = mud ? { w: mud.w, H: mud.H, h: '#5a544c', t: mud.w, l: '#120e0a' } : { w: coat.w, H: coat.H, h: '#6e665c', t: coat.w, l: '#2e2a26' };
    const hop = kid && moving && step ? 1 : 0; // kids skip
    const n = rows[0].length, X = sub(x * TILE) - (n >> 1), Y = sub(y * TILE) - rows.length + 1 - hop;
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < n; k++) {
      const ch = rows[r][k];
      if (ch !== '.') px(sc, face > 0 ? X + k : X + n - 1 - k, Y + r, map[ch]);
    }
    if (lame && Math.floor(now / 260 + g.id) % 3) { // a fly or two buzzing over the bad hoof
      const a = Math.floor(now / 140 + g.id * 5) % 6;
      px(sc, X + [0, 1, 3, 4, 3, 1][a], Y - 2 + (a % 3 ? 0 : 1), '#1c1a16');
    }
    out.push({ g, x, y, kid });
  }
  return out;
}

// dogs: 5x3, tail up, ears pricked; wagging when they stand still, flat out across the doorway at night.
// Pups are 3x2 and tumble after the grown ones. Coats are wolf grey, tawny or near black.
const DOG = ['t...e', '.bbbh', '.l.l.'];
const DOG_STEP = ['t...e', '.bbbh', 'l...l'];
const DOG_WAG = ['....e', 'tbbbh', '.l.l.'];
const DOG_LIE = ['....e', 'tbbbh'];
const PUP = ['..e', 'bbh'];
const DCOATS = [{ b: '#8a8d93', h: '#a3a6ab' }, { b: '#9a7448', h: '#b58d5c' }, { b: '#4a443e', h: '#635b53' }];
function drawDogs(frac, now) {
  const out = [];
  if (!w.dogs) return out;
  for (const d of w.dogs.d) {
    const x = d.px + (d.x - d.px) * fw(d, frac), y = d.py + (d.y - d.py) * fw(d, frac);
    const dx = d.x - d.px, moving = (dx !== 0 || d.y !== d.py) && fw(d, frac) < 1;
    let face = facing.get(d.id) || ((d.id & 1) ? -1 : 1);
    if (dx > 0.01) face = 1; else if (dx < -0.01) face = -1;
    facing.set(d.id, face);
    const pup = w.t - d.b < S.TICKS_PER_YEAR;
    const step = Math.floor(now / 120 + d.id) % 2;
    const rows = pup ? PUP : d.lie && !moving ? DOG_LIE : moving ? (step ? DOG_STEP : DOG) : Math.floor(now / 260 + d.id) % 2 ? DOG_WAG : DOG;
    const coat = DCOATS[d.id % 3];
    const old = w.t - d.b >= S.DOG_DOOR * S.TICKS_PER_YEAR; // gone grey about the muzzle
    const map = { b: coat.b, h: old ? '#c4c2bc' : coat.h, t: coat.b, e: '#2e2a26', l: '#2e2a26' };
    const hop = pup && moving && step ? 1 : 0;
    const n = rows[0].length, X = sub(x * TILE) - (n >> 1), Y = sub(y * TILE) - rows.length + 1 - hop;
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < n; k++) {
      const ch = rows[r][k];
      if (ch !== '.') px(sc, face > 0 ? X + k : X + n - 1 - k, Y + r, map[ch]);
    }
    out.push({ d, x, y, pup });
  }
  return out;
}

// rats: render-only. A few dart about the granaries (or the houses) by day; at dusk and through
// the night the colony comes out in force, one sprite for every six or so, scurrying in short
// runs along the walls, freezing, then running again. Spilled grain lies under a swarmed granary.
// rooks: a flock walking the rows of one field, heads bobbing down to the seed; gliding in when they land and
// scattering up and away, wings beating, when they lift. Returns where each bird is, for the hover.
const ROOK = '#15151a', ROOK_HI = '#3a3a48', ROOK_BILL = '#b9b3a6';
function drawRooks(frac, now) {
  const C = w.crow, out = [];
  if (!C) return out;
  const seen = (o) => o && o.t === w.t - 1;
  const down = C.cur || C.pl, up = seen(C.up) ? C.up : null; // on the seed, or walking the furrows behind the sowers
  const n = Math.min(18, Math.ceil(C.b / 2));
  const spot = (i, o) => ({ x: o.x * TILE + 4 + (S.hash(i, o.x, 61) - 0.5) * 13, y: o.y * TILE + 4 + (S.hash(i, o.y, 67) - 0.5) * 10 });
  if (down) {
    const k = seen(down) ? Math.min(1, frac / 0.35) : 1; // gliding in on the first part of the hour
    for (let i = 0; i < n; i++) {
      const p = spot(i, down);
      const hop = Math.floor(now / (1400 + S.hash(i, 3, 71) * 1600) + S.hash(i, 4, 71) * 9);
      const X = Math.round(p.x + (S.hash(i, hop, 73) - 0.5) * 2 + (1 - k) * (i % 2 ? 18 : -14)), Y = Math.round(p.y - (1 - k) * 28);
      const face = S.hash(i, hop, 79) < 0.5 ? -1 : 1;
      if (k < 1) { // wings out, coming down
        const fl = Math.floor(now / 120 + i) % 2;
        px(sc, X - 1, Y - fl, ROOK); px(sc, X, Y, ROOK); px(sc, X + 1, Y, ROOK); px(sc, X + 2, Y - fl, ROOK);
      } else {
        const peck = Math.floor(now / 380 + i * 1.7) % 3 === 0;
        px(sc, X, Y, ROOK, 3, 2); px(sc, X + 1, Y, ROOK_HI);
        const hx = face > 0 ? X + 3 : X - 1;
        px(sc, hx, Y + (peck ? 1 : 0), ROOK); px(sc, hx + face, Y + (peck ? 2 : 1), ROOK_BILL); // head and pale bill, down to the earth when it pecks
        px(sc, face > 0 ? X - 1 : X + 3, Y + 1, ROOK); // tail
      }
      out.push({ x: X / TILE, y: Y / TILE });
    }
  }
  if (up && frac < 0.7) { // scattering: up and away toward the trees, cawing
    const k = frac / 0.7;
    for (let i = 0; i < n; i++) {
      const p = spot(i, up);
      const X = Math.round(p.x + (S.hash(i, 5, 83) - 0.5) * 60 * k), Y = Math.round(p.y - (20 + S.hash(i, 6, 83) * 30) * k);
      const fl = Math.floor(now / 110 + i) % 2;
      px(sc, X - 1, Y - fl, ROOK); px(sc, X, Y, ROOK); px(sc, X + 1, Y, ROOK); px(sc, X + 2, Y - fl, ROOK);
    }
  }
  return out;
}

// the rookery: untidy stick nests in the crowns of the tall trees where the flock lives (one for every two
// birds), rooks sitting by them or flapping up and settling again by day in spring and summer, and at dusk the
// whole flock wheeling over the stand before it goes to roost. Returns the nest tiles, for the hover.
const NEST = '#22190f', NEST_HI = '#5a4630';
function rookTrees() { // the trees the flock nests in, or null
  const C = w.crow;
  if (!C || C.rk == null || C.rk < 0) return null;
  const rx = C.rk % N, ry = (C.rk - rx) / N, trees = [];
  for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const i = (ry + j) * N + rx + k;
    if (w.tiles[i] === S.T.FOREST && w.wood[i] >= 6) trees.push([rx + k, ry + j]);
  }
  return trees.length ? trees : null;
}
const rookSit = (n, season) => Math.min(n, season === 0 ? Math.ceil(n * 0.7) : season === 1 ? 3 : 2); // how many sit by the nests by day (more on eggs)
function drawRookery(hf, now) {
  const C = w.crow, trees = rookTrees();
  if (!trees) return [];
  const rx = C.rk % N, ry = (C.rk - rx) / N;
  const n = Math.min(14, Math.max(2, C.b >> 1)), spots = [];
  for (let i = 0; i < n; i++) {
    const [tx, ty] = trees[Math.floor(S.hash(i, rx, 211) * trees.length)];
    const X = tx * TILE + 1 + Math.floor(S.hash(i, ty, 213) * 4), Y = ty * TILE + 1 + Math.floor(S.hash(i, tx, 217) * 3);
    px(sc, X, Y + 1, NEST, 3, 1); px(sc, X + 1, Y, NEST); px(sc, X + (i % 2 ? 2 : 0), Y, NEST_HI); // a ragged cup of sticks
    spots.push([X, Y]);
  }
  const c = S.clock(w.t), wx = wxNow();
  if (wx === 'storm' || wx === 'fog') return trees;
  const away = C.cur || hf < 5.5 || hf >= 21; // out on the fields, or asleep in the nests
  if (!away && hf < 18) { // a few sitting by the nests (more while they sit on eggs), one now and then flapping up and down
    const sit = rookSit(spots.length, c.season);
    for (let i = 0; i < sit; i++) {
      const [X, Y] = spots[i], hop = Math.floor(now / (1800 + S.hash(i, 9, 219) * 2600) + i) % 7 === 0;
      if (hop) { const fl = Math.floor(now / 110 + i) % 2; px(sc, X - 1, Y - 3 - fl, ROOK); px(sc, X, Y - 3, ROOK, 2, 1); px(sc, X + 2, Y - 3 - fl, ROOK); }
      else { px(sc, X + 1, Y - 1, ROOK, 2, 1); px(sc, X + (i % 2 ? 3 : 0), Y - 2, ROOK); px(sc, X + (i % 2 ? 4 : -1), Y - 2, ROOK_BILL); }
    }
  }
  if (!C.cur && hf >= 18 && hf < 21) { // the evening wheel over the rookery before they settle
    const k = (hf - 18) / 3, m = Math.min(18, Math.ceil(C.b / 2)), cx = rx * TILE + 4, cy = ry * TILE - 6 - (1 - k) * 10;
    for (let i = 0; i < m; i++) {
      const a = now / (900 + S.hash(i, 1, 223) * 500) + S.hash(i, 2, 223) * 6.28, r = (6 + S.hash(i, 3, 223) * 14) * (1 - k * 0.6);
      const X = Math.round(cx + Math.cos(a) * r), Y = Math.round(cy + Math.sin(a) * r * 0.45), fl = Math.floor(now / 120 + i) % 2;
      px(sc, X - 1, Y - fl, ROOK); px(sc, X, Y, ROOK, 2, 1); px(sc, X + 2, Y - fl, ROOK);
    }
  }
  return trees;
}
function rookeryAt(mx, my) {
  const C = w.crow;
  if (!C || C.rk < 0) return false;
  const rx = C.rk % N, ry = (C.rk - rx) / N;
  return Math.abs(mx - (rx + 0.5)) < 1.4 && Math.abs(my - (ry + 0.5)) < 1.4;
}

const RAT = ['.bbh', 't...'];
const RCOL = { b: '#6f6862', h: '#57514c', t: '#a08a84' };
function drawRats(hf, now) {
  const n = w.rats ? w.rats.n : 0;
  if (!n) return;
  let nests = w.buildings.filter((b) => b.kind === 'granary' && b.progress >= 1);
  if (!nests.length) nests = w.buildings.filter((b) => b.progress >= 1);
  if (!nests.length) return;
  const wx = wxNow();
  const night = hf >= 19 || hf < 6;
  const shown = Math.min(18, Math.ceil(n / (night ? 6 : 25)) - (wx === 'storm' || wx === 'snow' ? 1 : 0));
  if (n >= 40) for (const b of nests) if (b.kind === 'granary') { // spilled grain and husks under the floor
    for (let k = 0; k < 5; k++) px(sc, b.x * TILE + 1 + Math.floor(S.hash(b.id, k, 31) * 6), b.y * TILE + 7, k % 2 ? '#c9a94e' : '#8f7a46');
  }
  for (let i = 0; i < shown; i++) {
    const b = nests[i % nests.length];
    // each rat runs a little loop around its nest: a dash, a pause, a dash
    const per = 2600 + Math.floor(S.hash(i, 1, 37) * 2400);
    const ph = ((now + S.hash(i, 2, 37) * per) % per) / per;
    const run = ph < 0.45 ? ph / 0.45 : ph < 0.55 ? 1 : 1 - (ph - 0.55) / 0.45;
    const a0 = S.hash(i, 3, 37) * 6.28, a1 = a0 + (S.hash(i, 4, 37) < 0.5 ? 1.6 : -1.6);
    const r = 5 + S.hash(i, 5, 37) * 5;
    const ang = a0 + (a1 - a0) * run;
    const X = Math.round(b.x * TILE + 4 + Math.cos(ang) * r), Y = Math.round(b.y * TILE + 5 + Math.sin(ang) * r * 0.6);
    const face = (a1 > a0) === (ph < 0.5) ? (Math.sin(ang) > 0 ? -1 : 1) : (Math.sin(ang) > 0 ? 1 : -1);
    for (let row = 0; row < RAT.length; row++) for (let k = 0; k < 4; k++) {
      const ch = RAT[row][k];
      if (ch !== '.') px(sc, face > 0 ? X + k : X + 3 - k, Y + row, RCOL[ch]);
    }
  }
}

// the fog horn is blown for a long breath every few seconds: ms into the blast, or -1 between blasts
const HORN_EVERY = 5200, HORN_LONG = 1800;
const hornBlast = (now) => { const t = now % HORN_EVERY; return t < HORN_LONG ? t : -1; };
// thin rings of sound roll out from the hearth over the fog and fade at the edge of earshot (13 tiles)
function hornRings(at, now) {
  const t = now % HORN_EVERY, reach = 13 * TILE, cx = at.x * TILE + 3.5, cy = at.y * TILE - 3.5;
  sc.lineWidth = 1;
  for (let k = 0; k < 3; k++) {
    const age = t - k * 420;
    if (age < 0) continue;
    const f = age / (HORN_EVERY - 600);
    if (f >= 1) continue;
    sc.strokeStyle = `rgba(255,255,255,${(0.42 * (1 - f) * (1 - f)).toFixed(3)})`;
    sc.beginPath(); sc.arc(cx, cy, 2 + f * reach, 0, Math.PI * 2); sc.stroke();
  }
}
// a rainbow after the rain: seven 2-pixel bands, red outside, drawn once into a small canvas and laid over the
// island, one foot where the children run to and the arc standing away from the village. It fades in and out
// over its hours and thins out towards the feet, as if it rose out of the wet grass.
const BOW_COL = [[232, 67, 74], [240, 138, 58], [242, 214, 74], [95, 207, 90], [74, 160, 232], [90, 90, 216], [154, 90, 208]];
let bowImg = null;
function bowSprite() {
  if (bowImg) return bowImg;
  const R = S.BOW_R * TILE, W = R * 2 + 2, H = R + 1;
  bowImg = document.createElement('canvas'); bowImg.width = W; bowImg.height = H;
  const g = bowImg.getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - (R + 1), dy = R - (y + 0.5), band = Math.floor((R - Math.hypot(dx, dy)) / 2);
    if (dy < 0 || band < 0 || band >= BOW_COL.length) continue;
    const i = (y * W + x) * 4, [r, gg, b] = BOW_COL[band];
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b;
    img.data[i + 3] = Math.round(255 * Math.min(1, dy / (R * 0.55)));
  }
  g.putImageData(img, 0, 0);
  return bowImg;
}
function bowNow(c, hf, dark) { // how strong it stands (0..1), its foot in tiles, and which way the arc goes
  const b = w.wx && w.wx.bow;
  if (!b || !S.bowOn(w, c, hf)) return null;
  const k = Math.min(1, (hf - b.a) / 0.75, (b.b - hf) / 0.75) * (1 - dark);
  if (k <= 0) return null;
  return { k, d: b.d, x: (b.x != null ? b.x : w.fire.x + b.d * 10) + 0.5, y: (b.y != null ? b.y : w.fire.y) + 0.75 };
}
function drawBow(c, hf, dark) {
  const b = bowNow(c, hf, dark);
  if (!b) return;
  const R = S.BOW_R * TILE, cx = b.x * TILE + b.d * R, fy = b.y * TILE;
  sc.globalAlpha = 0.34 * b.k;
  sc.drawImage(bowSprite(), Math.round(cx - R - 1), Math.round(fy - R));
  sc.globalAlpha = 1;
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- panels ----------
// ---------- the stats panel ----------
// Always shown: the five basics, plus any row with something happening right now (a .bad or .fest part: a storm
// called, a raid, someone out in the dugout). Everything else is folded into groups behind "more".
// New rows: add the row's icon key to a group here; a key not listed lands in "Other".
const RES_CORE = ['pop', 'food', 'wood', 'house', 'field'];
const RES_GROUPS = [
  ['Stores & crafts', ['gran', 'spring', 'pot', 'ale', 'loom', 'swap', 'mkt', 'cheese', 'bee', 'copse', 'path', 'herb']],
  ['Fields', ['muck', 'frost', 'wet', 'tide', 'rust', 'rogue', 'spur', 'smudge', 'rook', 'rat']],
  ['Beasts', ['wild', 'lone', 'bear', 'hunt', 'goat', 'hen', 'dog']],
  ['Sea & sky', ['canoe', 'squall', 'seal', 'whale', 'wreck', 'wade', 'isle', 'jetty', 'raid', 'watch', 'moon', 'lore', 'fogl', 'bow', 'horn', 'blaze']],
  ['Folk', ['trade', 'by', 'race', 'climb', 'tale', 'stones', 'grave']],
];
const RES_KEY = 'island.stats';
let resOpen = (() => { try { return localStorage.getItem(RES_KEY) === 'open'; } catch { return false; } })();
function resPanel(rows) {
  const row = ([k, l, v]) => `<div class="row"><i class="ic ${k}"></i><span>${l}</span><b>${v}</b></div>`;
  const live = ([k, , v]) => !RES_CORE.includes(k) && /class="(bad|fest)"/.test(String(v));
  const core = rows.filter(([k]) => RES_CORE.includes(k)), now = rows.filter(live);
  const rest = rows.filter((r) => !RES_CORE.includes(r[0]) && !live(r));
  let html = core.map(row).join('');
  if (now.length) html += `<div class="rg now">happening now</div>` + now.map(row).join('');
  if (!rest.length) return html;
  html += `<div class="rmore" data-more>${resOpen ? '▾ less' : `▸ ${rest.length} more`}</div>`;
  if (!resOpen) return html;
  const known = new Set(RES_GROUPS.flatMap(([, ks]) => ks));
  for (const [name, ks] of [...RES_GROUPS, ['Other', null]]) {
    const g = rest.filter(([k]) => (ks ? ks.includes(k) : !known.has(k)));
    if (g.length) html += `<div class="rg">${name}</div>` + g.map(row).join('');
  }
  return html;
}
function toggleRes() {
  resOpen = !resOpen;
  try { localStorage.setItem(RES_KEY, resOpen ? 'open' : 'closed'); } catch {}
  updatePanels();
}
function updatePanels() {
  const s = S.summary(w), c = S.clock(w.t);
  const named = w.people.filter((p) => p.dd && p.dd.by).sort((a, b) => a.born - b.born);
  $('title').textContent = w.name;
  const lie = s.snowLie >= 9 ? 'snow lying deep' : s.snowLie >= S.LIE_FULL ? 'snow on the ground' : s.snowLie ? (s.weather === 'snow' ? 'the snow settling' : 'patchy snow') : '';
  const sky = s.weather + (s.weather !== 'clear' && s.weatherDays > 1 ? ` (day ${s.weatherDays})` : '') + (s.wind ? `, ${s.weather === 'storm' ? 'a gale' : s.weather === 'sea fog' ? 'a breath of air' : 'wind'} from the ${s.wind}` : '') + (lie ? `, ${lie}` : '') + (s.iceNow ? `, the shore iced${s.iceDays > 1 ? ` (day ${s.iceDays})` : ''}` : '');
  const lc = S.clock(Math.max(0, w.t - 1)); // the hour now under way (the island is worked out one hour ahead)
  $('when').innerHTML = `Year ${lc.year} · ${S.SEASONS[lc.season]}, day ${lc.dos} · ${String(lc.hour).padStart(2, '0')}:00 · <span class="wx ${wxNow()}">${sky}</span>` + (s.spell ? ` · <span class="${s.spell.k === 'kind' ? 'fest' : s.spell.known ? 'bad' : 'm'}">${s.spell.known ? `${s.spell.name}, ${SPELL_ORD[s.spell.yr] || `year ${s.spell.yr}`}` : `${s.spell.short} setting in?`}</span>` : '') + (s.hour >= 18 || s.hour < 6 ? ` · <span class="m">${S.moonName(Math.max(0, s.hour < 6 ? c.day - 1 : c.day))}</span>` : '') + (s.rainbow ? ` · <span class="fest">a rainbow${s.rainbowChasers ? `, ${s.rainbowChasers === 1 ? 'a child runs' : `${s.rainbowChasers} children run`} to find its end` : ''}</span>` : '') + (s.stormCalled ? ` · <span class="bad">${esc(s.skyReader)} reads the sky: a storm by morning${s.roofsBare ? `, but ${s.roofsBare === 1 ? 'one house does' : `${s.roofsBare} houses do`} not believe it` : ''}</span>` : '') + (s.festival ? ' · <span class="fest">midsummer fire</span>' : '') + (s.racing ? ` · <span class="fest">${s.racing} running the race</span>` : s.raceWin ? ` · <span class="fest">${esc(s.raceWin)} wears the oak wreath</span>` : '') + (s.blaze ? ' · <span class="bad">wildfire</span>' : '') + (s.raiders && s.raiders !== 'gone' ? ` · <span class="bad">${s.raiders === 'in' ? 'a dugout creeps in from the dark' : s.raiders === 'ashore' ? 'raiders at the granary' : s.raiders === 'flee' ? 'raiders driven off' : 'the raiders row away'}</span>` : '') + (S.taleNow(w, c) ? ` · <span class="fest">the longest night${s.teller ? `: ${esc(s.teller)} tells a tale` : ''}</span>` : '');
  $('res').innerHTML = resPanel([
    ['pop', 'People', `${s.pop} <span class="m">(${s.children} young${s.incomers ? `, ${s.incomers} came over` : ''}${s.eldest && !s.choosing ? `; eldest ${esc(s.eldest)}${s.eldestChosen ? `, chosen in year ${s.eldestChosen}` : ''}` : ''}${s.seat && s.seat.nm ? `; ${esc(s.seat.nm)}, ${s.oldest.age}, has the seat by the hearth` : s.oldest && s.oldest.age >= 60 && s.oldest.nm !== s.eldest ? `; oldest ${esc(s.oldest.nm)}, ${s.oldest.age}` : ''}${s.wishes ? `; ${s.wishes} with a wish` : ''}${s.swornAll ? `; ${s.swornAll} ${s.swornAll === 1 ? 'house' : 'houses'} raised alone for a match` : ''}${s.friends ? `; ${s.friends} ${s.friends === 1 ? 'pair' : 'pairs'} of friends` : ''})</span>` + (s.sworn.length ? ` <span class="fest">${s.sworn.map((o) => `${esc(o.nm)}'s house ${o.ready ? 'stands ready for a match' : `${o.up}% up`}`).join(', ')}</span>` : '') + (s.choosing ? ` <span class="fest">choosing the eldest: ${esc(s.choosing.join(', '))} stand</span>` : '') + (s.badBlood && s.badBlood.length && !s.quarrel ? ` <span class="m">bad blood: ${esc(s.badBlood.join('; '))}</span>` : '') + (s.incBoat === 'in' ? ' <span class="fest">a household from the far isle coming over</span>' : '') + (s.sick ? ` <span class="bad">${s.sick} sick</span>` : '') + (s.lodged ? ` <span class="m">(${s.lodged} little ${s.lodged === 1 ? 'one' : 'ones'} carried out of fever houses)</span>` : '') + (s.burning ? ` <span class="bad">${s.burning} with the cold fire</span>` : '') + (s.ague ? ` <span class="bad">${s.ague} with the ague${s.agueFit ? `, ${s.agueFit} shaking today` : ''}</span>` : '') + (s.agueSmoke ? ` <span class="fest">${s.agueSmoke} ${s.agueSmoke === 1 ? 'doorway' : 'doorways'} smoking out the midges</span>` : '') + (s.coughing ? ` <span class="bad">${s.coughing} whooping${s.nursing ? `, ${s.nursing} sitting up with them` : ''}${s.coughEased ? `, ${s.coughEased} dosed with thyme` : ''}</span>` : '') + (s.lost ? ` <span class="bad">${esc(s.lost)} lost in the fog</span>` : '') + (s.strays && s.strays.now && s.strays.who ? ` <span class="bad">${esc(s.strays.who)} ${s.strays.run ? 'missing' : 'toddling off'} from ${esc(s.strays.by || 'a')}${s.strays.by ? "'s" : ''} door</span>` : '') + (s.quarrel ? ` <span class="bad">feud: ${esc(s.quarrel)}${s.quarrelHot && s.quarrelHot.length ? ` (${esc(s.quarrelHot.join(' and '))} quick to anger)` : ''}${s.bruised ? `, ${s.bruised} laid up after a fight` : ''}${s.lovers ? `; ${esc(s.lovers)} caught meeting across it` : ''}</span>` : '') + (s.loversOut ? ' <span class="fest">two out after dark</span>' : '')],
    ['food', 'Grain', (s.food > s.safe ? `${s.food.toLocaleString()} <span class="m">(${(s.food - s.safe).toLocaleString()} rotting)</span>` : s.food.toLocaleString()) + (() => { // how long the stores last, and whether that is enough to raise another child on
      if (!s.pop) return '';
      const days = Math.floor(s.food / s.pop), left = S.harvestIn(c.doy), waits = w.people.map((p) => S.birthWait(w, p)), waiting = waits.filter(Boolean).length, onBin = waits.filter((v) => v === 2).length;
      const lean = left > 0 && left <= S.HARVEST_DOY && days < left + 30; // the hungry gap before the grain comes in
      const rot = s.damp && (s.rotYear || s.rotLast) ? ` · ${s.jarsSealed ? `${s.jarsSealed.toLocaleString()} dry in jars · ` : ''}${s.parch && s.parch.g >= 100 ? `${s.parch.g.toLocaleString()} parched at the kiln · ` : ''}${s.rotYear.toLocaleString()} spoilt this year${s.rotLast ? ` (${s.rotLast.toLocaleString()} last)` : ''}` : '';
      const hg = s.houseGrain, own = hg ? ` · ${hg.common.toLocaleString()} in the common granary, the rest in ${hg.houses} houses' bins` +
        (hg.debts ? ` · ${hg.debts} ${hg.debts === 1 ? 'debt' : 'debts'} between houses, ${hg.owed.toLocaleString()} owed` : '') +
        (hg.lent || hg.given ? ` · this year ${[hg.lent ? `${hg.lent} lent` : '', hg.given ? `${hg.given} given` : '', hg.paid ? `${hg.paid} paid back` : '', hg.stolen ? `${hg.stolen} stolen` : ''].filter(Boolean).join(', ')}` : '') +
        (hg.tables ? ` · ${hg.tables} open ${hg.tables === 1 ? 'table' : 'tables'} this year, ${hg.tableGrain.toLocaleString()} grain from the deep bins to the neighbours` : '') +
        (hg.sheaves || hg.reapedOff ? ` · ${(hg.sheaves || 0).toLocaleString()} grain in reapers' sheaves to ${hg.sheafHouses} short ${hg.sheafHouses === 1 ? 'house' : 'houses'}${hg.reapedOff ? `, ${hg.reapedOff.toLocaleString()} of debts reaped off` : ''}` : '') +
        (hg.gleaned ? ` · ${hg.gleaned.toLocaleString()} gleaned from the stubble by ${hg.gleaners} of the young and old` : '') +
        (hg.fieldSwaps ? ` · ${hg.fieldSwaps} ${hg.fieldSwaps === 1 ? 'pair' : 'pairs'} of fields swapped between houses this autumn` : '') +
        (hg.shared && c.season === 0 ? ` · ${hg.shared} ${hg.shared === 1 ? 'field' : 'fields'} changed hands at the New Year${hg.sharedBeside ? `, ${hg.sharedBeside} beside the new owner's own` : ''}` : '') +
        (hg.ownCut || hg.helpCut ? ` · ${hg.ownCut} fields reaped by their own house, ${hg.helpCut} by neighbours, ${hg.cleanHouses} ${hg.cleanHouses === 1 ? 'house has' : 'houses have'} all their grain in` : '') +
        (hg.firstIn ? ` · the first sheaf hangs at ${esc(hg.firstIn)}${hg.firstRun > 1 ? `, ${hg.firstRun} harvests running` : ''}` : '') +
        (hg.balkGrain ? ` · ${hg.balkGrain.toLocaleString()} more off the balks ploughed in` : '') : '';
      const gleaning = w.people.filter((p) => p.task && p.task.k === 'glean' && !p.asleep).length;
      const sheafing = hg && hg.sheaves != null ? w.people.filter((p) => S.sheafFor(w, p)).length : 0;
      return ` <span class="m">· ${days} days a head${left === 0 ? ' · harvest coming in' : left <= S.HARVEST_DOY ? ` · harvest in ~${left} days` : ''}${own}${rot}</span>` +
        (sheafing ? ` <span class="fest">${sheafing === 1 ? 'a hand from a short house is' : `${sheafing} hands from short houses are`} reaping fuller fields for the tenth sheaf</span>` : '') +
        ((B) => (B ? ` <span class="fest">${esc(B.nm)} feeds the neighbours tonight</span>` : ''))(S.tableNow(w)) +
        (gleaning ? ` <span class="fest">${gleaning} gleaning the cut fields</span>` : '') +
        (hg && hg.bare ? ` <span class="bad">${hg.bare === 1 ? 'a house has' : `${hg.bare} houses have`} scraped the bin bare: ${hg.kids ? `${hg.kids} little ${hg.kids === 1 ? 'one eats' : 'ones eat'} at the common granary, ` : ''}the grown on the eldest's scoop</span>` : '') +
        (s.dampNow ? ' <span class="bad">damp: the loose grain sweats</span>' : '') +
        (s.ration < 1 ? ` <span class="bad">rationed: bowls ${S.bowlWord(s.ration)}, day ${s.rationDays}</span>` : '') +
        (lean && s.ration >= 1 ?` <span class="bad">${days < left ? 'the stores will not reach the harvest' : 'the stores run thin before the harvest'}</span>` : '') +
        (waiting ? ` <span class="bad">${waiting === 1 ? 'a couple waits' : `${waiting} couples wait`} for ${onBin === waiting ? 'fuller bins at home' : onBin ? `fuller stores (${onBin} on their own thin bin)` : 'fuller stores'} before a child</span>` : '');
    })()],
    ['wood', 'Timber', !s.yard ? s.timber.toLocaleString() : (() => { // seasoned for building, green on the stacks, and the firewood for the hearths
      const Yd = s.yard, low = Yd.firewood < Yd.fuelWant / 2 && (s.season === 'Autumn' || s.season === 'Winter');
      const fw = low ? `<span class="bad">${Yd.firewood.toLocaleString()} firewood</span>` : `${Yd.firewood.toLocaleString()} firewood`;
      return `${s.timber.toLocaleString()} <span class="m">seasoned · ${Yd.green.toLocaleString()} green · ${fw}${Yd.timberBurnt && s.season === 'Winter' && low ? ' · timber on the hearths' : ''}${Yd.fire ? ` · <span class="bad">the woodyard is burning · ${Yd.fire.beating} fighting it</span>` : Yd.shed != null && Yd.shed < 100 ? ` · <span class="fest">woodshed going up, ${Yd.shed}%</span>` : ''}</span>`;
    })()],
    ['house', 'Houses', `${s.houses}${s.roofsDown ? ` <span class="m">(${s.roofsDown} roofless)</span>` : ''}${s.roofFire && s.roofFire.now ? ` <span class="bad">${s.roofFire.now === 1 ? 'a roof is' : `${s.roofFire.now} roofs are`} burning · ${s.roofFire.fighting} carrying water${s.roofFire.soaking ? `, ${s.roofFire.soaking} soaking the roofs downwind` : ''}</span>` : ''}${s.roofFire && s.roofFire.fires ? ` <span class="m">· ${s.roofFire.burnt} ${s.roofFire.burnt === 1 ? 'roof' : 'roofs'} lost to hearth fires, ${s.roofFire.saved} saved${s.roofFire.soakedSaved ? `, ${s.roofFire.soakedSaved} soaked downwind and spared` : ''}</span>` : ''}${s.street ? (({ houses, n, len, hall, hp, work, building, inHall, wake, nw, bed }) =>
      ` <span class="m">· ${houses} along the street${n < len ? ` (${n}/${len} laid)` : ''} · ${hall ? `hall${nw ? `, ${nw} ${nw === 1 ? 'wake' : 'wakes'}` : ''}` : hp ? `hall ${work}%` : 'hall plot staked'}</span>${building ? ` <span class="fest">${building} at work on the ${n < len ? 'street' : 'hall'}</span>` : ''}${inHall ? ` <span class="fest">${inHall} in the hall</span>` : ''}${bed && !inHall ? ` <span class="fest">${bed} frail asleep in the hall</span>` : ''}${wake ? ` <span class="bad">wake for ${esc(wake.nm.join(' and '))}: ${wake.n} in the hall</span>` : ''}`)(s.street) : ''}`],
    ['field', 'Fields', s.fencing ? `${s.fields} <span class="m">(${s.fenced} fenced${s.hedging ? ` · ${s.hedges} hedged, ${s.hedgesGrown} grown${s.hedgesGappy ? `, ${s.hedgesGappy} gappy` : ''}${s.hedgesLaid ? `, ${s.hedgesLaid} laid` : ''}` : ''})</span>${s.layingNow ? ` <span class="fest">${s.layingNow} laying old hedges</span>` : ''}${s.hedgeGapYear ? ` <span class="bad">${s.hedgeGapYear} ${s.hedgeGapYear === 1 ? 'field' : 'fields'} rooted through old hedges this year</span>` : ''}${laidRow(s)}` : s.fields + laidRow(s)],
    ...(s.muck ? [['muck', 'Muck', `${s.mucking ? `<span class="fest">${s.mucking} forking muck</span> · ` : ''}${s.wracking ? `<span class="fest">${s.wracking} carrying storm weed</span> · ` : ''}${s.leaGrazing ? '<span class="fest">goats on the clover</span> · ' : ''}${s.mucked} <span class="m">${s.mucked === 1 ? 'field' : 'fields'} mucked${s.weeded ? ` (${s.weeded} with weed)` : ''} · heap for ${s.muckHeap} more${s.wrackOn ? `, weed on the strand for ${s.wrackOn}` : ''} · soil ${s.soil}%${s.soilTired ? `, ${s.soilTired} tired` : ''}${s.lea ? ` · ${s.leaNow ? `${s.leaNow} resting under clover, ` : ''}${s.leaEver} rested in all (+${s.leaBack} soil${s.leaDung ? `, ${s.leaDung} of it goat dung` : ''})${s.leaGrazed ? `, ${s.leaGrazedYear ? `${s.leaGrazedYear.toLocaleString()} goat-days on the clover this year` : 'grazed by the goats'}${s.leaMilk ? ` for ${s.leaMilk.toLocaleString()} more milk in all` : ''}` : ''}` : ''} · ${s.muckGrainYear.toLocaleString()} more grain this year, ${s.muckGrain.toLocaleString()} in all</span>`]] : []),
    ...(s.wetDrowned || s.wetYellowed ? [['wet', 'Standing water', `${s.wetNow ? `<span class="bad">${s.wetNow} low ${s.wetNow === 1 ? 'field' : 'fields'} under water</span> · ` : ''}${s.ditchingNow ? `<span class="fest">${s.ditchingNow} cutting ditches</span> · ` : ''}<span class="m">${s.wetDrowned.toLocaleString()} fields of young grain drowned · ${s.wetYellowed.toLocaleString()} yellowed${s.ditching ? ` · ${s.ditches} ditched${s.ditchesSilted ? `, ${s.ditchesSilted} silting` : ''}${s.ditchesDue ? `, ${s.ditchesDue} to dig` : ''}` : ''}${s.wetNow ? '' : ` · ground ${s.wetSoak >= 10 ? 'sodden' : s.wetSoak >= 4 ? 'damp' : 'dry'}`}</span>`]] : []),
    ...(s.frosts ? [['frost', 'Frost', `${s.frostBlack ? `<span class="bad">${s.frostBlack} ${s.frostBlack === 1 ? 'field' : 'fields'} frost-black</span> · ` : ''}<span class="m">${s.frosts} late ${s.frosts === 1 ? 'frost' : 'frosts'} · ${s.frostKilled.toLocaleString()} fields killed · last ${when(w.frost.last)}</span>`]] : []),
    ...(s.surges ? [['tide', 'Storm tides', `${s.surgeNow ? '<span class="bad">the sea is over the low ground</span> · ' : ''}${s.saltNow ? `<span class="bad">${s.saltNow} ${s.saltNow === 1 ? 'field' : 'fields'} salted</span> · ` : ''}<span class="m">${s.surges} ${s.surges === 1 ? 'tide' : 'tides'} over the low ground · ${s.saltEver.toLocaleString()} fields drowned${s.surgeBoats ? ` · ${s.surgeBoats} ${s.surgeBoats === 1 ? 'dugout' : 'dugouts'} lost` : ''}${s.surgeLee ? ` · ${s.surgeLee} rode it out in the lee` : ''} · ${s.surgeWood.toLocaleString()} driftwood · last ${when(w.surge.last)}${s.surgeWind ? ` on a ${s.surgeWind} gale` : ''}</span>`]] : []),
    ...(s.rusts ? [['rust', 'Rust', `${s.rusted ? `<span class="bad">${s.rusted} ${s.rusted === 1 ? 'field' : 'fields'} rusted</span> · ` : ''}<span class="m">${s.rusts} ${s.rusts === 1 ? 'outbreak' : 'outbreaks'} · ${s.rustEver.toLocaleString()} fields spotted · ~${s.rustGrain.toLocaleString()} grain lost · last ${when(w.rust.last)}</span>`]] : []),
    ...(s.rogue ? [['rogue', 'Rogueing', `${s.rogueing ? `<span class="fest">${s.rogueing} pulling rusted grain</span> · ` : ''}<span class="m">${s.rogueEver.toLocaleString()} ${s.rogueEver === 1 ? 'field' : 'fields'} pulled clean · ${s.rogueStopped} ${s.rogueStopped === 1 ? 'outbreak' : 'outbreaks'} stopped before the harvest${w.rogue.nm ? ` · taught by ${esc(w.rogue.nm)}` : ''}</span>`]] : []),
    ...(s.spurKnown ? [['spur', 'Spurs', `${s.spurPicking ? `<span class="fest">${s.spurPicking} picking spurs by the granary</span> · ` : ''}${s.spurHeap ? `${s.spurHeap.toLocaleString()} <span class="m">grain on the heap · </span>` : ''}<span class="m">${s.spurPicked.toLocaleString()} picked over${s.spurPickedYear ? ` (${s.spurPickedYear.toLocaleString()} this year)` : ''} · ${s.spurBurnt.toLocaleString()} burnt with the spurs · ${s.spurMissed.toLocaleString()} missed${s.spurBy ? ` · blamed by ${esc(s.spurBy)}` : ''}</span>`]] : []),
    ...(s.smudge ? [['smudge', 'Smudge', `${s.smudgeFires ? `<span class="fest">${s.smudgeFires} ${s.smudgeFires === 1 ? 'fire' : 'fires'} smouldering in the fields</span> · ` : ''}<span class="m">${s.smudgeNights} ${s.smudgeNights === 1 ? 'night' : 'nights'} lit · ${s.smudgeSaved.toLocaleString()} ${s.smudgeSaved === 1 ? 'field' : 'fields'} saved${s.smudgeYear ? ` (${s.smudgeYear} this year)` : ''}${s.frostLore ? ` · ${s.frostSpared} ${s.frostSpared === 1 ? 'night' : 'nights'} spared on the reader's word${s.frostWrong ? `, ${s.frostWrong} misread` : ''}` : ''}</span>${s.coldBreaks ? ' · <span class="fest">the cold breaks tonight: no fires</span>' : ''}`]] : []),
    ...(s.crows ? [['rook', 'Rooks', `${s.crowDown ? `<span class="bad">${s.crowFlock} down on the grain</span>${s.scarers ? ` · <span class="fest">${s.scarers} ${s.scarers === 1 ? 'child' : 'children'} with clappers</span>` : ''} · ` : s.crowPlough ? `<span class="fest">${s.crowFlock} behind the sowers, after the grubs</span> · ` : `${s.crowFlock} `}<span class="m">${s.crowDown || s.crowPlough ? '' : 'in the flock · '}${s.crowYear.toLocaleString()} grain eaten this year · ${s.grubbedYear ? `${s.grubbedYear} ${s.grubbedYear === 1 ? 'field' : 'fields'} walked for grubs · ` : ''}${s.crowStripped} ${s.crowStripped === 1 ? 'field' : 'fields'} picked bare${s.scaring ? ` · driven off ${s.scaredYear}x this year` : ''}${s.scarecrows ? ` · ${s.scarecrows} ${s.scarecrows === 1 ? 'scarecrow' : 'scarecrows'} turned them ${s.scareYear}x${s.scareFound ? ` · ${s.scareFound} found out` : ''}` : ''}${s.rookery && s.rookery.robbing ? ` · ${s.rookery.season || s.rookery.robbedYear ? `${s.rookery.robbedYear} nests robbed this spring` : `${s.rookery.nests} nests in the rookery`}` : ''}</span>${s.scareMaking ? ` · <span class="fest">a scarecrow going up</span>` : ''}${s.rookery && s.rookery.up ? ` · <span class="fest">${s.rookery.up} up the rookery after eggs</span>` : ''}`]] : []),
    ...(w.spring && (s.springFailed || s.well) ? [['spring', s.wellRings ? 'Well' : 'Spring', (({ now, story }) => `${now ? now + ' · ' : ''}<span class="m">${story}</span>`)(waterNow(s))]] : []),
    ['gran', 'Granaries',`${s.granaries} <span class="m">(${s.safe.toLocaleString()} kept dry${s.heapGranaries ? `, ${s.heapGranaries} raised for the open heap` : ''})</span>`],
    ['wild', 'Wilds', `${s.wolves} wolves · ${s.boars} boars${s.boarsYoung ? ` <span class="${s.mastHunting ? 'fest' : 'bad'}">(${s.boarsYoung} young from the mast${s.mastHunting ? ', the spears at the wallow' : ''})</span>` : ''} · ${s.deer} deer` +(s.hurt ? ` <span class="bad">(${s.hurt} bitten)</span>` : s.afraid ? ' <span class="m">(in by dusk)</span>' : '')],
    ...(s.lone ? [['lone', 'Lone wolf', `<span class="bad">${esc(s.lone)}</span> <span class="m">· out by day${s.loneGoats ? ` · ${s.loneGoats} ${s.loneGoats === 1 ? 'goat' : 'goats'} taken` : ''}${s.loneBit ? ` · ${s.loneBit} bitten` : ''} · hunted ${s.loneHunts}x</span>`]]
      : s.loneLast ? [['lone', 'Lone wolf', `<span class="m">${esc(s.loneLast.nm)} ${s.loneLast.how === 'killed' ? `killed by ${esc(s.loneLast.by)}` : 'moved on'}</span>`]] : []),
    ...(s.bearVisits ? [['bear', 'Bear', `${s.bear ? `<span class="bad">${esc(s.bear)} ${s.bearRaid === 'hive' ? 'is at the bee logs' : s.bearRaid === 'rack' ? 'is at the cheese rack' : 'lies up in the woods'}</span> · ` : ''}<span class="m">${s.bearVisits} ${s.bearVisits === 1 ? 'summer' : 'summers'} · ${s.bearNights} ${s.bearNights === 1 ? 'night' : 'nights'} in the village${s.bearYear ? ` (${s.bearYear} this year)` : ''} · ${s.bearComb.toLocaleString()} comb · ${s.bearCheese.toLocaleString()} cheese${s.bearSplit ? ` · ${s.bearSplit} ${s.bearSplit === 1 ? 'log' : 'logs'} split` : ''} · driven off ${s.bearDriven}x${s.bearSwipes ? ` · ${s.bearSwipes} hurt` : ''}${!s.bear && w.bear.last ? ` · ${esc(w.bear.last.nm)} ${w.bear.last.how === 'pit' ? `taken in the pit in year ${w.bear.last.y}` : `went back over the bar in year ${w.bear.last.y}`}` : ''}</span>` +
      (s.bearPit === 'digging' ? ` · <span class="fest">digging a bear pit (${s.pitDug}%)</span>` : s.bearPit === 'bear in it' ? ` · <span class="fest">${esc(s.bear || 'a bear')} is in the pit</span>`
        : s.bearPit ? ` <span class="m">· pit ${s.bearPit === 'covered' ? 'staked and covered' : s.bearPit === 'planned' ? 'to be dug' : 'ready'}${s.bearsTaken ? ` · ${s.bearsTaken} taken` : ''}${s.bearSkin ? ` · skin of ${esc(s.bearSkin.nm)} by ${esc(s.bearSkin.by)}'s door` : ''}</span>` : '')]] : []),
    ...(s.lore ? [['lore', 'Sky lore', `${s.stormCalled ? `<span class="bad">${esc(s.skyReader)} calls a storm by morning</span>${s.roping ? ` · <span class="fest">${s.roping} at work by firelight</span>` : ''} · ` : s.roofsTied ? `<span class="fest">${s.roofsTied} ${s.roofsTied === 1 ? 'roof' : 'roofs'} roped with stones</span> · ` : ''}${s.roofsBare ? `<span class="bad">${s.roofsBare} left bare</span> · ` : ''}<span class="m">read by ${esc(s.skyReader || '-')}, ${S.skillWord(s.skySkill)} (${s.skySkill})${s.skyAp ? ` · ${esc(s.skyAp)} learning (${s.skyApSkill})` : ' · nobody learning'}${s.skyReaders > 1 ? ` · reader no. ${s.skyReaders}` : ''} · ${s.loreRight} of ${s.loreRight + s.loreMissed} storms called · ${s.loreFalse} false ${s.loreFalse === 1 ? 'alarm' : 'alarms'}${s.doubt >= 4 ? ' · many doubt the calls' : s.doubt >= 2 ? ' · some doubt the calls' : ''}${s.doubtTorn ? ` · ${s.doubtTorn} ${s.doubtTorn === 1 ? 'roof' : 'roofs'} lost by not listening` : ''} · ${s.loreHeld} ${s.loreHeld === 1 ? 'roof' : 'roofs'} held${s.loreHeldYear ? ` (${s.loreHeldYear} this year)` : ''}${s.loreReaped ? ` · ${s.loreReaped} ${s.loreReaped === 1 ? 'field' : 'fields'} cut by firelight` : ''}</span>`]] : []),
    ...(s.fogLore ? [['fogl', 'Fog signs', `${s.fogCalled ? `<span class="fest">${esc(s.skyReader)} calls fog by morning</span> · ` : s.fogKept ? '<span class="fest">goats and little ones kept in from the fog</span> · ' : ''}<span class="m">${s.fogRight} of ${s.fogRight + s.fogMissed} fogs called · ${s.fogFalse} false · ${s.fogPenned} ${s.fogPenned === 1 ? 'day' : 'days'} the herd kept in${s.fogStayed ? ` · ${s.fogStayed} kept from straying` : ''}</span>`]] : []),
    ...(s.rainbows ? [['bow', 'Rainbows', `${s.rainbows} <span class="m">seen${s.rainbowYear ? ` · ${s.rainbowYear} this year` : ''} · the children reached the end of ${s.rainbowReached}</span>${s.rainbow ? ' · <span class="fest">one stands now</span>' : ''}`]] : []),
    ...(s.copse ? [['copse', 'Coppice', `${s.copseStools} <span class="m">stools · ${s.copseReady} ready to cut · ${s.copseYear.toLocaleString()} timber this year</span>`]] : []),
    ...(w.techs.includes('paths') ? [['path', 'Paths', `${s.paths} <span class="m">tiles trodden bare</span>`]] : []),
    ...(w.techs.includes('herbs') ? [['herb', 'Herbs', `${s.herbs} <span class="m">bundles · ${s.healer ? esc(s.healer) + ' heals' : 'no healer'}${s.midwife ? ` · midwife at ${s.mwBirths} ${s.mwBirths === 1 ? 'birth' : 'births'}, ${s.mwLost} newborn${s.mwLost === 1 ? '' : 's'} lost${s.mwHands ? `, ${s.mwHands.word}${s.mwHands.ap ? ` · ${esc(s.mwHands.ap)} holds the lamp (${s.mwHands.an})` : ''}` : ''}` : ''}</span>${s.midwife && s.newborns.length ? ` · <span class="fest">watching over ${s.newborns.map(esc).join(', ')}</span>` : ''}${s.cbHard ? ` <span class="m">· ${s.cbHard} hard ${s.cbHard === 1 ? 'birth' : 'births'}${s.cbLost ? `, ${s.cbLost} ${s.cbLost === 1 ? 'mother' : 'mothers'} lost` : ''}</span>` : ''}${s.cbAbed.length ? ` · <span class="bad">${s.cbAbed.map(esc).join(', ')} in childbed</span>` : ''}${s.nursed.length ? ` · <span class="${s.nursed.some((n) => !n.by || n.by === 'goat' || n.by === 'pap') ? 'bad' : 'fest'}">${s.nursed.map((n) => `${esc(n.nm)} ${n.by === 'goat' ? "on goat's milk" : n.by === 'pap' ? 'on pap' : n.by ? 'at ' + esc(n.by) + "'s breast" : 'motherless'}`).join(', ')}</span>` : ''}`]] : []),
    ...(s.ratsCame ? [['rat', 'Rats', s.rats ? `${s.rats} <span class="m">· ${s.ratsAte.toLocaleString()} grain eaten this year</span>` : '<span class="m">none in the stores</span>']] : []),
    ...(w.pot ? [['pot', 'Jars', `${s.jars} <span class="m">· ${s.jarsSealed.toLocaleString()} grain sealed · ${s.potter ? esc(s.potter) + ' pots' + craftBit(s, 'pot') : 'no potter'}${s.jarsWet ? ` · ${s.jarsWet} drying` : ''}</span>`]] : []),
    ...(s.bees ? [['bee', 'Bees', `${s.hives} <span class="m">${s.hives === 1 ? 'hive' : 'hives'}${s.hiveLogs > s.hives ? ` (${s.hiveLogs - s.hives} empty ${s.hiveLogs - s.hives === 1 ? 'log' : 'logs'})` : ''} · ${s.honey} honey kept${s.honeyYear ? ` · ${s.honeyYear} taken this year` : ''}${s.meads ? ` · mead at ${s.meads} ${s.meads === 1 ? 'midsummer' : 'midsummers'}` : ''}</span>${s.honeyTaking ? ' · <span class="fest">taking the honey</span>' : ''}`]] : []),
    ...(s.goatsCame ? [['goat', 'Goats', `${s.goats} <span class="m">· ${s.goatClover ? `<span class="fest">the clover carries ${s.goatClover} more</span> · ` : ''}${s.herdDog ? `<span class="fest">${esc(s.herdDog)} the dog minds them alone</span>` : s.herder ? esc(s.herder) + ' minds them' : 'nobody minds them'}${s.dogHerdYear ? ` · the dog kept them ${Math.max(1, Math.round(s.dogHerdYear / 9))} ${Math.round(s.dogHerdYear / 9) > 1 ? 'days' : 'day'} this year` : ''}${s.goatsSpared ? ` · ${s.goatsSpared} kept for the clover` : ''}${s.lame ? ` · <span class="bad">${s.lame} lame with foot rot${s.folded ? `, ${s.folded} in the fold` : ''}</span>` : ''}${s.paring ? ` · ${s.pared} ${s.pared === 1 ? 'hoof' : 'hooves'} pared` : ''}${s.goatMilk ? ` · ${s.goatMilk} milk this year` : ''}${s.rotDied ? ` · ${s.rotDied} lost to foot rot` : ''}${s.penYear ? ` · wolves at the pen ${s.penYear}x this year` : ''}${s.hay ? ` · ${s.haying ? `<span class="fest">${s.haying} mowing hay</span>, ` : ''}${s.haySwath ? `${s.haySwath} ${s.haySwath === 1 ? 'swath' : 'swaths'} drying, ` : ''}${s.hayTurning ? `<span class="fest">${s.hayTurning} ${s.hayTurning === 1 ? 'child turning' : 'children turning'} the hay</span>, ` : ''}${s.hayFire ? '<span class="bad">haystack on fire</span>, ' : s.hayHeat ? (s.haySalted ? '<span class="fest">damp haystack salted</span>, ' : '<span class="bad">haystack heating</span>, ') : ''}${s.hayOut ? '<span class="bad">haystack eaten up</span>' : `haystack ${s.hayWant ? Math.min(100, Math.round((s.hayStack / s.hayWant) * 100)) : 0}% of a winter`}` : ''}${s.thorn ? ` · thorn fold ${s.thornFull < 50 && clockNow().season >= 2 ? `<span class="bad">thin (${s.thornFull}%)</span>` : `${s.thornFull}%`}${s.thornTurned ? `, ${s.thornTurned} ${s.thornTurned === 1 ? 'wolf' : 'wolves'} turned` : ''}` : ''}${w.goats && w.goats.gap ? ' · <span class="bad">wattle torn</span>' : ''}${s.pigs ? ` · ${s.pigSows + s.pigYoung} ${s.pigSows + s.pigYoung === 1 ? 'pig' : 'pigs'} at the sty${s.pigKillIn === 0 && s.pigPorkYear ? ' · <span class="fest">killing day</span>' : s.pigYoung ? ` (${s.pigFat}% fat)` : ''}${s.pigOut ? ' · <span class="bad">a pig loose in the grain</span>' : ''}${s.pigPanOut ? ` · <span class="fest">${esc(s.pigPanOut)} has them under the oaks${s.pigMast === 2 ? ', a mast year' : ''}</span>` : ''}${s.pigBoarNow ? ' · <span class="bad">a wild boar at the sty</span>' : s.pigWild ? ` · ${s.pigWild} boar-blooded${s.pigRinged ? `, ${s.pigRinged === s.pigWild ? 'all' : s.pigRinged} ringed` : ''}` : ''}` : ''}</span>`]] : []),
    ...(s.ale ? [['ale', 'Ale', `${s.harvestHomeNow ? '<span class="fest">harvest home</span> · ' : s.brewingNow ? '<span class="fest">mashing</span> · ' : ''}${s.aleJugs} jugs <span class="m">· ${s.aleVat ? 'a brew in the vat · ' : ''}${s.brewerAlive ? esc(s.brewer) + ' brews' + craftBit(s, 'ale') : 'nobody brews'} · ${s.harvestHomes} harvest ${s.harvestHomes === 1 ? 'home' : 'homes'}${s.aleGrainYear ? ` · ${s.aleGrainYear} grain brewed this year` : ''}</span>`]] : []),
    ...(s.swaps && s.swaps.n ? [['swap', 'Swaps', `${s.swaps.out ? `<span class="fest">${s.swaps.out} out swapping</span> · ` : ''}${s.swaps.y} <span class="m">this year${s.swaps.y ? ` (${[s.swaps.yk.c && s.swaps.yk.c + ' cloth', s.swaps.yk.j && s.swaps.yk.j + ' jars', s.swaps.yk.a && s.swaps.yk.a + ' ale', s.swaps.yk.h && s.swaps.yk.h + (s.swaps.yk.h === 1 ? ' hen' : ' hens')].filter(Boolean).join(', ')}) for ${s.swaps.yg} grain` : ''} · ${s.swaps.crocks}/${s.swaps.homes} houses with a crock · ${s.swaps.put} grain put by in the trade houses${s.swaps.last ? ` · last, ${esc(s.swaps.last.a)} fetched ${{ j: 'a jar', c: 'a blanket', a: 'a jug', q: 'a cheese', h: 'a hen' }[s.swaps.last.k]} from ${esc(s.swaps.last.s)}'s` : ''}</span>`]] : []),
    ...(s.market ? [['mkt', 'Market', (() => {
      const K = s.market, sold = (t) => t.j + t.c + t.a + (t.q || 0) + (t.h || 0), shelf = K.q ? ` · ${K.q} ${K.q === 1 ? 'cheese' : 'cheeses'} sold off the rack, ${K.shelf} ${K.shelf === 1 ? 'house has one' : 'houses have one'} on the shelf` : '';
      if (K.on) return `<span class="fest">market on the green · ${K.stalls.length} ${K.stalls.length === 1 ? 'trestle' : 'trestles'}${K.far ? ' with the far isle' : ''} · ${K.houses}/${K.homes} houses been${sold(K.tk) ? ` · ${sold(K.tk)} sold` : ''}</span>`;
      return `${K.y} <span class="m">this year · ${K.ys} bought there for ${K.yg} grain · ${K.put ? 'put off to tomorrow' : K.next === 1 ? 'next tomorrow, at the full moon' : `next at the full moon, in ${K.next} days`}${K.last ? ` · last: ${K.last.h} houses came${sold(K.last.tk) ? `, ${sold(K.last.tk)} sold` : ''}` : ''}${shelf}</span>`;
    })()]] : []),
    ...(s.loom ? [['loom', 'Blankets', `${s.weaving ? '<span class="fest">at the loom</span> · ' : ''}${s.blankets} <span class="m">· ${Math.round(s.blanketCover * 100)}% of beds · ${s.weaverAlive ? esc(s.weaver) + ' weaves' + craftBit(s, 'loom') : 'nobody weaves'} · ${s.yarn} yarn · ${s.hair} hair${s.wovenYear ? ` · ${s.wovenYear} woven this year` : ''}</span>${s.dyes ? ` · ${s.dyes.now ? '<span class="fest">dyeing cloth</span> · ' : ''}${s.dyes.by.map((o) => `<span style="color:${DYE_COL[o.c]}">■</span>${o.n}`).join(' ')} <span class="m">${s.dyes.dyed} of ${s.dyes.homes} houses dyed${s.dyes.faded ? `, ${s.dyes.faded} faded` : ''}</span>` : ''}`]] : []),
    ...(s.land ? [['jetty', 'Jetty', (() => {
      const J = s.land;
      if (!J.built) return `${J.building ? `<span class="fest">${J.building} building it</span> · ` : ''}${J.work}% <span class="m">built · posts and planks for the far isle's boats</span>`;
      const now = J.boat === 'moored' ? `<span class="fest">${J.bartering ? 'haggling under the lean-to' : 'a trading boat tied up'}</span> · ` : J.boat === 'in' ? '<span class="fest">a trading boat coming in</span> · ' : '';
      const kept = [J.salt >= 1 && `${Math.floor(J.salt)} salt`, J.axes > 0 && `${Math.ceil(J.axes)} good ${Math.ceil(J.axes) === 1 ? 'axe' : 'axes'}`, J.amber && `${J.amber} amber`].filter(Boolean).join(', ');
      const hg = J.trader ? ` · traded by ${esc(J.trader)}, ${S.skillWord(J.traderSkill)} (${J.traderSkill})${J.haggledYear ? `, ${J.haggledYear > 0 ? `${J.haggledYear} grain saved` : `${-J.haggledYear} grain lost`} haggling this year` : ''}` : J.traderNo ? ' · nobody does the trading now' : ' · nobody does the trading yet';
      return `${now}${J.boatsYear} <span class="m">${J.boatsYear === 1 ? 'boat' : 'boats'} this year${J.grainYear ? `, ${J.grainYear} grain sent over${J.heapYear || J.dearYear ? ` (${[J.heapYear && `${J.heapYear} off the open heap`, J.dearYear && `${J.dearYear} out of the granary for salt and axes`].filter(Boolean).join(', ')})` : ''}` : ''}${hg} · ${J.year} year over there: a hide ${J.prices.h}, salt ${J.prices.s}, axe ${J.prices.x}, amber ${J.prices.a} grain${kept ? ` · in hand ${kept}` : ''}${J.salt < 1 ? ' · <span class="bad">no salt left</span>' : ''}</span>${J.pan ? ` · ${J.pan.raking ? '<span class="fest">raking salt off the pan</span>' : J.pan.st === 2 && !J.pan.full && J.pan.built ? '<span class="fest">salt crust ready on the pan</span>' : `<span class="m">salt pan ${panWord(J.pan)}</span>`}<span class="m">${J.pan.n ? `, ${J.pan.n} raked${J.pan.y ? ` (${J.pan.y} this year)` : ''}` : ''}` : '<span class="m">'}${J.worn ? ` · ${J.worn} ${J.worn === 1 ? 'bride wears' : 'brides wear'} amber` : ''}${J.fed ? ' · fed: no boat by night this year' : ''}</span>`;
    })()]] : []),
    ...(s.cheese ? [['cheese', 'Cheese', `${s.cheeseFed ? '<span class="fest">shared out by the fire</span> · ' : s.cheeseMaking ? '<span class="fest">curd in the press</span> · ' : ''}${s.cheeseRack} <span class="m">${s.cheeseRack === 1 ? 'round' : 'rounds'} on the rack · ${s.cheeseYear} pressed this year · eaten on ${s.cheeseDays} bitter ${s.cheeseDays === 1 ? 'day' : 'days'}</span>`]] : []),
    ...(s.hens ? [['hen', 'Hens', `${s.hens.fox ? `<span class="bad">a fox is about${s.hens.fox.k ? `, ${s.hens.fox.k} taken` : ''}</span> · ` : ''}${s.hens.n} <span class="m">at ${s.hens.doors} ${s.hens.doors === 1 ? 'door' : 'doors'}${s.hens.eggs ? ` · ${s.hens.eggs} food in eggs this year` : ''}${s.hens.chicks ? ` · ${s.hens.chicks} chicks` : ''}${s.hens.soldYear ? ` · ${s.hens.soldYear} sold on the green this year` : ''}${s.hens.given ? ` · ${s.hens.given} ${s.hens.given === 1 ? 'pair' : 'pairs'} given to poor houses` : ''}${s.hens.coops ? ` · ${s.hens.coops} ${s.hens.coops === 1 ? 'henhouse' : 'henhouses'}` : ''}${s.hens.shut ? ` · fox at a shut hatch ${s.hens.shut}x` : ''}${s.hens.left ? ` · left open ${s.hens.left}x` : ''}${s.hens.driven ? ` · fox driven off ${s.hens.driven}x` : ''}${s.hens.last && !s.hens.fox ? ` · the fox ${s.hens.last.how === 'dog' ? `caught by ${esc(s.hens.last.nm)}` : s.hens.last.how === 'ice' ? 'went back over the ice' : 'died old'} in year ${s.hens.last.y}` : ''}</span>`]] : []),
    ...(s.dogsCame ? [['dog', 'Dogs', s.dogs ? `${s.dogs} <span class="m">· ${w.dogs.d.filter((d) => w.t - d.b >= S.TICKS_PER_YEAR).map((d) => { const o = w.people.find((q) => q.id === d.own); const g = d.vg != null && w.graves.find((q) => q.id === d.vg); return esc(d.nm) + (g ? ` keeps watch for ${esc(g.n)}` : o ? ' with ' + esc(o.name) : ''); }).join(' · ') || 'all pups'}${s.dogsBuried ? ` · ${s.dogsBuried} buried at an owner's feet` : ''}${s.dogsTurned ? ` · ${s.dogsTurned} ${s.dogsTurned === 1 ? 'wolf' : 'wolves'} turned` : ''}${s.dogsFound ? ` · ${s.dogsFound} lost found` : ''}${s.dogsRats ? ` · ${s.dogsRats} rats` : ''}</span>` : '<span class="m">none left</span>']] : []),
    ...(s.canoe ? [['canoe', 'Dugout', `${s.crossing ? '<span class="m">over at the far isle</span> · ' : s.canoeOut ? `<span class="fest">${esc(s.canoeOut)} out on the ${s.canoeFar ? 'far ground' : 'deep water'}${s.sailUp ? ` under sail, wind ${s.windSea}` : ''}</span> · ` : s.canoeOk ? `<span class="m">on the beach${s.sailKnown ? (s.sailUp ? ', sail furled' : ', no sail') : ''}</span> · ` : `<span class="bad">${s.canoeTaken ? 'taken in the night, the landing is empty' : s.canoeDug != null ? `being hollowed, ${s.canoeDug}%` : 'none, waiting for timber'}</span> · `}<span class="m">${s.canoeYear.toLocaleString()} fish this year${s.farYear ? ` (${s.farYear.toLocaleString()} from the far ground)` : ''} · ${s.canoeTrips} ${s.canoeTrips === 1 ? 'trip' : 'trips'}${s.farTrips ? `, ${s.farTrips} by the bold to the far ground` : ''}${s.farLeft != null ? ` · far ground ${s.farRest != null ? `<span class="fest">left to rest, ${s.farLeft} fish</span>` : s.farLeft < 12 ? 'fished down' : s.farLeft < 49 ? 'thin' : s.farLeft < 98 ? 'fair' : 'thick'}` : ''}${s.sailYear ? ` · ${s.sailYear} under sail this year, +${s.sailFishYear} fish` : ''}${s.canoeLost ? ` · ${s.canoeLost} ${s.canoeLost === 1 ? 'boat' : 'boats'} lost` : ''}</span>`]] : []),
    ...(s.squalls ? [['squall', 'Squalls', `${s.squall ? `<span class="bad">${esc(s.squall)} ${s.squallSwim ? 'is in the water' : 'is caught out in a squall'} · ${s.squallWatch} on the beach</span> · ` : ''}<span class="m">${s.squalls} ${s.squalls === 1 ? 'squall' : 'squalls'} · ${s.squallIn} came in through it · ${s.squallSwam} swam ashore${s.squallDrowned ? ` · ${s.squallDrowned} drowned` : ''}${s.squallBoats ? ` · ${s.squallBoats} ${s.squallBoats === 1 ? 'boat' : 'boats'} lost` : ''}</span>`]] : []),
    ...(s.sealsCame ? [['seal', 'Seals', `${s.sealer ? `<span class="fest">${esc(s.sealer)} creeping up on them with a club</span> · ` : ''}${s.seals}${s.sealPups ? ` <span class="m">(${s.sealPups} white ${s.sealPups === 1 ? 'pup' : 'pups'})</span>` : ''} <span class="m">· ${s.sealFishYear.toLocaleString()} deep-water fish eaten this year · ${s.sealing ? `${s.sealsTaken} taken${s.sealBites ? ` · ${s.sealBites} ${s.sealBites === 1 ? 'bite' : 'bites'}` : ''} · ${s.sealFloat ? `a sealskin float in the dugout${s.floatSaves ? ` (${s.floatSaves} kept afloat)` : ''}` : 'no float in the dugout'}` : 'nobody has gone after them yet'}</span>`]] : []),
    ...(s.horn ? [['horn', 'Horn', `<span class="m">${esc(s.horn)} blows it at the hearth${s.hornFound ? ` · ${s.hornFound} lost ${s.hornFound === 1 ? 'one' : 'ones'} walked home to it` : ''}</span>`]] : []),
    ...(s.isleVisits ? [['isle', 'Far isle', `${isleFoText(s.isleFo)}${s.crossing ? `<span class="fest">${esc(s.crossing.nm)} ${['', 'rowing over', 'over there', 'on the way home'][s.crossing.st]}</span> · ` : ''}${s.kinFire && s.kinFire.of ? `<span class="fest">${esc(s.kinFire.nm.join(' and '))} keeping a fire on the beach</span> · ` : ''}${s.guests ? `<span class="fest">${s.guests} guests here</span> · ` : ''}<span class="m">${s.isleVisits} ${s.isleVisits === 1 ? 'visit' : 'visits'} · ${s.isleWed} stayed to marry${s.wordWed ? ` (${s.wordWed} sent for)` : ''}${s.isleGone ? ` · ${s.isleGone} sailed away` : ''}${s.crossings ? ` · ${s.crossings} rowed over and back${s.nightLandings ? `, ${s.nightLandings} in by night` : ''}` : ''}${s.ranAway ? `, ${s.ranAway === 1 ? 'a pair' : `${s.ranAway} pairs`} ran off together${s.cameBack ? ` (${s.cameBack} came home)` : ''}` : ''}${s.awayNow ? `, ${esc(s.awayNow)} over there` : ''}${s.away && s.away.words ? ` · word of them ${s.away.words}×${s.away.tokens ? `, ${s.away.tokens} ${s.away.tokens === 1 ? 'token' : 'tokens'} from home over there` : ''}` : ''}</span>${s.away && s.away.ask ? ` · <span class="fest">${esc(s.away.ask.nm)} at the boat asking after ${esc(s.away.ask.of)}</span>` : ''}${s.wordFor ? ` · <span class="fest">word gone over for ${esc(s.wordFor)}</span>` : ''}${s.feud ? ' · <span class="bad">no boat welcome this summer</span>' : ''}`]] : []),
    ...(s.raids ? [['raid', 'Raiders', `${s.raids} <span class="m">${s.raids === 1 ? 'night' : 'nights'} · ${s.raidGrain.toLocaleString()} grain carried off · ${s.raidsDriven} driven off${s.gifts ? ` · ${s.gifts} ${s.gifts === 1 ? 'gift' : 'gifts'} of grain sent home (${s.giftGrain.toLocaleString()})` : ''}</span>${s.gifted ? ' · <span class="herb">at peace this year</span>' : ''}`]] : []),
    ...(s.watch ? [['watch', 'Watch', `${s.watcher ? `<span class="fest">${esc(s.watcher)} by the beach fire</span> · ` : ''}<span class="m">${s.watchOff != null ? `given up in year ${s.watchOff} · ` : ''}${s.watchQuiet > 5 ? `${s.watchQuiet} quiet years · ` : ''}${s.watchNods ? `found asleep ${s.watchNods}× · ` : ''}${s.watchToldY ? `raids told of in year ${s.watchToldY}, ${s.watchHeard} know the tale · ` : ''}${s.watchNights} ${s.watchNights === 1 ? 'night' : 'nights'} kept · ${s.watchTurned} ${s.watchTurned === 1 ? 'boat' : 'boats'} turned back${s.moonLore ? ` · ${s.moonRested} bright ${s.moonRested === 1 ? 'night' : 'nights'} slept` : ''}</span>`]] : []),
    ...(s.moonLore || s.redMoon.n ? [['moon', 'Moon', `${redWord()}<span class="m">${S.moonName(c.day)}${s.moonLore ? ` · ${S.moonDark(c.day) ? 'dark enough for a boat to creep in' : 'too bright to row in unseen'} · counted since ${esc(w.moon.nm)} saw it ${when(w.moon.at)}` : ''}${s.redMoon.n ? ` · red ${s.redMoon.n === 1 ? 'once' : `${s.redMoon.n}×`}, last in year ${s.redMoon.last}` : ''}${s.redMoon.next === 0 ? ` · ${esc(s.redMoon.by)} counted a red moon for this one` : s.redMoon.next ? ` · ${s.redMoon.foretold ? 'next red moon in' : `${esc(s.redMoon.by)} says the next is in`} ${s.redMoon.next} ${s.redMoon.next === 1 ? 'moon' : 'moons'}` : ''}</span>`]] : []),
    ...(s.wading ? [['wade', 'Shallows', `${s.iceNow ? `<span class="bad">iced ${s.iceNow === 1 ? 'along the rocks' : `${s.iceNow} tiles out`}, ${s.iceFishKnown ? (s.iceFishers ? `</span> <span class="fest">${s.iceFishers} fishing through the ice` : ', fishing through holes') : 'no fishing off the beach'}</span>${s.sliders ? ` <span class="fest">${s.sliders} sliding</span>` : ''} · ` : ''}${s.waders ? `<span class="fest">${s.waders} ${s.waders === 1 ? 'child' : 'children'} paddling</span> · ` : ''}<span class="m">${s.cocklesYear.toLocaleString()} cockles this year · ${s.cockles.toLocaleString()} in all${s.wadeScares ? ` · ${s.wadeScares} pulled out of the sea` : ''}${s.iceThrough ? ` · ${s.iceThrough} through the ice` : ''}${s.iceFishAll ? ` · ${s.iceFishYear ? `${s.iceFishYear.toLocaleString()} fish through the ice this winter, ` : 'fish through the ice: '}${s.iceFishAll.toLocaleString()} in all` : ''}</span>`]] : []),
    ...(s.whales ? [['whale', 'Whales', `${s.whaleLeft != null ? `<span class="fest">a whale on the beach · ${s.whaleCutting} cutting</span> · ` : ''}<span class="m">${s.whales} stranded · ${s.whaleMeat.toLocaleString()} meat cut${w.whale.last ? ` · last ${when(w.whale.last)}` : ''}</span>`]] : []),
    ...(s.wrecks ? [['wreck', 'Wrecks', `${s.wreckNow === 'lie' ? '<span class="bad">someone lying in the surf by a wreck</span> · ' : s.wreckNow === 'carry' ? `<span class="fest">carrying ${esc(s.wreckWho)} up from the beach</span> · ` : ''}<span class="m">${s.wrecks} washed up · ${s.wreckSaved} carried in alive${s.wreckDrowned ? ` · ${s.wreckDrowned} dead` : ''}${w.wreck.last ? ` · last ${when(w.wreck.last)}` : ''}</span>`]] : []),
    ...(s.blazeFires ? [['blaze', 'Fire', `${s.blaze ? `<span class="bad">the woods are burning · ${s.blazeAlight} alight · ${s.blazeFighting} beating</span> · ` : ''}<span class="m">${s.blazeFires} ${s.blazeFires === 1 ? 'fire' : 'fires'} · ${s.blazeBurnt.toLocaleString()} acres burnt${!s.blaze && w.blaze.last >= 0 ? ` · last ${when(w.blaze.last)}` : ''}${s.ashBroken ? ` · ${s.ashFields} ${s.ashFields === 1 ? 'field' : 'fields'} rich with ash${s.ashGrain ? `, ${s.ashGrain.toLocaleString()} more grain${s.ashGrainYear ? ` (${s.ashGrainYear.toLocaleString()} this year)` : ''}` : ''}` : ''}</span>`]] : []),
    ...(s.jobs ? [['trade', 'Trades', `${Object.keys(S.JOBS).filter((k) => s.jobs.have[k]).map((k) => `${s.jobs.have[k]} ${s.jobs.have[k] === 1 ? S.JOBS[k].who : S.JOBS[k].many}`).join(' · ')}${s.jobs.skilled ? ` <span class="m">(${s.jobs.skilled} skilled)</span>` : ''}${s.thatching ? ` <span class="fest">${s.thatching} on the roofs, thatching</span>` : ''}`]] : []),
    ...(named.length ? [['by', 'Named', `<span class="by">${named.map((p) => esc(p.name + ' ' + S.byname(p))).join(' · ')}</span>`]] : []),
    ...(s.race || s.racing ? [['race', 'Race', `${s.racing ? `<span class="fest">${s.racing} out to the stake and back</span> · ` : s.raceWin ? `<span class="fest">${esc(s.raceWin)} in the oak wreath</span> · ` : ''}<span class="m">${s.races} run at midsummer${s.raceLast ? ` · last won by ${esc(s.raceLast.nm)}, ${s.raceLast.a}, in year ${s.raceLast.y}` : ''}</span>`]] : []),
    ...(s.climbs ? [['climb', 'Trees', `${s.climbing ? `<span class="fest">${s.climbing} ${s.climbing === 1 ? 'child' : 'children'} up the trees</span> · ` : ''}${s.climbLast && w.t - s.climbLast.t < 3 * S.TICKS_PER_DAY ? `<span class="bad">${esc(s.climbLast.nm)} ${['fell', 'broke an arm', 'was killed in a fall'][s.climbLast.k]}</span> · ` : ''}<span class="m">${s.climbYear} ${s.climbYear === 1 ? 'fall' : 'falls'} this year · ${s.climbFalls} in all${s.climbBroken ? ` · ${s.climbBroken} broken ${s.climbBroken === 1 ? 'arm' : 'arms'}` : ''}${s.climbLost ? ` · ${s.climbLost} killed` : ''}</span>`]] : []),
    ...(s.tales ? [['tale', 'Tales', `${s.tales} <span class="m">told on the longest night${w.tale.lore ? ' · the children heed the fog' : ''}</span>`]] : []),
    ...(s.stones ? [['stones', 'Stones', `${s.stoneHauling ? `<span class="fest">${s.stoneHauling} on the ropes, the stone for ${esc(s.stoneHaul)}</span> · ` : ''}${s.vigilNow ? `<span class="fest">${esc(s.vigilNow)} sitting the night out${s.vigilBeside ? `, ${esc(s.vigilBeside)}` : ''}</span> · ` : ''}${s.stonesUp} <span class="m">of ${S.STONE_RING.length} standing${s.stoneHaul && !s.stoneHauling ? ` · the stone for ${esc(s.stoneHaul)} is on its way` : ''}${s.stoneFeet ? ` · ${s.stoneFeet} ${s.stoneFeet === 1 ? 'foot' : 'feet'} crushed` : ''}${s.vigil ? ` · ${s.vigilSat} grown by a night there${s.vigilRan ? `, ${s.vigilRan} ran home` : ''}` : ''}</span>${s.vigilShy.length ? ` <span class="m">·</span> ${esc(s.vigilShy.join(', '))} <span class="m">must sit it again${s.vigilTwice.length ? `, ${s.vigilTwice.length === s.vigilShy.length ? '' : `${esc(s.vigilTwice.join(' and '))} `}not alone this time` : ''}</span>` : ''}`]] : []),
    ...(w.yard ? [['grave', 'Graves', `${s.lying} <span class="m">in ${s.grounds > 1 ? `${s.grounds} burying grounds` : 'the burying ground'}${s.graveGifts ? ` · ${s.graveGifts} with something laid in` : ''}</span>`]] : []),
    ...(s.hunting ? [['hunt', 'Hunt', `${s.trackWarnNow ? '<span class="bad">wolf prints by the houses: everyone in early</span> · ' : s.tracks && s.trackPrints ? '<span class="fest">fresh tracks in the snow</span> · ' : ''}${s.huntShaken ? `<span class="bad">${esc(s.huntShaken)} too timid for the den</span>${s.huntStepped ? ' <span class="m">(the bold go instead)</span>' : ''} · ` : ''}${s.boarsTaken} boars · ${s.wolvesTaken} wolves <span class="m">(${s.hides} ${s.hides === 1 ? 'hide' : 'hides'})${s.tracks && (s.trackWarns || s.trackHunts) ? ` · tracks read: ${s.trackWarns} ${s.trackWarns === 1 ? 'warning' : 'warnings'}, ${s.trackTaken} of ${s.trackHunts} ${s.trackHunts === 1 ? 'hunt' : 'hunts'} on a trail` : ''}${s.huntBold ? ` · ${s.huntBold} taken by a bold spear` : ''}</span>`]] : []),
  ]);
  const kinds = { major: 'maj', bad: 'bad', good: 'good', birth: 'good', death: 'm', love: 'love', year: 'm', info: '' };
  $('log').innerHTML = w.log.slice(-40).reverse().map((e) => `<div class="${kinds[e.k] || ''}"><span class="when">${e.s}</span>${e.text}</div>`).join('');
  for (const p of w.people) if (!known.has(p.id)) known.set(p.id, { name: p.name, sex: p.sex });
  for (const g of w.graves || []) if (!known.has(g.id)) known.set(g.id, { name: g.n, sex: g.x });
  drawWho();
  drawLandCard();
  drawSpark();
  if (!$('sky').hidden) drawSky();
}
function drawSpark() {
  const cvs = $('spark'), g = cvs.getContext('2d');
  const W = (cvs.width = cvs.clientWidth * dpr), H = (cvs.height = cvs.clientHeight * dpr);
  const d = w.hist.daily.slice(-360);
  g.clearRect(0, 0, W, H);
  if (d.length < 2) return;
  const vals = d.map((r) => r[1]);
  const lo = Math.max(0, Math.min(...vals) - 2), hi = Math.max(...vals) + 2;
  g.strokeStyle = '#59f08b'; g.lineWidth = dpr; g.beginPath();
  d.forEach((r, i) => { const x = (i / (d.length - 1)) * (W - 2) + 1, y = H - 2 - ((r[1] - lo) / (hi - lo)) * (H - 4); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
  $('sparkcap').textContent = `population ${lo}–${hi}, last ${Math.min(360, d.length)} days`;
}

// ---------- dates for the sky ----------
const realWhen = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function gameWhen(id, long) {
  const t = w.learned && w.learned[id];
  if (t == null) return long ? 'before records began' : '';
  if (t === 0) return long ? 'at the founding' : 'founding';
  const c = S.clock(t);
  return long ? `in year ${c.year}, ${S.SEASONS[c.season].toLowerCase()} day ${c.dos}` : `Y${c.year} ${S.SEASONS[c.season]} ${c.dos}`;
}
let progress = null;
async function loadProgress() {
  if (progress) return drawTimeline();
  try { const r = await fetch('progress.json', { cache: 'no-store' }); progress = r.ok ? await r.json() : []; } catch { progress = []; }
  drawTimeline();
}
function drawTimeline() {
  if (!progress || !w) return;
  const rows = [...progress].reverse().map((e) => `<div><span class="when">${esc(realWhen(e.at))}</span>${esc(e.title)}</div>`);
  rows.push(`<div><span class="when">${esc(realWhen(new Date(w.epoch).toISOString()))}</span>${esc(w.name)} is founded</div>`);
  $('tlog').innerHTML = rows.join('');
  $('tlhd').textContent = `Changes to the island · ${progress.length}`;
}

// ---------- history: one entry per island year, with the real day it fell on ----------
const realDay = (ms) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
// One year's account, grouped by what it touched: a muted label, then whatever happened. Groups with nothing in them
// are left out, so a quiet year stays short. `now` (text) marks the year still running: counts read "so far".
function yearText(h, now) {
  const n = (k, one, many) => (k ? `${Math.round(k).toLocaleString()} ${k === 1 ? one : many}` : '');
  const g = (k, txt) => (k ? `${Math.round(k).toLocaleString()} ${txt}` : '');
  const bad = (s) => s && `<span class="dn">${s}</span>`;
  const of = (a, b) => (a && b ? ` (${b})` : '');
  const groups = [
    ['people', [
      n(h.infants, 'baby lost before two', 'babies lost before two'), n(h.old, 'died of old age', 'died of old age'), n(h.mishaps, 'died in their prime', 'died in their prime'),
      bad(n(h.starved, 'starved', 'starved')), n(h.hardBirths, 'hard birth', 'hard births') + of(h.hardBirths, bad(n(h.childbed, 'mother lost', 'mothers lost'))), n(h.mwSeen, 'newborn visit by the healer', 'newborn visits by the healer'),
      n(h.came, 'newcomer ashore', 'newcomers ashore'), n(h.leftHome, 'grown child moved out of a full house', 'grown children moved out of full houses'),
      n(h.joined, 'couple brought under one roof', 'couples brought under one roof'), n(h.fostered, 'child fostered', 'children fostered'),
      n(h.tempers, 'temper changed', 'tempers changed'), n(h.spats, 'spat between neighbours', 'spats between neighbours') + of(h.spats, n(h.fights, 'came to blows', 'came to blows')),
      n(h.lost, 'search in the fog', 'searches in the fog'), n(h.snowmen, 'snowman', 'snowmen'),
      n(h.fell, 'child fell from a tree', 'children fell from trees') + of(h.fell, n(h.broke, 'broke an arm', 'broke an arm')),
    ]],
    ['sickness', [
      h.sick && `${h.sick} fell sick with fever`, n(h.lodged, 'small child carried out of a fever house', 'small children carried out of fever houses') + of(h.lodged, n(h.lodgedWell, 'came home well', 'came home well')), h.coughs && `${h.coughs} coughing${of(h.coughs, bad(n(h.coughDied, 'died', 'died')))}`,
      h.fire && `${h.fire} with the cold fire${of(h.fire, bad(n(h.fireDied, 'died', 'died')))}`, h.ague && `${h.ague} shaking with the ague${of(h.ague, bad(n(h.agueDied, 'died', 'died')))}`, h.agueSmoke && `${h.agueSmoke} doorway smudges against the midges${h.agueTurned ? `, ${h.agueTurned} bites kept off` : ''}`, g(h.picked, 'grain picked clean of spurs'),
    ]],
    ['weather', [
      n(h.storms, 'storm day', 'storm days'), n(h.fog, 'fog day', 'fog days'), n(h.dry, 'day the spring ran dry', 'days the spring ran dry') + of(h.dry, n(h.thirst, 'thirsty', 'thirsty')), n(h.eaves, 'load of rain caught under the eaves', 'loads of rain caught under the eaves'), n(h.pond, 'load of water from the pond', 'loads of water from the pond'), n(h.ducks, 'duckling raised on the pond', 'ducklings raised on the pond'),
      n(h.squalls, 'squall at sea', 'squalls at sea'), n(h.tides, 'storm tide', 'storm tides') + of(h.tides, n(h.salted, 'field salted', 'fields salted')),
      n(h.held, 'roof held by the storm stones', 'roofs held by the storm stones'), n(h.hallNights, 'bitter night the frail slept in the hall', 'bitter nights the frail slept in the hall'), n(h.iced, 'day the shore was iced', 'days the shore was iced'), n(h.iceFish, 'fish caught through the ice', 'fish caught through the ice'),n(h.burnt, 'acre burnt by wildfire', 'acres burnt by wildfire'), n(h.roofFires, 'roof fire off a hearth', 'roof fires off the hearths') + of(h.roofFires, bad(n(h.roofsBurnt, 'roof lost', 'roofs lost'))), n(h.bows, 'rainbow', 'rainbows'),
    ]],
    ['fields', [
      `${(h.harvest || 0).toLocaleString()} grain harvested${now && !h.harvest ? ' (not in yet)' : ''}`, n(h.flattened, 'field flattened', 'fields flattened') + of(h.flattened, g(h.laidGrain, 'grain cut where it lay')),
      bad(n(h.laidRot, 'laid field rotted in the wet', 'laid fields rotted in the wet')),
      n(h.frosted, 'field killed by late frost', 'fields killed by late frost') + of(h.frosted, n(h.smudged, 'saved by smudge fires', 'saved by smudge fires')),
      bad(n(h.drowned, 'field of young grain drowned in standing water', 'fields of young grain drowned in standing water')), n(h.soaked, 'field yellowed in standing water', 'fields yellowed in standing water'),
      n(h.rusted, 'field spotted with rust', 'fields spotted with rust') + of(h.rusted, n(h.rogued, 'pulled clean', 'pulled clean')),
      n(h.mucked, 'field mucked', 'fields mucked') + of(h.mucked, g(h.muckGrain, 'more grain')), n(h.weed, 'basket of storm weed carried up', 'baskets of storm weed carried up'),
      n(h.rested, 'field rested under clover', 'fields rested under clover'), g(h.ashGrain, 'more grain off the ash'),
      n(h.boarLitter, 'piglet farrowed in the woods after the mast', 'piglets farrowed in the woods after the mast'), n(h.youngBoars, 'young boar speared in the spring', 'young boars speared in the spring'),n(h.raids, 'boar raid', 'boar raids') + of(h.raids, n(h.gapRaids, 'through gappy hedges', 'through gappy hedges')), n(h.gappy, 'hedge gone gappy', 'hedges gone gappy'), n(h.hedgesNew, 'hedge planted', 'hedges planted'), n(h.laid, 'old hedge laid', 'old hedges laid'),
      g(h.rooks, 'grain to rooks') + of(h.rooks, n(h.scared, 'flock driven off', 'flocks driven off')), n(h.robbed, 'rook nest robbed', 'rook nests robbed'), h.rats >= 50 && `${h.rats.toLocaleString()} grain eaten by rats`,
    ]],
    ['beasts', [
      bad(n(h.wolves, 'wolf attack', 'wolf attacks')), bad(n(h.lone, 'attack by the lone wolf', 'attacks by the lone wolf')), n(h.bear, 'night the bear came in', 'nights the bear came in'),
      n(h.hunted, 'beast hunted', 'beasts hunted'), n(h.pens, 'night wolves came to the pen', 'nights wolves came to the pen'), bad(n(h.goatsLost, 'goat lost to wolves', 'goats lost to wolves')),
      n(h.lame, 'goat lame', 'goats lame') + of(h.lame, n(h.rotDied, 'died', 'died')), n(h.pared, 'hoof pared', 'hooves pared'), n(h.sealsTaken, 'seal taken', 'seals taken'), n(h.hens, 'hen', 'hens') + of(h.hens, n(h.foxTook, 'taken by the fox', 'taken by the fox')), n(h.dogs, 'dog', 'dogs'),
    ]],
    ['land', [
      h.woods != null && `${h.woods} acres of woods, ${h.open} of open grass, ${h.sand} of sand`, n(h.scrub, 'patch of scrub', 'patches of scrub') + of(h.scrub, n(h.newWood, 'grew into young wood', 'grew into young wood')),
      n(h.dunes, 'strip of turf buried by the dunes', 'strips of turf buried by the dunes'), n(h.marram, 'patch of sand bound by marram', 'patches of sand bound by marram'), bad(n(h.wilded, 'field gone back to brambles', 'fields gone back to brambles')),
    ]],
    ['sea', [
      g(h.deep, 'fish from the dugout') + of(h.deep, h.far && `${h.far.toLocaleString()} off the far ground`), n(h.farRest, 'rest of the far ground', 'rests of the far ground'),
      g(h.cockles, 'cockles dug by the children'), g(h.sealFish, 'fish eaten by the seals'),
    ]],
    ['larder', [
      n(h.cheese, 'cheese pressed', 'cheeses pressed') + of(h.cheese, g(h.cheeseEaten, 'eaten')), h.hay && `${h.hay.toLocaleString()} hay made${of(h.hay, g(h.hayFed, 'fed'))}${h.hayAfter ? `, ${h.hayAfter.toLocaleString()} of it the second cut` : ''}${h.hayBurnt ? `, ${h.hayBurnt.toLocaleString()} burnt in the stack` : ''}${h.haySalt ? `, ${h.haySalt} salt strewn on the damp` : ''}`,
      n(h.saltMade, 'basket of salt raked off the pan', 'baskets of salt raked off the pan'),
      h.honey && `${h.honey} honey from ${n(h.hives, 'hive', 'hives') || 'the hives'}`, h.pork && `${h.pork.toLocaleString()} pork from ${n(h.pigs, 'pig', 'pigs') || 'the pigs'}`, h.pannage && `${n(h.pannage, 'day', 'days')} the pigs were out under the oaks${h.mast === 2 ? ' in a mast year' : h.mast === 0 ? ' in a poor acorn year' : ''}`, n(h.pigWoods, 'pig lost in the woods', 'pigs lost in the woods'),
      g(h.brewed, 'grain brewed into ale'), n(h.woven, 'blanket woven', 'blankets woven'), n(h.dyed, 'house had its cloth dyed', 'houses had their cloth dyed'), n(h.jars, 'jar in the stores', 'jars in the stores'), !now && g(h.keptDry, 'grain kept dry in jars'), // the sim only closes this count at New Year
      bad(n(h.rationed, 'day on measured bowls', 'days on measured bowls')),
    ]],
    ['trade', [
      n(h.boats, 'trading boat', 'trading boats') + of(h.boats, g(h.traded, 'grain traded')), g(h.heapSold, 'musty grain sold off the heap'), g(h.dearSold, 'granary grain for salt and axes'),
      n(h.markets, 'market day', 'market days'), n(h.hensSold, 'hen sold on the green', 'hens sold on the green'), n(h.swaps, 'swap between houses', 'swaps between houses'),
      g(h.given, 'grain sent home with hungry guests'), bad(g(h.stolen, 'grain carried off by raiders')),
    ]],
    ['wood', [g(h.copse, 'timber from the coppice'), g(h.split, 'firewood split'), g(h.rotted, 'firewood rotted in the stack')]],
  ];
  let st = `${h.pop} people${now ? ' so far' : ''} · <span class="up">+${h.births} born</span> · <span class="dn">−${h.deaths} died</span>${now ? ` · ${now}` : ''}`;
  for (const [k, xs] of groups) {
    const t = xs.filter(Boolean);
    if (t.length) st += `<br><span class="yk">${k}</span>${t.join(' · ')}`;
  }
  if (h.led) {
    const o = ledSum(h.led, LED_OUT), lost = ledLost(h.led);
    st += `<br><span class="yk">food</span>${Math.round(ledSum(h.led, LED_IN)).toLocaleString()} in, ${Math.round(o).toLocaleString()} out${o ? `, ${Math.round(((h.led.e || 0) / o) * 100)}% eaten, ${Math.round((lost / o) * 100)}% lost to rot, rats and thieves` : ''} · ${Math.round(h.food).toLocaleString()} ${now ? 'in store now' : 'left at year end'}`;
  }
  return st;
}
function drawHistory() {
  if (!w) return;
  const YMS = S.TICKS_PER_YEAR * S.TICK_MS, c = S.clock(w.t), s = S.summary(w);
  const yearly = w.hist.yearly || [];
  $('hhd').textContent = `History of ${w.name}`;
  $('hsub').textContent = `founded ${realWhen(new Date(w.epoch).toISOString())} · year ${c.year} now · one island year passes each real day`;
  // events of each year from the chronicle (major moments only)
  const ev = {};
  for (const e of w.chronicle || []) (ev[S.clock(e.t).year] ||= []).push(e);
  const row = (y, now) => {
    // the year still running is read through the same yearRow the sim writes at New Year (read-only)
    const h = now ? S.yearRow(w, y) : yearly.find((r) => r.y === y);
    const start = w.epoch + (y - 1) * YMS;
    const when = now ? `${realDay(start)} – now` : `${realDay(start)} ${new Date(start).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} – ${realDay(start + YMS)}`;
    let st = '';
    if (h) st = yearText(h, now ? `now ${s.season.toLowerCase()}, day ${s.day}` : null);
    const list = (ev[y] || []).map((e) => `<div class="ev"><span class="se">${esc(S.SEASONS[S.clock(e.t).season])}</span>${esc(e.text)}</div>`).join('');
    const sp = h && h.sp && S.SPELLS[h.sp];
    return `<div class="yr${now ? ' now' : ''}" id="hy${y}"><div class="yh"><b>Year ${y}${now ? ' · in progress' : ''}</b>${sp ? ` <span class="m">· ${esc(sp.name)}</span>` : ''}<span class="rd">${esc(when)}</span></div>`
      + (st ? `<div class="ys">${st}</div>` : '') + (list || '<div class="quiet">A quiet year.</div>') + '</div>';
  };
  let html = '';
  for (let y = c.year; y >= 1; y--) html += row(y, y === c.year);
  $('hyears').innerHTML = html;
  drawHistChart();
}
function drawHistChart() {
  const cvs = $('hspark'), g = cvs.getContext('2d');
  const W = (cvs.width = cvs.clientWidth * dpr), H = (cvs.height = cvs.clientHeight * dpr);
  g.clearRect(0, 0, W, H);
  // whole years if there are a few of them, otherwise the days of this young island
  const yearly = w.hist.yearly || [];
  let pts, cap;
  if (yearly.length >= 2) {
    pts = [...yearly.map((r) => [r.y, r.pop]), [yearly[yearly.length - 1].y + S.clock(w.t).doy / S.DAYS_PER_YEAR, w.people.length]];
    cap = [`population by year, 1–${yearly.length}`, `peak ${w.stats.peak}`];
  } else {
    pts = (w.hist.daily || []).map((r) => [r[0], r[1]]);
    cap = ['population by day so far (years appear once a few have passed)', `now ${w.people.length}`];
  }
  if (pts.length < 2) pts = [[0, w.people.length], [1, w.people.length]];
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0] || 1;
  const vals = pts.map((p) => p[1]), lo = 0, hi = Math.max(10, ...vals) * 1.1;
  const X = (x) => 4 * dpr + ((x - x0) / Math.max(1e-9, x1 - x0)) * (W - 8 * dpr), Y = (v) => H - 3 * dpr - ((v - lo) / (hi - lo)) * (H - 10 * dpr);
  g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = dpr;
  for (const f of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(0, Y(hi * f)); g.lineTo(W, Y(hi * f)); g.stroke(); }
  g.fillStyle = 'rgba(89,240,139,0.08)'; g.beginPath(); g.moveTo(X(pts[0][0]), H);
  for (const p of pts) g.lineTo(X(p[0]), Y(p[1]));
  g.lineTo(X(pts[pts.length - 1][0]), H); g.fill();
  g.strokeStyle = '#59f08b'; g.lineWidth = 1.5 * dpr; g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.stroke();
  g.fillStyle = '#8a8f98'; g.font = `${Math.round(11 * dpr)}px "Share Tech Mono", monospace`; g.textAlign = 'left';
  g.fillText(String(Math.round(hi * 0.75)), 4 * dpr, Y(hi * 0.75) - 3 * dpr);
  $('hcap').innerHTML = cap.map((t) => `<span>${esc(t)}</span>`).join('');
  drawHardYears();
}

// ---------- hard years: one cell per finished year and kind of trouble, darker red is worse ----------
const pl = (k, one, many) => `${k} ${k === 1 ? one : many}`;
const HARD = [
  ['storms', (h) => (h.storms || 0) + (h.squalls || 0) + (h.tides || 0) * 5, (h) => [h.storms && pl(h.storms, 'storm day', 'storm days'), h.flattened && pl(h.flattened, 'field flattened', 'fields flattened'), h.squalls && pl(h.squalls, 'squall at sea', 'squalls at sea'), h.tides && pl(h.tides, 'storm tide over the low ground', 'storm tides over the low ground')]],
  ['fog', (h) => h.fog || 0, (h) => [h.fog && pl(h.fog, 'fog day', 'fog days'), h.lost && pl(h.lost, 'search in the fog', 'searches in the fog')]],
  ['sickness', (h) => (h.sick || 0) + (h.coughs || 0) + (h.fire || 0) + (h.ague || 0), (h) => [h.sick && `${h.sick} fell sick with fever`, h.ague && `${h.ague} shaking with the ague${h.agueDied ? `, ${h.agueDied} died of it` : ''}`, h.fire && `${h.fire} down with the cold fire${h.fireDied ? `, ${h.fireDied} died of it` : ''}`, h.coughs && pl(h.coughs, 'child whooping', 'children whooping'), h.coughDied && pl(h.coughDied, 'baby lost to the cough', 'babies lost to the cough'), h.doubtTorn && `${pl(h.doubtTorn, 'roof', 'roofs')} lost that nobody would rope`, h.coughHall && `whooping children slept ${pl(h.coughHall, 'night', 'nights')} in the hall, away from the babies`,(h.coughHoney || h.coughThyme) && `the coughing small ones dosed (${[h.coughHoney && `${h.coughHoney} honey`, h.coughThyme && pl(h.coughThyme, 'herb bundle', 'herb bundles')].filter(Boolean).join(', ')})`]],
  ['beasts', (h) => (h.wolves || 0) + (h.raids || 0) + (h.pens || 0) + (h.lone || 0) + (h.goatsLost || 0) + (h.bear || 0) + (h.foxTook || 0) / 2, (h) => [h.foxTook && `${pl(h.foxTook, 'hen', 'hens')} taken by the fox`, h.wolves && pl(h.wolves, 'wolf attack', 'wolf attacks'), h.lone && pl(h.lone, 'lone wolf attack', 'lone wolf attacks'), h.bear && pl(h.bear, 'night the bear came in', 'nights the bear came in'), h.raids && pl(h.raids, 'boar raid', 'boar raids'), h.pens && pl(h.pens, 'wolf night at the pen', 'wolf nights at the pen'), h.goatsLost && pl(h.goatsLost, 'goat lost', 'goats lost')]],
  ['fields', (h) => (h.flattened || 0) + (h.frosted || 0) + (h.drowned || 0) + (h.rusted || 0) + (h.salted || 0) + (h.burnt ? 1 : 0), (h) => [h.frosted && pl(h.frosted, 'field killed by frost', 'fields killed by frost'), h.drowned && pl(h.drowned, 'field drowned in standing water', 'fields drowned in standing water'), h.salted && pl(h.salted, 'field drowned by the sea', 'fields drowned by the sea'), h.rusted && pl(h.rusted, 'field rusted', 'fields rusted'), h.burnt && pl(h.burnt, 'acre burnt', 'acres burnt')]],
  ['grain', (h) => (h.rats || 0) + (h.stolen || 0) + (h.rooks || 0), (h) => [h.rats && `${h.rats} grain to rats`, h.stolen && `${h.stolen} grain stolen`, h.rooks && `${h.rooks} grain to rooks`]],
  // rich and poor: how far the richest fifth of houses holds more than its even fifth of the grain and ground
  ['wealth', (h) => Math.max(0, (h.spread || 20) - 20), (h) => [h.spread && `the richest fifth of houses held ${h.spread}% of the grain and ground`, h.topFields && `the biggest holding was ${pl(h.topFields, 'field', 'fields')}`, h.bareHouses && pl(h.bareHouses, 'house scraped its bin bare', 'houses scraped their bins bare'), h.tables && `${pl(h.tables, 'open table', 'open tables')} gave ${(h.tableGrain || 0).toLocaleString()} grain from the deep bins`, h.inherited && `${pl(h.inherited, 'house', 'houses')} passed to heirs${h.heirFields ? ` with ${pl(h.heirFields, 'field', 'fields')}` : ''}`, h.portions && `${h.portions.toLocaleString()} grain carried to new roofs`]],
  ['feuds', (h) => (h.spats || 0) + (h.fights || 0) * 2, (h) => [h.spats && pl(h.spats, 'spat between feuding houses', 'spats between feuding houses'), h.fights && pl(h.fights, 'fight', 'fights')]],
  ['deaths', (h) => h.deaths || 0, (h) => [h.deaths && pl(h.deaths, 'death', 'deaths'), h.infants && pl(h.infants, 'of them a baby under two', 'of them babies under two'), h.old && pl(h.old, 'of old age', 'of old age'), h.childbed && pl(h.childbed, 'mother lost in childbed', 'mothers lost in childbed'), h.mishaps && pl(h.mishaps, 'grown one taken by sickness or a mishap', 'grown ones taken by sickness or a mishap'),h.mwSeen && pl(h.mwSeen, 'morning the midwife looked in on a newborn', 'mornings the midwife looked in on a newborn')]],
];
// ---------- good years: the same strip in green, for what went well ----------
// Births and grain count for most; the rest are the island's small riches (sea, hunt, larder, play).
const GOOD = [
  ['births', (h) => (h.births || 0) + (h.came || 0), (h) => [h.births && pl(h.births, 'child born', 'children born'), h.came && `${pl(h.came, 'newcomer', 'newcomers')} from the far isle`]],
  ['harvest', (h) => h.harvest || 0, (h) => [h.harvest && `${h.harvest.toLocaleString()} grain harvested`, h.muckGrain && `${h.muckGrain} of it from the muck`, h.gleaned && `${h.gleaned.toLocaleString()} gleaned from the stubble for the poorest houses`, h.ownCut && `${h.ownCut} fields reaped by their own house, ${h.helpCut} by neighbours`, h.firstIn && `${h.firstIn}'s house was first in`, h.balkGrain && `${h.balkGrain.toLocaleString()} off the balks ploughed in`, h.weed && pl(h.weed, 'basket of storm weed carried up', 'baskets of storm weed carried up'), h.smudged && pl(h.smudged, 'field saved from frost', 'fields saved from frost')]],
  ['sea', (h) => (h.deep || 0) + Math.round((h.cockles || 0) / 4), (h) => [h.deep && pl(h.deep, 'fish from the dugout', 'fish from the dugout'), h.cockles && pl(h.cockles, 'cockle', 'cockles')]],
  ['hunt', (h) => h.hunted || 0, (h) => [h.hunted && pl(h.hunted, 'beast brought home', 'beasts brought home')]],
  ['larder', (h) => (h.cheese || 0) + Math.round((h.honey || 0) / 4) + Math.round((h.copse || 0) / 10), (h) => [h.cheese && pl(h.cheese, 'round of cheese', 'rounds of cheese'), h.honey && `${h.honey} honey`, h.copse && `${h.copse} timber from the coppice`]],
  ['play', (h) => (h.bows || 0) + (h.snowmen || 0), (h) => [h.bows && pl(h.bows, 'rainbow', 'rainbows'), h.snowmen && pl(h.snowmen, 'snowman', 'snowmen')]],
];
// the two strips: rows, canvas, caption, cell colour, the class put on the year it jumps to, and its words
const STRIPS = {
  hard: { rows: HARD, cv: 'hband', cap: 'hbcap', rgb: '224,96,90', cls: 'hl', none: 'nothing went wrong',
    head: (t) => `hard years · darker red is worse · the last column is this year so far, filling as it goes · the framed year was the hardest${(w.hist.yearly || []).some((h) => h.sp) ? ' · the bar beneath marks spells: blue wet, pale hard winters, sand dry, green long summers' : ''}: ${t}` },
  good: { rows: GOOD, cv: 'gband', cap: 'gbcap', rgb: '89,240,139', cls: 'gl', none: 'nothing much to remember',
    head: (t) => `good years · brighter green is better · the framed year was the best: ${t}` },
};
const sb = { hard: null, good: null }; // layout of each drawn strip, for hover and click
const SPELL_ORD = ['', 'the first year', 'the second year', 'the third year', 'the fourth year', 'the fifth year', 'the sixth year', 'the seventh year'];
const SPELL_BAND = 4; // px under the strip: a coloured bar under the years of each spell (hard winters, wet, dry, long summers)
const spellWords = (h) => (h.sp && S.SPELLS[h.sp] ? ` · <span class="m">in ${S.SPELLS[h.sp].name}</span>` : '');
function stripScore(rows, yearly) {
  // each kind counts from 0 (its quietest year) to 1 (its biggest); a year's score is the sum
  const mx = rows.map(([, f]) => Math.max(0, ...yearly.map(f)));
  return yearly.map((h) => rows.reduce((a, [, f], i) => a + (mx[i] ? f(h) / mx[i] : 0), 0));
}
// the year so far: how much of it is gone, and what the harvest has brought in yet
const soFar = (h) => `<b>Year ${h.y} so far</b> · ${Math.round(h.fr * 100)}% of the year gone · ${h.pop} people · ${h.harvest ? `${h.harvest.toLocaleString()} grain harvested` : 'the harvest not in yet'}`;
function stripText(k, h) {
  const xs = STRIPS[k].rows.flatMap(([, , d]) => d(h)).filter(Boolean);
  return `${h.now ? soFar(h) : `<b>Year ${h.y}</b> · ${h.pop} people · ${h.harvest} grain harvested`}${spellWords(h)}<br>${xs.length ? esc(xs.join(' · ')) : STRIPS[k].none}`;
}
// The finished years plus the one still running (now, with fr the share of it gone), so each strip ends in a live
// column built by the same yearRow the sim writes at New Year. It is read-only: nothing in the world changes.
let yrs = [], stripHover = false, stripDay = -1;
function stripYears() {
  const yearly = w.hist.yearly || [], c = S.clock(w.t), last = yearly[yearly.length - 1];
  if (!last || c.year <= last.y) return yearly;
  return [...yearly, { ...S.yearRow(w, c.year), now: true, fr: Math.max(0.03, (c.doy + c.hour / S.HOURS_PER_DAY) / S.DAYS_PER_YEAR) }];
}
function drawHardYears() { yrs = stripYears(); drawStrip('hard'); drawStrip('good'); drawFood(); }

// ---------- the food ledger: what came into the stores each year (up) and where it went (down) ----------
// greens for what came in, white for what was eaten or used, red for what was lost to rot, rats and thieves
const LED_IN = [['h', 'harvest', 0.9], ['f', 'fish', 0.62], ['w', 'wild food and cockles', 0.45], ['m', 'meat', 0.32], ['k', 'milk', 0.2]];
const LED_OUT = [['e', 'eaten', '232,232,232', 0.5], ['a', 'brewed', '232,232,232', 0.3], ['x', 'feasts', '232,232,232', 0.3], ['s', 'put by in the houses', '232,232,232', 0.22],
  ['g', 'gifts and trade', '232,232,232', 0.22], ['d', 'fed to goats and dogs', '232,232,232', 0.16], ['r', 'rotted', '224,96,90', 0.85], ['t', 'to rats', '224,96,90', 0.6], ['b', 'stolen or burnt', '224,96,90', 0.42]];
const ledSum = (L, rows) => rows.reduce((a, [k]) => a + Math.max(0, L[k] || 0), 0);
const ledLost = (L) => (L.r || 0) + (L.t || 0) + (L.b || 0);
function ledText(h) {
  const L = h.led, n = (v) => Math.round(v).toLocaleString();
  const ins = LED_IN.filter(([k]) => L[k] > 0).map(([k, nm]) => `${n(L[k])} ${nm}`);
  const outs = LED_OUT.filter(([k]) => L[k] > 0).map(([k, nm]) => `${n(L[k])} ${nm}`);
  const out = ledSum(L, LED_OUT), lost = ledLost(L);
  return `<b>Year ${h.y}${h.now ? ' so far' : ''}</b> · ${h.pop} people · ${n(ledSum(L, LED_IN))} food in, ${n(out)} out${out ? `, <span class="${lost * 10 >= out ? 'bad' : 'm'}">${Math.round((lost / out) * 100)}% of it lost</span>` : ''} · ${n(h.food)} ${h.now ? 'in the stores now' : 'left in the stores'}<br>`
    + `${esc(ins.join(' · '))}<br>${esc(outs.join(' · '))}`;
}
function drawFood() {
  const cvs = $('fband'), cap = $('fbcap'), yearly = yrs, has = yearly.filter((h) => h.led);
  cvs.hidden = cap.hidden = !has.length; sb.food = null;
  if (cvs.hidden) return;
  const W = (cvs.width = cvs.clientWidth * dpr), H = (cvs.height = cvs.clientHeight * dpr), g = cvs.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.font = `${Math.round(10 * dpr)}px "Share Tech Mono", monospace`; g.textBaseline = 'middle'; g.textAlign = 'left';
  const L = Math.ceil(g.measureText('harvest  ').width) + 4 * dpr, n = yearly.length, cw = (W - L) / n; // lines up with the strips above
  const pad = cw > 4 * dpr ? Math.min(2 * dpr, cw * 0.25) : 0, mid = Math.round(H / 2);
  const mx = Math.max(1, ...has.map((h) => Math.max(ledSum(h.led, LED_IN), ledSum(h.led, LED_OUT))));
  const sc = (mid - 2 * dpr) / mx;
  g.fillStyle = '#8a8f98'; g.fillText('in', 0, mid / 2); g.fillText('out', 0, mid + mid / 2);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(L, mid, W - L, Math.max(1, Math.round(dpr / 2)));
  yearly.forEach((h, i) => {
    if (!h.led) return;
    const x = Math.round(L + i * cw), bw = Math.max(1, Math.round(cw - pad));
    let y = mid;
    for (const [k, , a] of LED_IN) { const v = Math.max(0, h.led[k] || 0) * sc; if (!v) continue; g.fillStyle = `rgba(89,240,139,${a})`; g.fillRect(x, y - v, bw, v); y -= v; }
    y = mid + 1;
    for (const [k, , rgb, a] of LED_OUT) { const v = Math.max(0, h.led[k] || 0) * sc; if (!v) continue; g.fillStyle = `rgba(${rgb},${a})`; g.fillRect(x, y, bw, v); y += v; }
  });
  sb.food = { L, cw, n };
  foodCap(-1);
}
function foodCap(i) {
  const yearly = w.hist.yearly || [], h = i >= 0 ? yrs[i] : null;
  if (h && h.led) { $('fbcap').innerHTML = ledText(h); return; }
  const last = [...yearly].reverse().find((r) => r.led);
  if (!last) return;
  const out = ledSum(last.led, LED_OUT), lost = ledLost(last.led);
  $('fbcap').innerHTML = `where the food went · what came in stands above the line, what went out hangs below · red was lost to rot, rats and thieves`
    + `<br><b>last year</b> ${Math.round(ledSum(last.led, LED_IN)).toLocaleString()} in, ${Math.round(out).toLocaleString()} out${out ? `: ${Math.round(((last.led.e || 0) / out) * 100)}% eaten, ${Math.round((lost / out) * 100)}% lost` : ''}`;
}
function drawStrip(k) {
  const S0 = STRIPS[k], cvs = $(S0.cv), cap = $(S0.cap), yearly = yrs;
  cvs.hidden = cap.hidden = (w.hist.yearly || []).length < 2; sb[k] = null;
  if (cvs.hidden) return;
  const rows = S0.rows, RH = 9 * dpr, GAP = 2 * dpr, band = yearly.some((h) => h.sp) ? SPELL_BAND * dpr : 0;
  cvs.style.height = `${(rows.length * (RH + GAP) + band) / dpr}px`;
  const W = (cvs.width = cvs.clientWidth * dpr), H0 = rows.length * (RH + GAP), H = (cvs.height = H0 + band);
  const g = cvs.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.font = `${Math.round(10 * dpr)}px "Share Tech Mono", monospace`; g.textBaseline = 'middle'; g.textAlign = 'left';
  // the same label width on both strips, so their year columns line up
  const L = Math.ceil(g.measureText('harvest  ').width) + 4 * dpr, n = yearly.length, cw = (W - L) / n;
  const pad = cw > 4 * dpr ? Math.min(GAP, cw * 0.25) : 0;
  rows.forEach(([label, f], r) => {
    const y0 = r * (RH + GAP), vals = yearly.map(f), mx = Math.max(0, ...vals);
    g.fillStyle = '#8a8f98'; g.fillText(label, 0, y0 + RH / 2);
    vals.forEach((v, i) => {
      const x = L + i * cw, t = mx ? Math.sqrt(v / mx) : 0, bw = Math.max(1, Math.round(cw - pad));
      const fr = yearly[i].now ? yearly[i].fr : 1; // this year's cell fills from the bottom as the year goes by
      if (fr < 1) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(Math.round(x), y0, bw, RH); }
      if (!v && fr < 1) return;
      const h = Math.max(dpr, Math.round(RH * fr));
      g.fillStyle = v ? `rgba(${S0.rgb},${(0.15 + 0.85 * t).toFixed(3)})` : 'rgba(255,255,255,0.05)';
      g.fillRect(Math.round(x), y0 + RH - h, bw, h);
    });
  });
  // the framed year is picked from finished years only: half a year is no match for a whole one
  const done = yearly.filter((h) => !h.now).length, sc = stripScore(rows, yearly).slice(0, done), top = sc.indexOf(Math.max(...sc));
  // a thin white frame round the hardest (or best) year so far
  g.strokeStyle = '#e8e8e8'; g.lineWidth = dpr;
  g.strokeRect(Math.round(L + top * cw) + dpr / 2, dpr / 2, Math.max(1, Math.round(cw - pad)) - dpr, H0 - GAP - dpr);
  // spells of years: an unbroken bar in the spell's colour under its run of years (hover a year for its name)
  if (band) {
    const by = H0 + Math.round(dpr / 2), bh = Math.max(dpr, band - 2 * dpr);
    yearly.forEach((h, i) => {
      const sp = h.sp && S.SPELLS[h.sp];
      if (!sp) return;
      g.fillStyle = `rgba(${sp.rgb},${h.now ? 0.45 : 0.8})`;
      g.fillRect(Math.round(L + i * cw), by, Math.ceil(cw), bh);
    });
  }
  sb[k] = { L, cw, n, top };
  stripCap(k, -1);
}
function stripCap(k, i) {
  const yearly = yrs, b = sb[k];
  if (!b) return;
  const h = yearly[i >= 0 ? i : b.top];
  if (!h) return;
  $(STRIPS[k].cap).innerHTML = i >= 0 ? stripText(k, h) : STRIPS[k].head(stripText(k, h).replace(/<br>/, ' — '));
}
function stripAt(k, e) {
  const b = sb[k];
  if (!b) return -1;
  const x = e.offsetX * dpr - b.L;
  return x < 0 ? -1 : Math.min(b.n - 1, Math.floor(x / b.cw));
}
function stripGo(k, i) {
  const h = yrs[i], el = h && $(`hy${h.y}`);
  if (!el) return;
  for (const o of document.querySelectorAll('.yr.hl, .yr.gl')) o.classList.remove('hl', 'gl');
  el.classList.add(STRIPS[k].cls);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function showHistory(on) {
  $('hist').hidden = !on; $('histbtn').classList.toggle('on', on);
  if (on) { $('sky').hidden = true; $('skybtn').classList.remove('on'); showFamilies(false); drawHistory(); }
}

// ---------- families: everyone who has lived on the island, line by line ----------
// Built from the living, the burying ground and the roll of names (graves that have sunk, islanders who sailed away).
function kinFolk() {
  const all = new Map();
  for (const r of w.roll || []) all.set(r.id, { ...r, live: false });
  for (const g of w.graves || []) all.set(g.id, { id: g.id, n: g.n, x: g.x, b: g.b, d: g.d, why: g.why, m: g.m, f: g.f, pt: g.pt, by: g.by, live: false });
  for (const p of w.people) if (!p.dead) all.set(p.id, { id: p.id, n: p.name, x: p.sex, b: p.born, d: null, m: p.mother, f: p.father, pt: p.partner, by: S.byname(p), live: true });
  const has = (id) => id != null && all.has(id);
  const mates = new Map(), under = new Map();
  const add = (m, k, v) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(v)) m.get(k).push(v); };
  for (const o of all.values()) {
    if (has(o.pt)) { add(mates, o.id, o.pt); add(mates, o.pt, o.id); }
    if (has(o.m) && has(o.f)) { add(mates, o.m, o.f); add(mates, o.f, o.m); }
  }
  const root = (o) => !has(o.m) && !has(o.f);
  // a settler (or a bride from the far isle) is shown beside the partner they married, not as a line of their own
  const host = new Map(), ids = [...all.keys()].sort((a, b) => a - b);
  for (const id of ids) {
    const o = all.get(id);
    if (!root(o)) continue;
    const ms = (mates.get(id) || []).map((i) => all.get(i));
    const q = ms.find((q) => !root(q)) || ms.find((q) => root(q) && q.id < id && !host.has(q.id));
    if (q) host.set(id, q.id);
  }
  const isHead = (id) => has(id) && !host.has(id);
  const kids = [...all.values()].filter((o) => !root(o)).sort((a, b) => a.b - b.b || a.id - b.id);
  for (const c of kids) {
    const at = isHead(c.m) ? c.m : isHead(c.f) ? c.f : host.get(c.m) ?? host.get(c.f);
    if (at != null) add(under, at, c.id);
  }
  const roots = ids.filter((id) => root(all.get(id)) && !host.has(id));
  return { all, mates, under, roots, host };
}
function drawFamilies(focus) {
  if (!w) return;
  const { all, mates, under, roots, host } = kinFolk(), yr = (t) => S.clock(Math.max(0, t)).year;
  const age = (o) => Math.floor(((o.live ? w.t : o.d) - o.b) / S.TICKS_PER_YEAR);
  const name = (o) => o.live ? `<a data-kid="${o.id}"${o.id === follow ? ' class="on"' : ''}>${esc(o.n)}</a>` : `<span class="dead">${esc(o.n)}</span>`;
  const note = (o) => o.live ? `<span class="m">${age(o)}</span>`
    : /sailed/.test(o.why || '') ? `<span class="m">sailed to the far isle Y${yr(o.d)}, aged ${age(o)}</span>`
    : `<span class="m" title="${esc(o.why || '')}">† Y${yr(o.d)}, aged ${age(o)}</span>`;
  const person = (o) => `${name(o)}${o.by ? ` <span class="by">${esc(o.by)}</span>` : ''} ${note(o)}`;
  let deep = 0;
  const live = new Map(); // id -> living people in this branch, partners included
  const count = (id, seen) => {
    if (seen.has(id)) return 0; seen.add(id);
    let n = all.get(id).live ? 1 : 0;
    for (const m of mates.get(id) || []) if (host.get(m) === id && all.get(m).live) n++;
    for (const c of under.get(id) || []) n += count(c, seen);
    live.set(id, n); return n;
  };
  const node = (id, d, seen) => {
    if (seen.has(id)) return ''; seen.add(id);
    deep = Math.max(deep, d + 1);
    const o = all.get(id), ms = (mates.get(id) || []).map((i) => all.get(i));
    const line = `<div class="kn" id="kn${id}">${person(o)}${ms.map((q) => ` <span class="amp">&amp;</span> ${person(q)}`).join('')}</div>`;
    const cs = (under.get(id) || []).map((c) => node(c, d + 1, seen)).filter(Boolean);
    return line + (cs.length ? `<div class="kc">${cs.map((h) => `<div class="kb">${h}</div>`).join('')}</div>` : '');
  };
  const lines = roots.map((id) => ({ id, n: count(id, new Set()) }));
  const seen = new Set();
  const block = (l) => {
    const o = all.get(l.id), ms = (mates.get(l.id) || []).map((i) => all.get(i).n);
    const t = `The line of ${[o.n, ...ms].map(esc).join(' &amp; ')}`;
    return `<div class="kl${l.n ? '' : ' ended'}"><div class="hd">${t}${l.n ? ` · ${l.n} living` : ' · ended'}</div>${node(l.id, 0, seen)}</div>`;
  };
  const alive = lines.filter((l) => l.n).sort((a, b) => b.n - a.n || a.id - b.id), gone = lines.filter((l) => !l.n);
  let html = alive.map(block).join('');
  if (gone.length) html += `<div class="kl"><div class="hd">Lines that have ended</div></div>` + gone.map(block).join('');
  const living = w.people.filter((p) => !p.dead).length;
  $('khd').textContent = `Families of ${w.name}`;
  $('ktree').innerHTML = html;
  $('ksub').textContent = `${living} living · ${all.size - living} remembered · ${deep} generation${deep === 1 ? '' : 's'} · click a name to follow them`;
  if (focus != null) {
    const el = $('kn' + focus);
    if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'center' }); }
  }
}
function showFamilies(on, focus) {
  $('kin').hidden = !on; $('kinbtn').classList.toggle('on', on);
  if (on) { $('sky').hidden = true; $('skybtn').classList.remove('on'); $('hist').hidden = true; $('histbtn').classList.remove('on'); drawFamilies(focus); }
}

// ---------- the sky: discoveries as constellations ----------
function drawSky() {
  const cvs = $('skyc'), g = cvs.getContext('2d');
  const W = (cvs.width = cvs.clientWidth * dpr), H = (cvs.height = cvs.clientHeight * dpr);
  g.fillStyle = '#020308'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(200,210,255,${(S.hash(i, 9, 2) * 0.5).toFixed(2)})`; g.fillRect(S.hash(i, 1, 2) * W, S.hash(i, 2, 2) * H, dpr, dpr); }
  const ids = Object.keys(S.TECHS);
  const pos = {};
  ids.forEach((id, i) => { pos[id] = { x: W * (0.2 + 0.6 * S.hash(i, 21, 7)), y: H * (0.2 + 0.6 * S.hash(i, 22, 7)) }; });
  // tidy layout: a gentle arc by depth
  const depth = (id) => (S.TECHS[id].req.length ? 1 + Math.max(...S.TECHS[id].req.map(depth)) : 0);
  const byD = {}; ids.forEach((id) => (byD[depth(id)] ||= []).push(id));
  const D = Object.keys(byD).length;
  for (const [d, list] of Object.entries(byD)) list.forEach((id, k) => {
    pos[id] = { x: W * (0.15 + 0.7 * ((+d + 0.5) / D)), y: H * (0.18 + 0.64 * ((k + 0.5) / list.length)) + (S.hash(k, +d, 4) - 0.5) * H * 0.12 };
  });
  g.lineWidth = dpr;
  for (const id of ids) for (const r of S.TECHS[id].req) {
    const lit = w.techs.includes(id) && w.techs.includes(r);
    g.strokeStyle = lit ? 'rgba(89,240,139,0.7)' : 'rgba(255,255,255,0.18)';
    g.beginPath(); g.moveTo(pos[r].x, pos[r].y); g.lineTo(pos[id].x, pos[id].y); g.stroke();
  }
  g.font = `${Math.round(13 * dpr)}px "Share Tech Mono", monospace`; g.textAlign = 'center';
  for (const id of ids) {
    const { x, y } = pos[id], lit = w.techs.includes(id);
    const col = lit ? '#59f08b' : '#666';
    g.fillStyle = col;
    const r = 5 * dpr;
    g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x + r * 0.4, y - r * 0.4); g.lineTo(x + r * 2, y); g.lineTo(x + r * 0.4, y + r * 0.4);
    g.lineTo(x, y + r * 2); g.lineTo(x - r * 0.4, y + r * 0.4); g.lineTo(x - r * 2, y); g.lineTo(x - r * 0.4, y - r * 0.4); g.fill();
    if (lit) { const gg = g.createRadialGradient(x, y, 0, x, y, r * 4); gg.addColorStop(0, 'rgba(89,240,139,0.35)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); }
    g.fillStyle = lit ? '#e8e8e8' : '#777'; g.fillText(S.TECHS[id].name, x, y + r * 4.2);
    g.font = `${Math.round(11 * dpr)}px "Share Tech Mono", monospace`;
    g.fillStyle = lit ? 'rgba(89,240,139,0.75)' : '#555';
    g.fillText(lit ? gameWhen(id) : 'not yet learned', x, y + r * 4.2 + 14 * dpr);
    g.font = `${Math.round(13 * dpr)}px "Share Tech Mono", monospace`;
  }
  cvs.onmousemove = (e) => {
    const r = cvs.getBoundingClientRect(), mx = (e.clientX - r.left) * dpr, my = (e.clientY - r.top) * dpr;
    const hit = ids.find((id) => Math.hypot(pos[id].x - mx, pos[id].y - my) < 18 * dpr);
    if (!hit) { $('skytip').textContent = 'Each star is something the islanders have learned. New stars appear when spare power reaches the island.'; return; }
    const T = S.TECHS[hit], lit = w.techs.includes(hit);
    $('skytip').innerHTML = `${esc(T.name)}: ${esc(T.desc)}<div class="m">${T.added ? 'came to the island ' + esc(realWhen(T.added)) + ' · ' : ''}${lit ? 'learned ' + esc(gameWhen(hit, true)) : 'not learned yet'}</div>`;
  };
}

// ---------- boot ----------
// ---------- live: diaries, bubbles, what's coming, while you were away, new rules ----------
// Render-only. Nothing here is saved to the world or changes what happens on the island.

// Diaries: what each islander has been doing since this page was opened, one line per change of task.
const diaries = new Map(); // id -> [{ t, text }]
const DIARY_MAX = 10;
let ledgerSeen = -1; // tick of the last grain-between-houses note copied into the diaries
function noteDiaries() {
  const L = w.hh && w.hh.nt; // lent, given, paid back, turned away: one line in the diary of each side
  if (L && L.length) {
    if (ledgerSeen < 0) ledgerSeen = L[L.length - 1][1];
    for (const [id, t, text] of L) {
      if (t <= ledgerSeen) continue;
      const d = diaries.get(id) || [];
      d.push({ t, text });
      if (d.length > DIARY_MAX) d.shift();
      diaries.set(id, d);
    }
    ledgerSeen = Math.max(ledgerSeen, L[L.length - 1][1]);
  }
  for (const p of w.people) {
    const d = diaries.get(p.id) || [], text = doing(p);
    if (!d.length || d[d.length - 1].text !== text) {
      d.push({ t: w.t, text });
      if (d.length > DIARY_MAX) d.shift();
      diaries.set(p.id, d);
    }
  }
}
const hh = (t) => String(S.clock(t).hour).padStart(2, '0') + ':00';
function diaryHtml(p) {
  const d = diaries.get(p.id);
  if (!d || d.length < 2) return '';
  const day = (t) => { const c = S.clock(t); return `${S.SEASONS[c.season]} ${c.dos}`; };
  let last = '';
  const rows = [...d].reverse().map((e) => {
    const dl = day(e.t), head = dl !== last ? `${dl} ` : ''; last = dl;
    return `<div class="dy"><span class="when">${esc(head)}${hh(e.t)}</span>${esc(e.text)}</div>`;
  });
  return `<div class="diary"><div class="m">since you started watching</div>${rows.join('')}</div>`;
}

// Bubbles: a line over the head of whoever you follow, and now and then over someone at work.
const chatter = []; // { id, until }
let nextChat = 0;
function drawBubbles(now) {
  if (!w || !lastShown.length) return;
  if (view.s * TILE < 14 * dpr) return; // too far out to read
  const byId = new Map(lastShown.map((o) => [o.p.id, o]));
  for (let i = chatter.length - 1; i >= 0; i--) if (now > chatter[i].until || !byId.has(chatter[i].id)) chatter.splice(i, 1);
  if (now > nextChat) {
    nextChat = now + 3500 + Math.random() * 4000;
    const pool = lastShown.filter((o) => o.p.id !== follow && !chatter.some((c) => c.id === o.p.id) && onScreen(o));
    if (pool.length && chatter.length < 2) chatter.push({ id: pool[Math.floor(Math.random() * pool.length)].p.id, until: now + 4500 });
  }
  for (const c of chatter) { const o = byId.get(c.id); bubble(o, short(doing(o.p)), 0.85); }
  const f = follow != null && byId.get(follow);
  if (f) bubble(f, doing(f.p), 1, true);
}
// where a spot on the map falls on the canvas, in whichever look is up; `lift` raises it that many map pixels
function screenOf(x, y, lift = 0) {
  return isoOn && !thenOn ? [isoX(x, y), isoY(x, y, (lift / TILE) * 1.6)] : [view.ox + x * TILE * view.s, view.oy + (y * TILE - lift) * view.s];
}
function onScreen(o) {
  const [x, y] = screenOf(o.x, o.y);
  return x > 40 * dpr && x < cv.width - 40 * dpr && y > 80 * dpr && y < cv.height - 40 * dpr;
}
const short = (t) => (t.length > 30 ? t.split(/ (?:by|at|with|from|for|to|in|on|over|between) /)[0] : t).slice(0, 34);
function bubble(o, text, alpha, strong) {
  const fs = Math.round(11 * dpr), pad = 4 * dpr;
  ctx.font = `${fs}px "Share Tech Mono", monospace`; ctx.textAlign = 'center';
  const at = screenOf(o.x, o.y, 6), sx = Math.round(at[0]), sy = Math.round(at[1]) - 6 * dpr;
  const tw = ctx.measureText(text).width, bw = tw + pad * 2, bh = fs + pad * 1.6;
  const bx = Math.max(4 * dpr, Math.min(cv.width - bw - 4 * dpr, sx - bw / 2)), by = sy - bh;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(2,4,9,0.86)'; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = strong ? '#59f08b' : 'rgba(232,232,232,0.7)'; ctx.lineWidth = dpr;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  ctx.beginPath(); ctx.moveTo(sx - 3 * dpr, by + bh); ctx.lineTo(sx, by + bh + 4 * dpr); ctx.lineTo(sx + 3 * dpr, by + bh); ctx.fillStyle = 'rgba(2,4,9,0.86)'; ctx.fill();
  ctx.fillStyle = strong ? '#e8e8e8' : '#cfd3d8'; ctx.fillText(text, bx + bw / 2, by + bh - pad * 0.9);
  ctx.globalAlpha = 1;
}

// Coming up: a private copy of the island is played a few hours ahead (the same rules give the same future),
// and the notable things in it are shown, with deaths left out and raids only hinted at.
const AHEAD = 2160; // ticks = 6 real hours
let soon = [], forecastAt = -Infinity, forecasting = false;
function realIn(t) {
  const m = Math.max(0, Math.round(((t - nowTickF()) * S.TICK_MS) / 60000));
  return m < 1 ? 'now' : m < 60 ? `in ${m}m` : `in ${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}
function omen(e) {
  const x = e.text;
  if (e.k === 'death' || /\b(dies|died|dead|drown|buried|is gone|never comes back)\b/i.test(x)) return null;
  if (/raider|dugout comes|granary door|creeps up to empty/i.test(x)) return { text: 'the dogs are restless at night', cls: 'bad' };
  if (e.k === 'birth') return { text: (x.match(/^(.+?) welcome/) || [])[1] ? `a baby for ${x.match(/^(.+?) welcome/)[1]}` : 'a baby is coming', cls: 'love' };
  if (e.k === 'love') return { text: 'a wedding', cls: 'love' };
  if (/squall/i.test(x)) return { text: 'a squall out at sea', cls: 'bad' };
  if (e.k === 'major') return { text: 'something big is coming', cls: 'maj' };
  if (/midsummer/i.test(x) && /fire|dance/i.test(x)) return { text: 'the midsummer fire', cls: 'fest' };
  if (/longest night/i.test(x)) return { text: 'the longest night', cls: 'fest' };
  if (/harvest home/i.test(x) && e.k !== 'bad') return { text: 'the harvest home', cls: 'fest' };
  if (/black clouds|storm/i.test(x) && e.k === 'bad') return { text: 'a storm', cls: 'bad' };
  if (/fog rolls/i.test(x)) return { text: 'fog off the sea', cls: 'm' };
  if (/runs up on the beach by day|in broad day a dugout comes in/i.test(x)) return { text: 'newcomers from the far isle', cls: 'good' };
  if (/market|trestle/i.test(x) && e.k !== 'bad') return { text: 'market day', cls: 'fest' };
  if (/jetty|lean-to|word comes over with the boat|string of amber/i.test(x) && e.k !== 'bad') return { text: 'trade at the jetty', cls: 'good' };
  if (/far isle|boat .*(fire|beach)|guests/i.test(x) && e.k !== 'bad') return { text: 'guests from the far isle', cls: 'good' };
  if (/first snow|snow falls/i.test(x)) return { text: 'the first snow', cls: 'm' };
  return null;
}
function forecast() {
  if (forecasting || !w || document.hidden) return;
  forecasting = true;
  const f = S.migrate(JSON.parse(JSON.stringify(w))), start = f.t, end = start + AHEAD, found = [], seen = new Set();
  let scanned = start;
  const chunk = () => {
    S.advanceTo(f, Math.min(end, f.t + 144), []);
    for (const e of f.log) if (e.t > scanned) {
      const o = omen(e);
      if (o && !seen.has(o.text)) { seen.add(o.text); found.push({ t: e.t, ...o }); }
    }
    scanned = f.t;
    if (f.t < end && found.length < 6) setTimeout(chunk, 30);
    else { soon = found; forecasting = false; forecastAt = performance.now(); drawSoon(); }
  };
  setTimeout(chunk, 0);
}
function nextSeason() {
  const c = S.clock(w.t), per = S.TICKS_PER_YEAR / 4, t0 = Math.floor(w.t / per + 1) * per;
  return { t: t0, text: `${['Spring', 'Summer', 'Autumn', 'Winter'][(c.season + 1) % 4]} begins`, cls: 'm' };
}
function drawSoon() {
  const el = $('soon');
  if (!w || demo) { el.hidden = true; return; }
  const items = soon.filter((o) => o.t > w.t).slice(0, 3);
  const ns = nextSeason();
  if (items.length < 3 && !items.some((o) => o.t > ns.t)) items.push(ns);
  items.sort((a, b) => a.t - b.t);
  el.innerHTML = '<span class="m">coming up</span> ' + items.map((o) => `<span class="${o.cls}">${esc(o.text)}</span> <span class="m">${realIn(o.t)}</span>`).join(' <span class="m">·</span> ');
  el.hidden = false;
}

// While you were away: on return, what happened since your last visit, and what's new in the rules.
const SEEN_KEY = 'island.seen';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || 'null'); } catch { return null; } },
  set(v) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(v)); } catch {} },
};
let lastSeen = null, awayShown = false, nProg = null;
function saveSeen() { if (w && !demo && w.t >= S.tickAt(w, Date.now()) - 2) store.set({ t: w.t, at: Date.now(), pop: w.people.length, prog: nProg ?? (lastSeen && lastSeen.prog) ?? 0 }); }
const AWAY_KINDS = { major: 3, birth: 2, death: 2, love: 1, bad: 1 };
async function showAway() {
  awayShown = true;
  if (demo) return;
  try { const r = await fetch('progress.json', { cache: 'no-store' }); if (r.ok) { progress = await r.json(); nProg = progress.length; } } catch {}
  if (!lastSeen) return saveSeen(); // first visit: nothing to catch up on yet
  const news = progress && lastSeen.prog != null && progress.length > lastSeen.prog ? progress.slice(lastSeen.prog) : [];
  const ticks = w.t - lastSeen.t;
  if (ticks < 60 && !news.length) return; // under ten real minutes and nothing new
  const ev = w.log.filter((e) => e.t > lastSeen.t && AWAY_KINDS[e.k]);
  const picked = ev.length > 8 ? ev.filter((e) => AWAY_KINDS[e.k] >= 2).slice(-8) : ev;
  const cut = w.log.length && w.log[0].t > lastSeen.t;
  const mins = Math.round((Date.now() - lastSeen.at) / 60000);
  const away = mins < 60 ? `${mins} minutes` : mins < 2880 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${Math.round(mins / 1440)} days`;
  const days = Math.round(ticks / S.TICKS_PER_DAY), dp = w.people.length - (lastSeen.pop || w.people.length);
  const names = new Map(w.people.map((p) => [p.name, p.id]));
  const linkNames = (t) => esc(t).replace(/\b([A-Z][a-z]+)\b/g, (m) => (names.has(m) ? `<a data-id="${names.get(m)}">${m}</a>` : m));
  const kcls = { major: 'maj', birth: 'good', death: 'm', love: 'love', bad: 'bad' };
  $('away').innerHTML = `<div class="hd">While you were away <span class="x" data-close>✕</span></div>` +
    `<div class="m">${away} for you · ${days === 1 ? '1 day' : `${days} days`} on ${esc(w.name)}${dp ? ` · ${dp > 0 ? '+' : ''}${dp} ${Math.abs(dp) === 1 ? 'islander' : 'islanders'}` : ''}</div>` +
    (picked.length ? picked.map((e) => `<div class="ev ${kcls[e.k]}"><span class="when">${esc(e.s)}</span>${linkNames(e.text)}</div>`).join('') : '<div class="ev m">A quiet spell: the island just got on with things.</div>') +
    (cut ? '<div class="ev m">…and more before that. The History view has it all.</div>' : '') +
    (news.length ? `<div class="news"><div class="m">new on the island</div>${news.slice(-6).map((n) => `<div>✦ ${esc(n.title.replace(/^Add /, ''))}</div>`).join('')}</div>` : '');
  $('away').hidden = false;
}

// New rules: every few minutes, check whether the island's rules or this page have changed since it was opened.
// If so, reload quietly when nobody is in the middle of something; otherwise offer a button.
let pageTag = null, updatePending = false, lastInput = Date.now();
async function tagNow() {
  try {
    const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
    return r.headers.get('etag') || r.headers.get('last-modified');
  } catch { return null; }
}
async function checkUpdate() {
  if (demo || updatePending) return;
  let newer = false;
  try {
    const r = await fetch('world/summary.json', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); if (j.version > S.SIM_VERSION || (j.acts || 0) > (w.spirit ? w.spirit.n : 0)) newer = true; }
  } catch {}
  const tag = await tagNow();
  if (pageTag && tag && tag !== pageTag) newer = true;
  if (!newer) return;
  updatePending = true;
  maybeReload();
}
function busy() { return follow != null || thenOn || !$('hist').hidden || !$('kin').hidden || !$('sky').hidden || !$('away').hidden || Date.now() - lastInput < 90000; }
function maybeReload() {
  if (!updatePending) return;
  if (document.hidden || !busy()) { saveSeen(); location.reload(); return; }
  $('newbtn').hidden = false;
}
function live() { // once per island hour, when caught up
  if (!awayShown) showAway();
  if (!forecasting && (performance.now() - forecastAt > 600000 || (soon.length && soon[0].t <= w.t))) forecast();
  drawSoon();
  if (updatePending) maybeReload();
}
function startLive() {
  lastSeen = store.get();
  tagNow().then((t) => { pageTag = t; });
  setInterval(checkUpdate, 300000);
  setInterval(saveSeen, 60000);
  for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveSeen(); else checkUpdate(); });
  window.addEventListener('pagehide', saveSeen);
  $('newbtn').onclick = () => { saveSeen(); location.reload(); };
  $('away').addEventListener('click', (e) => {
    const a = e.target.closest('[data-id],[data-close]');
    if (!a) return;
    $('away').hidden = true; saveSeen();
    if (a.hasAttribute('data-id')) startFollow(+a.dataset.id);
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('away').hidden) { $('away').hidden = true; saveSeen(); } });
}

async function boot() {
  resize();
  window.addEventListener('resize', () => { resize(); if (w) updatePanels(); if (w && !$('hist').hidden) drawHistChart(); });
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (drag) dragTo(e);
  });
  // a drag pans (and lets go of the camera, though the card stays); a click without a drag picks someone to follow
  const dragTo = (e) => {
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 5 && !drag.moved) return;
    if (!drag.moved) { drag.moved = true; returning = false; if (track) { track = false; drawWho(); } }
    pan.x = drag.px + e.clientX - drag.x; pan.y = drag.py + e.clientY - drag.y; applyView();
  };
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag && e.pointerType !== 'mouse') dragTo(e); });
  cv.addEventListener('pointerup', (e) => {
    const d = drag; drag = null;
    if (!d || d.moved || !w) return;
    const r = cv.getBoundingClientRect();
    const mx = ((e.clientX - r.left) * dpr - view.ox) / (TILE * view.s), my = ((e.clientY - r.top) * dpr - view.oy) / (TILE * view.s);
    let best = null, bd = e.pointerType === 'mouse' ? 0.6 : 1.2;
    if (isoOn && !thenOn) best = isoPick((e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, e.pointerType === 'mouse' ? 1 : 2);
    else for (const o of lastShown) { const dd = Math.hypot(o.x - mx, o.y - 0.2 - my); if (dd < bd) { bd = dd; best = o.p; } }
    if (best) return startFollow(best.id);
    if (follow != null) stopFollow();
    const id = landAt((e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr); // a house or a field: keep its ground ringed
    pinLand(id === landPin ? null : id);
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.35, Math.min(4, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); computeView(); }, { passive: false });
  cv.addEventListener('dblclick', () => { zoom = 1; pan = { x: 0, y: 0 }; if (follow != null) stopFollow(); cam = null; returning = false; computeView(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && thenOn) return showThen(false); if (e.key === 'Escape' && !$('kin').hidden) return showFamilies(false); if (e.key === 'Escape' && !$('hist').hidden) return showHistory(false); if (e.key === 'Escape' && follow != null) return stopFollow(); if (e.key === 'Escape' && landPin != null) pinLand(null); });
  $('land').addEventListener('click', (e) => {
    const a = e.target.closest('[data-id],[data-close]');
    if (a) { if (a.hasAttribute('data-close')) pinLand(null); else startFollow(+a.dataset.id); }
  });
  $('who').addEventListener('click', (e) => {
    const a = e.target.closest('[data-id],[data-close],[data-tree]');
    if (!a) return;
    if (a.hasAttribute('data-tree')) showFamilies(true, +a.dataset.tree);
    else if (a.hasAttribute('data-close')) stopFollow(); else startFollow(+a.dataset.id);
  });
  $('ktree').addEventListener('click', (e) => {
    const a = e.target.closest('[data-kid]');
    if (!a) return;
    showFamilies(false); startFollow(+a.dataset.kid);
  });
  $('kinbtn').onclick = () => showFamilies($('kin').hidden);
  $('lookbtn').onclick = () => setLook(!isoOn);
  spiritSetup();
  $('lookbtn').classList.toggle('on', isoOn); $('app').classList.toggle('diorama', isoOn);
  $('thenbtn').onclick = () => showThen(!thenOn);
  $('kinback').onclick = () => showFamilies(false);
  cv.addEventListener('mouseleave', () => { mouse = null; $('tip').hidden = true; });
  $('histbtn').onclick = () => showHistory($('hist').hidden);
  $('histback').onclick = () => showHistory(false);
  for (const k of Object.keys(STRIPS)) {
    const el = $(STRIPS[k].cv);
    el.onmousemove = (e) => { stripHover = true; stripCap(k, stripAt(k, e)); };
    el.onmouseleave = () => { stripHover = false; stripCap(k, -1); };
    el.onclick = (e) => { const i = stripAt(k, e); if (i >= 0) { stripCap(k, i); stripGo(k, i); } };
  }
  $('fband').onmousemove = (e) => { stripHover = true; foodCap(stripAt('food', e)); };
  $('fband').onmouseleave = () => { stripHover = false; foodCap(-1); };
  $('fband').onclick = (e) => { const i = stripAt('food', e); if (i >= 0) { foodCap(i); stripGo('good', i); } };
  $('skybtn').onclick = () => { if (!$('hist').hidden) showHistory(false); if (!$('kin').hidden) showFamilies(false); $('sky').hidden = !$('sky').hidden; $('skybtn').classList.toggle('on', !$('sky').hidden); if (!$('sky').hidden) { drawSky(); loadProgress(); } };
  $('logbtn').onclick = () => app.classList.toggle('logopen');
  $('res').addEventListener('click', (e) => { if (e.target.closest('[data-more]')) toggleRes(); });
  try {
    const r = await fetch('world/state.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    w = S.migrate(await r.json());
  } catch {
    demo = true;
    const yrs = +(new URLSearchParams(location.search).get('demo') || window.DEMO_YEARS || 12);
    w = S.genesis(DEMO_SEED, Date.now() - yrs * S.TICKS_PER_YEAR * S.TICK_MS - 13.5 * S.TICK_MS);
    $('badge').hidden = false;
    S.advanceTo(w, S.tickAt(w, Date.now()) - 1);
  }
  startLive();
  requestAnimationFrame(frame);
}
boot();
