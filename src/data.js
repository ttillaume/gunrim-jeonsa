// 게임의 모든 숫자는 이 파일에만 있습니다. 밸런스를 바꿀 때는 여기만 고치면 됩니다.
var G = globalThis.G = globalThis.G || {};
G.VERSION = '3.0';

G.STUD = 6;            // 계획서의 사거리 1스터드 = 화면 6픽셀
G.CELL = 64;           // 맵 한 칸 크기
G.N = 40;              // 맵은 40 x 40칸 (10개 모두 같은 규격)
G.ROUND = 180;         // 한 판 3분, 그 뒤 보스 등장

G.PLAYER = { hp: 100, speed: 205, r: 16 };

G.GRADES = {
  common: { name: '일반', color: '#3c9d4e' },
  rare:   { name: '레어', color: '#2378d8' },
  epic:   { name: '에픽', color: '#a03bd0' },
  legend: { name: '전설', color: '#e8452c' },
  myth:   { name: '신화', color: '#c2185b' },
  secret: { name: '비밀', color: '#3b3247' },
  ultra:  { name: '울트라', color: '#0b7f86' },
  ace:    { name: '맥스', color: '#a56a00' },
};

// 계획서의 총 5종 + 추가 4종 + 아이가 그린 총 22종. 모든 총이 로봇(체력 100)을 0.9~1.5초에 쓰러뜨립니다. strong이 붙은 K2 두 자루만 아이가 정한 대로 훨씬 셉니다.
G.GUNS = [
  { id: 'pistol',  name: '권총',      grade: 'common', dmg: 20, gap: .35, mag: 12, reload: 1.0, range: 80,  speed: 900,  shape: 'pistol',  feat: '', info: '누구나 처음부터 가진 믿음직한 총' },
  { id: 'smg',     name: '연사총',    grade: 'common', dmg: 9,  gap: .1,  mag: 30, reload: 1.3, range: 70,  speed: 950,  shape: 'smg',     feat: '', spread: .1, info: '두두두두! 쉬지 않고 계속 나가요' },
  { id: 'dual',    name: '쌍권총',    grade: 'common', dmg: 10, gap: .28, mag: 16, reload: 1.1, range: 75,  speed: 900,  shape: 'dual',    feat: 'twin', info: '한 번에 두 발이 나란히 나가요' },
  { id: 'shotgun', name: '산탄총',    grade: 'rare',   dmg: 12, pellets: 6, gap: .9, mag: 5, reload: 1.4, range: 35, speed: 850, shape: 'shotgun', feat: '', spread: .5, knock: 170, info: '가까울수록 많이 맞고, 로봇을 밀어내요' },
  { id: 'ice',     name: '꽁꽁총',    grade: 'rare',   dmg: 17, gap: .25, mag: 20, reload: 1.2, range: 65,  speed: 760,  shape: 'ice',     feat: 'freeze', info: '맞은 로봇이 느려져요' },
  { id: 'sniper',  name: '저격총',    grade: 'epic',   dmg: 80, gap: 1.5, mag: 5,  reload: 1.8, range: 200, speed: 1900, shape: 'sniper',  feat: 'pierce', pierce: 6, info: '가장 멀리 나가고, 줄 선 로봇을 꿰뚫어요' },
  { id: 'rocket',  name: '로켓포',    grade: 'epic',   dmg: 60, gap: 1.2, mag: 4,  reload: 1.9, range: 110, speed: 560,  shape: 'rocket',  feat: 'explode', info: '펑! 맞은 자리 주변까지 터져요' },
  { id: 'thunder', name: '번개총',    grade: 'legend', dmg: 30, gap: .45, mag: 14, reload: 1.2, range: 75,  speed: 1200, shape: 'thunder', feat: 'chain', info: '번개가 옆 로봇에게 옮겨붙어요' },
  { id: 'custom',  name: '내가 만든 총', grade: 'legend', dmg: 22, gap: .3, mag: 15, reload: 1.1, range: 90, speed: 950, shape: 'smg',    feat: 'bounce', info: '이름, 모양, 색, 특징을 내가 정하는 총' },
  // ---- 아이가 스케치북에 그린 총 (그림은 src/drawings.js). 등급이 높아도 세기는 같고, 특징이 더 많습니다 ----
  { id: 'rifle',    name: '소총',   grade: 'common', dmg: 15, gap: .18, mag: 25, reload: 1.2, range: 95,  speed: 1050, feat: '', info: '멀리까지 똑바로 나가는 기본 소총' },
  { id: 'revolver', name: '리볼버', grade: 'common', dmg: 34, gap: .5,  mag: 6,  reload: 1.3, range: 85,  speed: 1100, feat: '', knock: 150, info: '여섯 발! 한 발 한 발이 묵직해요' },
  { id: 'spr15',  name: 'SPR-15HB 궁수',        grade: 'rare', dmg: 12, gap: .12, mag: 28, reload: 1.2, range: 75,  speed: 1000, feat: '', move: 1.1, info: '가벼워서 들고 있으면 발이 빨라져요' },
  { id: 'ots14',  name: 'OTS-14-1A 천둥번개 소총', grade: 'rare', dmg: 13, gap: .16, mag: 20, reload: 1.3, range: 60,  speed: 950, feat: 'chain', info: '이름처럼 번개가 옆 로봇에게 옮겨가요' },
  { id: 'qbu88',  name: 'QBU-88 정밀사수 소총',    grade: 'rare', dmg: 50, gap: .95, mag: 10, reload: 1.6, range: 170, speed: 1700, feat: 'pierce', pierce: 2, info: '아주 멀리 나가고 로봇 3대를 뚫어요' },
  { id: 'a9a91',  name: '9A-91 개인 방어 화기',    grade: 'epic', dmg: 10, gap: .11, mag: 20, reload: .8, range: 60,  speed: 850, feat: 'homing', also: 'pierce', pierce: 1, info: '작지만 똑똑해요. 총알이 로봇을 쫓아가요' },
  { id: 'howa20', name: '호와 20식 돌격소총',      grade: 'epic', dmg: 17, gap: .2,  mag: 30, reload: 1.2, range: 85,  speed: 1000, feat: 'freeze', info: '구멍 뚫린 총열에서 찬바람이 나와 로봇이 느려져요' },
  { id: 'sig552', name: 'SIG-552 카빈',          grade: 'epic', dmg: 20, gap: .24, mag: 24, reload: 1.1, range: 80,  speed: 950, feat: 'bounce', hops: 1, info: '총알이 통 튕겨서 또 맞혀요' },
  { id: 'ace32',  name: '갈릴 ACE-32 소총', grade: 'legend', dmg: 25, gap: .32, mag: 20, reload: 1.3, range: 95,  speed: 1100, feat: 'pierce', pierce: 3, knock: 140, info: '로봇 4대를 뚫으면서 뒤로 밀어내요' },
  { id: 'la84',   name: 'LA-89 소총',      grade: 'legend', dmg: 12, gap: .25, mag: 22, reload: 1.2, range: 85,  speed: 950, feat: 'twin', also: 'homing', info: '두 발이 나란히 나가서 로봇을 쫓아가요' },
  { id: 'hk433',  name: 'HK433 소총',      grade: 'legend', dmg: 17, gap: .19, mag: 28, reload: 1.2, range: 90,  speed: 1050, feat: 'freeze', also: 'pierce', pierce: 2, info: '로봇 3대를 뚫으면서 얼려요' },
  { id: 'qlu11',  name: '후난 쯔장머신 QLU-11 저격 유탄 발사기', grade: 'myth', dmg: 52, gap: 1, mag: 5, reload: 1.6, range: 190, speed: 1300, feat: 'explode', heavy: true, info: '저격총처럼 멀리 날아가서 펑!' },
  { id: 'rpg',    name: '북한 로켓 유탄 발사기',          grade: 'myth', dmg: 70, gap: 1.3, mag: 2, reload: 1.5, range: 120, speed: 620, feat: 'explode', rad: 130, heavy: true, info: '칼라스코프 집안에 버려진 아이야. 제일 크게 터져요' },
  { id: 'dzj08',  name: '중국북방공업 DZJ-08 로켓 발사기',  grade: 'myth', dmg: 55, gap: 1.2, mag: 3, reload: 1.6, range: 130, speed: 560, feat: 'explode', also: 'homing', rad: 95, heavy: true, info: '로켓이 로봇을 쫓아가서 펑!' },
  { id: 'vector',   name: '백터 기관단총',      grade: 'secret', dmg: 8,  gap: .075, mag: 33, reload: 1, range: 60, speed: 900, feat: 'bounce', hops: 1, spread: .08, info: '눈 깜짝할 새 쏟아지고 통 튕겨요' },
  { id: 'scorpion', name: '스코피온 EVO 3 A1 총', grade: 'secret', dmg: 11, gap: .1, mag: 30, reload: 1.1, range: 70, speed: 950, feat: 'freeze', also: 'chain', jumps: 1, info: '전갈 독침! 느려지고 옆 로봇에게도 옮아요' },
  { id: 'm134',     name: 'M134 미니건',       grade: 'secret', dmg: 5,  gap: .05, mag: 120, reload: 2.4, range: 85, speed: 1100, feat: 'pierce', pierce: 1, spread: .14, move: .88, info: '120발을 드르르륵! 대신 무거워서 조금 느려져요' },
  { id: 'gang',  name: '감시부대 표준소총', grade: 'ultra', dmg: 20, gap: .24, mag: 25, reload: 1.2, range: 90,  speed: 1000, feat: 'pierce', pierce: 1, nade: 5, info: '다섯 발마다 밑에 달린 발사기에서 유탄이 나가요' },
  { id: 'scarl', name: 'SCAR-L 소총',     grade: 'ultra', dmg: 17, gap: .18, mag: 30, reload: 1.2, range: 90,  speed: 1050, feat: 'bounce', also: 'chain', hops: 1, jumps: 1, info: '튕기면서 번개까지 옮겨붙어요' },
  { id: 'ak24',  name: 'SAKO AK24 소총',  grade: 'ultra', dmg: 25, gap: .31, mag: 24, reload: 1.2, range: 105, speed: 1150, feat: 'freeze', also: 'pierce', pierce: 4, knock: 120, info: '눈보라처럼 로봇 5대를 뚫고 얼려요' },
  { id: 'k2',   name: 'K2 소총 (옛날)',   grade: 'ace', dmg: 85, gap: .34, mag: 25, reload: 1, range: 160, speed: 1500, feat: 'homing', also: 'pierce', pierce: 5, strong: true, info: '최강! 멀리서도 쫓아가서 로봇 6대를 꿰뚫어요' },
  { id: 'k2c1', name: 'K2C1 소총 (현재)', grade: 'ace', dmg: 42, gap: .14, mag: 45, reload: 1, range: 105,  speed: 1200, feat: 'homing', also: 'pierce', pierce: 2, nade: 6, strong: true, info: '최강! 쉬지 않고 쫓아가고, 여섯 발마다 유탄까지!' },
];
for (const g of G.GUNS) g.shape = g.shape || g.id;
G.gun = id => G.GUNS.find(g => g.id === id);

