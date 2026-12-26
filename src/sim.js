// Host'un çalıştırdığı oyun mantığı. Tek doğruluk kaynağı: W (dünya) + players + mon + stat (heykeller).
// Her kalıcı değişiklik W'ye yazılır ve W'nin TAMAMI yayınlanır; sonradan katılan da aynı yoldan kurulur.
import * as M from './map.js';
export const F = { LIGHT: 1, CROUCH: 2, RUN: 4, FOCUS: 8, HIDE: 16, FRAMED: 32, OUT: 64, MOVE: 128 };
export const COLORS = ['#c9a227', '#a3352c', '#3f6f8f', '#5c7f4a'];
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), PI2 = Math.PI * 2, adiff = (a, b) => Math.abs(((a - b + Math.PI * 5) % PI2) - Math.PI);
export const gustAt = t => t % 40 > 27; // köyde rüzgâr 40 sn'de bir 13 sn uğuldar ve sesleri örter
export const FLARE = 15, START_R = .75;

export class Sim {
  constructor(seed, emit, lvl = 1, mems = []) {
    this.LV = M.loadLevel(lvl); this.rng = mulberry(seed + lvl * 7919); this.emit = emit; this.t = 0; this.players = new Map(); this.dirty = true; const rng = this.rng, L = this.LV;
    this.W = { seed, lvl, step: 0, stepAt: 0, inv: {}, done: {}, placed: 0, flags: {}, doors: M.DOORS.map(d => ({ o: 0, l: d.lock ? 1 : 0 })), items: [], flares: [], mems: [...mems], time: { h: 1 + Math.floor(rng() * 12), m: 5 * Math.floor(rng() * 12) }, fam: [0, 1, 2, 3].sort(() => rng() - .5), over: null, slots: {}, info: {} };
    this.placeItems(); const c = L.mon, s = L.start;
    this.mon = { kind: c?.kind || null, x: s.x, z: 3, yaw: 0, st: 'gone', form: 0, as: null, target: null, until: c ? c.first : 1e9, path: null, pi: 0, repath: 0, goal: null, sus: new Map(), last: null, doorT: 0, doorI: -1, seenT: 0, lonely: 0 };
    this.stat = [];
  }
  get step() { return this.LV.steps[this.W.step]; }
  get prog() { return this.W.step / Math.max(1, this.LV.steps.length - 1) * 4; } // 0..4: gerilim
  get last() { return this.step?.t === 'exit' && !!this.step.time; }
  placeItems() {
    const rng = this.rng, W = this.W, free = [...M.SPOTS], used = {}; const add = (s, k, n) => { free.splice(free.indexOf(s), 1); used[k + s.room] = (used[k + s.room] || 0) + 1; W.items.push({ k, i: W.items.length, x: +s.x.toFixed(2), y: s.y, z: +s.z.toFixed(2), rot: s.rot, n, room: s.room, tk: 0 }); };
    for (const it of this.LV.items) if (it.at) { const s = free.find(s => s.id === it.at); if (s && !(it.k === 'mem' && W.mems.includes(W.lvl))) add(s, it.k, 0); }
    for (const it of this.LV.items) if (!it.at) for (let i = 0; i < it.n; i++) {
      if (it.k === 'mem' && W.mems.includes(W.lvl)) continue;
      const fixed = new Set(this.LV.items.filter(q => q.at).map(q => q.at)), c = free.filter(s => !fixed.has(s.id) && (!it.rooms || it.rooms.includes(s.room)) && !it.not?.includes(s.room)); if (!c.length) continue;
      const lo = Math.min(...c.map(s => used[it.k + s.room] || 0)), b = c.filter(s => (used[it.k + s.room] || 0) === lo); add(b[Math.floor(rng() * b.length)], it.k, i);
    }
  }
  // ---- oyuncular ----
  join(id, name) {
    const used = new Set(Object.values(this.W.slots)); let slot = 0; while (used.has(slot)) slot++; if (slot > 3) return false;
    const a = slot * 1.57, s = this.LV.start; this.W.slots[id] = slot; this.W.info[id] = { name, slot, lives: 0, framed: -1, out: 0 };
    this.players.set(id, { id, slot, x: s.x + Math.sin(a) * START_R, z: s.z + Math.cos(a) * START_R, yaw: 0, pitch: 0, f: 0, mic: 0, hide: -1, grace: 0, focusT: 0, whisper: 0, seenHide: 0 });
    this.spawnStatues(); this.dirty = true; return true;
  }
  spawnStatues() { const S = this.LV.statues; if (!S) return; const n = Math.min(S.at.length, S.n(this.players.size)); while (this.stat.length < n) { const [x, z] = S.at[this.stat.length], c = M.freeAt(x, z); this.stat.push({ i: this.stat.length, x: c.x, z: c.z, hx: c.x, hz: c.z, yaw: this.rng() * 6, up: 0, melt: 0, path: null, pi: 0, re: 0 }); } }
  leave(id) { this.players.delete(id); delete this.W.slots[id]; delete this.W.info[id]; if (this.mon.target === id) this.mon.target = null; if (this.mon.as === id) this.mon.as = null; this.dirty = true; if (this.players.size) this.checkOver(); }
  get solo() { return this.players.size <= 1; }
  info(id) { return this.W.info[id]; }
  alive() { return [...this.players.values()].filter(p => this.info(p.id).framed < 0 && !this.info(p.id).out); }
  input(id, m) {
    const p = this.players.get(id); if (!p) return; const i = this.info(id);
    p.yaw = m[2]; p.pitch = m[3]; p.mic = m[5] || 0;
    if (i.framed >= 0) { p.f = F.FRAMED; if (m[6] >= 0 && m[6] < M.PORTRAIT_CAMS) i.framed = m[6]; return; }
    if (i.out) { p.f = F.OUT; return; }
    if (p.grace > this.t && p.warp && Math.hypot(m[0] - p.x, m[1] - p.z) > 3) return; // serbest kalma ışınlaması henüz istemciye ulaşmadı
    p.warp = 0; p.x = m[0]; p.z = m[1]; p.f = m[4] & (F.LIGHT | F.CROUCH | F.RUN | F.FOCUS | F.MOVE) | (p.hide >= 0 ? F.HIDE : 0);
  }
  near(p, o, r = 2.6) { return dist(p, o) < r; }
  canPay(s) { return Object.entries(s.cost || {}).every(([k, n]) => (this.W.inv[k] || 0) >= (s.partial ? 1 : n)); }
  act(id, a) {
    const p = this.players.get(id), W = this.W; if (!p || W.over) return; const I = this.info(id);
    if (a.a === 'whisper') { // çerçevedeki oyuncu fısıldar: arkadaşını uyarır, canavarı da çeker
      if (I.framed < 0 || p.whisper > this.t) return; p.whisper = this.t + 6; const q = M.PORTRAITS[I.framed];
      this.emit({ e: 'whisper', id, i: I.framed }); this.noise(q.x + q.nx * .8, q.z + q.nz * .8, 11, null, true); return;
    }
    if (I.framed >= 0 || I.out) return; const S = this.step;
    switch (a.a) {
      case 'door': { const d = W.doors[a.i], D = M.DOORS[a.i]; if (!d || !this.near(p, D, 3)) return; if (d.l) { this.emit({ e: 'locked', i: a.i }); this.noise(D.x, D.z, 4, id); return; } if (D.style && d.o) return; this.setDoor(a.i, d.o ? 0 : 1); this.noise(D.x, D.z, p.f & F.CROUCH ? 2 : 5.5, id); break; }
      case 'take': { const it = W.items[a.i]; if (!it || it.tk || !this.near(p, it)) return; it.tk = 1; W.inv[it.k] = (W.inv[it.k] || 0) + 1; if (it.k === 'mem') W.mems.push(W.lvl); this.emit({ e: 'take', k: it.k, n: it.n, id, x: it.x, z: it.z }); this.dirty = true; break; }
      case 'use': { // bölüm verisindeki görev noktası
        const q = M.byId[a.at]; if (S?.t !== 'use' || !S.at.includes(a.at) || W.done[S.id + a.at] || !q || !this.near(p, q, 3.2)) return;
        if (!this.canPay(S)) { this.emit({ e: 'need', id, at: a.at }); return; }
        if (S.partial) { const [k, n] = Object.entries(S.cost)[0]; W.placed += W.inv[k]; W.inv[k] = 0; this.emit({ e: 'put', id, at: a.at, n: W.placed }); this.dirty = true; if (W.placed < n) return; }
        else for (const [k, n] of Object.entries(S.cost || {})) W.inv[k] -= n;
        W.done[S.id + a.at] = 1; if (S.at.length === 1 || S.t === 'use') this.emit({ e: 'used', id, at: a.at, s: S.id }); this.dirty = true; this.noise(q.x, q.z, S.noise || 0, id);
        if (S.at.every(k => W.done[S.id + k])) this.finish(id); break;
      }
      case 'clock':
        if (S?.t !== 'clock' || !this.near(p, M.byId.clock)) return;
        if (a.h % 12 === W.time.h % 12 && a.m === W.time.m) { this.emit({ e: 'chime', ok: 1 }); this.noise(p.x, p.z, 16, id); this.finish(id); } else { this.emit({ e: 'chime', ok: 0 }); this.noise(p.x, p.z, 99, id); } break;
      case 'name': { // aile portresine adını söyle: a.f portre sırası, a.n ad sırası
        const q = M.PORTRAITS.find(q => q.fam === a.f); if (S?.t !== 'name' || !q || W.done['n' + a.f] || !this.near(p, q)) return;
        if (a.n === W.fam[a.f]) { W.done['n' + a.f] = 1; this.emit({ e: 'named', id, f: a.f, ok: 1 }); this.dirty = true; if (S.at.every(k => W.done['n' + k])) this.finish(id); } else { this.emit({ e: 'named', id, f: a.f, ok: 0 }); this.noise(p.x, p.z, 99, id); } break;
      }
      case 'choice': if (S?.t !== 'choice' || !this.near(p, M.byId.throne, 3.2) || !['burn', 'sit', 'name'].includes(a.c) || (a.c === 'name' && [0, 1, 2, 3].some(k => !W.mems.includes(k)))) return; W.over = { win: 1, end: a.c, by: I.name, out: this.players.size, t: Math.round(this.t) }; this.emit({ e: 'over' }); this.dirty = true; break;
      case 'flare': { if (!(W.inv.flare > 0) || !Number.isFinite(a.yaw)) return; W.inv.flare--; const dx = -Math.sin(a.yaw), dz = -Math.cos(a.yaw), k = Math.max(.05, Math.min(1, M.rayHit(p.x, p.z, p.x + dx * 9, p.z + dz * 9, W.doors) - .06)); W.flares = W.flares.filter(f => this.t - f.t < FLARE); W.flares.push({ x: +(p.x + dx * 9 * k).toFixed(2), z: +(p.z + dz * 9 * k).toFixed(2), t: +this.t.toFixed(2) }); this.emit({ e: 'flare', id, x: p.x, z: p.z }); this.dirty = true; break; }
      case 'cough': if ((p.cough || 0) > this.t) return; p.cough = this.t + 5; this.emit({ e: 'cough', id, x: p.x, z: p.z }); this.noise(p.x, p.z, 7, id); break;
      case 'hide': {
        if (p.hide >= 0) { this.unhide(p); break; }
        const h = M.HIDES[a.i]; if (!h || !this.near(p, h) || [...this.players.values()].some(q => q.hide === a.i)) return;
        p.hide = a.i; p.seenHide = this.mon.st === 'chase' && this.mon.target === id && this.t - this.mon.seenT < 1.2 ? 1 : 0; this.emit({ e: 'hide', id, i: a.i }); break;
      }
      case 'free': { const q = this.players.get(a.id), J = q && this.info(a.id); if (!J || J.framed < 0 || !this.near(p, M.PORTRAITS[this.slotFrame(J.slot)])) return; this.release(q, p); this.noise(p.x, p.z, this.mon.kind === 'listener' ? 4 : 8, id); break; }
    }
  }
  slotFrame(s) { return M.PORTRAITS.findIndex(p => p.slot === s); }
  finish(id) { // adım bitti: kapı aç, bayrak koy, canavarı kızdır, sıradakine geç. Bütün yollar buradan geçer.
    const S = this.step, W = this.W, m = this.mon; if (S.set) W.flags[S.set] = 1;
    M.DOORS.forEach((d, i) => { if (S.unlock && d.lock === S.unlock) W.doors[i].l = 0; if (S.open && d.lock === S.open) { W.doors[i].l = 0; W.doors[i].o = 1; } });
    if (S.free) for (const p of this.players.values()) if (this.info(p.id).framed >= 0) this.release(p);
    this.emit({ e: 'step', id, s: S.id }); W.step++; W.stepAt = +this.t.toFixed(2); this.dirty = true;
    if (S.rage && m.kind) { if (this.LV.mon.roam) { if (m.st === 'gone') this.appear(this.farSpot(10), 0); if (this.LV.mon.rageAt) { [m.x, m.z] = this.LV.mon.rageAt; m.path = null; } } else this.appear(this.farSpot(8), 0); m.st = 'rage'; m.until = this.t + 4; }
    if (this.step?.t === 'choice') { const q = M.byId.throne; Object.assign(m, { x: q.x, z: q.z, yaw: Math.atan2(q.fx, q.fz), st: 'sit', form: 0, target: null }); }
  }
  setDoor(i, o) { this.W.doors[i].o = o; this.emit({ e: 'door', i, o }); this.dirty = true; }
  unhide(p) { const h = M.HIDES[p.hide]; if (!h) return; const c = M.freeAt(h.x + h.fx * .75, h.z + h.fz * .75); p.x = c.x; p.z = c.z; p.hide = -1; this.emit({ e: 'unhide', id: p.id, x: p.x, z: p.z }); }
  release(q, by) {
    const J = this.info(q.id), s = M.PORTRAITS[this.slotFrame(J.slot)]; J.framed = -1; q.f = 0; q.grace = this.t + 6; q.warp = 1; q.autoFree = 0;
    if (by) { q.x = by.x; q.z = by.z; } else { const c = M.freeAt(s.x + s.nx * .9, s.z + s.nz * .9); q.x = c.x; q.z = c.z; }
    this.emit({ e: 'freed', id: q.id, by: by && by.id, x: q.x, z: q.z }); this.dirty = true;
  }
  capture(p, by = 'mon', si = -1) {
    const I = this.info(p.id), m = this.mon; if (p.hide >= 0) p.hide = -1;
    this.emit({ e: 'caught', id: p.id, x: p.x, z: p.z, by, si }); p.f = F.FRAMED; I.framed = this.slotFrame(I.slot); I.lives++; m.sus.clear();
    if (this.solo && I.lives < 4 && !this.last) p.autoFree = this.t + 9; // tek kişilik: üç kez ev seni geri verir
    if (by === 'mon') { m.target = null; if (this.last || this.LV.mon.roam) { m.st = 'stun'; m.until = this.t + (this.last ? 3 : 7); m.after = 'patrol'; if (!this.last) { const g = this.farSpot(18); m.goal = { x: g.x, z: g.z }; m.path = null; } } else this.vanish(14 + this.rng() * 8); }
    else for (const s of this.stat) { s.x = s.hx; s.z = s.hz; s.path = null; s.melt = this.t + (this.solo ? 16 : 8); }
    this.dirty = true; this.checkOver();
  }
  checkOver() {
    const W = this.W; if (W.over || !this.players.size) return; const all = [...this.players.values()];
    if (this.alive().length || all.some(p => p.autoFree > this.t)) return;
    const out = all.filter(p => this.info(p.id).out).length; W.over = { win: out > 0 ? 1 : 0, out, t: Math.round(this.t) }; this.emit({ e: 'over' }); this.dirty = true;
  }
  // ---- canavar ----
  noise(x, z, r, by, lure) {
    const m = this.mon; if (!m.kind || !r || m.st === 'sit') return; const K = m.kind;
    if (K === 'listener') { r *= r < 50 ? 1.7 : 1; const I = this.LV.ice; if (I && Math.hypot(x - I.x, z - I.z) < I.r) r *= 1.5; if (gustAt(this.t)) r *= .3; } else if (K === 'dark') r *= r < 50 ? .55 : 1;
    if (['gone', 'stun', 'reveal', 'rage'].includes(m.st) || m.form) { if (m.st === 'gone' && r > 13) m.until = Math.min(m.until, this.t + 3); return; }
    const d = Math.hypot(m.x - x, m.z - z), wall = M.roomAt(x, z) === M.roomAt(m.x, m.z) ? 1 : .8; if (d > r * wall * (this.prog >= 2 ? 1.15 : 1)) return;
    if (K === 'listener' && by && r < 50 && (d < r * .5 || m.st === 'chase')) { const p = this.players.get(by); if (p && p.grace < this.t) { if (m.st === 'chase') { m.target = by; m.seenT = this.t; m.last = { x, z }; } else this.startChase(p); return; } }
    if (m.st === 'chase' && !(lure && this.t - m.seenT > .6)) return;
    if (m.st !== 'look') this.emit({ e: 'heard', x: m.x, z: m.z }); m.st = 'look'; m.goal = { x, z }; m.path = null; m.until = this.t + 14;
  }
  vanish(s) { const m = this.mon; if (m.st !== 'gone') this.emit({ e: 'vanish', x: m.x, z: m.z }); Object.assign(m, { st: 'gone', form: 0, as: null, target: null, until: this.t + s, path: null }); }
  farSpot(min, max = 99) { // oyunculardan uzak ve görünmeyen bir portre
    const al = this.alive(); let best = null, bs = -1e9;
    for (const q of M.PORTRAITS) {
      const c = M.nearestFree(q.x + q.nx * .7, q.z + q.nz * .7); if (c < 0) continue; const pt = { x: q.x + q.nx * .7, z: q.z + q.nz * .7, yaw: q.yaw, i: q.i };
      if (this.W.step < 1 && this.LV.mon.banned?.includes(q.room)) continue;
      let d = 99, vis = 0; for (const p of al) { d = Math.min(d, dist(p, pt)); if (M.los(p.x, p.z, pt.x, pt.z, this.W.doors)) vis = 1; }
      const s = (d < min ? -50 : 0) - (d > max ? (d - max) * 2 : 0) - vis * 30 + this.rng() * 8; if (s > bs) { bs = s; best = pt; }
    }
    return best || { x: this.LV.start.x, z: 8, yaw: 0, i: 0 };
  }
  appear(s, form) { const m = this.mon; Object.assign(m, { x: s.x, z: s.z, yaw: s.yaw, form, path: null, goal: null, st: form ? 'mimic' : 'patrol', until: this.t + (form ? 30 : 40 + this.rng() * 20), target: null, lonely: 0 }); this.emit({ e: 'emerge', i: s.i, form }); }
  speed(st) { const s = this.prog, k = this.mon.kind, b = { patrol: 1.45 + s * .1, look: 2.3 + s * .1, search: 1.8, chase: this.last ? 3.75 : 3.15 + s * .17 + (this.players.size - 1) * .05 }[st] || 0; return k === 'listener' ? b * (st === 'chase' ? 1.04 : .95) : k === 'dark' ? b * (st === 'chase' ? .98 : 1.1) : b; }
  lit(p) { return p.f & F.LIGHT && p.hide < 0; }
  sees(p) { // 0..1 algı gücü
    const m = this.mon; if (p.hide >= 0 || p.grace > this.t) return 0; const d = dist(m, p), K = m.kind;
    if (K === 'listener') return d < 1.25 ? 1 : 0; // yalnız nefes mesafesinde sezer
    let R = 13; if (K === 'dark') { R = this.lit(p) ? (p.f & F.FOCUS ? 20 : 14) : 1.7; if (this.last) R = Math.max(R, 7); } else { if (p.f & F.CROUCH) R *= .62; if (!(p.f & F.LIGHT)) R *= .6; if (this.last) R = 22; }
    if (m.st === 'chase' && (K !== 'dark' || this.lit(p))) R *= 1.35; if (d > R || !M.los(m.x, m.z, p.x, p.z, this.W.doors)) return 0;
    if (K !== 'dark' && adiff(Math.atan2(p.x - m.x, p.z - m.z), m.yaw) > 1.15 && d > 1.7) return 0; return Math.max(.18, 1 - d / R);
  }
  go(x, z, sp, dt) { // hedefe yürü; varınca true
    const m = this.mon, W = this.W; m.repath -= dt;
    if (!m.path || (m.repath <= 0 && Math.hypot(m.px - x, m.pz - z) > .4)) { m.path = M.findPath(m.x, m.z, x, z, W.doors); m.pi = 1; m.px = x; m.pz = z; m.repath = .3; if (!m.path) return true; }
    if (m.doorT > 0) { m.doorT -= dt; if (m.doorT <= 0 && !W.doors[m.doorI].o) this.setDoor(m.doorI, 1); return false; }
    let left = sp * dt;
    while (left > 0 && m.pi < m.path.length) {
      const q = m.path[m.pi], dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz); if (d < .02) { m.pi++; continue; }
      for (let i = 0; i < M.DBOX.length; i++) if (!W.doors[i].o && Math.hypot(M.DOORS[i].x - m.x, M.DOORS[i].z - m.z) < 1.6 && !M.los(m.x, m.z, m.x + dx / d * .9, m.z + dz / d * .9, W.doors)) {
        const D = M.DBOX[i], ex = Math.max(D.x0 - m.x, 0, m.x - D.x1), ez = Math.max(D.z0 - m.z, 0, m.z - D.z1); if (Math.hypot(ex, ez) < .75) { if (W.doors[i].l) { m.path = null; return true; } m.doorI = i; m.doorT = m.st === 'chase' ? .75 : 1.1; this.emit({ e: 'bang', i, x: m.x, z: m.z }); return false; }
      }
      const s = Math.min(left, d); m.x += dx / d * s; m.z += dz / d * s; left -= s; if (s >= d - .001) m.pi++;
      const dy = ((Math.atan2(dx, dz) - m.yaw + Math.PI * 5) % PI2) - Math.PI; m.yaw += Math.max(-7 * dt, Math.min(7 * dt, dy));
    }
    return m.pi >= m.path.length;
  }
  startChase(p) { const m = this.mon; if (m.st !== 'chase') this.emit({ e: 'chase', id: p.id, x: m.x, z: m.z }); m.st = 'chase'; m.target = p.id; m.seenT = this.t; m.last = { x: p.x, z: p.z }; m.path = null; }
  // ---- heykeller: bakılınca donar ----
  safeAt(x, z) { for (const p of M.PROPS) if ((p.type === 'campfire' || (p.type === 'lantern' && this.W.done['lamps' + p.id])) && Math.hypot(p.x - x, p.z - z) < 3.4) return true; return false; }
  watched(s, al) {
    for (const p of al) { if (p.hide >= 0) continue; const d = dist(p, s); if (d > 24) continue; if (adiff(Math.atan2(s.x - p.x, s.z - p.z), p.yaw + Math.PI) > .8 && d > .5) continue;
      const nx = (s.z - p.z) / (d || 1) * .3, nz = -(s.x - p.x) / (d || 1) * .3; for (const k of [0, 1, -1]) if (M.los(p.x, p.z, s.x + nx * k, s.z + nz * k, this.W.doors)) return true; } return false;
  }
  tickStatues(dt, al) {
    const S = this.LV.statues, W = this.W; if (!S || !this.stat.length || this.step?.t === 'choice') return; const n = S.wake === 'lit' ? ['l1', 'l2', 'l3'].filter(k => W.done['lamps' + k]).length : [0, 1, 2, 3].filter(k => W.done['n' + k]).length;
    const awake = Math.min(this.stat.length, S.wake === 'lit' ? (this.t > 35 ? 1 : 0) + Math.ceil(n * (this.stat.length - 1) / 3) : Math.ceil(n * this.stat.length / 3));
    for (const s of this.stat) {
      s.up = s.i < awake ? 1 : 0; s.mv = 0; if (!s.up || s.melt > this.t) continue;
      let q = null, bd = 18; for (const p of al) { if (p.hide >= 0 || p.grace > this.t) continue; const d = dist(p, s); if (d < bd) { bd = d; q = p; } } if (!q) { if (Math.hypot(s.x - s.hx, s.z - s.hz) > 22) { s.x = s.hx; s.z = s.hz; s.path = null; } continue; }
      if (this.watched(s, al)) continue;
      if (bd < .8 && !this.safeAt(q.x, q.z)) { this.capture(q, 'statue', s.i); return; }
      if (this.safeAt(q.x, q.z) && bd < 4.4) continue;
      s.re -= dt; if (!s.path || s.re <= 0) { s.path = M.findPath(s.x, s.z, q.x, q.z, W.doors); s.pi = 1; s.re = .45; } if (!s.path) continue;
      let left = S.speed * (this.solo ? .8 : 1) * (1 + this.prog * .05) * dt; while (left > 0 && s.pi < s.path.length) { const c = s.path[s.pi], dx = c.x - s.x, dz = c.z - s.z, d = Math.hypot(dx, dz); if (d < .02) { s.pi++; continue; } if (!M.los(s.x, s.z, s.x + dx / d * .5, s.z + dz / d * .5, W.doors)) { const i = M.DOORS.findIndex((D, j) => !W.doors[j].o && Math.hypot(D.x - s.x, D.z - s.z) < 1.6); if (i >= 0) { s.dt = (s.dt || 0) + dt; if (s.dt > 1.4) { s.dt = 0; this.setDoor(i, 1); } break; } } const k = Math.min(left, d); s.x += dx / d * k; s.z += dz / d * k; s.mv = 1; left -= k; s.yaw = Math.atan2(dx, dz); }
    }
  }
  tick(dt) {
    if (this.W.over) return; this.t += dt; const m = this.mon, W = this.W, t = this.t, al = this.alive(), X = this.LV.exit, solid = m.st !== 'gone' && m.st !== 'stun' && m.st !== 'sit';
    for (const p of this.players.values()) {
      const I = this.info(p.id); if (p.autoFree && t > p.autoFree) { p.autoFree = 0; if (I.framed >= 0) this.release(p); }
      if (I.framed >= 0 || I.out) continue;
      if (this.step?.t === 'exit' && X && p.x >= X.x0 && p.x <= X.x1 && p.z >= X.z0 && p.z <= X.z1) { I.out = 1; p.f = F.OUT; this.emit({ e: 'out', id: p.id }); this.dirty = true; if (m.target === p.id) m.target = null; this.checkOver(); continue; }
      if (p.hide < 0 && p.f & F.MOVE && !(p.f & F.CROUCH)) this.noise(p.x, p.z, p.f & F.RUN ? 8.5 : 2.8, p.id);
      if (p.mic > .12 && t > 20) this.noise(p.x, p.z, p.hide >= 0 ? 5 : 4 + p.mic * 7, p.id);
      // odaklı ışık: Ressam'ı ve heykelleri yakar, Zangoç'a işlemez, Işık Yiyen'i çeker
      if (p.f & F.FOCUS) for (const s of this.stat) { if (s.up && s.melt < t && dist(p, s) < 7 && adiff(Math.atan2(s.x - p.x, s.z - p.z), p.yaw + Math.PI) < .22 && M.los(p.x, p.z, s.x, s.z, W.doors)) { s.heat = (s.heat || 0) + dt; if (s.heat > 1.5) { s.heat = 0; this.emit({ e: 'melt', id: p.id, i: s.i, x: s.x, z: s.z }); s.x = s.hx; s.z = s.hz; s.path = null; s.melt = t + 16; } } else s.heat = Math.max(0, (s.heat || 0) - dt); }
      if (m.kind !== 'painter') continue;
      if (p.f & F.FOCUS && solid && dist(p, m) < 9 && adiff(Math.atan2(m.x - p.x, m.z - p.z), p.yaw + Math.PI) < .24 && M.los(p.x, p.z, m.x, m.z, W.doors)) p.focusT += dt; else p.focusT = Math.max(0, p.focusT - dt * 2);
      if (p.focusT > .85) { p.focusT = 0; m.after = this.last ? 'patrol' : 'gone'; m.form = 0; m.st = 'stun'; m.until = t + (this.last ? 2.6 : 4); m.target = null; this.emit({ e: 'stun', id: p.id, x: m.x, z: m.z }); }
    }
    if (this.last && t - W.stepAt > this.step.time) { for (const p of this.alive()) { this.info(p.id).framed = this.slotFrame(this.info(p.id).slot); p.f = F.FRAMED; this.emit({ e: 'caught', id: p.id, x: p.x, z: p.z, fire: 1 }); } this.dirty = true; this.checkOver(); return; }
    if (!al.length) return; this.tickStatues(dt, al); if (!m.kind || m.st === 'sit') return;
    // algı
    if (!['gone', 'stun', 'reveal', 'mimic', 'rage'].includes(m.st)) {
      let best = null, bv = 0; for (const p of al) { const v = this.sees(p); let s = m.sus.get(p.id) || 0; s = v ? s + v * dt * (this.last ? 6 : 2.1) : Math.max(0, s - dt * .35); m.sus.set(p.id, Math.min(1.3, s)); if (v && s >= 1 && v > bv) { bv = v; best = p; } }
      const cur = m.target && this.players.get(m.target);
      if (m.kind === 'dark') { let fb = null, fd = 26; for (const f of W.flares) if (t - f.t < FLARE) { const d = Math.hypot(f.x - m.x, f.z - m.z); if (d < fd) { fd = d; fb = f; } } m.flare = fb; if (fb) { best = null; if (m.st === 'chase' || m.st === 'patrol' || m.st === 'search') { m.sus.clear(); m.st = 'look'; m.path = null; m.target = null; } m.goal = { x: fb.x, z: fb.z }; if (m.st === 'look') m.until = fb.t + FLARE + 1; } }
      if (m.st === 'chase' && cur && this.sees(cur)) { m.seenT = t; m.last = { x: cur.x, z: cur.z }; } else if (best) this.startChase(best);
      for (const p of al) if (p.hide < 0 && p.grace < t && dist(p, m) < .85 && M.los(m.x, m.z, p.x, p.z, W.doors)) { this.capture(p); return; }
    }
    const roam = this.LV.mon.roam;
    switch (m.st) {
      case 'gone': if (t > m.until) { const mimic = this.LV.mon.mimic && !this.last && (W.step > 0 || W.items.some(i => i.tk)) && this.rng() < (this.solo ? .22 : .5); this.appear(this.farSpot(mimic ? 6 : 8, roam ? 30 : 17), mimic ? 1 : 0); if (mimic) { const v = al[Math.floor(this.rng() * al.length)]; m.target = v.id; const o = [...this.players.keys()].filter(i => i !== v.id); m.as = o.length ? o[Math.floor(this.rng() * o.length)] : v.id; m.voiceT = t + 3 + this.rng() * 3; } } break;
      case 'mimic': { // arkadaşının kılığında yaklaşır
        const p = this.players.get(m.target); if (!p || this.info(p.id).framed >= 0 || this.info(p.id).out) { this.vanish(8); break; }
        const d = dist(m, p); if (t > m.voiceT) { m.voiceT = t + 7 + this.rng() * 6; this.emit({ e: 'mimicVoice', as: m.as }); }
        if ((d < 1.7 && p.hide < 0 && M.los(m.x, m.z, p.x, p.z, W.doors)) || t > m.until) { m.st = 'reveal'; m.until = t + 1.15; m.form = 0; m.yaw = Math.atan2(p.x - m.x, p.z - m.z); this.emit({ e: 'reveal', id: p.id, x: m.x, z: m.z }); break; }
        if (d > 3 || p.hide < 0) this.go(p.x, p.z, d < 5 ? 1.1 : 1.8, dt); break;
      }
      case 'reveal': if (t > m.until) { const p = this.players.get(m.target); m.st = 'patrol'; m.until = t + 30; if (p && p.hide < 0) this.startChase(p); } break;
      case 'rage': if (t > m.until) { m.st = 'patrol'; m.until = t + 999; } break;
      case 'stun': if (t > m.until) { if (m.after === 'gone') this.vanish(12 + this.rng() * 10); else { m.st = 'patrol'; m.until = t + 999; m.wait = 0; } } break;
      case 'chase': {
        const p = this.players.get(m.target); if (!p || this.info(p.id).framed >= 0 || this.info(p.id).out) { m.st = 'patrol'; m.path = null; m.until = t + 25; break; }
        if (p.hide >= 0 && p.seenHide) { const h = M.HIDES[p.hide]; if (this.go(h.x + h.fx * .75, h.z + h.fz * .75, this.speed('chase'), dt) || Math.hypot(m.x - h.x, m.z - h.z) < 1.1) this.capture(p); break; }
        const fresh = t - m.seenT < .9; if (fresh && p.hide < 0 && m.kind === 'painter') m.last = { x: p.x, z: p.z };
        const arr = this.go(m.last.x, m.last.z, this.speed('chase'), dt);
        if (!fresh && (arr || t - m.seenT > 7)) { m.st = 'search'; m.until = t + (m.kind === 'painter' ? 11 : 7); m.goal = null; m.path = null; m.sus.clear(); this.emit({ e: 'lost', x: m.x, z: m.z }); } break;
      }
      case 'look': if (this.go(m.goal.x, m.goal.z, this.speed('look') * (m.flare ? 1.35 : 1), dt) && !m.flare || t > m.until) { m.st = 'search'; m.until = t + 7; m.goal = null; m.path = null; } break;
      case 'search': case 'patrol': {
        if (!m.goal || this.go(m.goal.x, m.goal.z, this.speed(m.st), dt)) {
          m.path = null; m.wait = (m.wait || 0) - dt;
          if (m.wait <= 0 || this.last) {
            m.wait = m.st === 'search' ? .5 : 1 + this.rng() * 1.6; const r = M.roomAt(m.x, m.z);
            if (m.st === 'search') { m.goal = null; for (let k = 0; k < 8; k++) { const g = M.randomPoint(this.rng, this.rng() < .7 || k > 4 ? r : null); if (Math.hypot(g.x - m.x, g.z - m.z) < 9) { m.goal = g; break; } } }
            else { const p = al[Math.floor(this.rng() * al.length)], [lo, hi] = roam ? [5, 17] : [2.5, 11]; let g; for (let k = 0; k < 8; k++) { g = M.randomPoint(this.rng); if (W.step < 1 && this.LV.mon.banned?.includes(g.room)) continue; const d = dist(g, p); if (this.last || (d > lo && d < hi)) break; } m.goal = this.last ? { x: p.x, z: p.z } : g; } // gevşek yönelim: gerilim kopmasın
          }
        }
        if (t > m.until) { if (m.st === 'search') { m.st = 'patrol'; m.until = t + 18 + this.rng() * 15; m.goal = null; } else if (!this.last && !roam) this.vanish(10 + this.rng() * 14); } break;
      }
    }
    if (!roam && !['gone', 'stun', 'mimic'].includes(m.st)) { let d = 99; for (const p of al) d = Math.min(d, dist(p, m)); m.lonely = d > 15 ? m.lonely + dt : 0; if (m.lonely > 14 && !this.last && m.st === 'patrol') this.vanish(4); }
  }
  snap() {
    const P = {}; for (const p of this.players.values()) { const h = p.hide >= 0 ? M.HIDES[p.hide] : p; P[p.id] = [+h.x.toFixed(2), +h.z.toFixed(2), +p.yaw.toFixed(2), +p.pitch.toFixed(2), p.f, this.info(p.id).framed, p.mic]; }
    const m = this.mon; return { t: 's', T: +this.t.toFixed(2), p: P, m: [+m.x.toFixed(2), +m.z.toFixed(2), +m.yaw.toFixed(2), m.st, m.form, m.as, m.target], h: this.stat.map(s => [+s.x.toFixed(2), +s.z.toFixed(2), +s.yaw.toFixed(2), s.melt > this.t ? 2 : s.up, s.mv ? 1 : 0]), left: this.last ? Math.max(0, this.step.time - (this.t - this.W.stepAt)) : 0 };
  }
}
