// Harita motoru: bölüm verisinden (levels.js) oda, kapı, mobilya, çarpışma ve yol ızgarası kurar. Saf mantık => node'da da çalışır.
// Dışa verilenler canlı bağdır: loadLevel() çağrılınca M.ROOMS, M.DOORS ... yeni bölümü gösterir.
import { LEVELS } from './levels.js';
export const H = 3.1, T = 0.1; // varsayılan tavan yüksekliği, yarım duvar kalınlığı
// tür: [en, derinlik, yükseklik, üst yüzey yüksekliği (eşya konabilir) ]
export const SIZE = {
  wardrobe: [1.3, .65, 2.2], bookshelf: [1.6, .4, 2.4], bed: [1.7, 2.1, .6], nightstand: [.5, .42, .6, .6],
  table: [1.3, 3.2, .8, .8], chair: [.48, .5, 1], sofa: [2, .9, .9], armchair: [.9, .9, 1], fireplace: [1.8, .5, 1.45],
  piano: [1.6, .7, 1.3], counter: [2, .65, .95, .95], stove: [.9, .65, 1], tub: [1.7, .8, .6], toilet: [.45, .7, .8],
  sink: [.6, .5, .9], clock: [.6, .45, 2.3], easel: [1, .8, 1.9], crate: [.7, .7, .7, .7], barrel: [.65, .65, .95, .95],
  boiler: [1.4, 1.2, 2.3], fusebox: [.7, .15, 0], console: [1.2, .4, .85, .85], desk: [1.5, .75, .78, .78], crib: [1.2, .7, 1],
  horse: [.4, .9, .8], dollhouse: [.9, .5, 1], coatrack: [.5, .5, 1.8], gramophone: [.5, .5, 1.1], shelf: [1.6, .45, 2],
  candelabra: [.35, .35, 1.5], vanity: [1.1, .5, .8, .8], coffee: [1.1, .6, .42, .42], sideboard: [1.6, .45, .9, .9],
  statue: [.5, .5, 1.9], canvases: [1.3, .35, 1.1],
  // açık hava, köy, maden
  tree: [.4, .4, 6], rock: [1.2, 1, .9], stump: [.6, .6, .5, .5], car: [1.9, 4.3, 1.5], lantern: [.3, .3, 2.6], campfire: [.9, .9, .3], board: [1.5, .16, 2.5], fence: [2.4, .14, 1.1], stonewall: [4, .5, 2.6], stove2: [.7, .6, 1.1], well: [1.3, 1.3, 1], grave: [.7, .25, 1],
  pew: [2.6, .5, 1], altar: [1.8, .7, 1, 1], bell: [1.6, 1.2, 1.1], cliff: [4, 1.6, 4.5], valve: [.8, .35, 1.4], charge: [.8, .2, 0], plunger: [.5, .5, .9], cart: [.95, 1.4, 1.1], support: [.22, .22, 3], shroom: [.3, .3, 0], cage: [2, .1, 0], throne: [.7, .7, 1.4], workbench: [1.6, .6, .85, .85], sled: [.7, 1.3, .4, .4],
};
export let LV, ROOMS, roomById, OPENINGS, DOORS, PROPS, PORTRAITS, PORTRAIT_CAMS, WINDOWS, WALLS, DBOX, SPOTS, HIDES, EXIT, OUT, byId;
export const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || (OUT && x >= 0 && z >= 0 && x <= OUT.x1 && z <= OUT.z1 ? OUT : null);
function put(type, x, z, rot = 0, o = {}) {
  const [w, d, h, top] = SIZE[type], odd = rot & 1, W2 = o.w || w, hw = (odd ? d : W2) / 2, hd = (odd ? W2 : d) / 2;
  const p = { i: PROPS.length, type, x, z, rot, w: W2, d, h, top, x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, room: roomAt(x, z)?.id, ...o };
  p.fx = Math.round(Math.sin(rot * Math.PI / 2)); p.fz = Math.round(Math.cos(rot * Math.PI / 2)); // ön yön
  PROPS.push(p); if (p.id) byId[p.id] = p; return p;
}
function W(type, room, side, t, o) { // duvara yaslı
  const r = roomById[room], d = SIZE[type][1] / 2 + T + .02;
  return side === 'N' ? put(type, t, r.z0 + d, 0, o) : side === 'S' ? put(type, t, r.z1 - d, 2, o) : side === 'W' ? put(type, r.x0 + d, t, 1, o) : put(type, r.x1 - d, t, 3, o);
}
const portrait = (o) => { PORTRAITS.push({ i: PORTRAITS.length, slot: -1, ...o }); };
function P(room, side, t, big = 0, slot = -1, y = 1.72, x = {}) {
  const r = roomById[room], n = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[side], e = T + .035;
  portrait({ room, x: side === 'W' ? r.x0 + e : side === 'E' ? r.x1 - e : t, z: side === 'N' ? r.z0 + e : side === 'S' ? r.z1 - e : t, y, nx: n[0], nz: n[1], yaw: Math.atan2(n[0], n[1]), w: big ? .95 : .62, h: big ? 1.25 : .82, slot, ...x });
}
function board(x, z, rot, slot = -1, big = 1) { // direğe çakılı portre (açık hava / maden)
  const p = put('board', x, z, rot); portrait({ room: p.room || 'out', x: x + p.fx * .1, z: z + p.fz * .1, y: 1.62, nx: p.fx, nz: p.fz, yaw: Math.atan2(p.fx, p.fz), w: big ? .95 : .62, h: big ? 1.25 : .82, slot });
}
const Wi = (room, side, t) => { const r = roomById[room]; return { room, side, x: side === 'W' ? r.x0 + T : side === 'E' ? r.x1 - T : t, z: side === 'N' ? r.z0 + T : side === 'S' ? r.z1 - T : t, rot: { N: 0, W: 1, S: 2, E: 3 }[side] }; };