// 총 공방에서 고를 수 있는 특징
G.FEATS = {
  bounce:  { name: '통통 튕기기', info: '벽과 로봇에 맞으면 튕겨서 또 맞혀요' },
  explode: { name: '펑 터지기',   info: '맞은 자리 주변까지 피해를 줘요' },
  freeze:  { name: '꽁꽁 얼리기', info: '맞은 로봇이 느려져요' },
  chain:   { name: '번개 옮기기', info: '옆 로봇 3대에게 번개가 옮겨가요' },
  homing:  { name: '따라가기',    info: '총알이 로봇을 쫓아가요' },
  pierce:  { name: '꿰뚫기',      info: '로봇 4대를 뚫고 지나가요' },
};
G.SHAPES = { pistol: '권총', smg: '연사총', shotgun: '산탄총', sniper: '저격총', rocket: '로켓포', thunder: '번개총', ice: '꽁꽁총' };

// 스킨: [몸통, 보조, 포인트]. 첫 번째는 공짜, 나머지는 코인으로 삽니다.
G.SKIN_PRICE = 150;
G.SKINS = {
  pistol:  [['기본', '#5d6675', '#2f3540', '#ffd02e'], ['딸기', '#ff6f91', '#c93a62', '#fff3b0'], ['공룡', '#59b35c', '#2c6e3a', '#ffe14d']],
  smg:     [['기본', '#2f9e8f', '#1c5f5a', '#ffd02e'], ['호랑이', '#ff9a2e', '#2b2320', '#ffffff'], ['우주', '#5146b8', '#2b2470', '#7ff0ff']],
  dual:    [['기본', '#d9543f', '#7d2a20', '#ffe9c2'], ['얼룩말', '#f4f4f4', '#26262b', '#ff5a5a'], ['민트초코', '#8fe0c4', '#5a3a2b', '#ffffff']],
  shotgun: [['기본', '#a5683a', '#4a3a33', '#e0b050'], ['수박', '#3f9e4a', '#1e5b2a', '#ff5a6b'], ['불꽃', '#ff5a2e', '#8c1f1f', '#ffd84d']],
  ice:     [['기본', '#8fd8f5', '#3a86c8', '#ffffff'], ['포도맛', '#b98af0', '#6838b0', '#f3e4ff'], ['레몬맛', '#ffe65a', '#d49b1e', '#ffffff']],
  sniper:  [['기본', '#4f6b3c', '#2b3a24', '#ff5a3c'], ['상어', '#6a93ad', '#33526a', '#ffffff'], ['황금', '#f2c230', '#94690f', '#fff6c8']],
  rocket:  [['기본', '#6b7f4d', '#39452b', '#ff4b3a'], ['당근', '#ff8b2e', '#3c8c3f', '#ffe3b8'], ['로봇', '#c4ccd6', '#59636f', '#37c8ff']],
  thunder: [['기본', '#ffd02e', '#3b3247', '#8df4ff'], ['용', '#d6302e', '#5b1420', '#ffcf4d'], ['유니콘', '#ffc4ea', '#9b6fe0', '#8ff5ff']],
};

