// Her bölüm: oda, eşya, görev noktası, dolap, portre ulaşılabilir mi; üst üste binme ve kapı önü var mı?
import * as M from '../src/map.js'; import { LEVELS } from '../src/levels.js'; let tot = 0;
for (let n = 0; n < LEVELS.length; n++) {
  const L = M.loadLevel(n), S = L.start; let bad = 0; const fail = (...a) => { bad++; console.log(' HATA', ...a); };
  const doors = M.DOORS.map(() => ({ o: 1, l: 0 })), F = (x, z) => M.findPath(S.x, S.z, x, z, doors);
  for (const r of M.ROOMS) { const c = M.randomPoint(Math.random, r); if (!F(c.x, c.z)) fail('oda', r.id); }
  for (const d of M.DOORS) for (const s of [-1, 1]) { const x = d.x + (d.ax === 'x' ? s * .8 : 0), z = d.z + (d.ax === 'z' ? s * .8 : 0); if (z > L.d) continue; if (!F(x, z) || !M.free[M.cellOf(x, z)]) fail('kapı', d.i, x, z); }
  const reach = (q, x, z, max, ign) => { if (!M.standFor(x, z, ign, S, doors, max)) fail('ulaşılmaz', q, x.toFixed(1), z.toFixed(1)); };
  const front = p => { const x = p.x + p.fx * (p.d / 2 + .5), z = p.z + p.fz * (p.d / 2 + .5), c = M.freeAt(x, z); if (Math.hypot(c.x - x, c.z - z) > .55 || !F(c.x, c.z)) fail('önü kapalı', p.id || p.type, p.room, p.x, p.z); };
  M.SPOTS.forEach(s => { reach(M.PROPS[s.prop].type + ' ' + s.room, s.x, s.z, 1.7, M.PROPS[s.prop]); }); M.HIDES.forEach(front);
  for (const st of L.steps) for (const id of st.t === 'name' || !st.at ? [] : st.at) { const p = M.byId[id]; if (!p) fail('nokta yok', id); else if (p.virt) { const lk = M.DOORS.map(d => ({ o: 1, l: d.lock + 'Lock' === id ? 1 : 0 })); if (!M.standFor(p.x + p.fx * .2, p.z + p.fz * .2, p, S, lk, 1.8)) fail('kilit noktası', id); } else front(p); } for (const it of L.items) if (it.at && !M.SPOTS.some(s => s.id === it.at)) fail('eşya noktası yok', it.at);
  const spots = M.SPOTS.length, need = L.items.reduce((a, i) => a + i.n, 0); if (need > spots) fail('yer yetmez', need, spots);
  for (const p of M.PORTRAITS.filter(p => p.slot >= 0 || p.fam >= 0)) reach('portre ' + p.i, p.x + p.nx * .05, p.z + p.nz * .05, 1.6);
  if (M.EXIT && !L.openRoof && !M.findPath(S.x, S.z, L.exitAim.x, Math.min(L.exitAim.z, L.d - .4), doors)) fail('çıkış'); for (const [x, z] of L.statues?.at || []) { const c = M.freeAt(x, z); if (Math.hypot(c.x - x, c.z - z) > 1.5 || !F(c.x, c.z)) fail('heykel', x, z); }
  const inter = (a, b, g = .01) => a.x0 < b.x1 - g && b.x0 < a.x1 - g && a.z0 < b.z1 - g && b.z0 < a.z1 - g;
  M.PROPS.forEach((a, i) => { if (a.h) for (let j = i + 1; j < M.PROPS.length; j++) if (M.PROPS[j].h && inter(a, M.PROPS[j])) fail('üst üste', a.type, M.PROPS[j].type, a.room, a.x, a.z); if (a.h > 0 && a.type !== 'stonewall' && a.type !== 'cliff') for (const d of M.OPENINGS) if (inter(a, d.ax === 'x' ? { x0: d.x - .7, x1: d.x + .7, z0: d.z - d.w / 2, z1: d.z + d.w / 2 } : { x0: d.x - d.w / 2, x1: d.x + d.w / 2, z0: d.z - .7, z1: d.z + .7 }, 0)) fail('kapı önünde', a.type, a.room, a.x, a.z); if (a.h > 0 && a.room !== 'out') for (const w of M.WALLS) if (inter(a, w)) fail('duvarda', a.type, a.room, a.x, a.z); });
  for (const p of M.PORTRAITS) { if (!p.room || p.room === 'out') continue; for (const o of M.OPENINGS) if ((o.ax === 'x' ? Math.abs(o.x - p.x) < .2 && Math.abs(o.z - p.z) < o.w / 2 + p.w / 2 + .12 : Math.abs(o.z - p.z) < .2 && Math.abs(o.x - p.x) < o.w / 2 + p.w / 2 + .12)) fail('portre kapıda', p.i, p.room); for (const q of M.PROPS) if (q.h > 1.3 && q.room === p.room && q.type !== 'board' && p.x > q.x0 - .3 && p.x < q.x1 + .3 && p.z > q.z0 - .3 && p.z < q.z1 + .3) fail('portre mobilya ardında', p.i, q.type, p.room); }
  for (const w of M.WINDOWS) for (const q of M.PROPS) if (q.h > 1 && q.room === w.room && Math.abs(q.x - w.x) < .9 && Math.abs(q.z - w.z) < .9) fail('pencere önünde', q.type, w.room);
  console.log(L.id, bad ? bad + ' hata' : 'temiz', M.PROPS.length, 'nesne', spots, 'nokta'); tot += bad;
}
process.exit(tot ? 1 : 0);