// ---- çarpışma ----
export const roomSides = r => [['z', r.z0, r.x0, r.x1, 'N'], ['z', r.z1, r.x0, r.x1, 'S'], ['x', r.x0, r.z0, r.z1, 'W'], ['x', r.x1, r.z0, r.z1, 'E']];
export function sideCuts(ax, c, a, b) { // o kenardaki açıklıklar
  return OPENINGS.filter(o => o.ax === ax && Math.abs((ax === 'x' ? o.x : o.z) - c) < .01).map(o => ({ o, m: ax === 'x' ? o.z : o.x })).filter(q => q.m > a && q.m < b).sort((p, q) => p.m - q.m);
}
export const doorBox = d => d.ax === 'x' ? { x0: d.x - .06, x1: d.x + .06, z0: d.z - d.w / 2, z1: d.z + d.w / 2 } : { x0: d.x - d.w / 2, x1: d.x + d.w / 2, z0: d.z - .06, z1: d.z + .06 };
let SOLID, TALL; const buckets = new Map(), key = (i, j) => i * 100 + j;
const NONE = [];
export const solidsNear = (x, z) => buckets.get(key(Math.floor(x), Math.floor(z))) || NONE;
function pushOut(p, b, r) {
  const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
  let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; return; }
  const l = p.x - b.x0, q = b.x1 - p.x, n = p.z - b.z0, s = b.z1 - p.z, m = Math.min(l, q, n, s);
  if (m === l) p.x = b.x0 - r; else if (m === q) p.x = b.x1 + r; else if (m === n) p.z = b.z0 - r; else p.z = b.z1 + r;
}
export function collide(p, r, doors) { // doors: [{o,l}]
  for (let k = 0; k < 3; k++) {
    for (const b of solidsNear(p.x, p.z)) pushOut(p, b, r);
    for (let i = 0; i < DBOX.length; i++) if (!doors[i].o && Math.abs(DOORS[i].x - p.x) < 2 && Math.abs(DOORS[i].z - p.z) < 2) pushOut(p, DBOX[i], r);
  }
}
// ---- görüş ----
const THIN = new Set(['candelabra', 'easel', 'coatrack', 'lantern', 'support', 'board']);
function segBox(ax, az, dx, dz, b) {
  let t0 = 0, t1 = 1;
  for (const [o, d, lo, hi] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return 2; continue; }
    let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return 2;
  }
  return t0;
}
export function rayHit(ax, az, bx, bz, doors, ignore) { // 0..1 ilk çarpma, engel yoksa 1
  let t = 1; const dx = bx - ax, dz = bz - az;
  for (const b of TALL) if (b !== ignore) t = Math.min(t, segBox(ax, az, dx, dz, b));
  for (let i = 0; i < DBOX.length; i++) if (!doors[i].o) t = Math.min(t, segBox(ax, az, dx, dz, DBOX[i]));
  return t;
}
export function rayLow(ax, az, bx, bz) { let t = 1; const dx = bx - ax, dz = bz - az; for (const b of SOLID) if (b.h > .8 && b.h <= 1.5) t = Math.min(t, segBox(ax, az, dx, dz, b)); return t; }
export const los = (ax, az, bx, bz, doors, ignore) => rayHit(ax, az, bx, bz, doors, ignore) >= 1;

