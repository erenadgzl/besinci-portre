// Bot koşuları: her bölüm GERÇEK girdiyle (yürü + menzil + eylem) baştan sona bitebiliyor mu? Işınlanma yok.
// Not: bot eşyaların ve cevapların yerini bilir; keşif süresi ve korku ölçülmez.
// Kullanım: node test/sim.test.mjs [bölüm] [koşu sayısı]
import * as M from '../src/map.js'; import { Sim, F, mulberry, gustAt, FLARE } from '../src/sim.js'; import { LEVELS } from '../src/levels.js';
export function run(lvl, seed, n, { monster = true, skill = .9 } = {}) {
  const ev = {}, bots = [], s = new Sim(seed, e => { ev[e.e] = (ev[e.e] || 0) + 1; if (e.e === 'unhide' || e.e === 'freed') { const b = bots.find(b => b.id === e.id); b.x = e.x; b.z = e.z; b.path = null; b.hid = 0; } }, lvl);
  const rng = mulberry(seed + 5), L = s.LV; for (let i = 0; i < n; i++) { s.join('p' + i, 'P' + i); const p = s.players.get('p' + i); bots.push({ id: 'p' + i, x: p.x, z: p.z, yaw: 0, path: null, st: 100, bat: 100, scan: 0, hid: 0 }); }
  if (!monster) { s.mon.kind = null; s.stat = []; s.spawnStatues = () => { }; } const dt = .05; let stuck = 0; const open = () => s.W.doors.map(d => ({ o: 1, l: d.l })), stands = new Map();
  const stand = (key, x, z, ign) => { let v = stands.get(key); if (!v) { v = M.standFor(x, z, ign, L.start, open(), 1.8) || M.freeAt(x, z); stands.set(key, v); } return v; };
  const at = id => { const p = M.byId[id]; return stand('at' + id, p.x + p.fx * (p.d / 2 + .1), p.z + p.fz * (p.d / 2 + .1), p); };
  const goal = (b, k) => {
    const W = s.W, S = s.step; const fr = bots.find(q => q !== b && s.info(q.id).framed >= 0), J = fr && s.info(fr.id); if (fr && !s.last) { const q = M.PORTRAITS[s.slotFrame(J.slot)]; return { ...stand('fr' + J.slot, q.x + q.nx * .1, q.z + q.nz * .1), a: { a: 'free', id: fr.id }, hold: 3 }; }
    if (S.t === 'use') {
      const left = S.at.filter(q => !W.done[S.id + q]), cost = S.cost || {}, all = {}; for (const q of L.steps.slice(W.step)) for (const c in q.cost || {}) all[c] = 1;
      const need = Object.keys(cost).filter(c => (W.inv[c] || 0) + (S.partial ? W.placed : 0) < cost[c]), it = W.items.filter(i => !i.tk && (need.length ? need.includes(i.k) : all[i.k])).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
      if (it && (need.length || (k > 0 && !L.outdoor))) return { ...stand('it' + it.i, it.x, it.z, M.PROPS[M.SPOTS.find(q => Math.abs(q.x - it.x) < .02 && Math.abs(q.z - it.z) < .02).prop]), a: { a: 'take', i: it.i } };
      if (need.length) return { x: b.x, z: b.z }; const q = left.sort((p, q) => Math.hypot(M.byId[p].x - b.x, M.byId[p].z - b.z) - Math.hypot(M.byId[q].x - b.x, M.byId[q].z - b.z))[left.length > k ? k : 0]; return { ...at(q), a: { a: 'use', at: q }, hold: S.hold };
    }
    if (S.t === 'clock') return k === 0 || s.info('p0')?.framed >= 0 ? { ...at('clock'), a: { a: 'clock', h: W.time.h, m: W.time.m }, hold: 6 } : { x: 15, z: 17 };
    if (S.t === 'name') { const f = [0, 1, 2, 3].filter(f => !W.done['n' + f]), g = f[k % f.length], q = M.PORTRAITS.find(p => p.fam === g); return { ...stand('fam' + g, q.x + q.nx * .1, q.z + q.nz * .1), a: { a: 'name', f: g, n: W.fam[g] }, hold: 2 }; }
    if (S.t === 'choice') return { ...at('throne'), a: { a: 'choice', c: 'burn' }, hold: 3 };
    const c = M.freeAt(L.exitAim.x, Math.min(L.exitAim.z, L.d - .4)); return { x: c.x, z: c.z, exit: 1 };
  };
  while (!s.W.over && s.t < 2400) {
    bots.forEach((b, k) => {
      const p = s.players.get(b.id), I = s.info(b.id); if (I.framed >= 0 || I.out) { s.input(b.id, [0, 0, 0, 0, 0, 0, I.framed]); return; }
      const m = s.mon, K = m.kind, md = K && m.st !== 'gone' ? Math.hypot(m.x - b.x, m.z - b.z) : 99, hunted = m.st === 'chase' && m.target === b.id, threat = md < 90 && m.st !== 'stun' && m.st !== 'sit' && M.los(b.x, b.z, m.x, m.z, s.W.doors), send = (f, y = b.yaw) => s.input(b.id, [b.x, b.z, y, 0, f, 0, -1]);
      if (b.wait > s.t) { send(F.LIGHT); return; } if (p.hide >= 0) { send(0); b.hid += dt; if ((b.hid > 6 && md > 5) || b.hid > 25) s.act(b.id, { a: 'hide' }); return; }
      let f = F.LIGHT, g = goal(b, k), sp = 2.3; b.bat = Math.min(100, Math.max(0, b.bat - dt * .28)); if (b.bat < 20 && rng() < dt / 90) b.bat = 75;
      // Ressam: ışıkla yak. Heykel: yaklaşınca dön bak, yakarak uzaklaştır.
      if (K === 'painter' && threat && hunted && md < 6 && b.bat > 25 && rng() < skill) { b.yaw = Math.atan2(m.x - b.x, m.z - b.z) - Math.PI; b.bat -= 17 * dt; send(F.LIGHT | F.FOCUS); return; }
      const st = s.stat.filter(q => q.up && q.melt < s.t && Math.hypot(q.x - b.x, q.z - b.z) < 5.5 && M.los(b.x, b.z, q.x, q.z, s.W.doors)).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
      if (st && b.bat > 8 && !s.safeAt(b.x, b.z)) { b.react = (b.react || 0) + dt; if (b.react > .35 / skill) { b.yaw = Math.atan2(st.x - b.x, st.z - b.z) - Math.PI; b.bat -= 17 * dt; send(F.LIGHT | F.FOCUS); return; } } else b.react = 0;
      if (K === 'listener') { const quiet = md < 16 && !gustAt(s.t) && !hunted && !s.last && m.st !== 'rage'; if (quiet) { sp = 1.25; f |= F.CROUCH; if (md < 4 && rng() < .97) { send(F.LIGHT | F.CROUCH); b.freeze = (b.freeze || 0) + dt; if (b.freeze < 8) return; } else b.freeze = 0; } else if (hunted) { if (md > 5) { sp = 1.25; f |= F.CROUCH; } else { sp = 4; f |= F.RUN; } } else if (gustAt(s.t) && b.st > 20) { sp = 4; f |= F.RUN; } }
      if (K === 'dark') { if (md < 17 && !s.last) f = 0; if (hunted && s.W.inv.flare > 0 && rng() < dt * 1.5) s.act(b.id, { a: 'flare', yaw: Math.atan2(m.x - b.x, m.z - b.z) + Math.PI + (rng() - .5) }); if (md < 3.2 && !hunted && !s.last) { b.freeze = (b.freeze || 0) + dt; if (b.freeze < 6) { const a = Math.atan2(b.x - m.x, b.z - m.z), o = { x: b.x + Math.sin(a) * 2.3 * dt, z: b.z + Math.cos(a) * 2.3 * dt }; M.collide(o, .28, s.W.doors); b.x = o.x; b.z = o.z; b.path = null; send(F.MOVE); return; } } else b.freeze = 0; }
      if ((K !== 'listener' && hunted || s.last) && b.st > 0) { sp = 4; f |= F.RUN; }
      if (hunted && !s.last && (!threat || K !== 'painter')) { const h = M.HIDES.map((h, i) => [i, h, Math.hypot(h.x - b.x, h.z - b.z)]).sort((a, c) => a[2] - c[2])[0]; if (h && h[2] < 9 && md > 2.5) g = { ...stand('h' + h[0], h[1].x + h[1].fx * .5, h[1].z + h[1].fz * .5, h[1]), a: { a: 'hide', i: h[0] }, hold: .2 }; else if (md < 9 && K !== 'painter') { if (!b.flee || s.t > b.fleeT) { let bf = null, bd = -1; for (let i = 0; i < 10; i++) { const c = M.randomPoint(rng), d = Math.hypot(c.x - m.x, c.z - m.z) - Math.hypot(c.x - b.x, c.z - b.z) * .7; if (d > bd) { bd = d; bf = c; } } b.flee = bf; b.fleeT = s.t + 5; } if (b.flee) g = { x: b.flee.x, z: b.flee.z }; } }
      if (f & F.RUN) b.st -= dt * 19; else b.st = Math.min(100, b.st + dt * 12); if (b.st <= 0) sp = Math.min(sp, 2.3);
      if (!b.path || b.gx !== g.x || b.gz !== g.z || (b.lk !== s.W.step)) { b.path = M.findPath(b.x, b.z, g.x, g.z, open()); b.pi = 1; b.gx = g.x; b.gz = g.z; b.hold = 0; b.lk = s.W.step; if (g.exit) b.path?.push({ x: L.exitAim.x, z: L.exitAim.z }); if (!b.path) { stuck++; b.noPath = [b.x, b.z, g]; b.wait = s.t + 1; send(f); return; } }
      const q = b.path[b.pi]; if (!q) { b.hold += dt; send(f & (F.LIGHT | F.CROUCH)); if (g.a && b.hold > (g.hold || .4)) { s.act(b.id, g.a); b.hold = 0; b.path = null; } return; }
      const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz), ox = b.x, oz = b.z; if (d < .1) { b.pi++; return; } const stp = Math.min(d, sp * dt); b.x += dx / d * stp; b.z += dz / d * stp;
      M.DOORS.forEach((D, i) => { if (!s.W.doors[i].o && !s.W.doors[i].l && Math.hypot(D.x - b.x, D.z - b.z) < 1) s.act(b.id, { a: 'door', i }); }); M.collide(b, .28, s.W.doors);
      b.jam = Math.hypot(b.x - ox, b.z - oz) < stp * .2 ? (b.jam || 0) + dt : 0; if (b.jam > 2) { b.path = null; b.jam = 0; stuck++; } b.yaw = Math.atan2(dx, dz) - Math.PI; b.scan += dt; if (s.stat.length && b.scan % 3.2 < .55) b.yaw += Math.PI; send(f | F.MOVE, b.yaw);
    });
    s.tick(dt); s.snap();
  }
  return { lvl, seed, n, over: s.W.over, step: s.W.step, t: Math.round(s.t), stuck, ev, np: bots.find(b => b.noPath)?.noPath };
}
if (process.argv[1].endsWith('sim.test.mjs')) {
  const ns = process.argv[4] ? process.argv[4].split(',').map(Number) : [1, 2, 4], only = process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3, 4], K = +(process.argv[3] || 16); let bad = 0;
  for (const l of only) {
    let e = 0; for (let i = 0; i < 8; i++) { const r = run(l, 100 + i, 1 + i % 4, { monster: false }); if (!r.over?.win || r.stuck) { e++; console.log('BİTMEDİ', JSON.stringify(r)); } } bad += e; console.log(`${LEVELS[l].id}: canavarsız 8 koşu, hata ${e}`);
    for (const n of ns) { let w = 0, T = 0, C = 0, ch = 0, st = 0, to = 0; for (let i = 0; i < K; i++) { const r = run(l, +(process.argv[5] || 1000) + i * 7 + n, n); if (r.over?.win) w++; if (!r.over) { to++; console.log('ZAMAN AŞIMI', JSON.stringify(r)); } T += r.t; C += r.ev.caught || 0; ch += (r.ev.chase || 0) + (r.ev.melt || 0); st += r.stuck; } bad += to; console.log(`  ${n} kişi: kazanma ${w}/${K}, süre ${(T / K).toFixed(0)}s, yakalanma ${(C / K).toFixed(1)}, kovalama/erime ${(ch / K).toFixed(1)}, takılma ${st}, zaman aşımı ${to}`); }
  }
  process.exit(bad ? 1 : 0);
}
