// 화면 전환, 조작, 저장
{
const A = G.art, $ = s => document.querySelector(s), KEY = 'gun-survivor-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---- 저장 ----
const fresh = () => ({ v: 1, coins: 100, owned: ['pistol'], equip: ['pistol'], skin: {}, skins: [], dry: 0, dry2: 0, opened: 0, plays: 0, best: {}, map: 0, level: 'easy', auto: true, sound: true, music: true, zoom: 1, parts: Object.fromEntries(Object.keys(G.PARTS).map(k => [k, 0])), tut: false, made: 0, blade: 'saber', bladeBest: 0, duel: 'easy', duelWin: 0, duelPlay: 0, custom: { name: '내가 만든 총', shape: 'smg', feat: 'bounce', color: '#ff6f91', color2: '#7ff0ff' } });
// 저장 코드는 사람이 붙여 넣을 수 있으므로 하나씩 확인하고 받는다
const clean = o => {
  const s = fresh(); if (!o || typeof o !== 'object') return s;
  const num = (v, d, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, list = v => Array.isArray(v) ? v : [];
  s.coins = num(o.coins, 100, 0, 1e7) | 0; s.dry = num(o.dry, 0, 0, G.BOX.pity - 1) | 0; s.dry2 = num(o.dry2, 0, 0, G.BOX2.pity - 1) | 0; s.opened = num(o.opened, 0, 0, 1e7) | 0; s.plays = num(o.plays, 0, 0, 1e7) | 0; s.map = num(o.map, 0, 0, 10) | 0; s.zoom = num(o.zoom, 1, .6, 1.7);
  s.owned = [...new Set(['pistol', ...list(o.owned).filter(i => G.gun(i))])];
  const e = [...new Set(list(o.equip))].filter(i => s.owned.includes(i)).slice(0, 2); if (e.length) s.equip = e;
  s.skins = list(o.skins).filter(k => { const [g, i] = String(k).split(':'); return G.SKINS[g]?.[i]; });
  for (const k in G.SKINS) { const v = o.skin?.[k]; if (v && s.skins.includes(k + ':' + v)) s.skin[k] = +v; }
  for (const m of G.MAPS) if (Number.isFinite(o.best?.[m.id])) s.best[m.id] = o.best[m.id] | 0;
  if (Object.hasOwn(G.LEVELS, o.level)) s.level = o.level;
  for (const k in G.PARTS) s.parts[k] = num(o.parts?.[k], 0, 0, 1e6) | 0; s.tut = o.tut === true; s.made = num(o.made, 0, 0, 1e6) | 0; if (G.blade(o.blade)) s.blade = o.blade; s.bladeBest = num(o.bladeBest, 0, 0, 1e6) | 0;
  if (Object.hasOwn(G.LEVELS, o.duel)) s.duel = o.duel; s.duelPlay = num(o.duelPlay, 0, 0, 1e7) | 0; s.duelWin = num(o.duelWin, 0, 0, s.duelPlay) | 0;
  for (const k of ['auto', 'sound', 'music']) if (typeof o[k] === 'boolean') s[k] = o[k];
  const c = o.custom || {}, hex = /^#[0-9a-f]{6}$/i;
  if (typeof c.name === 'string' && c.name.trim()) s.custom.name = c.name.trim().slice(0, 12);
  if (Object.hasOwn(G.SHAPES, c.shape)) s.custom.shape = c.shape; if (Object.hasOwn(G.FEATS, c.feat)) s.custom.feat = c.feat;
  if (hex.test(c.color)) s.custom.color = c.color; if (hex.test(c.color2)) s.custom.color2 = c.color2;
  return s;
};
let save, canStore = true; try { save = clean(JSON.parse(localStorage.getItem(KEY))); } catch { save = fresh(); }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { canStore = false; } }; store();
const applySound = () => { G.sound.on = save.sound; G.sound.music = save.music; }; applySound();
const snd = n => { G.sound.init(); G.sound.play(n); };
const gname = id => id === 'custom' ? save.custom.name : G.gun(id).name;
const touch = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', touch);

// ---- 화면 전환 ----
let world = null, view = null, paused = false, tab = null, ended = false, shown = {}, cardsAt = 0, opening = false;
let mx = 0, my = 0, fire = false, stick = null, aimStick = null, pinch = null; const keys = new Set();
const show = id => { document.body.dataset.screen = id; };
const sheet = (html, cls = '') => { const m = $('#sheet'); m.className = cls; m.innerHTML = html; $('#veil').hidden = false; m.scrollTop = 0; m.focus({ preventScroll: true }); };
const closeSheet = () => { $('#veil').hidden = true; $('#sheet').innerHTML = ''; tab = null; };
// 주운 재료를 저장한다. 도중에 그만둬도 주운 것은 남는다
const bank = w => { const got = { ...w.parts }; for (const k in got) { save.parts[k] += got[k]; w.parts[k] = 0; } store(); return got; };
const partRow = (o, need) => `<div class="parts">${Object.keys(G.PARTS).filter(k => need || o[k]).map(k => need && !need[k] ? '' : `<span class="${need && o[k] < need[k] ? 'lack' : ''}" title="${G.PARTS[k].name}"><img src="${A.pic(A.item[k])}" alt="${G.PARTS[k].name}">${need ? o[k] + '/' + need[k] : o[k]}</span>`).join('')}</div>`;
const canMake = g => !save.owned.includes(g.id) && Object.entries(G.recipe(g.id)).every(([k, n]) => save.parts[k] >= n);
const home = () => {
  if (world && !ended) bank(world);
  world = view = null; paused = false; closeSheet(); show('home');
  $('#coins').textContent = save.coins; $('#mapName').textContent = save.map ? G.MAPS[save.map - 1].name : '아무 데나'; $('#levelName').textContent = G.LEVELS[save.level].name;
  $('#craftBadge').hidden = !G.GUNS.some(canMake);
  $('#boxBadge').hidden = save.coins < G.BOX.price;
  $('#equipPics').innerHTML = save.equip.map(i => `<img src="${A.gunPic(i, save, 90, 46)}" alt="${esc(gname(i))}">`).join('');
};
const start = () => play(new G.World({ map: save.map || 1 + (Math.random() * 10 | 0), level: save.level, guns: save.equip, custom: save.custom, seed: Math.random() * 1e9 | 0 }));
const fight = () => play(new G.Duel({ level: save.duel, guns: save.equip, custom: save.custom, seed: Math.random() * 1e9 | 0 }));
const slash = () => play(new G.Blade({ blade: save.blade, map: save.map || 1 + (Math.random() * 10 | 0), level: save.level, seed: Math.random() * 1e9 | 0 }));
const play = w => {
  if (world && !ended) bank(world);
  G.sound.init(); closeSheet(); show('play'); paused = ended = fire = false; stick = aimStick = pinch = null; shown = {}; keys.clear();
  world = w; view = new G.View($('#game'), world, save); if (!w.duel) view.toast(world.def.name + ': ' + world.def.rule);
  document.body.classList.toggle('duel', !!w.duel); $('#killsName').textContent = w.duel ? '나 : 봇' : '물리친 로봇'; if (!mx) { mx = innerWidth / 2 + 100; my = innerHeight / 2; }
  $('#jump').hidden = !world.def.jump && !world.blade; $('#jump').textContent = world.blade && !world.def.jump ? '돌진' : '뛰기';
  $('#guns').innerHTML = world.guns.map((g, i) => `<button data-gun="${i}" aria-label="${esc(g.g.name)}"><b>${i + 1}</b><img src="${A.gunPic(g.g.id, save, 84, 44)}" alt=""><span></span></button>`).join('');
};
const live = () => world && !paused && !world.choices && !world.over;
const toggles = () => `<div class="toggles">${[['auto', '자동 발사'], ['sound', '효과음'], ['music', '음악']].map(([k, n]) => `<button data-toggle="${k}" aria-pressed="${save[k]}">${n} <b>${save[k] ? '켜짐' : '꺼짐'}</b></button>`).join('')}</div>`;
const pause = () => {
  if (!live()) return; paused = true;
  const have = Object.keys(world.skills).map(i => { const k = G.SKILLS[i], e = world.evo[i]; return `<span class="${e ? 'evo' : ''}"><img src="${A.icon(i)}" alt="">${e ? k.evo : k.name} <b>${e ? '진화' : world.skills[i]}</b></span>`; }).join('');
  sheet(`<h2>잠깐 멈춤</h2><div class="have">${have || '아직 고른 능력이 없어요'}</div>${toggles()}<div class="row"><button class="big" data-do="resume">계속하기</button><button data-do="home">그만하기</button></div>`);
};
const resume = () => { paused = false; closeSheet(); };

// ---- 레벨업 카드 ----
const cardHtml = (c, i) => {
  const k = G.SKILLS[c.id] && { ...G.SKILLS[c.id], ...world.text?.[c.id] }, label = q => world.text?.[q]?.name || G.SKILLS[q].name; if (!k) return `<button class="card passive" data-pick="${i}"><img src="${A.icon('snack')}" alt=""><strong>간식</strong><p>체력 30 회복</p></button>`;
  const pair = k.kind === 'gadget' ? k.pair : Object.keys(G.SKILLS).find(q => G.SKILLS[q].pair === c.id && world.s(q));
  const pips = c.evo ? '진화!' : Array.from({ length: k.max || 5 }, (_, n) => `<u class="${n < c.lv ? 'on' : ''}"></u>`).join('');
  const hint = pair && !c.evo ? `<small><img src="${A.icon(pair)}" alt="">${k.kind === 'gadget' ? '5단계 + ' + label(pair) + ' = 진화' : label(pair) + '의 진화 짝꿍'}</small>` : '';
  return `<button class="card ${c.evo ? 'evolve' : k.kind}" data-pick="${i}"><img src="${A.icon(c.id)}" alt=""><strong>${c.evo ? k.evo : k.name}</strong><i class="pips" aria-label="${c.evo ? '진화' : c.lv + '단계'}">${pips}</i><p>${c.evo ? '훨씬 더 강해져요' : k.info}</p>${hint}</button>`;
};
const cards = () => {
  const w = world; shown.choices = w.choices; cardsAt = performance.now(); snd('levelup');
  sheet(`<h2>${w.lv === 1 ? '첫 장비를 골라요' : '레벨 ' + w.lv + '!'}</h2><div class="cards">${w.choices.map(cardHtml).join('')}</div><button data-do="reroll" ${w.rerolls ? '' : 'disabled'}>다시 뽑기 ${w.rerolls}번</button>`, 'wide clear');
};
const pick = i => { if (!world?.choices?.[i] || performance.now() - cardsAt < 250) return; snd('pick'); world.choose(i); shown.choices = null; closeSheet(); };

// ---- 결과 ----
const finish = () => {
  if (world.duel) return finishDuel();
  ended = true; const w = world, c = w.coins(), win = w.over === 'win', id = w.def.id, rec = w.kills > (w.blade ? save.bladeBest : save.best[id] || 0), m = w.t | 0, got = bank(w);
  save.coins += c; save.plays++; if (rec) { if (w.blade) save.bladeBest = w.kills; else save.best[id] = w.kills; } store(); snd(win ? 'win' : 'lose');
  setTimeout(() => {
    if (world !== w) return;
    sheet(`<h2 class="${win ? 'won' : ''}">${win ? '승리! 보스를 물리쳤다' : '아깝다! 다시 해 보자'}</h2><p class="score"><b>${w.kills}</b>대 물리침${rec ? ' <mark>새 기록</mark>' : ''}</p><p>${w.blade ? w.blade.name + ' · ' : ''}${w.def.name} · ${G.LEVELS[w.level].name} · ${m / 60 | 0}분 ${m % 60}초 · 레벨 ${w.lv}</p><p class="earn"><img src="${A.pic(A.item.coin)}" alt="">+${c} 코인 <span>모은 코인 ${save.coins}</span></p>${Object.values(got).some(n => n) ? '<p>주운 재료</p>' + partRow(got) : ''}<div class="row"><button class="big" data-do="${w.blade ? 'slash' : 'start'}">한 판 더</button>${G.GUNS.some(canMake) ? '<button data-do="shop">총 만들기</button>' : ''}${save.coins >= G.BOX.price ? '<button data-do="box">상자 열기</button>' : ''}<button data-do="home">처음으로</button></div>`);
  }, 1300);
};

// ---- 다른 모드 고르기 ----
const modes = () => {
  tab = 'modes';
  sheet(head('다른 모드') + `<div class="modes"><button data-do="blades"><img src="${A.gunPic('saber', save, 170, 84)}" alt=""><b>칼 모드</b>총 없이 광선검, 망치, 창으로 로봇 떼와 보스를 물리쳐요</button><button data-do="duel"><img src="${A.gunPic(save.equip[0], save, 170, 84)}" alt=""><b>1:1 대결</b>AI 봇과 둘이서 총 실력을 겨뤄요</button></div>`, 'wide');
};
const blades = () => {
  tab = 'blades';
  sheet(head('칼 모드') + `<p>가까이 가면 저절로 휘둘러요. ${touch ? '돌진 버튼을 누르면' : '스페이스를 누르면'} 휙 피해요. 맵과 난이도는 총 모험에서 고른 것을 써요.</p><div class="modes three">${G.BLADES.map(b => `<button data-blade="${b.id}" aria-pressed="${save.blade === b.id}"><img src="${A.gunPic(b.id, save, 170, 84)}" alt=""><b>${b.name}</b>${b.info}</button>`).join('')}</div><div class="row"><button class="big" data-do="slash">칼 들고 출동!</button><button data-do="maps">맵과 난이도</button></div>${save.bladeBest ? `<p>최고 기록 ${save.bladeBest}대</p>` : ''}`, 'wide');
};

// ---- 1:1 대결 ----
const duel = () => {
  tab = 'duel'; const [a, b] = G.DUEL.coins[save.duel];
  sheet(head('1:1 대결') + `<p>AI 봇과 둘이서만 겨뤄요. 먼저 ${G.DUEL.wins}판을 이기면 승리! 레벨업 카드 없이 총 실력으로 붙어요.</p><h3>봇 실력</h3><div class="seg" role="group" aria-label="봇 실력">${Object.entries(G.LEVELS).map(([k, l]) => `<button data-duel="${k}" aria-pressed="${save.duel === k}">${l.name}</button>`).join('')}</div><h3>내가 들고 갈 총</h3><div class="have">${save.equip.map(i => `<span><img src="${A.gunPic(i, save, 90, 46)}" alt="" style="width:auto">${esc(gname(i))}</span>`).join('')}</div><p>이기면 ${a}코인, 져도 ${b}코인을 받아요. 지금까지 ${save.duelPlay}번 싸워서 ${save.duelWin}번 이겼어요.</p><div class="row"><button class="big" data-do="fight">대결 시작!</button><button data-do="guns">총 바꾸기</button></div>`);
};
const finishDuel = () => {
  ended = true; const w = world, c = w.coins(), win = w.over === 'win'; save.coins += c; save.duelPlay++; if (win) save.duelWin++; const got = {}; for (let i = win ? G.DUEL.parts[w.level] : 1; i > 0; i--) { const k = G.rollPart(Math.random); got[k] = (got[k] || 0) + 1; save.parts[k]++; } store(); snd(win ? 'win' : 'lose');
  setTimeout(() => {
    if (world !== w) return;
    sheet(`<h2 class="${win ? 'won' : ''}">${win ? '대결 승리!' : '아깝다! 다시 붙어 보자'}</h2><p class="score"><b>${w.score[0]} : ${w.score[1]}</b></p><p>AI 봇 ${w.foe.name} · ${G.LEVELS[w.level].name} · ${w.look.name}</p><p class="earn"><img src="${A.pic(A.item.coin)}" alt="">+${c} 코인 <span>모은 코인 ${save.coins}</span></p>${partRow(got)}<div class="row"><button class="big" data-do="fight">다시 대결</button><button data-do="duel">봇 실력 바꾸기</button><button data-do="home">처음으로</button></div>`);
  }, 900);
};

// ---- 총 창고 ----
const head = t => `<header><h2>${t}</h2><span class="coin"><img src="${A.pic(A.item.coin)}" alt="코인"><span id="have">${save.coins}</span></span><button data-do="close">닫기</button></header>`;
const gradeTag = g => `<em style="background:${G.GRADES[g].color}">${G.GRADES[g].name}</em>`;
const stat = g => { const d = g.dmg * (g.pellets || (g.feat === 'twin' ? 2 : 1)); return [['세기', d / 80], ['빠르기', Math.min(1, .16 / g.gap + .08)], ['거리', g.range / 200]].map(([n, v]) => `<span>${n}<i><u style="width:${Math.round(v * 100)}%"></u></i></span>`).join(''); };
const skinRow = id => `<div class="skins">${G.SKINS[id].map((k, i) => { const price = G.skinPrice(id, i), has = !i || !price || save.skins.includes(id + ':' + i); return `<button data-skin="${id}:${i}" aria-pressed="${(save.skin[id] || 0) === i}" ${has || save.coins >= price ? '' : 'disabled'}><s style="background:linear-gradient(135deg,${k[1]} 50%,${k[2]} 50%)"></s>${k[0]}${has ? '' : ` ${price}코인`}</button>`; }).join('')}</div>`;
const gunCard = g => {
  const own = save.owned.includes(g.id), at = save.equip.indexOf(g.id), mine = g.id === 'custom';
  return `<article class="${own ? '' : 'locked'} ${at >= 0 ? 'on' : ''}"><div class="pic"><img src="${A.gunPic(g.id, save, 170, 84)}" alt="">${gradeTag(g.grade)}</div><h3>${esc(own ? gname(g.id) : g.name)}</h3><p>${mine && own ? '특징: ' + G.FEATS[save.custom.feat].name : g.info}</p><div class="stat">${stat(g)}</div>`
    + (own ? `<button data-equip="${g.id}" ${at >= 0 && save.equip.length === 1 ? 'disabled' : ''}>${at >= 0 ? at + 1 + '번에 장착됨' : '장착'}</button>` : `<button disabled>${G.BOX2.odds[g.grade] ? G.BOX2.name : G.BOX.name}나 총 공방에서 얻어요</button>`)
    + (own && G.SKINS[g.id] ? skinRow(g.id) : '') + (mine ? '<button data-do="paint">총 공방에서 꾸미기</button>' : '') + '</article>';
};
const armory = () => { tab = 'guns'; sheet(head('총 창고') + `<p>총은 2자루까지 들고 가요. 게임 중에 ${touch ? '총 그림을 눌러' : '1, 2 키로'} 바꿔요. 등급이 높을수록 특징이 많고, 맥스 등급 K2 두 자루는 아주 세요!</p>${Object.keys(G.GRADES).map(k => { const l = G.GUNS.filter(g => g.grade === k); return `<h3 class="gr">${gradeTag(k)} ${l.filter(g => save.owned.includes(g.id)).length} / ${l.length}</h3><div class="armory">${l.map(gunCard).join('')}</div>`; }).join('')}`, 'wide'); };

// ---- 총 공방: 재료로 만들기 ----
const shopTabs = on => `<div class="seg" role="group" aria-label="공방">${[['craft', '총 만들기'], ['paint', '내 총 꾸미기']].map(([k, n]) => `<button data-do="${k}" aria-pressed="${on === k}">${n}</button>`).join('')}</div>`;
const shop = () => save.tut ? craft() : lesson(0);
const craft = () => {
  tab = 'craft'; const first = !save.made && G.GUNS.find(canMake);
  sheet(head('총 공방') + shopTabs('craft') + `<div class="mine"><h3>내 재료</h3>${partRow({ ...save.parts }, null) .replace('<div class="parts"></div>', '<p>아직 없어요. 모험에서 로봇을 물리치면 떨어져요.</p>')}<button data-do="lesson">만드는 방법 보기</button></div>${first ? '<p class="tip">반짝이는 총을 만들 수 있어요. 만들기를 눌러 보세요!</p>' : ''}${Object.keys(G.GRADES).map(k => `<h3 class="gr">${gradeTag(k)}</h3><div class="armory">${G.GUNS.filter(g => g.grade === k && g.id !== 'pistol').map(g => { const own = save.owned.includes(g.id), ok = canMake(g); return `<article class="${ok ? 'can' : ''}"><div class="pic"><img src="${A.gunPic(g.id, save, 170, 84)}" alt=""></div><h3>${esc(gname(g.id))}</h3><p>${g.info}</p>${own ? '<button disabled>가지고 있어요</button>' : partRow(save.parts, G.recipe(g.id)) + `<button ${ok ? 'class="big"' : 'disabled'} data-make="${g.id}">${ok ? '만들기' : '재료가 모자라요'}</button>`}</article>`; }).join('')}</div>`).join('')}`, 'wide');
};
const make = id => {
  if (!G.craft(save, id)) return snd('no'); if (save.equip.length < 2) save.equip.push(id); store(); snd('craft'); tab = 'made'; const g = G.gun(id);
  sheet(head('총 완성!') + `<div class="stage"><div class="got" style="--c:${G.GRADES[g.grade].color}"><img src="${A.gunPic(id, save, 260, 130)}" alt=""></div><h3>${gradeTag(g.grade)} ${esc(gname(id))}</h3><p>${save.equip.includes(id) ? '바로 장착했어요!' : '총 창고에서 장착할 수 있어요.'}</p></div><div class="row"><button class="big" data-do="craft">더 만들기</button><button data-do="guns">총 창고로</button></div>`);
};
// 처음 공방에 들어오면 만드는 방법을 보여 주고, 첫 총을 만들 재료를 선물한다
const LESSON = [
  ['로봇을 물리쳐요', () => `<img src="${A.pic(A.robots.robot.r)}" alt="로봇"><i>→</i>${Object.keys(G.PARTS).map(k => `<img src="${A.pic(A.item[k])}" alt="${G.PARTS[k].name}">`).join('')}`, '모험이나 칼 모드에서 로봇을 물리치면 가끔 재료가 떨어져요. 가까이 가면 저절로 주워요. 대장 로봇과 보스는 많이 줘요!'],
  ['재료는 네 가지예요', () => Object.entries(G.PARTS).map(([k, p]) => `<span><img src="${A.pic(A.item[k])}" alt="">${p.name}</span>`).join(''), '톱니바퀴는 흔하고, 번개 수정은 아주 귀해요. 멋진 총일수록 재료가 많이 필요해요.'],
  ['총을 골라서 만들어요', () => `${partRow({ gear: 4, steel: 2 })}<i>→</i><img class="gunp" src="${A.gunPic('rifle', save, 150, 76)}" alt="소총">`, '총마다 필요한 재료가 적혀 있어요. 다 모으면 만들기 버튼이 빨갛게 켜져요. 상자와 달리 원하는 총을 꼭 얻을 수 있어요!'],
  ['직접 만들어 볼까요?', () => `<img src="${A.pic(A.item.chest)}" alt="선물"><i>→</i>${partRow({ gear: 4, steel: 2 })}`, ''],
];
const lesson = n => {
  tab = 'lesson'; const [t, pic, text] = LESSON[n], last = n === LESSON.length - 1; lessonAt = n;
  sheet(`<h2>${t}</h2><div class="lesson">${pic()}</div><p>${last ? save.tut ? '재료를 모아서 갖고 싶은 총을 만들어 보세요.' : '첫 총을 만들 재료를 선물로 드릴게요!' : text}</p><div class="dots" aria-label="${LESSON.length}장 중 ${n + 1}장">${LESSON.map((_, i) => `<u class="${i === n ? 'on' : ''}"></u>`).join('')}</div><div class="row"><button class="big" data-do="next">${last ? save.tut ? '총 만들러 가기' : '선물 받고 만들기' : '다음'}</button>${n ? '<button data-do="back">이전</button>' : ''}</div>`);
};
let lessonAt = 0;
const next = () => {
  if (lessonAt < LESSON.length - 1) return lesson(lessonAt + 1);
  if (!save.tut) { save.tut = true; for (const [k, i] of [['gear', 0], ['steel', 1]]) save.parts[k] += G.RECIPES.common[i]; store(); snd('open'); } craft();
};

// ---- 총 공방: 꾸미기 ----
const SW = ['#ff6f91', '#e8452c', '#ff9a2e', '#ffd02e', '#59b35c', '#2f9e8f', '#37a8e8', '#5146b8', '#a56be0', '#ffffff', '#7ff0ff', '#2a2024'];
const workshop = () => {
  tab = 'shop'; const c = save.custom, own = save.owned.includes('custom');
  const sw = (key, n) => `<fieldset><legend>${n} 색</legend>${SW.map((k, i) => `<button class="sw" data-c="${key}:${k}" aria-pressed="${c[key] === k}" aria-label="${n} 색 ${i + 1}" style="background:${k}"></button>`).join('')}</fieldset>`;
  sheet(head('총 공방') + shopTabs('paint') + `<div class="shop"><div class="preview"><img src="${A.gunPic('custom', save, 340, 170)}" alt="내가 만든 총"><p>${own ? '이 총을 가지고 있어요. 바꾸면 바로 적용돼요.' : '미리 꾸며 두면 이 모습 그대로 얻어요. 총 만들기에서 전설 총으로 만들 수 있어요.'}</p></div><div class="form"><label for="cname">이름</label><input id="cname" maxlength="12" value="${esc(c.name)}" autocomplete="off"><fieldset><legend>모양</legend>${Object.entries(G.SHAPES).map(([k, n]) => `<button data-c="shape:${k}" aria-pressed="${c.shape === k}">${n}</button>`).join('')}</fieldset>${sw('color', '몸통')}${sw('color2', '포인트')}<fieldset class="feats"><legend>특징 (1개만!)</legend>${Object.entries(G.FEATS).map(([k, f]) => `<button data-c="feat:${k}" aria-pressed="${c.feat === k}"><b>${f.name}</b>${f.info}</button>`).join('')}</fieldset></div></div>`, 'wide');
};

// ---- 맵과 난이도 ----
const maps = () => {
  tab = 'maps';
  sheet(head('맵과 난이도') + `<div class="seg" role="group" aria-label="난이도">${Object.entries(G.LEVELS).map(([k, l]) => `<button data-level="${k}" aria-pressed="${save.level === k}">${l.name}</button>`).join('')}</div><div class="maps"><button data-map="0" aria-pressed="${!save.map}"><span class="any">?</span><b>아무 데나</b>10곳 중 하나로 출동</button>${G.MAPS.map(m => `<button data-map="${m.id}" aria-pressed="${save.map === m.id}"><img src="${A.mini(m.id)}" alt=""><b>${m.id}. ${m.name}</b>${m.rule}${save.best[m.id] ? `<i>최고 ${save.best[m.id]}대</i>` : ''}</button>`).join('')}</div>`, 'wide');
};

// ---- 상자 ----
let box = G.BOX;
const boxView = r => {
  tab = 'box'; const B = box, can = save.coins >= B.price, left = B.pity - save[B.dry], top = G.GRADES[B.top].name;
  const stage = r ? `<div class="got" style="--c:${G.GRADES[r.grade].color}"><img src="${A.gunPic(r.gun, save, 260, 130)}" alt=""></div><h3>${gradeTag(r.grade)} ${esc(gname(r.gun))}</h3><p>${r.dupe ? `이미 가진 총이라 ${B.dupe}코인을 돌려받았어요` : save.equip.includes(r.gun) ? '새 총! 바로 장착했어요' : '새 총을 얻었어요! 총 창고에서 장착해요'}</p>` : `<img class="chest" src="${A.pic(A.item.chest)}" alt="닫힌 상자">`;
  sheet(head('총 상자') + `<div class="seg" role="group" aria-label="상자 고르기">${[G.BOX, G.BOX2].map((b, i) => `<button data-box="${i}" aria-pressed="${b === B}">${b.name}</button>`).join('')}</div><div class="boxes"><div class="stage" id="stage">${stage}</div><div class="odds"><button class="big" data-do="open" ${can ? '' : 'disabled'}>${r ? '하나 더 열기' : '상자 열기'} · ${B.price}코인</button>${can ? '' : `<p>코인이 ${B.price - save.coins}개 모자라요. 한 판 하면 모을 수 있어요.</p>`}<h3>나올 확률</h3>${Object.entries(B.odds).map(([k, v]) => `<div class="odd"><span>${G.GRADES[k].name}</span><i><u style="width:${v}%;background:${G.GRADES[k].color}"></u></i><b>${v}%</b></div>`).join('')}<p>${left === 1 ? `다음 상자는 반드시 ${top}!` : `${top} 등급이 계속 안 나와도 ${left}번째 상자에서는 꼭 나와요.`} 코인은 게임으로만 모아요.</p></div></div>`, 'wide');
};
const openIt = () => {
  if (opening) return; G.sound.init(); const r = G.openBox(save, Math.random, box); if (!r) return snd('no');
  if (!r.dupe && save.equip.length < 2) save.equip.push(r.gun); store(); opening = true;
  $('#stage').innerHTML = `<img class="chest go" src="${A.pic(A.item.chest)}" alt="">`; $('[data-do=open]').disabled = true;
  for (const t of [0, 260, 520]) setTimeout(() => G.sound.play('shake'), t);
  setTimeout(() => { opening = false; if (tab !== 'box') return; snd(r.grade === box.top ? 'legend' : 'open'); boxView(r); }, 900);
};

// ---- 조작과 설정 ----
const PC = [['W A S D', '이동'], ['마우스', '캐릭터와 총이 마우스를 바라봐요'], ['왼쪽 클릭', '발사 (자동 발사를 껐을 때)'], ['마우스 휠', '화면 확대, 축소'], ['1, 2 / R', '총 바꾸기 / 재장전'], ['스페이스', '칼 모드에서 돌진, 우주 기지에서 높이 뛰기'], ['F / Esc', '자동 발사 켜고 끄기 / 멈춤']];
const PHONE = [['왼쪽 끌기', '이동'], ['오른쪽 끌기', '직접 조준 (안 하면 자동 조준)'], ['총 그림', '누르면 총 바꾸기, 든 총을 누르면 재장전'], ['뛰기, 돌진 버튼', '우주 기지에서 높이 뛰기, 칼 모드에서 돌진'], ['두 손가락', '벌리고 오므려 화면 확대, 축소']];
// 앱 설치: 크롬 계열은 버튼으로, 아이폰은 사파리 메뉴에서 직접 추가해야 합니다.
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#appAsk')) $('#appAsk').hidden = false; });
addEventListener('appinstalled', () => { installer = null; if ($('#appAsk')) $('#appAsk').hidden = true; });
const web = location.hostname.endsWith('github.io') || location.hostname === 'localhost';
const asApp = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
if (web && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// 자동 업데이트: 켤 때와 다시 돌아올 때 GitHub에 올라간 버전과 비교해서, 다르면 새로 받는다. 게임 중에는 하지 않는다
const note = s => { const n = $('#note'); n.textContent = s; n.hidden = !s; };
let checked = 0;
const checkUpdate = async () => {
  if (!web || world || !navigator.onLine || Date.now() - checked < 6e4) return; checked = Date.now();
  try {
    const r = await fetch('version.json?' + checked, { cache: 'no-store' }); if (!r.ok) return; const v = String((await r.json()).version).slice(0, 12);
    if (v === G.VERSION) { if (sessionStorage.getItem('gunrim-up') === v) { sessionStorage.removeItem('gunrim-up'); note('새 버전 ' + v + '으로 바뀌었어요!'); setTimeout(() => note(''), 4000); } return; }
    if (sessionStorage.getItem('gunrim-up') === v) return; // 이미 받아 봤는데 아직 옛 파일이면 다음에 켤 때 다시 한다
    if (world) return; sessionStorage.setItem('gunrim-up', v); note('새 버전을 받는 중이에요...');
    await (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {}); // 새 파일은 sw.js가 받는다
    await Promise.all([...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.src || e.href).filter(u => u.startsWith(location.origin)).concat(location.href).map(u => fetch(u, { cache: 'reload' })));
    if (world) { sessionStorage.removeItem('gunrim-up'); return note(''); } location.reload();
  } catch { note(''); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
const install = () => { const i = installer; installer = null; $('#appAsk').hidden = true; i?.prompt(); };
const appHelp = () => !web || asApp ? '' : `<h3>앱으로 설치</h3><p>${apple
  ? '사파리의 공유 버튼(네모에서 화살표가 나오는 그림)을 누르고 "홈 화면에 추가"를 고르세요. 모은 총을 가져가려면 먼저 아래 저장 코드를 복사하세요.'
  : '설치하면 인터넷 없이도 할 수 있어요. 버튼이 안 보이면 브라우저 메뉴에서 "앱 설치"나 "홈 화면에 추가"를 고르세요.'}</p><button id="appAsk" class="big" data-do="install" ${installer ? '' : 'hidden'}>앱 설치</button>`;
const help = () => {
  tab = 'help'; const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(save))));
  sheet(head('조작과 설정') + `<dl class="keys">${(touch ? PHONE : PC).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${toggles()}${appHelp()}<h3>새 버전 받기</h3><p>지금 버전 ${G.VERSION}. 게임을 켤 때 새 버전이 있으면 저절로 바뀌어요. 모은 총과 코인은 그대로예요.</p><h3>저장 옮기기</h3><p>모은 총과 코인은 이 기기의 브라우저에 저장돼요. 다른 기기로 옮기려면 코드를 복사해 그쪽에 붙여 넣으세요.${canStore ? '' : ' 지금은 브라우저가 저장을 막고 있어서, 창을 닫으면 사라져요.'}</p><textarea id="code" aria-label="저장 코드" spellcheck="false">${code}</textarea><div class="row"><button data-do="copy">코드 복사</button><button data-do="paste">이 코드로 바꾸기</button></div><p id="msg" role="status"></p>`);
};
const copy = () => { const t = $('#code'), say = s => { if ($('#msg')) $('#msg').textContent = s; }; t.select(); if (!navigator.clipboard) return say('위 글자를 직접 복사해 주세요'); navigator.clipboard.writeText(t.value).then(() => say('복사했어요'), () => say('위 글자를 직접 복사해 주세요')); };
const paste = () => {
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob($('#code').value.trim()), c => c.charCodeAt(0)))); if (o?.v !== 1) throw 0;
    save = clean(o); store(); applySound(); $('#have').textContent = save.coins; $('#msg').textContent = `불러왔어요. 총 ${save.owned.length}자루, ${save.coins}코인`;
  } catch { $('#msg').textContent = '저장 코드가 아니에요'; }
};

