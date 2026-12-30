// 규칙. 화면과 상관없이 돌아간다. 상태 S를 고치고, 일어난 일을 ev에 차례로 적는다.
(function (root) {
const D = root.DATA || require('./data.js'), W = 12, H = 16;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const tile = (S, x, y) => inB(x, y) ? S.map[y * W + x] : '#';
const def = u => D.UNITS[u.kind];
const at = (S, x, y) => S.units.find(u => !u.dead && u.x === x && u.y === y);
const get = (S, id) => S.units.find(u => u.id === id);
const live = (S, side) => S.units.filter(u => !u.dead && (!side || u.side === side));
const solid = t => t === '#' || t === 'R' || t === 'K' || t === 'm';
const floor = t => t === '.' || t === 'Y' || t === '^' || t === 'e' || t === 'f';
const free = (S, x, y) => floor(tile(S, x, y)) && !at(S, x, y);
const other = s => s === 'g' ? 'd' : 'g';
function clone(S) { return { ...S, map: S.map.slice(), lava: S.lava.map(l => ({ ...l })), rocks: S.rocks.slice(), units: S.units.map(u => ({ ...u, cd: { ...u.cd } })) }; }
function rnd(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = S.rng; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }

// 두 칸의 한가운데를 잇는 곧은 선이 지나거나 스치는 칸들. 한 번 셈한 것은 적어 둔다
const LINE = {};
function through(dx, dy) {
  const k = dx * 64 + dy; if (LINE[k]) return LINE[k]; const l = [], e = 1e-9;
  for (let y = Math.min(0, dy); y <= Math.max(0, dy); y++) for (let x = Math.min(0, dx); x <= Math.max(0, dx); x++) {
    if ((!x && !y) || (x === dx && y === dy)) continue; let a = 0, b = 1;
    for (const [d, c] of [[dx, x], [dy, y]]) { if (!d) { if (c) b = -1; continue; } const p = (c - .5) / d, q = (c + .5) / d; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
    if (a <= b + e) l.push([x, y]);
  }
  return LINE[k] = l;
}
// 두 칸 사이가 트여 있는가. 선이 벽이나 돌무더기에 닿으면 막힌다. 바로 곁의 대각선만은 양쪽이 다 막혔을 때 막힌다
function clear(S, a, b) {
  const wall = (x, y) => { const t = tile(S, x, y); return t === '#' || t === 'R'; };
  if (cheb(a, b) <= 1) return a.x === b.x || a.y === b.y || !(wall(a.x, b.y) && wall(b.x, a.y));
  for (const [x, y] of through(b.x - a.x, b.y - a.y)) if (wall(a.x + x, a.y + y)) return false;
  return true;
}
const near = (S, a, b, r) => cheb(a, b) <= r && clear(S, a, b);
const hidden = (S, u) => u.hide > 0 && !S.units.some(m => !m.dead && m.kind === 'miner' && m.side !== u.side && cheb(m, u) <= 3);
const foes = (S, u, r) => S.units.filter(o => !o.dead && o.side !== u.side && !hidden(S, o) && cheb(u, o) <= r && clear(S, u, o));

// ---------- 피해 ----------
function amount(S, u, n, src, raw) {
  if (!raw && src) { if (u.mark > 0 && src.side === 'd') n += 2; }
  if (u.gob > 0) n++;
  if (raw) return n;
  return Math.max(1, n - (def(u).armor || 0) - (tile(S, u.x, u.y) === 'Y' ? 2 : 0) - (u.bast > 0 ? 1 : 0));
}
function hurt(S, u, n, src, ev, raw) {
  if (u.dead) return;
  if (src && !raw) {
    const g = u.guard > 0 && get(S, u.guardBy);
    if (g && !g.dead && g !== src && cheb(g, u) <= 2) { ev.push({ t: 'guard', id: g.id, to: u.id }); u = g; }
    if (u.kind === 'shield' && !u.blocked) { u.blocked = true; ev.push({ t: 'block', id: u.id }); return; }
  }
  n = amount(S, u, n, src, raw); u.hp -= n; ev.push({ t: 'hit', id: u.id, n });
  if (u.hp <= 0) die(S, u, src, ev);
}
function die(S, u, src, ev) {
  u.dead = true; u.hp = 0; ev.push({ t: 'die', id: u.id });
  for (const w of S.units) if (!w.dead && w.kind === 'wizard' && cheb(w, u) <= 3 && w.soul < 3) { w.soul++; const b = w.hp; w.hp = Math.min(w.max, w.hp + 3); ev.push({ t: 'soul', id: w.id }); if (w.hp > b) ev.push({ t: 'heal', id: w.id, n: w.hp - b }); }
  if (u.side === 'd') { const k = S.units.find(b => b.kind === 'belegar' && !b.dead); if (k) { k.grudge = Math.min(3, k.grudge + 1); if (src && src.side === 'g' && !src.dead) src.mark = 2; ev.push({ t: 'grudge', id: k.id }); } }
  if (def(u).lead && !S.win) { S.win = other(u.side); S.why = 'lead'; S.phase = 'over'; }
}
function burst(S, x, y, src, ev) {
  const t = tile(S, x, y); if (t !== 'K' && t !== 'm') return;
  S.map[y * W + x] = '.'; ev.push({ t: 'boom', x, y, k: t }); const c = { x, y };
  for (const u of S.units.filter(u => !u.dead && near(S, c, u, 1))) hurt(S, u, t === 'K' ? 4 : 3, src, ev, true);
  for (const [dx, dy] of N8) if (clear(S, c, { x: x + dx, y: y + dy })) burst(S, x + dx, y + dy, src, ev);
}
function enter(S, u, src, ev) { if (tile(S, u.x, u.y) === '^' && !u.dead) hurt(S, u, 3, src, ev, true); }
function shove(S, u, dx, dy, n, src, ev, stop) {
  for (let i = 0; i < n && !u.dead; i++) {
    const x = u.x + dx, y = u.y + dy, t = tile(S, x, y); if (stop && cheb({ x, y }, stop) < 1) return;
    if ((t === 'K' || t === 'm') && clear(S, u, { x, y })) { burst(S, x, y, src, ev); return; }
    if (solid(t) || !clear(S, u, { x, y })) { ev.push({ t: 'bump', id: u.id }); hurt(S, u, 2, src, ev, true); return; }
    const o = at(S, x, y); if (o) { if (o === stop) return; ev.push({ t: 'bump', id: u.id }); hurt(S, u, 2, src, ev, true); hurt(S, o, 1, src, ev, true); return; }
    if (t === 'o') { ev.push({ t: 'fall', id: u.id, x, y }); hurt(S, u, 6, src, ev, true); return; }
    const p = [u.x, u.y]; u.x = x; u.y = y; ev.push({ t: 'move', id: u.id, path: [[x, y]], fast: 1, from: p }); enter(S, u, src, ev);
  }
}
const sg = Math.sign;
const dirTo = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, ax = Math.abs(dx), ay = Math.abs(dy); return [ax * 2 >= ay ? sg(dx) : 0, ay * 2 >= ax ? sg(dy) : 0]; };
function lane(S, u, r) { // 여덟 방향으로 처음 만나는 적
  const a = []; for (const [dx, dy] of N8) for (let i = 1; i <= r; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (solid(tile(S, x, y)) || !clear(S, u, { x, y })) break; const o = at(S, x, y); if (o) { if (o.side !== u.side && !hidden(S, o)) a.push(o); break; } } return a;
}
const spots = (S, u, r, ok) => { const a = []; for (let y = Math.max(0, u.y - r); y <= Math.min(H - 1, u.y + r); y++) for (let x = Math.max(0, u.x - r); x <= Math.min(W - 1, u.x + r); x++) if ((x !== u.x || y !== u.y) && ok(x, y)) a.push({ x, y }); return a; };
const power = (S, u) => def(u).dmg + (u.soul || 0) + (u.kind === 'belegar' ? u.grudge : 0);
const flank = (S, u, o) => u.kind === 'skulker' && S.units.some(a => !a.dead && a !== u && a.side === u.side && cheb(a, o) <= 1) ? 2 : 0;
const hitAll = (S, u, list, n, ev) => list.forEach(o => hurt(S, o, n, u, ev));
const beside = (S, u, o) => N8.map(([x, y]) => ({ x: o.x + x, y: o.y + y })).filter(p => free(S, p.x, p.y) && tile(S, p.x, p.y) !== '^' && clear(S, o, p)).sort((a, b) => cheb(a, u) - cheb(b, u) || a.y - b.y || a.x - b.x)[0];
const step = (S, u, x, y, ev, how) => { ev.push({ t: how || 'move', id: u.id, path: [[x, y]], from: [u.x, u.y], fast: 1 }); u.x = x; u.y = y; };

// ---------- 기술: T는 고를 수 있는 칸, R은 실행. area는 화면에 보여 줄 범위 ----------
const A = {
  atk: { T: (S, u) => foes(S, u, def(u).reach).concat(spots(S, u, def(u).reach, (x, y) => 'KmR'.includes(tile(S, x, y)) && clear(S, u, { x, y }))),
    R(S, u, x, y, ev) { const o = at(S, x, y); if (!o) { if (tile(S, x, y) === 'R') { S.map[y * W + x] = '.'; ev.push({ t: 'crumble', x, y }); } else { ev.push({ t: 'shot', id: u.id, x, y }); burst(S, x, y, u, ev); } return; }
      for (let i = 0; i < (def(u).hits || 1) && !o.dead; i++) { ev.push({ t: cheb(u, o) > 2 ? 'shot' : 'swing', id: u.id, x, y }); hurt(S, o, power(S, u) + flank(S, u, o), u, ev); } } },
  chain: { T: (S, u) => lane(S, u, 4), R(S, u, x, y, ev) { const o = at(S, x, y), d = [sg(u.x - x), sg(u.y - y)]; ev.push({ t: 'chain', id: u.id, x, y }); hurt(S, o, 2, u, ev); if (!o.dead && !u.dead) shove(S, o, d[0], d[1], cheb(u, o) - 1, u, ev, u); } },
  gobbla: { area: 1, T: (S, u) => spots(S, u, 4, (x, y) => tile(S, x, y) !== '#' && clear(S, u, { x, y })), R(S, u, x, y, ev) { ev.push({ t: 'gobbla', id: u.id, x, y }); hitAll(S, u, S.units.filter(o => !o.dead && o.side !== u.side && near(S, { x, y }, o, 1)), 5, ev); u.gob = 2; } },
  summon: { T: (S, u) => live(S, u.side).filter(o => def(o).minion).length > 1 ? [] : spots(S, u, 2, (x, y) => free(S, x, y) && tile(S, x, y) !== '^' && clear(S, u, { x, y })), R(S, u, x, y, ev) { const o = make(S.n % 2 ? 'archer' : 'spear', x, y, 0, 'm' + S.n++); o.done = true; S.units.push(o); ev.push({ t: 'spawn', id: o.id }); } },
  web: { T: (S, u) => foes(S, u, 4), R(S, u, x, y, ev) { const o = at(S, x, y); ev.push({ t: 'shot', id: u.id, x, y, k: 'web' }); hurt(S, o, 1, u, ev); if (!o.dead) o.root = 1; } },
  mend: { T: (S, u) => live(S, u.side).filter(o => (o.hp < o.max || o.root) && near(S, u, o, 3)), R(S, u, x, y, ev) { const o = at(S, x, y), b = o.hp; o.hp = Math.min(o.max, b + 5); o.root = 0; ev.push({ t: 'heal', id: o.id, n: o.hp - b }); } },
  scythe: { T: (S, u) => N4.filter(([dx, dy]) => fan(u, dx, dy).some(p => { const o = at(S, p.x, p.y); return o && o.side !== u.side && clear(S, u, p); })).map(([dx, dy]) => ({ x: u.x + dx, y: u.y + dy })),
    shape: (S, u, x, y) => fan(u, x - u.x, y - u.y), R(S, u, x, y, ev) { ev.push({ t: 'swing', id: u.id, x, y, k: 'big' }); for (const p of fan(u, x - u.x, y - u.y)) { const o = at(S, p.x, p.y); if (o && o.side !== u.side && clear(S, u, p)) hurt(S, o, 4 + u.soul, u, ev); } } },
  glass: { T: (S, u) => foes(S, u, 5).filter(o => !o.glass), R(S, u, x, y, ev) { const o = at(S, x, y); o.glass = 2; ev.push({ t: 'glass', id: o.id }); } },
  cleave: { self: 1, T: (S, u) => foes(S, u, 1).length ? [{ x: u.x, y: u.y }] : [], shape: (S, u) => foes(S, u, 1).sort((a, b) => a.hp - b.hp).slice(0, 2), R(S, u, x, y, ev) { const l = foes(S, u, 1).sort((a, b) => a.hp - b.hp).slice(0, 2); l.forEach(o => ev.push({ t: 'swing', id: u.id, x: o.x, y: o.y })); hitAll(S, u, l, 5, ev); } },
  bully: { T: (S, u) => live(S, u.side).filter(o => o !== u && o.done && cheb(u, o) <= 3 && (!def(o).minion || foes(S, o, def(o).reach).length)), R(S, u, x, y, ev) { const o = at(S, x, y); ev.push({ t: 'shout', id: u.id, to: o.id }); if (def(o).minion) minion(S, o, ev); else { o.done = false; o.acted = false; o.moved = true; } } },
  shadow: { T: (S, u) => foes(S, u, 5).filter(o => cheb(u, o) <= 1 || beside(S, u, o)), R(S, u, x, y, ev) { const o = at(S, x, y); if (cheb(u, o) > 1 || !clear(S, u, o)) { const p = beside(S, u, o); step(S, u, p.x, p.y, ev, 'blink'); } ev.push({ t: 'swing', id: u.id, x, y }); hurt(S, o, 4 + flank(S, u, o), u, ev); } },
  smoke: { self: 1, T: (S, u) => [{ x: u.x, y: u.y }], area: 1, R(S, u, x, y, ev) { ev.push({ t: 'smoke', x, y }); for (const o of live(S, u.side)) if (cheb(u, o) <= 1) o.hide = 2; } },
  slam: { area: 1, T: (S, u) => spots(S, u, 3, (x, y) => free(S, x, y) && tile(S, x, y) !== '^' && clear(S, u, { x, y })), R(S, u, x, y, ev) { const d = dirTo(u, { x, y }); step(S, u, x, y, ev, 'jump'); ev.push({ t: 'thud', x, y });
      for (const o of S.units.filter(o => !o.dead && o.side !== u.side && near(S, u, o, 1))) { hurt(S, o, 3, u, ev); if (!o.dead) shove(S, o, sg(o.x - x), sg(o.y - y), 1, u, ev); }
      if (!u.dead && free(S, x + d[0], y + d[1]) && clear(S, u, { x: x + d[0], y: y + d[1] })) { step(S, u, x + d[0], y + d[1], ev, 'jump'); enter(S, u, null, ev); } } },
  chomp: { T: (S, u) => foes(S, u, 1), R(S, u, x, y, ev) { ev.push({ t: 'swing', id: u.id, x, y, k: 'big' }); hurt(S, at(S, x, y), 6, u, ev); } },
  smash: { T: (S, u) => foes(S, u, 1), R(S, u, x, y, ev) { const o = at(S, x, y); ev.push({ t: 'swing', id: u.id, x, y, k: 'big' }); hurt(S, o, 5 + u.grudge, u, ev); if (!o.dead) shove(S, o, sg(x - u.x), sg(y - u.y), 2, u, ev); } },
  oath: { self: 1, area: 2, T: (S, u) => [{ x: u.x, y: u.y }], R(S, u, x, y, ev) { ev.push({ t: 'shout', id: u.id }); for (const o of live(S, u.side)) if (cheb(u, o) <= 2) o.bast = 2; } },
  mark: { T: (S, u) => foes(S, u, 5).filter(o => !(o.mark > 0)), R(S, u, x, y, ev) { const o = at(S, x, y); o.mark = 2; ev.push({ t: 'mark', id: o.id }); } },
  ram: { T: (S, u) => lane(S, u, 4), R(S, u, x, y, ev) { const o = at(S, x, y), dx = sg(x - u.x), dy = sg(y - u.y), n = cheb(u, o) - 1; let k = 0; while (k < n && free(S, u.x + dx * (k + 1), u.y + dy * (k + 1))) k++; if (k) step(S, u, u.x + dx * k, u.y + dy * k, ev); enter(S, u, null, ev); if (u.dead) return; ev.push({ t: 'swing', id: u.id, x, y, k: 'big' }); if (k < n) return; hurt(S, o, 3, u, ev); if (!o.dead) shove(S, o, dx, dy, 2, u, ev); } },
  guard: { T: (S, u) => live(S, u.side).filter(o => o !== u && !(o.guard > 0) && cheb(u, o) <= 2), R(S, u, x, y, ev) { const o = at(S, x, y); o.guard = 2; o.guardBy = u.id; ev.push({ t: 'shout', id: u.id, to: o.id }); } },
  whirl: { self: 1, area: 1, T: (S, u) => foes(S, u, 1).length ? [{ x: u.x, y: u.y }] : [], R(S, u, x, y, ev) { ev.push({ t: 'thud', x, y }); hitAll(S, u, S.units.filter(o => !o.dead && o.side !== u.side && near(S, u, o, 1)), 4, ev); } },
  throwaxe: { T: (S, u) => foes(S, u, 4), R(S, u, x, y, ev) { ev.push({ t: 'shot', id: u.id, x, y }); hurt(S, at(S, x, y), 4, u, ev); } },
  aim: { T: (S, u) => foes(S, u, 7), R(S, u, x, y, ev) { const o = at(S, x, y); u.aim = o.id; ev.push({ t: 'aim', id: u.id, to: o.id }); } },
  trap: { T: (S, u) => spots(S, u, 3, (x, y) => tile(S, x, y) === '.' && !at(S, x, y) && clear(S, u, { x, y })), R(S, u, x, y, ev) { S.map[y * W + x] = '^'; ev.push({ t: 'place', x, y }); } },
  keg: { T: (S, u) => spots(S, u, 3, (x, y) => tile(S, x, y) === '.' && !at(S, x, y) && clear(S, u, { x, y })), R(S, u, x, y, ev) { S.map[y * W + x] = 'K'; ev.push({ t: 'place', x, y }); } },
  bomb: { area: 1, T: (S, u) => spots(S, u, 4, (x, y) => tile(S, x, y) !== '#' && clear(S, u, { x, y })), R(S, u, x, y, ev) { ev.push({ t: 'shot', id: u.id, x, y }, { t: 'boom', x, y, k: 'K' }); for (const o of S.units.filter(o => !o.dead && near(S, { x, y }, o, 1))) hurt(S, o, 4, u, ev); for (const [dx, dy] of [[0, 0], ...N8]) if (clear(S, { x, y }, { x: x + dx, y: y + dy })) burst(S, x + dx, y + dy, u, ev); } },
  tunnel: { area: 1, T: (S, u) => spots(S, u, 5, (x, y) => free(S, x, y) && tile(S, x, y) !== '^'), R(S, u, x, y, ev) { step(S, u, x, y, ev, 'dig'); u.root = 0; hitAll(S, u, S.units.filter(o => !o.dead && o.side !== u.side && near(S, u, o, 1)), 3, ev); } },
  cavein: { T: (S, u) => spots(S, u, 3, (x, y) => (tile(S, x, y) === '.' || at(S, x, y)) && clear(S, u, { x, y })), R(S, u, x, y, ev) { ev.push({ t: 'rock', x, y }); const o = at(S, x, y); if (o) hurt(S, o, 4, u, ev); else S.map[y * W + x] = 'R'; } }
};
function fan(u, dx, dy) { return [0, -1, 1].map(k => ({ x: u.x + dx + (dy ? k : 0), y: u.y + dy + (dx ? k : 0) })); }

// ---------- 이동 ----------
function moves(S, u) {
  if (u.moved || u.root > 0 || u.done) return [];
  const jump = u.kind === 'hopper', dig = u.kind === 'miner', seen = new Map([[u.y * W + u.x, null]]), out = []; let q = [[u.x, u.y]];
  for (let d = 0; d < def(u).move; d++) { const nx = []; for (const [x, y] of q) for (const [dx, dy] of N4) {
    const a = x + dx, b = y + dy, k = b * W + a; if (!inB(a, b) || seen.has(k)) continue; const t = tile(S, a, b), o = at(S, a, b);
    if (t === '#') continue; if (!jump) { if (t === 'o' || t === 'K' || t === 'm' || (t === 'R' && !dig)) continue; if (o && o.side !== u.side) continue; }
    seen.set(k, y * W + x); const ok = floor(t) && !o; if (ok) out.push({ x: a, y: b });
    if (t !== '^' || jump) nx.push([a, b]); } q = nx; }
  out.path = (x, y) => { const p = []; let k = y * W + x; while (k !== null && k !== u.y * W + u.x) { p.unshift([k % W, k / W | 0]); k = seen.get(k); } return p; };
  return out;
}
const canAct = (S, u) => S.phase === 'play' && !u.dead && !u.done && u.side === S.turn && !def(u).minion;
function move(S, id, x, y, ev = []) {
  const u = get(S, id), m = moves(S, u); if (!m.some(p => p.x === x && p.y === y)) return null;
  const path = m.path(x, y); if (u.kind === 'shaman') lay(S, u.x, u.y);
  ev.push({ t: u.kind === 'hopper' ? 'hop' : 'move', id, path, from: [u.x, u.y] }); u.x = x; u.y = y; u.moved = true; enter(S, u, null, ev); over(S, u); return ev;
}
const lay = (S, x, y) => { if (tile(S, x, y) !== '.' ) return; const l = S.lava.find(l => l.x === x && l.y === y); if (l) l.n = 2; else S.lava.push({ x, y, n: 2 }); };
const over = (S, u) => { if (u.dead && !u.done) u.done = true; };
const skillsOf = u => def(u).skills;
const targets = (S, u, k) => u.acted || (k !== 'atk' && u.cd[k] > 0) ? [] : A[k].T(S, u);
function act(S, id, k, x, y, ev = []) {
  const u = get(S, id); if (!targets(S, u, k).some(p => p.x === x && p.y === y)) return null;
  u.acted = true; if (k !== 'atk') { u.cd[k] = D.SKILLS[k].cd; ev.push({ t: 'skill', id, k }); }
  S.noise = Math.min(10, S.noise + D.SKILLS[k].noise);
  if (!['smoke', 'mend', 'bully', 'guard', 'oath'].includes(k)) u.hide = 0;
  A[k].R(S, u, x, y, ev); over(S, u); return ev;
}
const waiting = (S, side) => S.units.filter(u => !u.dead && !u.done && u.side === side && !def(u).minion);
function finish(S, id, ev = []) {
  const u = get(S, id); u.done = true; u.root = 0; if (S.phase !== 'play') return ev;
  const o = other(S.turn); if (waiting(S, o).length) S.turn = o; else if (!waiting(S, S.turn).length) roundEnd(S, ev);
  return ev;
}
function minion(S, u, ev) { // 졸개: 가까운 적에게 다가가 친다
  const pickT = () => foes(S, u, def(u).reach).sort((a, b) => a.hp - b.hp || cheb(a, u) - cheb(b, u))[0]; let o = pickT();
  if (!o && !u.moved) { u.done = false; const E = live(S, other(u.side)); if (E.length) { const m = moves(S, u).filter(p => tile(S, p.x, p.y) !== '^'), v = p => { const c = E.some(e => !hidden(S, e) && near(S, p, e, def(u).reach)); return Math.min(...E.map(e => cheb(p, e))) - (c ? 50 : 0); }; const b = m.map(p => [v(p), p]).sort((a, b) => a[0] - b[0])[0]; if (b && b[0] < v(u)) { const path = m.path ? null : null; move(S, u.id, b[1].x, b[1].y, ev); } } u.done = true; o = pickT(); }
  if (o && !u.dead) A.atk.R(S, u, o.x, o.y, ev);
}
function roundEnd(S, ev) {
  ev.push({ t: 'end', n: S.round });
  for (const u of S.units) if (!u.dead && u.aim) { const o = get(S, u.aim); u.aim = 0; if (o && !o.dead && cheb(u, o) <= 9 && clear(S, u, o)) { ev.push({ t: 'shot', id: u.id, x: o.x, y: o.y }); hurt(S, o, 7, u, ev); } else if (o && !o.dead) ev.push({ t: 'miss', id: o.id }); }
  for (const u of live(S)) if (def(u).minion) { u.moved = false; minion(S, u, ev); }
  for (const l of S.lava) { const u = at(S, l.x, l.y); if (u && u.kind !== 'shaman') { ev.push({ t: 'burn', id: u.id }); hurt(S, u, 2, null, ev, true); } l.n--; } S.lava = S.lava.filter(l => l.n > 0);
  for (const u of S.units) if (!u.dead && u.glass > 0 && !--u.glass) { ev.push({ t: 'toll', id: u.id }); hurt(S, u, 6, null, ev, true); }
  for (const p of S.rocks) { ev.push({ t: 'rock', x: p.x, y: p.y }); const u = at(S, p.x, p.y); if (u) hurt(S, u, 4, null, ev, true); else if (tile(S, p.x, p.y) === '.') S.map[p.y * W + p.x] = 'R'; } S.rocks = [];
  if (S.phase !== 'play') { ev.push({ t: 'over' }); return; }
  for (const s of ['g', 'd']) { const f = flagOf(S, s), u = at(S, f.x, f.y); if (u && u.side !== s && !def(u).minion) { if (S.win) S.win = 'x'; else S.win = u.side; S.why = 'flag'; S.phase = 'over'; } }
  if (S.phase === 'play' && S.round >= D.ROUNDS) { const v = s => S.units.filter(u => u.side === s && !def(u).minion).reduce((a, u) => a + u.hp / u.max, 0), a = v('g'), b = v('d'); S.win = Math.abs(a - b) < .005 ? 'x' : a > b ? 'g' : 'd'; S.why = 'time'; S.phase = 'over'; }
  if (S.phase !== 'play') { ev.push({ t: 'over' }); return; }
  S.round++; for (const u of S.units) { u.done = !!def(u).minion; u.moved = u.acted = u.blocked = false; for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--; for (const k of ['hide', 'bast', 'mark', 'guard', 'gob']) if (u[k] > 0) u[k]--; }
  if (S.noise >= 10) { S.noise = 0; const c = []; const add = (x, y) => { if (inB(x, y) && !'#oef'.includes(tile(S, x, y)) && !c.some(p => p.x === x && p.y === y)) c.push({ x, y }); }; for (const s of ['g', 'd']) { const l = live(S, s).filter(u => !def(u).minion); for (let i = 0; i < 2 && l.length; i++) { const u = l.splice(rnd(S) * l.length | 0, 1)[0]; add(u.x, u.y); } } for (let i = 0; i < 14; i++) add(rnd(S) * W | 0, rnd(S) * H | 0); S.rocks = c; ev.push({ t: 'quake' }); }
  S.turn = S.round % 2 ? S.first : other(S.first); if (!waiting(S, S.turn).length) S.turn = other(S.turn); ev.push({ t: 'round', n: S.round });
}
const flagOf = (S, side) => { const top = S.top === side; const i = S.map.indexOf(top ? 'e' : 'f'); return { x: i % W, y: i / W | 0 }; };
function make(kind, x, y, hp, id) { const d = D.UNITS[kind], m = Math.max(1, d.hp + hp); return { id: id || kind, kind, side: d.side, x, y, hp: m, max: m, cd: {}, done: false, moved: false, acted: false, blocked: false, dead: false, root: 0, hide: 0, bast: 0, mark: 0, guard: 0, guardBy: 0, gob: 0, glass: 0, aim: 0, soul: 0, grudge: 0 }; }
// me는 아래쪽에서 시작한다
function newGame({ me, squad, enemy, map, diff, seed, first }) {
  const top = D.MAPS[map].rows, bot = top.slice().reverse().map(r => [...r].reverse().join('').replace('e', 'f')), foe = other(me);
  const S = { v: 1, map: [...top.join(''), ...bot.join('')], mapId: map, diff, me, top: foe, turn: first || me, first: first || me, round: 1, noise: 0, n: 0, rng: seed | 0, units: [], lava: [], rocks: [], phase: 'play', win: null, why: '' };
  const P = [[6, 1], [3, 2], [5, 2], [7, 2], [9, 2]]; const line = k => ['boss', 'shield', 'axes', 'hopper', 'miner', 'shaman'].includes(k) ? 0 : 1;
  const put = (sq, up) => { const L = sq.slice(1).sort((a, b) => line(a) - line(b)), O = [P[2], P[3], P[1], P[4]]; [[sq[0], P[0]], ...L.map((k, i) => [k, O[i]])].forEach(([k, [x, y]]) => S.units.push(make(k, up ? x : W - 1 - x, up ? y : H - 1 - y, up ? D.DIFF[diff].hp : 0))); };
  put(squad, false); put(enemy, true); return S;
}
root.ENGINE = { W, H, A, N8, cheb, tile, def, at, get, live, clone, clear, near, hidden, foes, moves, move, act, finish, targets, skillsOf, waiting, canAct, newGame, flagOf, other, amount, power, solid, floor, rnd, fan };
if (typeof module !== 'undefined') module.exports = root.ENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
