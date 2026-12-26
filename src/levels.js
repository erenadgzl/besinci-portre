// Bölüm verileri: plan, eşyalar, görev adımları, canavar ayarı. Metinler story.js'te.
const R = (id, name, x0, z0, x1, z1, wall, floor, o = {}) => ({ id, name, x0, z0, x1, z1, wall, floor, ...o });
const O = (ax, x, z, w, door = 1, lock = null, o = {}) => ({ ax, x, z, w, door, lock, ...o });
const segD = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
function forest({ put, rng, M }, w, d, n, trail, gap = 1.95, avoid = () => false) { // yolu ve binaları boş bırakarak ağaç serp
  const T = []; for (let k = 0; k < n * 14 && T.length < n; k++) {
    const x = 1 + rng() * (w - 2), z = 1 + rng() * (d - 2); if (avoid(x, z)) continue; let ok = 1;
    for (let i = 1; i < trail.length && ok; i++) if (segD(x, z, trail[i - 1], trail[i]) < 2.1) ok = 0;
    for (const t of T) if (Math.hypot(t[0] - x, t[1] - z) < gap) { ok = 0; break; } if (!ok) continue;
    for (const p of M.PROPS) if (p.type !== 'tree' && x > p.x0 - 1.3 && x < p.x1 + 1.3 && z > p.z0 - 1.3 && z < p.z1 + 1.3) { ok = 0; break; }
    for (const r of M.ROOMS) if (x > r.x0 - 1.7 && x < r.x1 + 1.7 && z > r.z0 - 1.7 && z < r.z1 + 1.7) ok = 0; for (const o of M.OPENINGS) if (Math.hypot(o.x - x, o.z - z) < 3) ok = 0; if (!ok) continue;
    T.push([x, z]); put(rng() < .1 ? 'rock' : rng() < .06 ? 'stump' : 'tree', +x.toFixed(2), +z.toFixed(2), rng() * 4 | 0, { v: rng(), notop: 1 });
  }
}
const HOUSE = {
    w: 30, d: 26, start: { x: 15, z: 23, yaw: 0 },
    rooms: [
  R('foyer', 'Antre', 12, 20, 18, 26, 'paperRed', 'wood'),
  R('gallery', 'Portre Galerisi', 13.5, 6, 16.5, 20, 'plaster', 'wood'),
  R('linkW', 'Batı Geçidi', 10, 12, 13.5, 14, 'plaster', 'wood'),
  R('linkE', 'Doğu Geçidi', 16.5, 7, 20, 9, 'plaster', 'wood'),
  R('bath', 'Banyo', 10, 6, 13.5, 12, 'tile', 'tileFloor'),
  R('storage', 'Kiler', 10, 14, 13.5, 20, 'plaster', 'stone'),
  R('westHall', 'Batı Koridoru', 8, 0, 10, 22, 'plaster', 'wood'),
  R('library', 'Kütüphane', 0, 0, 8, 9, 'paperGreen', 'wood'),
  R('child', 'Çocuk Odası', 0, 9, 8, 16, 'paperBlue', 'wood'),
  R('dining', 'Yemek Odası', 0, 16, 8, 26, 'paperRed', 'wood'),
  R('kitchen', 'Mutfak', 8, 22, 12, 26, 'tile', 'tileFloor'),
  R('study', 'Çalışma Odası', 16.5, 9, 20, 16, 'paperGreen', 'wood'),
  R('cloak', 'Vestiyer', 16.5, 16, 20, 20, 'plaster', 'wood'),
  R('eastHall', 'Doğu Koridoru', 20, 0, 22, 22, 'plaster', 'wood'),
  R('bedroom', 'Yatak Odası', 22, 0, 30, 9, 'paperBlue', 'wood'),
  R('music', 'Müzik Odası', 22, 9, 30, 17, 'paperGreen', 'wood'),
  R('salon', 'Salon', 22, 17, 30, 26, 'paperRed', 'wood'),
  R('boiler', 'Kazan Dairesi', 18, 22, 22, 26, 'plaster', 'stone'),
  R('atelier', 'Atölye', 10, 0, 20, 6, 'plaster', 'wood'),
    ],
    openings: [
  O('z', 15, 20, 2, 0), O('x', 13.5, 13, 1.4, 0), O('x', 10, 13, 1.4, 0), O('x', 16.5, 8, 1.4, 0), O('x', 20, 8, 1.4, 0),
  O('z', 11.7, 12, 1.1), O('x', 10, 17, 1.1), O('x', 8, 5, 1.1), O('x', 8, 12, 1.1), O('z', 3, 9, 1.1),
  O('x', 8, 19, 1.1), O('x', 8, 24, 1.1), O('z', 9, 22, 1.1), O('x', 12, 24, 1.1),
  O('x', 16.5, 14.5, 1.1), O('x', 20, 12, 1.1), O('x', 20, 18, 1.1),
  O('x', 22, 5, 1.1), O('x', 22, 13, 1.1), O('z', 27, 9, 1.1), O('x', 22, 19, 1.1), O('x', 22, 24, 1.1),
  O('x', 18, 24, 1.1), O('z', 21, 22, 1.1), O('z', 27, 17, 1.1),
  O('z', 15, 6, 1.2, 1, 'power'), O('x', 10, 3, 1.1, 1, 'power'), O('x', 20, 3, 1.1, 1, 'power'),
  O('z', 15, 26, 1.6, 1, 'exit'),
    ],
    place({ put, W }) {
W('clock', 'foyer', 'N', 17.1, { id: 'clock' }); W('coatrack', 'foyer', 'W', 21); W('console', 'foyer', 'W', 22.3); W('wardrobe', 'foyer', 'E', 21.5); W('armchair', 'foyer', 'S', 12.9); W('statue', 'foyer', 'S', 17.4);
W('console', 'gallery', 'W', 15.6); W('console', 'gallery', 'E', 10.1); W('candelabra', 'gallery', 'W', 6.6); W('statue', 'gallery', 'E', 18.7);
W('tub', 'bath', 'W', 8); W('sink', 'bath', 'E', 10); W('toilet', 'bath', 'E', 8.3); W('wardrobe', 'bath', 'N', 12.6); W('crate', 'bath', 'E', 11.4);
W('shelf', 'storage', 'E', 15.2); W('shelf', 'storage', 'E', 17.2); W('crate', 'storage', 'N', 11); W('crate', 'storage', 'N', 11.8); W('barrel', 'storage', 'S', 13); W('barrel', 'storage', 'S', 12.25); W('wardrobe', 'storage', 'S', 10.9);
W('console', 'westHall', 'E', 9); W('candelabra', 'westHall', 'E', 20.8);
for (const x of [1, 2.7, 4.4, 6.1]) W('bookshelf', 'library', 'N', x);
for (const z of [2, 3.7, 5.4]) W('bookshelf', 'library', 'W', z);
put('desk', 4.6, 4.2, 0); put('chair', 4.6, 3.4, 0); W('armchair', 'library', 'E', 2); W('wardrobe', 'library', 'S', 6.4); W('nightstand', 'library', 'E', 3); W('candelabra', 'library', 'S', .5);
W('bed', 'child', 'W', 14.6); W('nightstand', 'child', 'W', 13.4); W('crib', 'child', 'S', 4); put('horse', 4.3, 12.2, 1); W('dollhouse', 'child', 'N', 5.3); W('wardrobe', 'child', 'S', 6.5); W('desk', 'child', 'W', 10.8);
put('table', 3.8, 21, 0);
for (const z of [19.9, 21, 22.1]) { put('chair', 2.85, z, 1); put('chair', 4.75, z, 3); }
W('sideboard', 'dining', 'W', 18.4); W('fireplace', 'dining', 'W', 22); W('sideboard', 'dining', 'S', 4); W('wardrobe', 'dining', 'N', 1.3); W('candelabra', 'dining', 'N', 7.4);
W('counter', 'kitchen', 'S', 9.4); W('stove', 'kitchen', 'S', 10.95); W('counter', 'kitchen', 'N', 10.85);
W('desk', 'study', 'N', 18.6); put('chair', 19.4, 10.9, 3); W('bookshelf', 'study', 'W', 10.4); W('bookshelf', 'study', 'W', 12.2); W('wardrobe', 'study', 'S', 18.2); W('console', 'study', 'E', 14.4);
W('wardrobe', 'cloak', 'W', 17); W('wardrobe', 'cloak', 'W', 18.6); W('coatrack', 'cloak', 'S', 18); W('crate', 'cloak', 'N', 19.3); W('crate', 'cloak', 'S', 19.3);
W('console', 'eastHall', 'W', 15); W('console', 'eastHall', 'E', 9); W('candelabra', 'eastHall', 'N', 21.6);
W('bed', 'bedroom', 'N', 26); W('nightstand', 'bedroom', 'N', 24.8); W('nightstand', 'bedroom', 'N', 27.2); W('wardrobe', 'bedroom', 'E', 3); W('vanity', 'bedroom', 'E', 6); W('armchair', 'bedroom', 'S', 23); W('fireplace', 'bedroom', 'W', 2.4);
W('piano', 'music', 'E', 13); put('chair', 28.6, 13, 1); W('gramophone', 'music', 'S', 23); W('sofa', 'music', 'N', 24.2); put('coffee', 24.2, 11.2, 0); W('wardrobe', 'music', 'S', 24.6); W('candelabra', 'music', 'E', 9.6); W('candelabra', 'music', 'E', 16.4);
W('fireplace', 'salon', 'E', 21.5); put('sofa', 25.6, 21.5, 1); put('coffee', 27.1, 21.5, 1); put('armchair', 27.4, 23.6, 2); W('sideboard', 'salon', 'S', 26); W('wardrobe', 'salon', 'S', 28.8); W('bookshelf', 'salon', 'N', 23.6); W('candelabra', 'salon', 'E', 17.6);
W('boiler', 'boiler', 'S', 20); W('fusebox', 'boiler', 'N', 19.2, { id: 'fusebox' }); W('barrel', 'boiler', 'S', 18.5); W('crate', 'boiler', 'S', 21.4);
put('easel', 15, 2, 0, { id: 'easel' }); W('canvases', 'atelier', 'N', 12.6); W('canvases', 'atelier', 'N', 18.2); W('desk', 'atelier', 'S', 12); W('shelf', 'atelier', 'S', 18); put('candelabra', 13.4, 1.6, 0); put('candelabra', 16.6, 1.6, 0); W('wardrobe', 'atelier', 'N', 10.95);
    },
    portraits({ P, cams }) {
P('gallery', 'W', 17.2, 1, 0); P('gallery', 'E', 17.2, 1, 1); P('gallery', 'W', 10.4, 1, 2); P('gallery', 'E', 12.2, 1, 3);
P('foyer', 'W', 22.3); P('westHall', 'E', 9, 1); P('westHall', 'W', 15.5); P('library', 'E', 7.2); P('child', 'N', 1.4); P('dining', 'W', 24.4, 1); P('dining', 'E', 21.5);
P('kitchen', 'N', 10.9, 0, -1, 1.9); P('study', 'E', 10.4); P('eastHall', 'W', 15, 1); P('eastHall', 'E', 9); P('bedroom', 'S', 24.6, 1); P('music', 'W', 10.6); P('salon', 'S', 26, 1, -1, 1.85); P('salon', 'W', 21.5); P('atelier', 'W', 1.4); P('atelier', 'E', 4.8, 1);
cams();
P('gallery', 'W', 18.9); P('gallery', 'W', 15.6); P('gallery', 'W', 11.75); P('gallery', 'W', 8.9); P('gallery', 'W', 7.5); P('gallery', 'E', 15.8); P('gallery', 'E', 13.3, 0, -1, 1.6); P('gallery', 'E', 10.6); P('gallery', 'E', 9.4, 0, -1, 1.85);
P('westHall', 'E', 10.4); P('westHall', 'W', 8.6, 1); P('eastHall', 'W', 16.4); P('eastHall', 'E', 15.6, 1); P('eastHall', 'E', 11); P('linkW', 'N', 13); P('linkE', 'N', 18.2, 1);

    },
    windows: Wi => [Wi('dining', 'S', 1.6), Wi('dining', 'S', 6.4), Wi('child', 'W', 12.2), Wi('bedroom', 'N', 23.2), Wi('bedroom', 'N', 29), Wi('music', 'E', 11), Wi('music', 'E', 15), Wi('salon', 'E', 19.3), Wi('salon', 'E', 24.2), Wi('salon', 'S', 24), Wi('westHall', 'N', 9), Wi('atelier', 'N', 14.2), Wi('atelier', 'N', 16), Wi('library', 'W', 7.4)],
  };