// ---- 버튼 ----
const DO = {
  start, modes, blades, slash, craft, next, paint: workshop, lesson: () => lesson(0), back: () => lesson(lessonAt - 1), duel, fight, home, resume, pause, maps, help, install, copy, paste, close: home, guns: armory, shop, open: openIt, jump: () => { if (live()) world.jump(); },
  box: () => { if (world) home(); boxView(); }, reroll: () => { if (world?.choices && world.rerolls > 0) { world.reroll(); cards(); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  const again = f => { store(); const y = $('#sheet').scrollTop; f(); $('#sheet').scrollTop = y; };
  if (d.pick != null) return pick(+d.pick);
  if (d.gun != null) { b.blur(); if (live()) +d.gun === world.cur ? world.reload() : world.swap(+d.gun); return; }
  if (d.do) { if (!['start', 'fight', 'slash', 'jump', 'open'].includes(d.do)) snd('click'); if (world) b.blur(); return DO[d.do](); }
  if (d.toggle) { const k = d.toggle; save[k] = !save[k]; applySound(); store(); b.setAttribute('aria-pressed', save[k]); b.querySelector('b').textContent = save[k] ? '켜짐' : '꺼짐'; return snd('click'); }
  if (d.equip) { const i = save.equip.indexOf(d.equip); if (i >= 0) save.equip.splice(i, 1); else { if (save.equip.length > 1) save.equip.pop(); save.equip.push(d.equip); } snd(d.equip); return again(armory); }
  if (d.skin) { const [g, i] = d.skin.split(':'); if (+i && !save.skins.includes(d.skin)) { const price = G.skinPrice(g, +i); if (save.coins < price) return; save.coins -= price; save.skins.push(d.skin); snd(price ? 'open' : 'click'); } else snd('click'); save.skin[g] = +i; return again(armory); }
  if (d.c) { const [k, v] = d.c.split(':'); save.custom[k] = v; snd('click'); return again(workshop); }
  if (d.box) { if (opening) return; box = +d.box ? G.BOX2 : G.BOX; snd('click'); return boxView(); }
  if (d.map) { save.map = +d.map; snd('click'); return again(maps); }
  if (d.make) return make(d.make);
  if (d.blade) { save.blade = d.blade; snd('click'); return again(blades); }
  if (d.duel) { save.duel = d.duel; snd('click'); return again(duel); }
  if (d.level) { save.level = d.level; snd('click'); return again(maps); }
});
document.addEventListener('input', e => { if (e.target.id === 'cname') { save.custom.name = e.target.value.trim().slice(0, 12) || '내가 만든 총'; store(); } });

// ---- 조작 ----
const cvs = $('#game');
const zoomBy = f => { if (!view) return; view.zoom = save.zoom = Math.min(1.7, Math.max(.6, view.zoom * f)); store(); };
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  if (!world) { if (c === 'Escape' && !$('#veil').hidden && !opening) home(); return; }
  if (live() && /^(Arrow|Space)/.test(c)) e.preventDefault(); keys.add(c); if (e.repeat) return;
  if (world.choices) { const n = +c.replace(/Digit|Numpad/, ''); if (n >= 1 && n <= 3) pick(n - 1); return; }
  if (c === 'Escape' || c === 'KeyP') return paused ? resume() : pause();
  if (!live()) return;
  if (c === 'Digit1' || c === 'Digit2') world.swap(+c[5] - 1); else if (c === 'KeyQ') world.swap(1 - world.cur); else if (c === 'KeyR') world.reload(); else if (c === 'Space') world.jump();
  else if (c === 'KeyF') { save.auto = !save.auto; store(); view.toast('자동 발사 ' + (save.auto ? '켜짐' : '꺼짐')); }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); fire = false; pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; return; }
  for (const s of [stick, aimStick]) if (s?.id === e.pointerId) { s.x = e.clientX; s.y = e.clientY; }
  if (stick && aimStick && pinch && pinch < 260) { const d = Math.hypot(stick.x - aimStick.x, stick.y - aimStick.y); if (Math.abs(d - pinch) > 25) { zoomBy(d / pinch); pinch = d; } }
});
cvs.addEventListener('pointerdown', e => {
  G.sound.init(); if (e.pointerType === 'mouse') { if (e.button === 0) fire = true; return; } e.preventDefault();
  const s = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (e.clientX < innerWidth * .6 && !stick) stick = s; else if (!aimStick) aimStick = s;
  pinch = stick && aimStick ? Math.hypot(stick.x - aimStick.x, stick.y - aimStick.y) : null;
});
const up = e => { if (e.pointerType === 'mouse') fire = false; if (stick?.id === e.pointerId) stick = null; if (aimStick?.id === e.pointerId) aimStick = null; pinch = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
cvs.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false }); cvs.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => view?.size());
// 사파리: 손가락을 뗄 때만 소리를 켤 수 있고, 두 손가락 확대와 화면 끌림은 따로 막아야 합니다.
for (const n of ['touchend', 'click']) addEventListener(n, () => G.sound.init(), { capture: true, passive: true });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const n of ['touchstart', 'touchmove']) cvs.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });

