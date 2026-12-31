{
const D = DATA, E = ENGINE, W = E.W, H = E.H, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], KEY = 'k8p-battles-1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const fits = s => s && s.phase === 'play' && s.map.length === W * H, wait = ms => new Promise(r => setTimeout(r, ms)), pic = k => `img/${k}_t.webp`;
let S = null, side = 'g', squad = [], look = '', sel = null, mode = null, undo = [], busy = false, T = 48, fore = null, info = null, sound = store.get(KEY + '-snd') !== false, run = 0;
const pref = Object.assign({ map: 'rand', diff: 'normal' }, store.get(KEY + '-pref'));

// ---------- 소리 ----------
let ac; function snd(f, d = .1, type = 'square', v = .05, to) { if (!sound) return; try { ac ||= new (window.AudioContext || webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch {} }

// ---------- 화면 바꾸기 ----------
const show = id => { $$('main').forEach(m => m.hidden = m.id !== id); scrollTo(0, 0); };
function dlg(html, cb) { const d = $('#dlg'); d.innerHTML = html; d.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { d.close(); cb && cb(b.dataset.a); } }; d.oncancel = e => { e.preventDefault(); const x = d.querySelector('[data-a=x]'); if (x) x.click(); }; if (!d.open) d.showModal(); d.scrollTop = 0; }
function title() { run++; busy = false; const s = store.get(KEY); $('#resume').hidden = !fits(s); show('title'); }
$('#go-g').onclick = () => muster('g'); $('#go-d').onclick = () => muster('d'); $('#back').onclick = title; $('#help1').onclick = help;
$('#resume').onclick = () => { S = store.get(KEY); if (S) open(); };
function muster(s) { side = s; const six = D.SIDES[s].six, old = store.get(KEY + '-sq-' + s); squad = old && old.length === 5 && old.every(k => six.includes(k)) ? old : six.slice(0, 5); look = six[0]; drawMuster(); show('muster'); }
function drawMuster() {
  $('#six').innerHTML = D.SIDES[side].six.map(k => { const u = D.UNITS[k]; return `<button class="face${squad.includes(k) ? ' on' : ''}${look === k ? ' see' : ''}" id="f-${k}" style="--c:${u.color}" aria-pressed="${squad.includes(k)}"><img src="${pic(k)}" alt="">${u.name}${u.who && !u.lead ? `<small>${u.who}</small>` : ''}</button>`; }).join('');
  $$('.face').forEach(b => b.onclick = () => { look = b.id.slice(2); drawMuster(); $('#f-' + look).focus({ preventScroll: true }); });
  const u = D.UNITS[look], bar = $('#pickbar'), put = l => { squad = l; drawMuster(); };
  // 고른 이를 어떻게 할지: 두고 가기, 데려가기, 자리가 없으면 맞바꾸기
  if (u.lead) bar.innerHTML = `<p><b>${u.name}</b>: 대장이라 언제나 나간다.</p>`;
  else if (squad.includes(look)) bar.innerHTML = `<p><b>${u.name}</b>: 함께 간다.</p><button id="drop" class="plain">두고 간다</button>`;
  else if (squad.length < 5) bar.innerHTML = `<p><b>${u.name}</b>: 남아 있다.</p><button id="add" class="big">데려간다</button>`;
  else bar.innerHTML = `<p><b>${u.name}</b>: 누구 대신 데려갈지 고른다.</p><div class="swap">${squad.filter(k => !D.UNITS[k].lead).map(k => `<button data-swap="${k}" style="--c:${D.UNITS[k].color}"><img src="${pic(k)}" alt="">${D.UNITS[k].name}</button>`).join('')}</div>`;
  if ($('#drop')) $('#drop').onclick = () => put(squad.filter(k => k !== look)); if ($('#add')) $('#add').onclick = () => put([...squad, look]);
  $$('[data-swap]').forEach(b => b.onclick = () => { snd(520, .05, 'triangle'); put(squad.map(k => k === b.dataset.swap ? look : k)); });
  $('#who').innerHTML = `<img src="img/${look}.webp" alt=""><div><h3>${u.who || u.name}</h3><p class="stat">${u.lead ? '' : `<b>${u.name}</b>. `}${u.role}</p><p>체력 ${u.hp}, 이동 ${u.move}, 피해 ${u.dmg}${u.hits ? ' 두 번' : ''}, 사거리 ${u.reach}${u.armor ? ', 갑옷 ' + u.armor : ''}</p><p>${u.lore}</p><p>${u.note}</p><dl>${u.skills.map(s => `<dt>${D.SKILLS[s].name}</dt><dd>${D.SKILLS[s].desc}</dd>`).join('')}</dl></div>`;
  $('#start').disabled = squad.length !== 5; $('#start').textContent = squad.length === 5 ? '싸우러 간다' : `${5 - squad.length}명을 더 고른다`;
}
const radio = (el, name, o) => { $(el).insertAdjacentHTML('beforeend', o.map(([k, n, d]) => `<label><input type="radio" name="${name}" id="${name}-${k}" value="${k}"${pref[name] === k ? ' checked' : ''}><b>${n}</b>${d}</label>`).join('')); $(el).onchange = e => { pref[name] = e.target.value; store.set(KEY + '-pref', pref); }; };
radio('#maps', 'map', [['rand', '아무 데나', '셋 가운데 하나가 정해진다.'], ...Object.entries(D.MAPS).map(([k, m]) => [k, m.name, m.desc])]); radio('#diff', 'diff', Object.entries(D.DIFF).map(([k, m]) => [k, m.name, m.desc]));
$('#start').onclick = () => {
  const foe = E.other(side), l = D.SIDES[foe].six.slice(1); while (l.length > 4) l.splice(Math.random() * l.length | 0, 1); const M = Object.keys(D.MAPS); store.set(KEY + '-sq-' + side, squad);
  S = E.newGame({ me: side, squad: [D.SIDES[side].lead, ...squad.filter(k => !D.UNITS[k].lead)], enemy: [D.SIDES[foe].lead, ...l], map: pref.map === 'rand' ? M[Math.random() * M.length | 0] : pref.map, diff: pref.diff, seed: Math.random() * 1e9 | 0, first: side });
  open(); talk();
};
const TALK = { g: [['skarsnik', '왕이 또 문을 고쳤다더라. 고마운 일이지. 부술 문이 없으면 심심하거든.'], ['belegar', '스카스닉. 네 이름은 책의 한 쪽을 다 차지했다. 오늘 그 쪽을 찢겠다.'], ['skarsnik', '한 쪽밖에 안 돼? 섭섭하네. 고블라, 땅딸보가 우리를 깔본다.']],
  d: [['belegar', '여기는 내 조상이 돌 하나까지 이름을 붙인 홀이다. 한 걸음도 더 내주지 않는다.'], ['skarsnik', '그 돌, 지금은 고블라가 깔고 앉았는데. 이름을 새로 붙여 줄까, 땅딸보?'], ['belegar', '방패를 들어라. 오늘은 적는 날이 아니라 지우는 날이다.']] };
const END = { g: [['skarsnik', '거봐. 산은 큰 놈 것이 아니라 끝까지 웃는 놈 것이야.'], ['belegar', '웃어 두어라, 고블린. 왕은 장부를 덮은 적이 없다.']], d: [['belegar', '한 줄을 지웠다. 아직 많이 남았다.'], ['skarsnik', '왕님, 뒤를 좀 봐. 거기도 내 굴이거든.']], x: [['skarsnik', '오늘은 여기까지. 고블라가 졸리대.'], ['belegar', '물러가는 것이 아니다. 숨을 고르는 것이다.']] };
const say = l => l.map(([k, t]) => `<div class="talk"><img src="${pic(k)}" alt=""><p><b>${D.UNITS[k].name}</b><br>${t}</p></div>`).join('');
const talk = () => dlg(`<h2>${D.MAPS[S.mapId].name}</h2>${say(TALK[S.me])}<div class="row"><button class="big" data-a="x">시작한다</button></div>`);
function help() {
  dlg(`<h2>하는 법</h2><ul>
<li><b>이기는 법은 셋이다.</b> 적의 대장을 쓰러뜨리거나, 라운드가 끝날 때 적의 깃발 위에 서 있거나, ${D.ROUNDS}라운드가 끝났을 때 체력이 더 많이 남아 있으면 된다. 졸개는 깃발을 빼앗지 못한다.</li>
<li><b>번갈아 하나씩</b> 움직인다. 움직이기 전에는 아래의 얼굴을 눌러 다른 동료로 바꿀 수 있고, 움직인 뒤에는 되돌리고 바꾼다. 고른 인물은 이동 한 번과 행동 한 번을 어느 차례로든 한다. 양쪽이 모두 마치면 라운드가 끝난다.</li>
<li><b>주사위는 없다.</b> 붉은 선과 숫자는 지금 마치면 상대가 바로 다음에 할 일이다. 보고 나서 되돌려도 된다.</li>
<li><b>노란 칸</b>은 갈 수 있는 곳, <b>붉은 칸</b>은 칠 수 있는 곳이다. 상대를 누르면 능력을 볼 수 있다.</li>
<li><b>밀고 끌어라.</b> 구덩이에 빠지면 피해 6을 받고 가장자리로 기어오른다. 가시는 피해 3, 벽이나 다른 이에게 부딪히면 피해 2다.</li>
<li><b>화약통과 포자버섯</b>은 치거나 부딪히면 터져 둘레 모두를 다치게 한다. 피해는 화약통이 4, 버섯이 3이다. 갑옷으로 막지 못한다.</li>
<li><b>룬 문양</b> 위에서는 받는 피해가 2 줄어든다. 갑옷이 있어도 공격은 적어도 1은 들어간다.</li>
<li><b>벽</b>은 모든 공격을 막는다. 두 칸 넘게 떨어진 상대는 곧은 선이 벽이나 돌무더기 모서리에 닿기만 해도 칠 수 없다. 광부의 굴 파기만 벽을 지난다.</li>
<li><b>돌무더기</b>는 길과 시야를 막는다. 한 번 치면 무너진다. <b>용암</b>은 라운드가 끝날 때 위에 선 이에게 피해 2를 준다.</li>
<li><b>산울림</b>은 큰 기술을 쓸 때마다 쌓인다. 10이 되면 다음 라운드에 붉은 테두리로 자리가 보이고, 그 라운드가 끝날 때 돌이 떨어져 피해 4를 준다. 양쪽 모두 맞는다.</li>
<li><b>판이 화면보다 크면</b> 손가락으로 밀어서 둘러본다. 아래의 얼굴을 누르면 그 인물이 있는 곳으로 간다. <b>전체 보기</b>를 누르면 판이 한눈에 들어온다. 얼굴 위의 붉은 숫자는 그 인물이 다음에 받을 피해다.</li>
<li>키보드에서는 1~5로 인물, Q W E R로 행동, Z로 되돌리기, 스페이스로 마치기를 고르고, 화살표로 판을 민다.</li></ul><div class="row"><button class="big" data-a="x">알겠다</button></div>`);
}
$('#menu').onclick = () => dlg(`<h2>메뉴</h2><div class="row"><button class="big" data-a="x">계속한다</button><button class="plain" data-a="h">하는 법</button><button class="plain" data-a="s">소리 ${sound ? '끄기' : '켜기'}</button><button class="plain" data-a="t">첫 화면으로</button></div>`, a => { if (a === 'h') help(); if (a === 's') { sound = !sound; store.set(KEY + '-snd', sound); } if (a === 't') title(); });

// ---------- 판 그리기 ----------
const art = {}, ready = Promise.all(['tiles', 'front', 'props'].map(n => new Promise(ok => { const i = new Image(); i.onload = () => { art[n] = i; ok(); }; i.onerror = ok; i.src = `img/${n}.webp`; })));
const PROP = { o: 0, '^': 1, m: 2, K: 3, R: 4, Y: 5, e: 0, f: 0 }, SZ = { o: 1.02, '^': .96, m: 1.08, K: .92, R: 1.08, Y: .98 };
function paint() {
  const cv = $('#floor'), r = Math.min(2, devicePixelRatio || 1), C = 176; cv.width = W * T * r; cv.height = H * T * r; const c = cv.getContext('2d'); c.scale(r, r); c.imageSmoothingQuality = 'high'; const t = (x, y) => E.tile(S, x, y);
  c.fillStyle = '#8f887c'; c.fillRect(0, 0, W * T, H * T); if (!art.tiles) return;
  const h = (x, y) => { const n = Math.imul(x * 73 + y * 1931 + 17, 2654435761) >>> 0; return ((n ^ n >>> 15) >>> 0) % 100; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T, w = t(x, y) === '#', k = h(x, y), v = w ? 4 : k < 12 ? 1 : k < 30 ? 2 : k < 40 ? 3 : 0;
    c.drawImage(art.tiles, (v * 2 + x % 2) * C, (y % 3) * C, C, C, X, Y, T + .5, T + .5);
    if (w && y < H - 1 && t(x, y + 1) !== '#') c.drawImage(art.front, 0, 0, art.front.width, art.front.height, X, Y + T * .3, T + .5, T * .7 + .5);
    if (!w && t(x, y - 1) === '#') { const g = c.createLinearGradient(0, Y, 0, Y + T * .4); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(X, Y, T, T * .4); }
    if (!w) { c.strokeStyle = '#1b161222'; c.lineWidth = 1; c.strokeRect(X + .5, Y + .5, T - 1, T - 1); }
  }
  const put = (i, x, y, z) => c.drawImage(art.props, i * 192, 0, 192, 192, (x + .5 - z / 2) * T, (y + .5 - z / 2) * T, z * T, z * T);
  for (const l of S.lava) { c.globalAlpha = l.n > 1 ? 1 : .75; put(8, l.x, l.y, .98); c.globalAlpha = 1; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = t(x, y); if (q === 'e' || q === 'f') { const s = (q === 'e') === (S.top === 'g') ? 'g' : 'd'; c.fillStyle = s === 'g' ? '#6f9a3599' : '#2f6fc499'; c.fillRect(x * T + 2, y * T + 2, T - 4, T - 4); put(s === 'g' ? 6 : 7, x, y - .12, 1.15); } else if (q in PROP) put(PROP[q], x, y, SZ[q]); }
  for (const p of S.rocks) { c.fillStyle = '#5a0d0866'; c.fillRect(p.x * T, p.y * T, T, T); c.strokeStyle = '#ff5a3a'; c.lineWidth = Math.max(2, T * .06); c.setLineDash([T * .16, T * .09]); c.strokeRect(p.x * T + T * .07, p.y * T + T * .07, T * .86, T * .86); c.setLineDash([]); }
}
const pos = (e, x, y) => { e.style.transform = `translate(${x * T}px,${y * T}px)`; };
const el = id => document.getElementById('u-' + id);
const tags = u => [[u.root, '묶임'], [u.glass, '시계 ' + u.glass], [u.mark, '원한'], [u.hide, '숨음'], [u.guard, '보호'], [u.bast, '맹세'], [u.aim, '겨눔'], [u.gob, '고블라 없음']].filter(a => a[0] > 0 || (a[1] === '겨눔' && a[0])).map(a => a[1]);
function units() {
  const box = $('#units'); $$('.u').forEach(e => { const u = E.get(S, e.id.slice(2)); if (!u || u.dead) e.remove(); });
  for (const u of S.units) { if (u.dead) continue; let e = el(u.id); const d = E.def(u); if (!e) { e = document.createElement('div'); e.id = 'u-' + u.id; e.className = 'u no'; e.innerHTML = `<img alt="" src="${pic(u.kind)}"><span class="hp"></span><span class="st"></span>`; box.append(e); }
    e.className = 'u' + (u.side !== S.me ? ' foe' : '') + (d.minion ? ' min' : '') + (u.done && !d.minion ? ' done' : '') + (E.hidden(S, u) ? ' hid' : '') + (sel === u.id ? ' sel' : ''); e.style.setProperty('--c', d.color); e.style.zIndex = u.y + 1; pos(e, u.x, u.y); e.querySelector('.hp').textContent = u.hp;
    const tg = tags(u); e.querySelector('.st').innerHTML = tg.length ? `<b>${tg.length > 1 ? tg.length + '개' : tg[0].slice(0, 2)}</b>` : ''; const dm = e.querySelector('.dm'); if (dm) dm.remove(); const f = fore && fore.dmg[u.id]; if (f) e.insertAdjacentHTML('beforeend', `<span class="dm">${f >= u.hp ? '죽음' : '-' + f}</span>`); }
}
function draw() {
  const my = S.turn === S.me && S.phase === 'play', u = sel && E.get(S, sel), k = mode;
  $('#round').textContent = `${S.round}/${D.ROUNDS} 라운드`; const t = $('#turn'); t.textContent = my ? '내 차례' : '상대 차례'; t.className = my ? 'me' : 'foe'; $('#noise i').style.width = S.noise * 10 + '%'; $('#noise span').textContent = `산울림 ${S.noise}`; $('#noise').ariaLabel = `산울림 ${S.noise}/10`;
  const cl = {}; const set = (x, y, c) => cl[x + y * W] = c;
  if (u && my && !busy && E.canAct(S, u)) { if (!k) { E.moves(S, u).forEach(p => set(p.x, p.y, 'mv')); E.targets(S, u, 'atk').forEach(p => set(p.x, p.y, 'tg')); } else E.targets(S, u, k).forEach(p => set(p.x, p.y, ['mend', 'bully', 'guard', 'smoke', 'oath'].includes(k) ? 'ok' : 'tg')); set(u.x, u.y, cl[u.x + u.y * W] || 'cur'); }
  $$('#cells button').forEach((b, i) => { b.className = cl[i] || ''; });
  $('#mine').innerHTML = S.units.filter(o => o.side === S.me && !E.def(o).minion).map(o => `<button class="chip${sel === o.id ? ' sel' : ''}${o.dead ? ' dead' : o.done ? ' done' : ''}" id="c-${o.id}" style="--c:${E.def(o).color}" aria-label="${E.def(o).name} 체력 ${o.hp}"><img src="${pic(o.kind)}" alt=""><span>${o.dead ? '쓰러짐' : o.hp}</span>${my && !busy && !o.dead && fore && fore.dmg[o.id] ? `<b>${fore.dmg[o.id] >= o.hp ? '죽음' : '-' + fore.dmg[o.id]}</b>` : ''}</button>`).join(''); $$('.chip').forEach(b => b.onclick = () => choose(b.id.slice(2)));
  const v = info ? E.get(S, info) : u; const d = v && E.def(v);
  if (k) $('#info').innerHTML = `<h3>${D.SKILLS[k].name}</h3><p>${D.SKILLS[k].desc}</p>`;
  else if (v && !v.dead) $('#info').innerHTML = `<h3>${d.name}${d.who && !d.lead ? ` <small>${d.who}</small>` : ''}</h3><p>체력 ${v.hp}/${v.max}, 이동 ${d.move}, 피해 ${E.power(S, v)}${d.hits ? ' 두 번' : ''}, 사거리 ${d.reach}${d.armor ? ', 갑옷 ' + d.armor : ''}</p><p>${d.note}</p>${tags(v).length ? `<p>지금: ${tags(v).join(', ')}</p>` : ''}${v.side !== S.me && d.skills.length ? `<p>${d.skills.map(s => D.SKILLS[s].name + (v.cd[s] > 0 ? ` (${v.cd[s]}라운드 뒤)` : '')).join(', ')}</p>` : ''}`;
  else $('#info').innerHTML = my ? '<p>움직일 인물을 고른다. 붉은 숫자는 상대가 다음에 줄 피해다.</p>' : '<p>상대가 움직이고 있다.</p>';
  const a = u && u.side === S.me && !u.dead ? ['atk', ...E.skillsOf(u)] : [];
  $('#acts').innerHTML = a.map(s => { const cd = u.cd[s] > 0 ? u.cd[s] : 0, n = my && !busy && E.canAct(S, u) ? E.targets(S, u, s).length : 0; return `<button class="ac${mode === s ? ' on' : ''}" id="a-${s}" ${n ? '' : 'disabled'}>${D.SKILLS[s].name}<small>${cd ? cd + '라운드 뒤' : u.acted ? '행동함' : n ? (D.SKILLS[s].noise ? '산울림 ' + D.SKILLS[s].noise : '조용함') : '대상 없음'}</small></button>`; }).join('');
  $$('.ac').forEach(b => b.onclick = () => skill(b.id.slice(2)));
  $('#undo').disabled = busy || !undo.length; $('#done').disabled = busy || !my || !u || !E.canAct(S, u); $('#done').textContent = u && !u.moved && !u.acted ? '그냥 마치기' : '행동 마치기';
  units(); lines();
}
function lines() { $('#lines').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#lines').innerHTML = fore && !busy ? fore.lines.map(([a, b, c, dash]) => `<path d="M${a[0] + .5} ${a[1] + .5}L${b[0] + .5} ${b[1] + .5}" stroke="#1a0505" stroke-width=".13" stroke-linecap="round" opacity=".6"/><path d="M${a[0] + .5} ${a[1] + .5}L${b[0] + .5} ${b[1] + .5}" stroke="${c}" stroke-width=".07" stroke-linecap="round" ${dash ? 'stroke-dasharray=".16 .14"' : ''}/>`).join('') : ''; }
// 지금 마치면 상대가 할 일
function foresee() {
  fore = null; if (S.phase !== 'play' || S.turn !== S.me) return; const u = sel && E.get(S, sel), C = E.clone(S), touched = u && (u.moved || u.acted); if (!u || !E.canAct(S, u)) return;
  E.finish(C, u.id); if (C.phase !== 'play' || C.turn === C.me) return; const b = {}; S.units.forEach(o => b[o.id] = o.hp); const pl = AI.plan(C), v = E.get(C, pl.id), L = [], from = [v.x, v.y]; if (pl.p) L.push([from, [pl.p.x, pl.p.y], '#ffb347', 1]); if (pl.k && pl.t && !(pl.t.x === (pl.p || v).x && pl.t.y === (pl.p || v).y)) L.push([pl.p ? [pl.p.x, pl.p.y] : from, [pl.t.x, pl.t.y], '#ff3b2e']);
  AI.run(C, pl); fore = { lines: L, dmg: {} }; for (const o of C.units) if (o.side === S.me && b[o.id] > o.hp) fore.dmg[o.id] = o.dead ? 99 : b[o.id] - o.hp;
}
const refresh = () => { foresee(); draw(); };

// ---------- 조작 ----------
function choose(id) { if (busy) return; const u = E.get(S, id); if (!u || u.dead) return; const cur = sel && E.get(S, sel); info = null; mode = null; if (u.side !== S.me || E.def(u).minion || u.done) { info = id; draw(); return; } if (cur && cur !== u && !cur.done && (cur.moved || cur.acted) && undo.length) { info = id; draw(); $('#info').insertAdjacentHTML('afterbegin', `<button id="swapto" class="big">${E.def(cur).name}의 행동을 되돌리고 바꾼다</button>`); $('#info').scrollTop = 0; $('#swapto').onclick = () => { S = undo[0]; undo = []; sel = id; mode = info = null; paint(); refresh(); }; return; } sel = id; snd(520, .05, 'triangle'); refresh(); cam(u.x, u.y); }
function skill(k) { if (busy) return; const u = E.get(S, sel); if (mode === k) mode = null; else { mode = k; if (E.A[k].self) { const t = E.targets(S, u, k)[0]; if (t) return doAct(k, t.x, t.y); } } draw(); }
async function doMove(x, y) { undo.push(E.clone(S)); const ev = E.move(S, sel, x, y); await play(ev); after(); }
async function doAct(k, x, y) { undo.push(E.clone(S)); mode = null; const ev = E.act(S, sel, k, x, y); await play(ev); after(); }
function after() { const u = E.get(S, sel); if (S.phase === 'over') return over(); if (u.dead) return finish(); refresh(); }
function tap(x, y) {
  if (busy || S.phase !== 'play') return; const u = sel && E.get(S, sel), o = E.at(S, x, y), hit = l => l.some(p => p.x === x && p.y === y);
  if (u && S.turn === S.me && E.canAct(S, u)) { if (mode) { if (hit(E.targets(S, u, mode))) return doAct(mode, x, y); mode = null; return draw(); } if (hit(E.moves(S, u))) return doMove(x, y); if (hit(E.targets(S, u, 'atk'))) return doAct('atk', x, y); }
  if (o) choose(o.id); else { info = null; draw(); }
}
async function finish() { const u = sel && E.get(S, sel); if (busy || !u || u.done && !u.dead || S.turn !== S.me) return; const ev = E.finish(S, sel); undo = []; sel = null; mode = info = null; fore = null; await play(ev); loop(); }
async function loop() {
  const me = run; save();
  while (S.phase === 'play' && S.turn !== S.me) { fore = null; busy = true; draw(); await wait(260); if (run !== me) return; const pl = AI.plan(S); const ev = AI.run(S, pl); await play(ev); if (run !== me) return; save(); }
  busy = false; if (S.phase === 'over') return over(); const l = E.waiting(S, S.me); if (!sel || !l.some(u => u.id === sel)) sel = l[0] ? l[0].id : null; refresh(); const c = sel && E.get(S, sel); if (c) cam(c.x, c.y);
}
function over() {
  busy = false; undo = []; fore = null; draw(); store.set(KEY, null); const w = S.win === S.me, x = S.win === 'x'; snd(w ? 392 : 196, .5, 'triangle', .08, w ? 784 : 98);
  const why = { lead: w ? '적의 대장이 쓰러졌다.' : '대장이 쓰러졌다.', flag: x ? '두 깃발이 한꺼번에 넘어갔다.' : w ? '적의 깃발을 빼앗았다.' : '깃발을 빼앗겼다.', time: x ? `${D.ROUNDS}라운드가 지나도록 승부가 나지 않았다.` : `${D.ROUNDS}라운드가 지났다. ${w ? '우리가' : '상대가'} 더 많이 버텼다.` }[S.why];
  dlg(`<h2>${x ? '비겼다' : w ? '이겼다' : '졌다'}</h2><p>${why}</p>${say(END[S.win])}<div class="row"><button class="big" data-a="again">다시 겨룬다</button><button class="plain" data-a="x">판을 본다</button><button class="plain" data-a="t">첫 화면으로</button></div>`, a => { if (a === 'again') muster(S.me); if (a === 't') title(); });
}
const save = () => { if (S && S.phase === 'play') store.set(KEY, S); };
function open() { run++; busy = false; sel = null; mode = info = fore = null; undo = []; $('#units').innerHTML = ''; show('game'); size(); const c = E.waiting(S, S.me)[0] || E.live(S, S.me)[0]; if (c) cam(c.x, c.y, 1); loop(); }
$('#undo').onclick = () => { if (busy || !undo.length) return; S = undo.pop(); mode = info = null; paint(); refresh(); }; $('#done').onclick = finish;
$('#cells').innerHTML = Array.from({ length: W * H }, (_, i) => `<button tabindex="-1" aria-label="${i % W + 1}열 ${(i / W | 0) + 1}행"></button>`).join(''); $('#cells').onclick = e => { const i = $$('#cells button').indexOf(e.target.closest('button')); if (i >= 0) tap(i % W, i / W | 0); };
// 넓은 범위를 치는 기술은 어디까지 닿는지 보여 준다
$('#cells').onpointermove = e => { const i = $$('#cells button').indexOf(e.target.closest('button')); if (busy || !mode || i < 0) return; const u = E.get(S, sel), a = E.A[mode], x = i % W, y = i / W | 0; $$('#cells .sh').forEach(b => b.classList.remove('sh')); if (!E.targets(S, u, mode).some(p => p.x === x && p.y === y)) return; const l = a.shape ? a.shape(S, u, x, y) : a.area ? [...Array(W * H)].map((_, j) => ({ x: j % W, y: j / W | 0 })).filter(p => E.near(S, { x, y }, p, a.area) && E.tile(S, p.x, p.y) !== '#') : []; l.forEach(p => { const b = $$('#cells button')[p.x + p.y * W]; if (b) b.classList.add('sh'); }); };
addEventListener('keydown', e => { if ($('#game').hidden || $('#dlg').open || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(), n = '12345'.indexOf(k), q = 'qwer'.indexOf(k); if (n >= 0) { const b = $$('.chip')[n]; b && b.click(); } else if (q >= 0) { const b = $$('.ac')[q]; b && !b.disabled && b.click(); } else if (k.startsWith('arrow')) { e.preventDefault(); $('#stage').scrollBy({ left: k === 'arrowleft' ? -T * 2 : k === 'arrowright' ? T * 2 : 0, top: k === 'arrowup' ? -T * 2 : k === 'arrowdown' ? T * 2 : 0, behavior: 'smooth' }); } else if (k === 'z') $('#undo').click(); else if (k === ' ') { e.preventDefault(); $('#done').click(); } else if (k === 'escape') { mode = info = null; draw(); } });
function size() {
  if (!S || $('#game').hidden) return; const phone = innerWidth <= 860, st = $('#stage'), tall = Math.max(230, innerHeight - 308); st.style.height = phone ? tall + 'px' : '';
  const fit = Math.floor(Math.min((innerWidth - (phone ? 8 : 420)) / W, (phone ? tall - 8 : st.clientHeight - 20) / H)), big = phone ? 44 : 56;
  T = Math.min(92, pref.all ? Math.max(16, fit) : Math.max(fit, big)); $('#zoom').hidden = fit >= big; $('#zoom').textContent = pref.all ? '크게 보기' : '전체 보기';
  const r = document.documentElement.style; r.setProperty('--T', T + 'px'); r.setProperty('--W', W); r.setProperty('--H', H); $('#board').classList.toggle('tiny', T < 40); $$('.u').forEach(e => e.classList.add('no')); paint(); if (!busy) draw();
}
// 판이 화면보다 크면 밀어서 본다. cam은 그 칸이 가장자리나 바깥에 있을 때만 가운데로 옮긴다
function cam(x, y, now) {
  const s = $('#stage'), b = $('#board'), X = b.offsetLeft + (x + .5) * T, Y = b.offsetTop + (y + .5) * T, m = T * 1.4, vw = s.clientWidth, vh = s.clientHeight;
  const left = Math.max(0, Math.min(s.scrollWidth - vw, X - vw / 2)), top = Math.max(0, Math.min(s.scrollHeight - vh, Y - vh / 2));
  const inX = X > s.scrollLeft + m && X < s.scrollLeft + vw - m, inY = Y > s.scrollTop + m && Y < s.scrollTop + vh - m;
  if (!now && inX && inY || Math.abs(left - s.scrollLeft) < 3 && Math.abs(top - s.scrollTop) < 3) return false;
  s.scrollTo({ left: inX && !now ? s.scrollLeft : left, top: inY && !now ? s.scrollTop : top, behavior: now || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); return true;
}
const mid = () => { const s = $('#stage'), b = $('#board'); return [Math.max(0, Math.min(W - 1, (s.scrollLeft + s.clientWidth / 2 - b.offsetLeft) / T - .5)), Math.max(0, Math.min(H - 1, (s.scrollTop + s.clientHeight / 2 - b.offsetTop) / T - .5))]; };
$('#zoom').onclick = () => { if (busy) return; const [x, y] = mid(), u = sel && E.get(S, sel); pref.all = !pref.all; store.set(KEY + '-pref', pref); size(); if (u && !u.dead) cam(u.x, u.y, 1); else cam(x, y, 1); };
addEventListener('resize', size); ready.then(() => S && !$('#game').hidden && paint());

// ---------- 일어난 일을 차례로 보여 주기 ----------
function pop(x, y, t, c = '') { const p = document.createElement('div'); p.className = 'pop ' + c; p.textContent = t; p.style.left = x * T + 'px'; p.style.top = y * T + 'px'; $('#fx').append(p); setTimeout(() => p.remove(), 760); }
function ring(x, y, r, col) { const p = document.createElement('div'); p.className = 'ring'; p.style.cssText = `left:${(x - r + .5) * T}px;top:${(y - r + .5) * T}px;width:${2 * r * T}px;height:${2 * r * T}px;background:radial-gradient(${col}00 25%,${col} 60%,${col}00 72%)`; $('#fx').append(p); setTimeout(() => p.remove(), 420); }
async function fly(a, x, y, bg, ms = 200) { const p = document.createElement('div'); p.className = 'fly'; const s = T * .26; p.style.cssText = `left:${T * .37}px;top:${T * .37}px;width:${s}px;height:${s}px;border-radius:50%;background:${bg};box-shadow:0 0 8px ${bg}`; pos(p, a.x, a.y); $('#fx').append(p); p.getBoundingClientRect(); pos(p, x, y); await wait(ms); p.remove(); }
async function play(ev) {
  busy = true; const me = run, at = {}, hp = {}; $$('.u').forEach(e => { e.classList.remove('no'); const m = e.style.transform.match(/-?[\d.]+/g); at[e.id.slice(2)] = { x: m[0] / T, y: m[1] / T }; }); $('#lines').innerHTML = ''; $$('.dm').forEach(e => e.remove()); $$('#cells button').forEach(b => b.className = '');
  const go = async (id, path, ms) => { const e = el(id); if (!e) return; for (const [x, y] of path) { pos(e, x, y); e.style.zIndex = y + 1; at[id] = { x, y }; await wait(ms); } };
  for (const v of ev) {
    if (run !== me) return; const p = at[v.id], e = v.id && el(v.id);
    if (p && ['pick', 'hit', 'heal', 'swing'].includes(v.t) && cam(p.x, p.y)) await wait(320);
    if (v.path && v.path.length) cam(...v.path[v.path.length - 1]);
    if (v.t === 'pick') { if (e) { e.classList.add('sel'); await wait(220); } }
    else if (v.t === 'skill') { if (p) pop(p.x, p.y - .3, D.SKILLS[v.k].name, 's'); snd(330, .12, 'triangle', .06, 440); await wait(260); }
    else if (v.t === 'move') { snd(140, .06, 'triangle', .05); await go(v.id, v.path, v.fast ? 130 : 110); }
    else if (['hop', 'jump', 'blink', 'dig'].includes(v.t)) { const q = v.path[v.path.length - 1]; if (v.t === 'blink' || v.t === 'dig') { ring(p.x, p.y, .6, v.t === 'dig' ? '#b08a5a' : '#7a6a90'); } snd(220, .14, 'triangle', .06, 460); await go(v.id, [q], 190); }
    else if (v.t === 'hit' && p) { const q = e && e.querySelector('.hp'); pop(p.x, p.y, v.n); snd(120, .12, 'sawtooth', .07, 60); if (e) { e.classList.remove('shk'); void e.offsetWidth; e.classList.add('shk'); q.textContent = Math.max(0, +q.textContent - v.n); } await wait(230); }
    else if (v.t === 'heal' && p) { const q = e.querySelector('.hp'); if (v.n) pop(p.x, p.y, '+' + v.n, 'h'); q.textContent = +q.textContent + v.n; snd(520, .15, 'sine', .06, 780); await wait(220); }
    else if (v.t === 'die') { if (e) e.style.opacity = 0; snd(200, .35, 'sawtooth', .06, 50); await wait(300); }
    else if (v.t === 'swing' && p) { const dx = v.x - p.x, dy = v.y - p.y; pos(e, p.x + dx * .32, p.y + dy * .32); await wait(90); pos(e, p.x, p.y); }
    else if (v.t === 'shot' && p) { snd(700, .08, 'square', .03, 250); await fly(p, v.x, v.y, v.k === 'web' ? '#fff' : '#ffd27a'); }
    else if (v.t === 'chain' && p) { snd(900, .1, 'square', .03, 300); await fly(p, v.x, v.y, '#c9ccd2', 160); }
    else if (v.t === 'gobbla') { snd(90, .3, 'sawtooth', .09, 50); await fly(p, v.x, v.y, '#e0263c', 220); ring(v.x, v.y, 1.5, '#e0263c'); await wait(150); }
    else if (v.t === 'boom') { ring(v.x, v.y, 1.6, v.k === 'm' ? '#b8f03a' : '#ff8a2a'); snd(80, .35, 'sawtooth', .1, 35); paint(); await wait(220); }
    else if (v.t === 'thud' || v.t === 'smoke') { ring(v.x, v.y, 1.5, v.t === 'smoke' ? '#8d8798' : '#e8d9b0'); snd(100, .2, 'sawtooth', .07, 45); await wait(160); }
    else if (v.t === 'rock') { ring(v.x, v.y, .8, '#c9b89c'); snd(70, .2, 'square', .06, 40); await wait(130); }
    else if (v.t === 'fall' && p) { pop(p.x, p.y, '추락', 's'); pos(e, v.x, v.y); await wait(200); pos(e, p.x, p.y); await wait(120); }
    else if (v.t === 'spawn') { units(); const u = E.get(S, v.id); at[v.id] = { x: u.x, y: u.y }; ring(u.x, u.y, .7, '#d8c23a'); await wait(200); }
    else if (['block', 'guard', 'bump', 'soul', 'grudge', 'glass', 'mark', 'aim', 'miss', 'toll', 'burn', 'shout'].includes(v.t) && p) { const w = { block: '막음', guard: '대신 받음', bump: '쿵', soul: '영혼', grudge: '원한', glass: '모래시계', mark: '책에 적힘', aim: '겨눈다', miss: '빗나감', toll: '때가 됐다', burn: '용암', shout: '' }[v.t]; if (w) pop(p.x, p.y - .3, w, 's'); if (v.t === 'shout') ring(p.x, p.y, 1.4, '#ffd86a'); snd(v.t === 'block' ? 1200 : 300, .08, 'triangle', .05); await wait(210); }
    else if (['place', 'crumble'].includes(v.t)) { paint(); await wait(120); }
    else if (v.t === 'quake') { $('#board').classList.add('shk'); setTimeout(() => $('#board').classList.remove('shk'), 300); pop(...mid(), '산이 운다', ''); snd(50, .7, 'sawtooth', .1, 30); await wait(600); }
    else if (v.t === 'round') { pop(...mid(), v.n + '라운드', 's'); await wait(420); }
  }
  if (run !== me) return; paint(); busy = false; units();
}
// ---------- 시작 ----------
const boot = d => { if (d && fits(d.S)) { S = d.S; open(); } else title(); };
window.claude?.hot?.snapshot?.(() => ({ S: S && S.phase === 'play' && !$('#game').hidden && !busy ? undo[0] || S : store.get(KEY) && !$('#game').hidden ? store.get(KEY) : null }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
window.K8P = { get S() { return S; }, set S(v) { S = v; }, get busy() { return busy; } };
}