// 아이가 그린 총의 스킨: 색칠한 기본, 연필로 그린 원래 모습(공짜), 황금
{
  const C = { rifle: ['#8a6a45', '#4a3a2c', '#ffd02e'], revolver: ['#aab4c0', '#7a4a2a', '#ffe9c2'], spr15: ['#7fa05a', '#3e5230', '#ffd02e'], ots14: ['#6f7fd0', '#343c78', '#ffe14d'], qbu88: ['#5f8f6a', '#2f4a38', '#ff5a3c'], a9a91: ['#c98a4a', '#5a3d2a', '#fff3b0'], howa20: ['#7cc4e0', '#33627e', '#ffffff'], sig552: ['#f08a5a', '#7a3b2a', '#fff3b0'], ace32: ['#d8b06a', '#6a4d2c', '#ff5a3c'], la84: ['#5fb8a0', '#275a50', '#ffe14d'], hk433: ['#a9c8e8', '#46607e', '#ffffff'], qlu11: ['#e0637f', '#6a2438', '#ffe14d'], rpg: ['#7f9a4c', '#4a3a28', '#ff4b3a'], dzj08: ['#6f9a80', '#33493c', '#ff9a2e'], vector: ['#8a78c8', '#3b3247', '#7ff0ff'], scorpion: ['#e0a02e', '#5a2e1a', '#a8f05a'], m134: ['#9aa3ae', '#444c58', '#ff5a3c'], gang: ['#3fae9f', '#1c4f52', '#ffd02e'], scarl: ['#e3bf82', '#70522f', '#7ff0ff'], ak24: ['#b9d6d2', '#3f6664', '#ffffff'], k2: ['#5a7a52', '#2b3a2a', '#ffd02e'], k2c1: ['#4f6fb8', '#22305c', '#ff5a3c'] };
  for (const k in C) G.SKINS[k] = [['기본', ...C[k]]];
  for (const k of ['pistol', ...Object.keys(C)]) G.SKINS[k].push(['연필 그림', '#fffdf5', '#e6e0d0', '#ffffff']);
  for (const k in C) G.SKINS[k].push(['황금', '#f2c230', '#94690f', '#fff6c8']);
}
G.skinPrice = (id, i) => G.SKINS[id][i][0] === '연필 그림' ? 0 : G.SKIN_PRICE;