const input = () => {
  const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0, p = world.p, o = { mx: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), my: k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') };
  if (stick) {
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); if (d > 8) { const q = Math.min(1, d / 48) / d; o.mx = dx * q; o.my = dy * q; }
    if (d > 62) { stick.x0 = stick.x - dx / d * 62; stick.y0 = stick.y - dy / d * 62; }
  }
  if (!touch && !stick && !aimStick) { const [x, y] = view.toWorld(mx, my); o.aim = Math.atan2(y - p.y, x - p.x); o.fire = fire || save.auto; return o; }
  const ax = aimStick ? aimStick.x - aimStick.x0 : 0, ay = aimStick ? aimStick.y - aimStick.y0 : 0;
  if (Math.hypot(ax, ay) > 14) { o.aim = Math.atan2(ay, ax); o.fire = true; return o; }
  const e = world.nearest(p.x, p.y, Math.min(620, world.guns[world.cur].g.range * G.STUD), null, true); // 휴대폰: 가장 가까운 로봇 자동 조준
  if (e) { o.aim = Math.atan2(e.y - p.y, e.x - p.x); o.fire = save.auto || !!aimStick; } else if (o.mx || o.my) o.aim = Math.atan2(o.my, o.mx);
  return o;
};

// ---- 반복 ----
const put = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
const hud = () => {
  if (world.duel) {
    const w = world, f = w.foe; put('t', w.phase === 'ready' ? w.round + '판' : String(Math.max(0, Math.ceil(w.left))), v => { $('#time').textContent = v; }); put('k', w.score.join(' : '), v => { $('#kills').textContent = v; });
    put('boss', Math.ceil(f.p.hp / f.st.maxhp * 200), v => { $('#boss').hidden = false; $('#boss b').textContent = 'AI 봇 ' + f.name; $('#boss u').style.width = v / 2 + '%'; });
  }
  const w = world, b = w.boss, left = Math.max(0, Math.ceil(G.ROUND - w.t));
  if (!w.duel) put('t', b ? '보스' : `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, v => { $('#time').textContent = v; });
  if (!w.duel) put('k', w.kills, v => { $('#kills').textContent = v; }); put('lv', w.lv, v => { $('#lv').textContent = v; });
  put('xp', Math.min(100, w.xp / G.xpNeed(w.lv) * 100 | 0), v => { $('#xp').style.width = v + '%'; });
  put('hp', Math.ceil(w.p.hp) + ' / ' + w.st.maxhp, v => { $('#hp').textContent = v; });
  if (!w.duel) put('boss', b && !b.dead ? Math.ceil(b.hp / b.max * 200) : -1, v => { $('#boss').hidden = v < 0; if (v >= 0) { $('#boss b').textContent = G.BOSSES[b.kind].name; $('#boss u').style.width = v / 2 + '%'; } });
  w.guns.forEach((g, i) => put('g' + i, (i === w.cur) + '|' + (w.blade ? w.p.jumpCd > 0 ? '돌진 ' + Math.ceil(w.p.jumpCd) : '돌진 준비' : g.rel > 0 ? '장전 중' : g.ammo + ' / ' + w.magOf(g)), v => { const [on, s] = v.split('|'), el = $('#guns').children[i]; el.setAttribute('aria-pressed', on); el.lastElementChild.textContent = s; }));
};
const pads = () => {
  for (const [s, id] of [[stick, '#pad'], [aimStick, '#pad2']]) {
    const p = $(id); p.hidden = !s || !live(); if (!s) continue; const dx = s.x - s.x0, dy = s.y - s.y0, d = Math.hypot(dx, dy) || 1, q = Math.min(44, d) / d;
    p.style.left = s.x0 + 'px'; p.style.top = s.y0 + 'px'; p.firstElementChild.style.transform = `translate(${dx * q}px,${dy * q}px)`;
  }
};
let prev = 0, acc = 0;
const frame = now => {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
  if (world) {
    if (!paused) {
      if (live()) { acc = Math.min(acc + dt, .1); const i = input(); while (acc >= 1 / 60) { acc -= 1 / 60; world.step(1 / 60, i); if (!live()) { acc = 0; break; } } }
      view.events(world.ev); view.draw(dt); hud();
      if (world.choices && shown.choices !== world.choices) cards(); if (world.over && !ended) finish();
    }
    pads();
  } else { const r = $('#poster').getBoundingClientRect(); G.poster($('#poster'), save, touch || !mx ? now / 1500 % 6.283 : Math.atan2(my - r.top - r.height * .56, mx - r.left - r.width / 2), now / 1000); }
  G.sound.tick(!!live() || !!world?.choices);
};
G.debug = { get world() { return world; }, get view() { return view; }, get save() { return save; } };
home(); requestAnimationFrame(frame); checkUpdate();
}