// ---- yol bulma (0.25 m ızgara, A*) ----
const C = .25, NR = .33; let NX, NZ, G, FROM, SEEN, stamp = 0; export let free, cost, cellDoor;
const cx = i => (i % NX + .5) * C, cz = i => (Math.floor(i / NX) + .5) * C;
const distBox = (x, z, b) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
export const cellOf = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
export function nearestFree(x, z) {
  const c = cellOf(x, z); if (c >= 0 && free[c]) return c;
  let best = -1, bd = 1e9; const i0 = Math.floor(x / C), j0 = Math.floor(z / C);
  for (let j = Math.max(0, j0 - 8); j <= Math.min(NZ - 1, j0 + 8); j++) for (let i = Math.max(0, i0 - 8); i <= Math.min(NX - 1, i0 + 8); i++) {
    const k = j * NX + i; if (!free[k]) continue; const d = (cx(k) - x) ** 2 + (cz(k) - z) ** 2; if (d < bd) { bd = d; best = k; }
  }
  return best;
}
export const freeAt = (x, z) => { const c = nearestFree(x, z); return c < 0 ? { x, z } : { x: cx(c), z: cz(c) }; };
// Bir hedefe elle uzanılabilecek, yürünebilir en yakın nokta (denetim ve botlar için)
export function standFor(x, z, ign, from, doors, max = 1.7) { let b = null, bd = 1e9; const c0 = Math.ceil(max / C); for (let j = -c0; j <= c0; j++) for (let i = -c0; i <= c0; i++) { const c = cellOf(x + i * C, z + j * C); if (c < 0 || !free[c] || cellDoor[c] >= 0) continue; const px = cx(c), pz = cz(c), d = Math.hypot(px - x, pz - z); if (d > max || !los(px, pz, x, z, doors, ign)) continue; const s = Math.abs(d - .85); if (s < bd && (!from || findPath(from.x, from.z, px, pz, doors))) { bd = s; b = { x: px, z: pz }; } } return b; }
export function findPath(ax, az, bx, bz, doors) {
  const s = nearestFree(ax, az), g = nearestFree(bx, bz); if (s < 0 || g < 0) return null;
  stamp++; const heap = [], gx = g % NX, gz = Math.floor(g / NX);
  const h = i => { const a = Math.abs(i % NX - gx), b = Math.abs(Math.floor(i / NX) - gz); return Math.max(a, b) + .414 * Math.min(a, b); };
  const add = (i, f) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let m = k, a = 2 * k + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (++a < heap.length && heap[a][0] < heap[m][0]) m = a; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return r[1]; };
  G[s] = 0; SEEN[s] = stamp; FROM[s] = -1; add(s, h(s)); const done = new Uint8Array(NX * NZ);
  while (heap.length) {
    const c = pop(); if (c === g) break; if (done[c]) continue; done[c] = 1; const x = c % NX, z = Math.floor(c / NX);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ) continue;
      const n = nz * NX + nx; if (!free[n] || (dx && dz && (!free[z * NX + nx] || !free[nz * NX + x]))) continue;
      const dr = cellDoor[n]; if (dr >= 0 && doors[dr].l) continue;
      const v = G[c] + (dx && dz ? 1.414 : 1) + cost[n] + (dr >= 0 && !doors[dr].o ? 2 : 0);
      if (SEEN[n] !== stamp || v < G[n]) { SEEN[n] = stamp; G[n] = v; FROM[n] = c; add(n, v + h(n)); }
    }
  }
  if (SEEN[g] !== stamp) return null;
  const out = []; for (let c = g; c >= 0; c = FROM[c]) out.push({ x: cx(c), z: cz(c) }); out.reverse();
  const walk = (p, q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .12); for (let k = 1; k < n; k++) { const c = cellOf(p.x + (q.x - p.x) * k / n, p.z + (q.z - p.z) * k / n); if (!free[c] || cellDoor[c] >= 0) return false; } return true; };
  const sm = [out[0]]; let i = 0; while (i < out.length - 1) { let j = Math.min(out.length - 1, i + 24); while (j > i + 1 && !walk(out[i], out[j])) j--; sm.push(out[j]); i = j; }
  return sm;
}
export function randomPoint(rng, room) {
  for (let k = 0; k < 200; k++) { const pool = OUT ? [OUT, OUT, OUT, ...ROOMS] : ROOMS, r = room || pool[Math.floor(rng() * pool.length)], x = r.x0 + rng() * (r.x1 - r.x0), z = r.z0 + rng() * (r.z1 - r.z0), c = cellOf(x, z); if (c >= 0 && free[c] && cellDoor[c] < 0) return { x, z, room: r.id }; }
  return { ...LV.start, room: roomAt(LV.start.x, LV.start.z)?.id };
}
// ---- bölüm yükle ----
export let level = -1;
export function loadLevel(n) {
  if (n === level) return LV; level = n; LV = LEVELS[n];
  ROOMS = LV.rooms.map(r => ({ h: H, trim: 1, ...r })); OUT = LV.outdoor ? { id: 'out', name: LV.outName, x0: 0, z0: 0, x1: LV.w, z1: LV.d, out: 1, floor: 'snow', h: 99 } : null; roomById = Object.fromEntries(ROOMS.map(r => [r.id, r])); if (OUT) roomById.out = OUT;
  OPENINGS = LV.openings; DOORS = OPENINGS.filter(o => o.door); DOORS.forEach((o, i) => o.i = i); EXIT = DOORS.find(o => o.lock === LV.exitLock);
  PROPS = []; PORTRAITS = []; byId = {}; const ctx = { put, W, P, board, fam: (i, f) => { PORTRAITS[i].fam = f; }, cams: () => { PORTRAIT_CAMS = PORTRAITS.length; }, rng: seeded(LV.d * 991 + n), M: { roomAt, get PROPS() { return PROPS; }, get ROOMS() { return ROOMS; }, get OPENINGS() { return OPENINGS; } } }; PORTRAIT_CAMS = 0; LV.portraits(ctx); LV.place(ctx); if (!PORTRAIT_CAMS) PORTRAIT_CAMS = PORTRAITS.length; WINDOWS = LV.windows ? LV.windows(Wi) : [];
  for (const o of DOORS) if (o.lock) byId[o.lock + 'Lock'] = { id: o.lock + 'Lock', x: o.x, z: o.z, fx: o.ax === 'x' ? 1 : 0, fz: o.ax === 'z' ? 1 : 0, d: .12, y: 1.2, virt: 1 };
  HIDES = PROPS.filter(p => p.type === 'wardrobe'); WALLS = [];
  for (const r of ROOMS) for (const [ax, c, a, b] of roomSides(r)) {
    let s = a - T;
    const push = (p, q) => q - p > .01 && WALLS.push(ax === 'x' ? { x0: c - T, x1: c + T, z0: p, z1: q } : { x0: p, x1: q, z0: c - T, z1: c + T });
    for (const { o, m } of sideCuts(ax, c, a, b)) { push(s, m - o.w / 2); s = m + o.w / 2; }
    push(s, b + T);
  }
  if (OUT) WALLS.push({ x0: -1, x1: 0, z0: -1, z1: LV.d + 1 }, { x0: LV.w, x1: LV.w + 1, z0: -1, z1: LV.d + 1 }, { x0: -1, x1: LV.w + 1, z0: -1, z1: 0 }, { x0: -1, x1: LV.w + 1, z0: LV.d, z1: LV.d + 1 });
  DBOX = DOORS.map(doorBox); SOLID = [...WALLS, ...PROPS.filter(p => p.h > 0)]; TALL = [...WALLS, ...PROPS.filter(p => p.h > 1.5 && !THIN.has(p.type))]; buckets.clear();
  for (const b of SOLID) for (let i = Math.floor(b.x0 - .6); i <= b.x1 + .6; i++) for (let j = Math.floor(b.z0 - .6); j <= b.z1 + .6; j++) { const k = key(i, j); (buckets.get(k) || buckets.set(k, []).get(k)).push(b); }
  NX = Math.round(LV.w / C); NZ = Math.round(LV.d / C); const N = NX * NZ; free = new Uint8Array(N); cost = new Uint8Array(N); cellDoor = new Int8Array(N).fill(-1); G = new Float32Array(N); FROM = new Int32Array(N); SEEN = new Int32Array(N); stamp = 0;
  for (let i = 0; i < NX * NZ; i++) {
    const x = cx(i), z = cz(i); let d = 9; for (const b of solidsNear(x, z)) d = Math.min(d, distBox(x, z, b));
    free[i] = d > NR && roomAt(x, z) ? 1 : 0; cost[i] = d < .5 ? 3 : d < .7 ? 1 : 0;
    DBOX.forEach((b, k) => { if (distBox(x, z, b) < .3) cellDoor[i] = k; });
  }
  SPOTS = PROPS.filter(p => p.top && p.type !== 'stove' && !p.notop).map(p => ({ x: p.x + p.fx * (p.d / 2 - .17), z: p.z + p.fz * (p.d / 2 - .17), y: p.top, room: p.room, prop: p.i, rot: p.rot, id: p.id }));
  return LV;
}
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