// 총 공방 재료. 로봇을 물리치면 가끔 떨어지고, 이것으로 원하는 총을 직접 만듭니다.
G.PARTS = {
  gear:    { name: '톱니바퀴',    w: 50 },
  steel:   { name: '강철판',      w: 29 },
  spring:  { name: '스프링',      w: 15 },
  crystal: { name: '번개 수정',   w: 6 },
};
G.PART_DROP = { can: .02, drone: .03, bomb: .035, robot: .05, shooter: .07, tank: .25 }; // 로봇마다 재료가 떨어질 확률. 대장 로봇은 3개
G.PART_BOSS = { gear: 4, steel: 3, spring: 2, crystal: 2 };
G.RECIPES = { // 등급별 [톱니바퀴, 강철판, 스프링, 번개 수정]
  common: [4, 2, 0, 0], rare: [8, 5, 2, 0], epic: [12, 8, 4, 1], legend: [16, 11, 6, 3], myth: [20, 14, 8, 4], secret: [24, 17, 10, 6], ultra: [28, 20, 12, 8], ace: [40, 28, 16, 12],
};
G.recipe = id => Object.fromEntries(Object.keys(G.PARTS).map((k, i) => [k, G.RECIPES[G.gun(id).grade][i]]).filter(q => q[1]));
G.rollPart = R => { let x = R() * 100; for (const [k, p] of Object.entries(G.PARTS)) if ((x -= p.w) < 0) return k; return 'gear'; };
G.craft = (save, id) => { // 재료가 모자라거나 이미 가진 총이면 아무것도 하지 않는다
  const g = G.gun(id); if (!g || save.owned.includes(id)) return false; const c = Object.entries(G.recipe(id)); if (c.some(([k, n]) => save.parts[k] < n)) return false;
  for (const [k, n] of c) save.parts[k] -= n; save.owned.push(id); save.made++; return true;
};