const LOG = { trim: 0, build: 1 };
export const LEVELS = [
  { // 1. Bölüm: orman. Kardan adamlar yalnız bakılmadığında kıpırdar.
    id: 'orman', outName: 'Orman', outdoor: 1, cold: 1, w: 56, d: 64, start: { x: 28.6, z: 55.4, yaw: 0 }, exitLock: 'gate', trail: [[28.6, 70], [28.6, 48], [20.6, 38.4], [28, 34], [37.6, 23], [28, 11], [28, -14]], exit: { x0: 25, x1: 31, z0: 0, z1: 3 }, exitAim: { x: 28, z: 1.6 },
    rooms: [R('cabin', 'Avcı Kulübesi', 8, 26, 14, 31, 'logs', 'wood', LOG), R('shed', 'Odunluk', 42, 37, 47, 42, 'logs', 'wood', LOG)],
    openings: [O('x', 14, 28.5, 1.1), O('x', 42, 39.5, 1.2), O('z', 28, 4, 2.6, 1, 'gate', { style: 'gate' })],
    portraits({ board, cams }) { board(24.6, 32.4, 0, 0); board(27, 31.7, 0, 1); board(29.6, 31.7, 0, 2); board(32, 32.4, 0, 3); board(23.6, 6.2, 0); board(16.2, 24, 1); board(40.2, 44.4, 3); board(24, 52.4, 0); board(41.6, 19, 3); cams(); },
    place(c) {
      const { put, W } = c; put('car', 31.4, 58.4, 1); put('campfire', 25.6, 54.6, 0); put('crate', 33.6, 56.2, 0); put('stump', 24.2, 56, 1);
      put('lantern', 30.7, 46, 3, { id: 'l1' }); put('lantern', 18.4, 37, 1, { id: 'l2' }); put('lantern', 39.6, 21.6, 3, { id: 'l3' });
      W('wardrobe', 'cabin', 'N', 9.2); W('stove2', 'cabin', 'W', 28.6, { hot: 1 }); W('desk', 'cabin', 'S', 11.4, { id: 'cabinDesk' }); W('bookshelf', 'cabin', 'N', 12); W('crate', 'cabin', 'W', 30.2);
      W('workbench', 'shed', 'E', 39.6, { id: 'bench' }); W('barrel', 'shed', 'N', 46); W('crate', 'shed', 'S', 46); W('wardrobe', 'shed', 'S', 43.2); W('shelf', 'shed', 'N', 44);
      put('sled', 49.6, 12.4, 0, { id: 'mem' }); put('stump', 12, 46.4, 0); put('crate', 7, 16.4, 0); put('stump', 48.4, 52, 0); put('barrel', 20.4, 13, 0); put('crate', 36.4, 32.6, 0); put('well', 14.2, 14.4, 0); put('stump', 45, 27.6, 0);
      put('stonewall', 13.35, 4, 0, { w: 26.6 }); put('stonewall', 42.65, 4, 0, { w: 26.6 });
      forest(c, 56, 64, 330, [[28.6, 60], [28.6, 48], [20.6, 38.4], [28, 34], [37.6, 23], [28, 11], [28, 1]], 1.95, (x, z) => z < 5.6 || Math.hypot(x - 28, z - 33.5) < 4.4 || Math.hypot(x - 28, z - 55.5) < 5);
    },
    statues: { n: p => p < 2 ? 2 : 2 + p, at: [[22, 41], [35, 40], [12, 20], [45, 22], [20, 20], [34, 14], [48, 34]], speed: 2.5, wake: 'lit' },
    items: [{ k: 'oil', n: 3, not: ['cabin'] }, { k: 'cutter', n: 1, at: 'cabinDesk' }, { k: 'mem', n: 1, at: 'mem' }, { k: 'note', n: 3 }, { k: 'battery', n: 5 }],
    steps: [{ id: 'lamps', t: 'use', at: ['l1', 'l2', 'l3'], cost: { oil: 1 }, hold: 1.8, set: 'lit', noise: 6 }, { id: 'gate', t: 'use', at: ['gateLock'], cost: { cutter: 1 }, hold: 3.5, open: 'gate', noise: 14 }, { id: 'exit', t: 'exit' }],
  },
  { // 2. Bölüm: köşk. Ressam ve Taklit.
    id: 'kosk', ...HOUSE, exitLock: 'exit', exit: { x0: 12, x1: 18, z0: 26.3, z1: 40 }, exitAim: { x: 15, z: 26.7 }, mon: { kind: 'painter', first: 38, mimic: 1, banned: ['atelier'] },
    items: [{ k: 'fuse', n: 3, not: ['atelier', 'foyer'] }, { k: 'piece', n: 4, not: ['atelier', 'foyer'] }, { k: 'mem', n: 1, rooms: ['atelier'] }, { k: 'note', n: 6, not: ['atelier', 'foyer'] }, { k: 'battery', n: 7, not: ['atelier'] }],
    steps: [{ id: 'fuses', t: 'use', at: ['fusebox'], cost: { fuse: 3 }, hold: 1.6, set: 'power', open: null, unlock: 'power', noise: 14 }, { id: 'canvas', t: 'use', at: ['easel'], cost: { piece: 4 }, partial: 1, hold: 1.2, noise: 10 }, { id: 'clock', t: 'clock', at: ['clock'] }, { id: 'burn', t: 'use', at: ['easel'], cost: {}, hold: 3, set: 'fire', open: 'exit', free: 1, rage: 1 }, { id: 'exit', t: 'exit', time: 100 }],
  },
  { // 3. Bölüm: köy. Zangoç görmez, duyar.
    id: 'koy', outName: 'Karaca Köyü', outdoor: 1, cold: 1, w: 60, d: 60, start: { x: 30, z: 56.4, yaw: 0 }, exitLock: 'mine', trail: [[30, 66], [30, 38], [13, 43.5], [30, 44], [46, 45], [30, 38], [20, 34], [14, 25], [20, 20], [36, 20], [36, 26], [46, 27], [36, 18], [43, 16], [36, 18], [20, 18], [16.5, 16.5]], exit: { x0: 10, x1: 14, z0: 0, z1: 2.3 }, exitAim: { x: 12, z: 1.3 }, ice: { x: 13, z: 10.4, r: 6.6 },
    rooms: [R('church', 'Kilise', 24, 22, 34, 36, 'stoneIn', 'stone', { h: 6, trim: 0, build: 1, tower: 1 }), R('houseA', 'Muhtarın Evi', 6, 40, 13, 47, 'paperGreen', 'wood', { build: 1 }), R('houseB', 'Terzinin Evi', 46, 42, 54, 49, 'paperBlue', 'wood', { build: 1 }), R('houseC', 'Demirci', 6, 22, 14, 29, 'logs', 'stone', LOG), R('houseD', 'Zangoç\'un Evi', 46, 24, 53, 30, 'paperRed', 'wood', { build: 1 }), R('houseE', 'Okul', 39, 8, 47, 14, 'plaster', 'wood', { build: 1 })],
    openings: [O('z', 29, 36, 1.6), O('x', 34, 26, 1.1), O('x', 13, 43.5, 1.1), O('x', 46, 45, 1.1), O('x', 14, 25, 1.2), O('x', 46, 27, 1.1), O('z', 43, 14, 1.1), O('z', 12, 3, 2.6, 1, 'mine', { style: 'planks' })],
    portraits({ P, board, cams }) { P('church', 'W', 28.4, 1, 0); P('church', 'W', 32.2, 1, 1); P('church', 'E', 29.4, 1, 2); P('church', 'E', 32.6, 1, 3); P('houseA', 'N', 9.5); P('houseB', 'N', 50); P('houseC', 'S', 10.6); P('houseD', 'S', 49.6); P('houseE', 'W', 11); board(21.4, 42, 0); board(38.6, 36.4, 2); board(21, 16.6, 1); cams(); },
    windows: Wi => [Wi('houseA', 'S', 9.5), Wi('houseB', 'E', 45.4), Wi('houseD', 'E', 27), Wi('houseE', 'N', 41.4), Wi('houseE', 'N', 44.6)],
    place(c) {
      const { put, W } = c; put('bell', 29, 23.9, 0, { id: 'bell' }); for (const z of [28.4, 30.2, 32]) for (const x of [26.7, 31.3]) put('pew', x, z, 2); W('altar', 'church', 'N', 26, { id: 'altar' }); W('candelabra', 'church', 'N', 24.6); W('candelabra', 'church', 'N', 33.4); W('candelabra', 'church', 'S', 25.2);
      W('wardrobe', 'houseA', 'N', 7.2); W('desk', 'houseA', 'W', 43.6); W('bed', 'houseA', 'S', 7.4); W('stove2', 'houseA', 'N', 11.9, { hot: 1 }); W('nightstand', 'houseA', 'S', 12);
      W('wardrobe', 'houseB', 'S', 47.4); W('workbench', 'houseB', 'N', 47.6); W('sofa', 'houseB', 'S', 50.6); W('stove2', 'houseB', 'N', 53.2, { hot: 1 }); put('coffee', 50.6, 46.2, 0); W('sideboard', 'houseB', 'E', 47.4);
      W('workbench', 'houseC', 'W', 25.6); W('barrel', 'houseC', 'N', 7); W('shelf', 'houseC', 'N', 9.4); W('crate', 'houseC', 'N', 12.6); W('stove2', 'houseC', 'S', 8, { hot: 1 }); W('wardrobe', 'houseC', 'S', 12.4);
      W('bed', 'houseD', 'N', 51.6); W('nightstand', 'houseD', 'N', 50.2); W('wardrobe', 'houseD', 'N', 47.6); W('desk', 'houseD', 'S', 51.6); W('stove2', 'houseD', 'S', 47, { hot: 1 });
      W('desk', 'houseE', 'E', 11); for (const x of [40.6, 42.4]) put('coffee', x, 11.2, 0); W('bookshelf', 'houseE', 'E', 13); W('wardrobe', 'houseE', 'S', 40.2); W('stove2', 'houseE', 'N', 46.2, { hot: 1 });
      put('well', 29.4, 42.2, 0); put('car', 36.6, 50, 0, { wreck: 1 }); put('crate', 22.6, 36.8, 0); put('sled', 17.4, 33.4, 1); put('barrel', 43.6, 41.4, 0); for (let i = 0; i < 9; i++) put('grave', 37.4 + (i % 3) * 2.2, 17.6 + Math.floor(i / 3) * 1.9, 0, { v: i }); put('stump', 44.6, 19.6, 1, { id: 'mem' }); put('campfire', 25.4, 53.6, 0);
      for (const x of [3, 5.5, 16.5, 19, 21.5]) put('fence', x, 37.6, 0); for (const x of [40, 42.6, 45.2, 47.8]) put('fence', x, 37.6, 0);
      put('cliff', 5.25, 3, 0, { w: 10.5 }); put('cliff', 36.75, 3, 0, { w: 46.5 });
      forest(c, 60, 60, 150, [[30, 58], [30, 38], [13, 43.5], [30, 44], [46, 45], [30, 38], [20, 34], [14, 25], [20, 20], [36, 20], [36, 26], [46, 27], [43, 17], [36, 18], [20, 18], [12, 14], [12, 3]], 2.2, (x, z) => z < 5.2 || Math.hypot(x - 13, z - 10.4) < 7.4 || (x > 35 && x < 47 && z > 15.4 && z < 24) || Math.hypot(x - 30, z - 55) < 4);
    },
    mon: { kind: 'listener', first: 26, roam: 1 },
    items: [{ k: 'gear', n: 3, rooms: ['houseA', 'houseB', 'houseC', 'houseD', 'houseE'] }, { k: 'mem', n: 1, at: 'mem' }, { k: 'note', n: 4, not: ['out'] }, { k: 'battery', n: 5 }],
    steps: [{ id: 'gears', t: 'use', at: ['bell'], cost: { gear: 3 }, hold: 3, noise: 3 }, { id: 'ring', t: 'use', at: ['bell'], cost: {}, hold: 4, open: 'mine', noise: 99, set: 'cracked' }, { id: 'exit', t: 'exit' }],
  },
  { // 4. Bölüm: maden. Işığa gelir.
    id: 'maden', w: 46, d: 40, start: { x: 23, z: 38, yaw: 0 }, exitLock: 'rubble', exit: { x0: 21, x1: 25, z0: 0, z1: 2.4 }, exitAim: { x: 23, z: 1.6 }, dim: 1,
    rooms: [R('mouth', 'Maden Ağzı', 20, 33, 26, 40), R('main', 'Ana Galeri', 21.5, 14, 24.5, 33), R('west', 'Batı Damarı', 8, 24, 21.5, 27), R('east', 'Doğu Damarı', 24.5, 24, 38, 27), R('cross', 'Kesişme', 8, 11, 38, 14), R('loopW', 'Kör Kuyu Yolu', 8, 14, 11, 24), R('loopE', 'Ray Yolu', 35, 14, 38, 24), R('pump', 'Pompa Odası', 0, 22, 8, 29), R('depot', 'Barut Deposu', 38, 22, 46, 29), R('lockers', 'Soyunma Odası', 11, 15, 21.5, 23), R('chapel', 'Yeraltı Şapeli', 24.5, 15, 35, 23), R('water', 'Su Deposu', 0, 9, 8, 16), R('quarry', 'Ocak', 38, 9, 46, 16), R('vein', 'Kör Damar', 14, 3, 32, 11), R('cage', 'Asansör', 21, 0, 25, 3)].map(r => ({ ...r, wall: 'rock', floor: 'gravel', trim: 0 })),
    openings: [O('z', 23, 33, 2.4, 0), O('x', 21.5, 25.5, 2.2, 0), O('x', 24.5, 25.5, 2.2, 0), O('z', 23, 14, 2.4, 0), O('z', 9.5, 14, 2.2, 0), O('z', 36.5, 14, 2.2, 0), O('z', 9.5, 24, 2.2, 0), O('z', 36.5, 24, 2.2, 0), O('x', 8, 25.5, 1.8, 0), O('x', 38, 25.5, 1.8, 0), O('x', 8, 12.5, 1.8, 0), O('x', 38, 12.5, 1.8, 0), O('x', 11, 19, 1.2), O('x', 21.5, 19, 1.2), O('x', 24.5, 17.4, 1.2), O('x', 35, 20.4, 1.2), O('z', 23, 11, 2.4, 1, 'rubble', { style: 'rubble' }), O('z', 23, 3, 2.4, 0)],
    portraits({ P, cams }) { P('chapel', 'N', 27, 1, 0); P('chapel', 'N', 29, 1, 1); P('chapel', 'S', 27, 1, 2); P('chapel', 'S', 29, 1, 3); P('mouth', 'W', 36.5); P('pump', 'N', 5); P('depot', 'N', 43); P('lockers', 'N', 16); P('water', 'S', 3); P('quarry', 'S', 42); P('cross', 'N', 15); P('cross', 'N', 31); P('west', 'N', 15.6); P('east', 'N', 30.6); cams(); },
    place({ put, W }) {
      W('valve', 'pump', 'W', 25.5, { id: 'v1' }); W('valve', 'water', 'W', 12.5, { id: 'v2' }); W('valve', 'quarry', 'E', 12.5, { id: 'v3' }); W('charge', 'cross', 'N', 25.3, { id: 'charge' }); W('plunger', 'mouth', 'E', 36, { id: 'plunger' });
      W('crate', 'pump', 'N', 1.4); W('workbench', 'pump', 'S', 3); W('barrel', 'pump', 'S', 6.4); W('crate', 'water', 'N', 6.2); W('barrel', 'water', 'N', 1); W('crate', 'quarry', 'N', 40); W('workbench', 'quarry', 'N', 43); put('cart', 41.4, 14, 1); W('barrel', 'depot', 'E', 23.2); W('crate', 'depot', 'E', 26); W('shelf', 'depot', 'S', 41); W('crate', 'depot', 'S', 44.6); W('wardrobe', 'depot', 'N', 40.4);
      W('wardrobe', 'lockers', 'N', 13.2); W('wardrobe', 'lockers', 'N', 18.6); W('wardrobe', 'lockers', 'S', 16); W('desk', 'lockers', 'S', 19); W('pew', 'lockers', 'S', 13); W('altar', 'chapel', 'E', 17.4, { id: 'altar' }); put('pew', 31, 17.4, 1); put('pew', 31, 20.8, 1); W('candelabra', 'chapel', 'E', 16); W('candelabra', 'chapel', 'E', 19); W('wardrobe', 'chapel', 'S', 32.6);
      W('crate', 'mouth', 'W', 34.4); W('workbench', 'mouth', 'E', 38.4); put('cart', 37.3, 19, 0); W('barrel', 'east', 'N', 27.6); W('crate', 'west', 'S', 12.4); W('crate', 'cross', 'N', 11.6); W('barrel', 'cross', 'S', 31); W('crate', 'loopE', 'E', 21.4); W('wardrobe', 'west', 'N', 18.6); W('wardrobe', 'cross', 'S', 17.4); W('wardrobe', 'loopE', 'W', 17.6);
      for (const [x, z] of [[21.8, 30], [24.2, 28.4], [21.8, 22], [24.2, 15.4], [11, 24.4], [19, 26.6], [28, 24.4], [35, 26.6], [13, 11.4], [20, 13.6], [28, 13.6], [34, 11.4], [8.4, 17], [10.6, 22], [37.6, 19.4], [1, 27.6], [6.6, 10], [45, 15], [39, 28], [12, 21.6], [33.6, 22], [20.6, 39], [16, 4.4], [29, 9.6], [20, 9.8], [27, 4]]) put('shroom', x, z, 0);
    },
    mon: { kind: 'dark', first: 30, roam: 1, rageAt: [3, 25.5] },
    items: [{ k: 'dyn', n: 3, rooms: ['pump', 'depot', 'lockers', 'quarry', 'water'] }, { k: 'mem', n: 1, at: 'altar' }, { k: 'flare', n: 6 }, { k: 'note', n: 4 }, { k: 'battery', n: 3 }],
    steps: [{ id: 'valves', t: 'use', at: ['v1', 'v2', 'v3'], cost: {}, hold: 3, noise: 10 }, { id: 'charge', t: 'use', at: ['charge'], cost: { dyn: 3 }, hold: 2.5, noise: 5 }, { id: 'blast', t: 'use', at: ['plunger'], cost: {}, hold: 1.2, open: 'rubble', set: 'blast', noise: 99, rage: 1, free: 1 }, { id: 'exit', t: 'exit', time: 95 }],
  },
  { // 5. Bölüm: tuvalin içi. Köşk, ama tavanı yok.
    id: 'tuval', ...HOUSE, openings: HOUSE.openings.map(o => ({ ...o, lock: o.lock === 'exit' ? 'exit' : null })), openRoof: 1, painted: 1, exitLock: 'exit',
    portraits(c) { HOUSE.portraits(c); for (const [i, f] of [[9, 0], [16, 1], [17, 2], [7, 3]]) c.fam(i, f); },
    place(c) { HOUSE.place(c); c.put('throne', 13, 3.7, 1, { id: 'throne' }); },
    mon: { kind: 'painter', first: 45, mimic: 1 }, statues: { n: p => 1 + Math.ceil(p / 2), at: [[9, 3], [21, 3], [4, 12.6], [26, 20], [9, 19]], speed: 2.3, wake: 'named' },
    items: [{ k: 'note', n: 6 }, { k: 'battery', n: 7 }],
    steps: [{ id: 'names', t: 'name', at: [0, 1, 2, 3], set: 'named' }, { id: 'choice', t: 'choice' }],
  },
];
