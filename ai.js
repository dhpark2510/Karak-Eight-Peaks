// 컴퓨터. 한 명의 이동과 행동을 모두 해 보고 가장 나은 자리를 고른다. 같은 판에서는 언제나 같은 선택을 하므로 미리 보여 줄 수 있다.
(function (root) {
const D = root.DATA || require('./data.js'), E = root.ENGINE || require('./engine.js'), { cheb, def } = E;
function score(S, me) {
  if (S.phase === 'over') return S.win === me ? 1e4 : S.win === 'x' ? 0 : -1e4;
  let v = 0; const L = S.units.filter(u => !u.dead), lead = s => L.find(u => u.side === s && def(u).lead);
  // 적이 깃발 가까이 오면 지키러 돌아온다. 대장이 깃발 위에 서면 아무도 빼앗지 못한다
  const G = {}; for (const s of ['g', 'd']) { const f = E.flagOf(S, s); G[s] = { f, hot: L.some(o => o.side !== s && !def(o).minion && cheb(o, f) <= 5) }; }
  for (const u of L) {
    const d = def(u), k = u.side === me ? 1 : -1; let w = Math.min(u.hp, u.max) * (d.lead ? 1.5 : 1) + (d.minion ? 1 : 7) + (u.soul + u.grudge) * 1.2;
    if (u.glass) w -= Math.min(u.hp, 6) * .8 + (u.hp <= 6 ? 5 : 0);
    if (u.root && !u.done) w -= 1.6; if (u.mark) w -= 1.6; if (u.hide) w += 1.2; if (u.bast) w += .7; if (u.guard) w += .9; if (u.gob) w -= .8;
    for (const s in u.cd) if (u.cd[s] > 0) w -= .28 * Math.min(u.cd[s], 3);
    if (S.lava.some(l => l.x === u.x && l.y === u.y) && u.kind !== 'shaman') w -= u.hp <= 2 ? 8 : 1.6;
    if (S.rocks.some(r => r.x === u.x && r.y === u.y)) w -= u.hp <= 4 ? 10 : u.done ? 3.6 : .8;
    if (E.tile(S, u.x, u.y) === 'Y') w += .8;
    if (u.aim) { const o = E.get(S, u.aim); if (o && !o.dead) w += (E.amount(S, o, 7, u) >= o.hp ? 6 : 3) * (o.done ? 1 : .45); }
    let t = 0, m = 99; const hid = E.hidden(S, u);
    for (const o of L) if (o.side !== u.side) {
      const c = cheb(u, o); if (c < m) m = c; const od = def(o);
      if (!hid && c <= od.reach + (o.root || o.done ? 0 : od.move)) t += E.power(S, o) * (od.hits || 1) * (o.done ? .22 : .5);
    }
    w -= Math.min(t, u.hp) * .3 + (t * .9 >= u.hp ? 2.5 : 0) * (d.lead ? 4 : 1) + (d.lead ? t * .25 : 0);
    if (!d.minion) { const f = E.flagOf(S, E.other(u.side)), q = cheb(u, f), foe = lead(E.other(u.side)); w -= (d.lead ? Math.max(0, m - 4) * .2 : m * .28 + q * .12) + (foe && !d.lead ? cheb(u, foe) * .1 : 0); if (!q) w += E.waiting(S, E.other(u.side)).length ? 5 : 400; else if (q <= 2) w += .7; }
    const h = G[u.side]; if (h.hot && !d.minion) { const c = cheb(u, h.f); w -= Math.min(c, 8) * (d.lead ? .5 : .12); if (!c) w += d.lead ? 2 : 1; }
    v += k * w;
  }
  return v;
}
const hash = (S, u, i) => { let h = S.rng ^ S.round * 977 ^ i * 7919; for (const c of u.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; return (Math.imul(h, 1540483477) >>> 0) / 4294967296; };
function plan(S, deep = 6) {
  const me = S.turn, slip = me !== S.me ? D.DIFF[S.diff].slip : 0; const all = []; let i = 0;
  for (const u of E.waiting(S, me)) {
    const M = [null, ...E.moves(S, u)], dup = k => ['bully'].includes(k);
    for (const p of M) {
      const B = E.clone(S); if (p) E.move(B, u.id, p.x, p.y); const b = E.get(B, u.id);
      const tryIt = (k, t) => { const C = k ? E.clone(B) : B; if (k) E.act(C, u.id, k, t.x, t.y); E.finish(C, u.id); let v = score(C, me) + hash(S, u, i++) * (.05 + slip); all.push({ v, id: u.id, p, k, t: t && { x: t.x, y: t.y }, C: deep ? C : null }); };
      if (!b.dead && B.phase === 'play') for (const k of ['atk', ...E.skillsOf(b)]) for (const t of E.targets(B, b, k)) {
        if ((k === 'gobbla' || k === 'bomb') && !B.units.some(o => !o.dead && o.side !== me && cheb(o, t) <= 1)) continue;
        if (k === 'slam' && !B.units.some(o => !o.dead && o.side !== me && cheb(o, t) <= 1)) continue;
        if ((k === 'keg' || k === 'trap' || k === 'cavein') && !B.units.some(o => !o.dead && o.side !== me && cheb(o, t) <= 1)) continue;
        if (k === 'tunnel' && p) continue;
        tryIt(k, t);
      }
      tryIt(null, null);
    }
  }
  all.sort((a, b) => b.v - a.v); if (!deep || all.length < 2) return all[0];
  // 좋아 보이는 몇 수는 상대가 가장 아프게 되받아친 뒤까지 본다
  const top = [], seen = {}; for (const a of all) { const k = a.id + a.k + (a.t ? a.t.x + ',' + a.t.y : ''); if (seen[k]) continue; seen[k] = 1; top.push(a); if (top.length >= deep) break; }
  for (const a of top) { if (a.C.phase !== 'play') { a.w = score(a.C, me); continue; } const r = plan(a.C, 0); const s2 = r && a.C.turn !== me ? -r.v : a.v; a.w = s2 * .75 + a.v * .25 + (slip ? hash(S, { id: a.id }, 3) * slip : 0); }
  top.sort((a, b) => b.w - a.w); return top[0];
}
function run(S, pl) { const ev = [{ t: 'pick', id: pl.id }]; if (pl.p) E.move(S, pl.id, pl.p.x, pl.p.y, ev); const u = E.get(S, pl.id); if (pl.k && !u.dead && S.phase === 'play') E.act(S, pl.id, pl.k, pl.t.x, pl.t.y, ev); E.finish(S, pl.id, ev); return ev; }
root.AI = { plan, run, score };
if (typeof module !== 'undefined') module.exports = root.AI;
})(typeof window !== 'undefined' ? window : globalThis);