G.BOX = { name: '총 상자', price: 100, dupe: 30, pity: 30, odds: { common: 60, rare: 25, epic: 12, legend: 3 }, top: 'legend', dry: 'dry' };
// 신화보다 높은 등급은 여기서만 나옵니다. 위 상자의 확률은 계획서 그대로입니다.
G.BOX2 = { name: '특급 상자', price: 200, dupe: 60, pity: 10, odds: { myth: 50, secret: 30, ultra: 15, ace: 5 }, top: 'ace', dry: 'dry2' };

G.LEVELS = {
  easy:   { name: '쉬움',   hp: .55, dmg: .4,  rate: .85 },
  normal: { name: '보통',   hp: .72, dmg: .58, rate: 1 },
  hard:   { name: '어려움', hp: .9, dmg: .8, rate: 1.1 },
};

G.ENEMIES = {
  can:     { name: '깡통봇',   hp: 20,  speed: 72,  r: 14, dmg: 6,  xp: 1, from: 0 },
  robot:   { name: '로봇',     hp: 100, speed: 58,  r: 19, dmg: 10, xp: 3, from: 12 },
  drone:   { name: '윙윙 드론', hp: 35,  speed: 104, r: 14, dmg: 7,  xp: 2, from: 40, fly: true },
  bomb:    { name: '폭탄봇',   hp: 40,  speed: 98, r: 15, dmg: 18, xp: 2, from: 65 },
  shooter: { name: '물총봇',   hp: 80,  speed: 60,  r: 18, dmg: 9,  xp: 4, from: 85 },
  tank:    { name: '탱크봇',   hp: 420, speed: 42,  r: 27, dmg: 16, xp: 10, from: 110 },
};
G.BOSS_RATE = 1.8;     // 보스전 공간에서 1초에 나오는 부하 로봇 수
G.BOSSES = [
  { name: '쾅쾅 대왕',   hp: 9200, speed: 74, r: 52, dmg: 20 },
  { name: '거미 박사',   hp: 8700, speed: 62, r: 50, dmg: 16 },
  { name: '레이저 탑이', hp: 8700, speed: 48, r: 50, dmg: 18 },
];

