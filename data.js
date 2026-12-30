// 규칙 수치와 글. 균형을 고칠 때는 이 파일만 만지면 된다.
(function (root) {
// reach: 기본 공격 거리, armor: 받는 피해 감소
const UNITS = {
  skarsnik: { side: 'g', name: '스카스닉', role: '전쟁군주. 끌고, 부르고, 고블라를 푼다', hp: 28, move: 4, dmg: 3, reach: 2, color: '#e8c23a', lead: 1, skills: ['chain', 'gobbla', 'summon'],
    note: '두 칸 앞까지 찌른다.', lore: '아무도 이름을 부르지 않던 꼬마가 카락 에이트 픽스에서 가장 두려운 이름이 되었다. 비결을 물으면 대답 대신 웃는다. 고블라만 그 웃음의 뜻을 안다.' },
  shaman: { side: 'g', name: '용암 스파이더 샤먼', role: '발을 묶고, 땅을 달구고, 동료를 돌본다', hp: 15, move: 4, dmg: 3, reach: 1, armor: 1, color: '#ff7a2e', skills: ['web', 'mend'],
    note: '용암 발자국: 떠난 자리에 용암이 남아 라운드가 끝날 때 위에 선 이를 태운다. 자신은 타지 않는다.', lore: '덜 자란 용암 아라크나록의 등에 나무 상자를 얹고 산다. 거미가 자라면 상자도 바꿔야 하는데, 샤먼은 벌써 두 번이나 못질을 다시 했다.' },
  wizard: { side: 'g', name: '자수정 마법사', role: '적에게 죽을 때를 정해 준다', hp: 14, move: 4, dmg: 3, reach: 1, color: '#a765f0', skills: ['scythe', 'glass'],
    note: '영혼 거두기: 3칸 안에서 누가 쓰러지면 체력 3을 되찾고 피해가 1 늘어난다. 셋까지 쌓인다.', lore: '다른 고블린이 와아아 하고 외칠 때, 이 마법사는 모래가 떨어지는 소리를 듣는다. 허리에 단 모래시계마다 주인이 있다. 자기 것은 아직 찾지 못했다.' },
  boss: { side: 'g', name: '고블린 빅 보스', role: '앞에서 버티며 부하를 다그친다', hp: 19, move: 4, dmg: 4, reach: 1, armor: 1, color: '#c9d0da', skills: ['cleave', 'bully'],
    note: '갑옷: 받는 피해가 1 줄어든다.', lore: '가장 비싼 투구를 쓴 자가 보스다. 그래서 투구를 샀다. 순서가 바뀌었다고 말한 부하는 지금 투구를 닦고 있다.' },
  skulker: { side: 'g', name: '내스티 스컬커', role: '숨어들어 급소를 찌른다', hp: 16, move: 5, dmg: 3, reach: 1, color: '#7fd24a', skills: ['shadow', 'smoke'],
    note: '비열한 한 방: 우리 편과 붙어 있는 적에게 피해를 2 더 준다.', lore: '정정당당하게 이긴 적이 한 번도 없다는 것이 자랑이다. 진 적도 없다고 하는데, 본 사람이 남아 있지 않아 확인할 길은 없다.' },
  hopper: { side: 'g', name: '스퀴그 호퍼', role: '뛰어넘고, 내리찍고, 튕긴다', hp: 20, move: 5, dmg: 3, reach: 1, color: '#f0506a', skills: ['slam', 'chomp'],
    note: '뛰어넘기: 움직일 때 적과 구덩이와 돌무더기를 뛰어넘는다. 벽은 넘지 못한다.', lore: '스퀴그를 모는 법은 간단하다. 올라탄다. 그다음은 스퀴그가 정한다. 이 호퍼는 자기가 가고 싶던 곳이 마침 거기였다고 늘 우긴다.' },
  belegar: { side: 'd', name: '벨레가르', role: '왕. 원한을 적고, 원한을 갚는다', hp: 20, move: 4, dmg: 4, reach: 1, armor: 1, color: '#4f9bff', lead: 1, skills: ['smash', 'oath', 'mark'],
    note: '원한의 책: 드워프가 쓰러질 때마다 피해가 1 늘고(셋까지), 쓰러뜨린 적은 저절로 책에 적힌다.', lore: '조상의 홀을 되찾겠다고 맹세하고 산에 들어왔다. 되찾은 방보다 적은 이름이 더 많다. 그래도 왕은 한 번도 나가는 길을 묻지 않았다.' },
  shield: { side: 'd', name: '방패 전사', role: '첫 공격을 막고 동료를 감싼다', hp: 15, move: 4, dmg: 3, reach: 1, color: '#e2683c', skills: ['ram', 'guard'],
    note: '굳은 방패: 라운드마다 처음 받는 공격 하나를 완전히 막는다.', lore: '투구의 깃 셋은 지켜 낸 문의 수다. 넷째 깃을 꽂을 자리는 이미 뚫어 두었다. 무너진 문은 세지 않지만, 잊지도 않는다.' },
  axes: { side: 'd', name: '쌍도끼 전사', role: '빠르게 다가가 두 번 벤다', hp: 13, move: 5, dmg: 2, hits: 2, reach: 1, color: '#9fc04a', skills: ['whirl', 'throwaxe'],
    note: '쌍도끼: 기본 공격이 두 번 들어간다. 갑옷은 두 번 모두 막는다.', lore: '등에 멘 방패는 한 번도 앞으로 온 적이 없다. 왜 메고 다니느냐고 물으면, 언젠가 지칠 날을 위해서라고 한다. 삼십 년째 같은 대답이다.' },
  xbow: { side: 'd', name: '석궁 사수', role: '멀리서 한 발로 끝낸다', hp: 11, move: 4, dmg: 3, reach: 5, color: '#2fae8a', skills: ['aim', 'trap'],
    note: '5칸 밖까지 쏜다. 벽과 돌무더기가 가리면 쏘지 못한다.', lore: '빗나간 화살은 반드시 주워 온다. 아까워서가 아니다. 왜 빗나갔는지 화살에게 물어보아야 하기 때문이다.' },
  engineer: { side: 'd', name: '기술자', role: '화약으로 자리를 뒤엎는다', hp: 13, move: 4, dmg: 3, reach: 3, color: '#d79a4a', skills: ['keg', 'bomb'],
    note: '권총으로 3칸 앞까지 쏜다.', lore: '설계도에는 안전거리가 적혀 있다. 숫자 옆의 물음표는 본인이 직접 그린 것이다. 폭발은 언제나 계획대로였다고 보고한다.' },
  miner: { side: 'd', name: '광부', role: '벽을 뚫고 나타난다', hp: 15, move: 4, dmg: 4, reach: 1, color: '#f2b63c', skills: ['tunnel', 'cavein'],
    note: '등불: 3칸 안의 적은 숨지 못한다. 돌무더기를 지나다닌다.', lore: '투구에 꽂은 초 세 자루로 시간을 잰다. 세 번째 초가 꺼지면 돌아가기로 했는데, 네 번째 초를 주머니에 넣어 둔 것을 왕만 안다.' },
  spear: { side: 'g', name: '고블린 창병', role: '졸개', hp: 5, move: 4, dmg: 2, reach: 2, color: '#b9a36a', minion: 1, skills: [], note: '라운드가 끝날 때 스스로 움직인다.' },
  archer: { side: 'g', name: '고블린 궁수', role: '졸개', hp: 4, move: 3, dmg: 2, reach: 4, color: '#b9a36a', minion: 1, skills: [], note: '라운드가 끝날 때 스스로 움직인다.' }
};
const SKILLS = {
  atk:      { name: '공격', cd: 0, noise: 0, desc: '사거리 안의 적을 친다. 화약통, 포자버섯, 돌무더기도 칠 수 있다.' },
  chain:    { name: '사슬 끌기', cd: 2, noise: 1, range: 4, desc: '직선 4칸 안에서 처음 만나는 적을 내 앞까지 끌어온다. 피해 2. 구덩이와 가시를 지나게 하면 더 아프다.' },
  gobbla:   { name: '고블라 풀기', cd: 4, noise: 3, range: 4, desc: '4칸 안의 한 칸과 그 둘레의 적을 모두 덮친다. 피해 5. 고블라가 돌아오는 다음 라운드 끝까지 스카스닉은 피해를 1 더 받는다.' },
  summon:   { name: '졸개 부르기', cd: 3, noise: 1, range: 2, desc: '2칸 안에 창병과 궁수를 번갈아 부른다. 라운드가 끝날 때 스스로 싸운다. 둘까지 둘 수 있다.' },
  web:      { name: '거미줄', cd: 2, noise: 0, range: 4, desc: '4칸 안의 적에게 피해 1을 주고, 다음 차례에 움직이지 못하게 묶는다.' },
  mend:     { name: '버섯 주술', cd: 3, noise: 1, range: 3, desc: '나나 3칸 안의 우리 편 하나가 체력을 5 되찾고 거미줄에서 풀려난다.' },
  scythe:   { name: '보랏빛 낫', cd: 2, noise: 1, range: 1, desc: '고른 방향의 앞 세 칸을 한 번에 벤다. 피해 4.' },
  glass:    { name: '모래시계', cd: 3, noise: 0, range: 5, desc: '5칸 안의 적에게 남은 시간을 매긴다. 다음 라운드가 끝날 때 막을 수 없는 피해 6을 준다.' },
  cleave:   { name: '두 칼 베기', cd: 2, noise: 1, range: 1, desc: '곁의 적 둘까지 함께 벤다. 피해 5.' },
  bully:    { name: '다그치기', cd: 4, noise: 1, range: 3, desc: '3칸 안에서 이미 마친 동료가 한 번 더 행동한다. 이동은 못 한다. 졸개는 그 자리에서 바로 싸운다.' },
  shadow:   { name: '그림자 습격', cd: 3, noise: 0, range: 5, desc: '벽에 가리지 않은 5칸 안의 적 곁으로 숨어들어 피해 4를 준다.' },
  smoke:    { name: '연막', cd: 4, noise: 0, range: 0, desc: '나와 둘레의 우리 편이 숨는다. 다음 라운드가 끝날 때까지 적이 직접 노리지 못한다. 공격하면 드러난다.' },
  slam:     { name: '내리찍기', cd: 2, noise: 2, range: 3, desc: '3칸 안의 빈칸으로 뛰어내려 둘레의 적에게 피해 3을 주고 한 칸 밀어낸다. 그런 다음 같은 방향으로 한 칸 더 튕긴다.' },
  chomp:    { name: '물어뜯기', cd: 3, noise: 0, range: 1, desc: '곁의 적 하나를 크게 문다. 피해 6.' },
  smash:    { name: '왕의 망치', cd: 2, noise: 1, range: 1, desc: '곁의 적에게 피해 5를 주고 두 칸 밀어낸다.' },
  oath:     { name: '조상의 맹세', cd: 4, noise: 1, range: 2, desc: '나와 2칸 안의 모든 드워프가 다음 라운드가 끝날 때까지 받는 피해를 1 줄인다.' },
  mark:     { name: '책에 적기', cd: 3, noise: 0, range: 5, desc: '벽에 가리지 않은 5칸 안의 적 하나를 원한의 책에 적는다. 다음 라운드가 끝날 때까지 드워프가 그 적에게 주는 피해가 2 늘어난다.' },
  ram:      { name: '방패 돌진', cd: 2, noise: 1, range: 4, desc: '직선 4칸 안의 적에게 달려가 피해 3을 주고 두 칸 밀어낸다.' },
  guard:    { name: '감싸기', cd: 3, noise: 0, range: 2, desc: '2칸 안의 동료 하나를 다음 라운드가 끝날 때까지 지킨다. 둘 사이가 2칸 안이면 그 동료가 받을 공격을 대신 받는다.' },
  whirl:    { name: '도끼 회오리', cd: 2, noise: 1, range: 1, desc: '둘레의 모든 적에게 피해 4.' },
  throwaxe: { name: '도끼 던지기', cd: 2, noise: 0, range: 4, desc: '4칸 안의 적에게 피해 4.' },
  aim:      { name: '겨누기', cd: 3, noise: 1, range: 7, desc: '7칸 안의 적을 겨눈다. 이번 라운드가 끝날 때 피해 7을 준다. 그 전에 벽 뒤로 숨으면 빗나간다.' },
  trap:     { name: '가시 덫', cd: 3, noise: 0, range: 3, desc: '3칸 안의 빈칸에 가시를 놓는다. 밟거나 밀려 들어가면 피해 3.' },
  keg:      { name: '화약통 놓기', cd: 2, noise: 0, range: 3, desc: '3칸 안의 빈칸에 화약통을 놓는다. 치거나 누군가 부딪히면 터져 둘레 모두에게 피해 4.' },
  bomb:     { name: '폭탄 던지기', cd: 3, noise: 3, range: 4, desc: '4칸 안의 한 칸과 그 둘레를 터뜨린다. 우리 편도 다친다. 피해 4.' },
  tunnel:   { name: '굴 파기', cd: 3, noise: 1, range: 5, desc: '벽을 무시하고 5칸 안의 빈칸으로 나온다. 나온 자리 둘레의 적에게 피해 3.' },
  cavein:   { name: '천장 무너뜨리기', cd: 3, noise: 2, range: 3, desc: '3칸 안의 한 칸에 돌을 떨어뜨린다. 피해 4. 빈칸이면 돌무더기가 남아 길을 막는다.' }
};
// #벽 .바닥 o구덩이 ^가시 m포자버섯 K화약통 R돌무더기 Y룬 문양 e깃발. 아래쪽 절반은 반 바퀴 돌려 만든다.
const MAPS = {
  hall:  { name: '갈라진 전당', desc: '가운데가 넓고 구덩이가 많다. 밀고 끄는 싸움이 된다.', rows: ['##...e....##', '#..........#', '............', '..#..^...#..', '..#..R...#.K', '.o....oo....', '.m.#......Y.', '...#.oo.#...'] },
  halls: { name: '무너진 회랑', desc: '길목이 좁고 화약통이 놓여 있다. 버티는 쪽이 유리하다.', rows: ['##...e....##', '............', '............', '.##.#..##.#.', '.#..#...#...', '.K..R...#.^.', '.#...Y....K.', '...#...#..#.'] },
  cave:  { name: '버섯 지하실', desc: '포자버섯이 길을 가른다. 하나를 터뜨리면 싸움이 바뀐다.', rows: ['##...e....##', '#..........#', '............', '.m...#...^..', '...#....#..m', '.o....m.....', '..^.#.o..#K.', '....m..o...Y'] }
};
const DIFF = { easy: { name: '쉬움', hp: -3, slip: 5, desc: '상대의 체력이 낮고 가끔 실수한다.' }, normal: { name: '보통', hp: 0, slip: 0, desc: '양쪽이 똑같은 조건으로 싸운다.' }, hard: { name: '어려움', hp: 3, slip: 0, desc: '상대의 체력이 3씩 높다.' } };
const SIDES = { g: { name: '스카스닉의 고블린', short: '고블린', foe: 'd', lead: 'skarsnik', six: ['skarsnik', 'shaman', 'wizard', 'boss', 'skulker', 'hopper'] }, d: { name: '벨레가르의 드워프', short: '드워프', foe: 'g', lead: 'belegar', six: ['belegar', 'shield', 'axes', 'xbow', 'engineer', 'miner'] } };
root.DATA = { UNITS, SKILLS, MAPS, DIFF, SIDES, ROUNDS: 14 };
if (typeof module !== 'undefined') module.exports = root.DATA;
})(typeof window !== 'undefined' ? window : globalThis);
