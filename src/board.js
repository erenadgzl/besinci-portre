// Açık odalar listesi, sunucusuz. Her açık oda PeerJS'te sabit bir "vitrin" kimliği alır; menüdekiler bu kimlikleri yoklar ve bilgiyi doğrudan ev sahibinden dinler.
import { Peer } from 'peerjs';
import { opt } from './net.js';
export const SLOTS = 12;
const PRE = ns => 'besinci-portre-acik-' + (ns ? ns + '-' : ''), VIEW = 40;
const kill = p => { try { p?.destroy(); } catch { } };
// Ev sahibi tarafı. info() güncel bilgiyi verir, state(s): 'on' | 'full' | 'err'
export class Sign {
  constructor(ns, info, state) { this.ns = ns; this.info = info; this.state = state; this.order = Array.from({ length: SLOTS }, (_, i) => i).sort(() => Math.random() - .5); this.timer = setInterval(() => this.push(), 4000); this.next(); }
  next() { if (this.closed) return; const n = this.order.pop(); if (n === undefined) { this.state('full'); return; } let up = false; const p = this.peer = new Peer(PRE(this.ns) + n, opt); this.conns = new Set();
    p.on('open', () => { up = true; this.slot = n; this.state('on'); });
    p.on('error', e => { if (up || this.closed) return; kill(p); if (e.type === 'unavailable-id') this.next(); else { this.state('err'); this.order.push(n); setTimeout(() => this.next(), 10000); } });
    p.on('disconnected', () => { if (up && !this.closed) setTimeout(() => !this.closed && p.disconnected && !p.destroyed && p.reconnect(), 1500); });
    p.on('connection', c => { if (this.conns.size >= VIEW) { c.on('open', () => c.close()); return; } this.conns.add(c); const off = () => this.conns.delete(c); c.on('open', () => c.send(this.info())); c.on('close', off); c.on('error', off); }); }
  push(m = this.info()) { for (const c of this.conns || []) if (c.open) c.send(m); }
  close() { if (this.closed) return; this.push({ t: 'bye' }); this.closed = true; clearInterval(this.timer); const p = this.peer; setTimeout(() => kill(p), 150); }
}
// Menü tarafı. draw(rooms, state): 'wait' | 'ok' | 'err'
export class Board {
  constructor(ns, draw) { this.ns = ns; this.draw = draw; this.rooms = new Map(); this.pend = new Map(); this.st = 'wait'; }
  start() { if (this.on) return; this.on = true; this.st = 'wait'; this.emit(); this.open(); this.timer = setInterval(() => this.sweep(), 2000); }
  open() { if (!this.on) return; const p = this.peer = new Peer(opt); p.on('open', () => { if (p === this.peer) this.scan(); });
    p.on('error', e => { if (p !== this.peer || !this.on) return; if (e.type === 'peer-unavailable') { const n = +e.message.match(/-(\d+)$/)?.[1]; this.drop(n, true); return; } if (e.type === 'webrtc') return; this.fail(p); });
    p.on('disconnected', () => { if (p === this.peer && this.on && !p.destroyed) this.fail(p); }); }
  fail(p) { this.peer = null; kill(p); this.pend.clear(); this.rooms.clear(); this.st = 'err'; this.emit(); clearTimeout(this.re); this.re = setTimeout(() => this.open(), 10000); }
  scan() { if (!this.on || !this.peer?.open || document.hidden) return; this.last = performance.now(); for (let n = 0; n < SLOTS; n++) { if (this.rooms.has(n) || this.pend.has(n)) continue; const c = this.peer.connect(PRE(this.ns) + n, { reliable: true, serialization: 'json' }); if (!c) continue; this.pend.set(n, { c, t: performance.now() });
      c.on('data', m => { if (this.rooms.get(n)?.c !== c && this.pend.get(n)?.c !== c) return; if (m?.t === 'bye') { this.drop(n); return; } const r = clean(m); if (!r) return; this.pend.delete(n); this.rooms.set(n, { c, r, t: performance.now() }); this.st = 'ok'; this.emit(); });
      const off = () => { if (this.rooms.get(n)?.c === c || this.pend.get(n)?.c === c) this.drop(n); }; c.on('close', off); c.on('error', off); } }
  drop(n, onlyPend) { const a = this.pend.get(n), b = onlyPend ? null : this.rooms.get(n); this.pend.delete(n); if (b) this.rooms.delete(n); for (const x of [a, b]) try { x?.c.close(); } catch { } if (!this.pend.size) this.st = 'ok'; if (b || !this.pend.size) this.emit(); }
  sweep() { const t = performance.now(); for (const [n, x] of [...this.pend]) if (t - x.t > 12000) this.drop(n); for (const [n, x] of [...this.rooms]) if (t - x.t > 14000) this.drop(n); if (this.last && t - this.last > 20000) this.scan(); }
  emit() { const seen = new Set(); this.draw([...this.rooms.values()].map(x => x.r).filter(r => !seen.has(r.code) && seen.add(r.code)), this.st); }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); clearTimeout(this.re); kill(this.peer); this.peer = null; this.last = 0; this.rooms.clear(); this.pend.clear(); }
}
// Yabancıdan gelen veri: biçimi tutmayan oda listeye girmez
function clean(m) { if (!m || typeof m !== 'object' || !/^[A-Z2-9]{6}$/.test(m.code)) return null; const i = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!i(m.n, 1, 4) || !i(m.lvl, 0, 4)) return null; return { code: m.code, name: String(m.name || 'Misafir').slice(0, 14), n: m.n, lvl: m.lvl, on: !!m.on }; }