// 칼 모드 (src/blade.js). 처음부터 셋 다 쓸 수 있습니다. reach 닿는 거리, arc 휘두르는 각도, width 찌르는 폭
G.BLADES = [
  { id: 'saber',  name: '광선검', dmg: 26, gap: .36, reach: 104, arc: 2.5, knock: 150, block: true, info: '빠르게 베고, 로봇이 쏜 총알을 지워요', colors: ['#4be08a', '#2f3540', '#ffd02e'] },
  { id: 'hammer', name: '왕망치', dmg: 52, gap: .9, reach: 118, arc: 6.4, knock: 620, stun: .7, info: '쿵! 둘레의 로봇을 한꺼번에 날려 버려요', colors: ['#ff7a2e', '#8a5a3a', '#ffd02e'] },
  { id: 'spear',  name: '긴 창',  dmg: 50, gap: .44, reach: 180, width: 36, arc: 0, knock: 260, info: '멀리 찔러서 줄 선 로봇을 꿰뚫어요', colors: ['#7fe0f0', '#a5683a', '#e8452c'] },
];
G.BLADE_FOE = { hp: 1.5, dmg: 1.6, rate: 1.15 }; // 칼은 한꺼번에 여럿을 베니까 로봇이 더 세다
G.BLADE_HP = 20;      // 가까이서 싸우니까 체력을 더 준다
G.BLADE_HEAL = .15;    // 한 대 물리칠 때마다 회복
G.any = id => G.gun(id) || G.BLADES.find(b => b.id === id);

// 1:1 대결 (src/duel.js). 총 세기는 같고, 체력이 많아서 한 판이 오래갑니다.
G.DUEL = {
  hp: 420, wins: 2, time: 60, ready: 2, rest: 1.8, // 먼저 2판을 이기면 승리, 한 판 60초
  heartEvery: 14, heal: 90,
  coins: { easy: [25, 10], normal: [40, 15], hard: [60, 20] }, // [이겼을 때, 졌을 때]
  parts: { easy: 2, normal: 4, hard: 6 }, // 이기면 받는 재료 수 (지면 1개)
  homing: .8, // 따라가는 총알이 꺾는 정도 (모험에서는 8)
  power: { pistol: 1.49, smg: 1.36, dual: 1.27, shotgun: 2.8, ice: 1.39, sniper: 0.9, rocket: 1.41, thunder: 1.03, custom: 1.1, rifle: 1.03, revolver: 1.09, spr15: 1.02, ots14: 1.44, qbu88: 0.93, a9a91: 0.84, howa20: 0.93, sig552: 1, ace32: 1, la84: 0.55, hk433: 0.84, qlu11: 0.87, rpg: 1.02, dzj08: 0.92, vector: 1.16, scorpion: 0.92, m134: 1.34, gang: 0.73, scarl: 0.86, ak24: 0.89, k2: 0.56, k2c1: 0.44 }, // 대결에서만 쓰는 총 세기 보정
  names: ['번개', '호랑이', '감자', '우주', '펭귄', '로켓', '공룡', '젤리'],
  // err 조준 흔들림, react 보고 나서 쏘기까지, turn 돌아보는 빠르기, dodge 피하기, wit 눈치, rest 쏘다 쉬기, lead 앞질러 쏘기
  bots: {
    easy:   { think: .34, err: .3,  react: .6,  turn: 3.5, dodge: .1, wit: .2, rest: .4,  lead: 0,  wander: 4 },
    normal: { think: .22, err: .15, react: .35, turn: 6,   dodge: .4, wit: .5, rest: .15, lead: .5, wander: 2 },
    hard:   { think: .13, err: .07, react: .18, turn: 10,  dodge: .8, wit: .9, rest: 0,   lead: .9, wander: 1 },
  },
};

// 레벨업 때 고르는 카드. 장비는 5레벨 + 짝꿍 능력이 있으면 진화합니다.
G.MAX_GADGETS = 4;
G.SKILLS = {
  orbit:     { kind: 'gadget', name: '회전 방패',   pair: 'vest',    evo: '무한 톱니 방패', info: '내 주위를 돌며 로봇을 때리고 총알을 막아요' },
  drone:     { kind: 'gadget', name: '드론 친구',   pair: 'trigger', evo: '드론 삼총사',    info: '따라다니며 대신 쏴 줘요' },
  missile:   { kind: 'gadget', name: '추적 미사일', pair: 'power',   evo: '상어 미사일',    info: '로봇을 쫓아가서 펑!' },
  bolt:      { kind: 'gadget', name: '번개 구름',   pair: 'magnet',  evo: '천둥 폭풍',      info: '아무 로봇에게나 번개가 떨어져요' },
  fire:      { kind: 'gadget', name: '불 장판',     pair: 'heal',    evo: '푸른 불바다',    info: '바닥에 불을 깔아요' },
  field:     { kind: 'gadget', name: '전기 동그라미', pair: 'shoes', evo: '초강력 전기장',  info: '가까이 온 로봇이 찌릿! 느려져요' },
  boomerang: { kind: 'gadget', name: '부메랑',      pair: 'pierce',  evo: '회오리 부메랑',  info: '날아갔다가 다시 돌아와요' },
  power:   { kind: 'passive', name: '강한 탄약',   max: 5, info: '모든 공격 +15%' },
  trigger: { kind: 'passive', name: '빠른 방아쇠', max: 5, info: '총 쏘는 속도 +12%' },
  mag:     { kind: 'passive', name: '큰 탄창',     max: 4, info: '탄창 +30%, 재장전 15% 빨라짐' },
  shoes:   { kind: 'passive', name: '번개 운동화', max: 4, info: '이동 속도 +8%' },
  magnet:  { kind: 'passive', name: '왕자석',      max: 4, info: '구슬을 끌어오는 거리 +40%' },
  vest:    { kind: 'passive', name: '튼튼 조끼',   max: 4, info: '최대 체력 +20, 체력 20 회복' },
  heal:    { kind: 'passive', name: '도시락',      max: 4, info: '1초마다 체력 0.6 회복' },
  multi:   { kind: 'passive', name: '총알 추가',   max: 2, info: '총알이 하나 더 나가요 (피해 60%)' },
  pierce:  { kind: 'passive', name: '뾰족 총알',   max: 3, info: '총알이 로봇을 1대 더 뚫어요' },
};
G.xpNeed = lv => Math.round(3 + lv * 2.2 + lv * lv * .22);
