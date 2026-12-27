// 화면 전환, 조작, 저장
{
const A = G.art, $ = s => document.querySelector(s), KEY = 'gun-survivor-v1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---- 저장 ----
const fresh = () => ({ v: 1, coins: 100, owned: ['pistol'], equip: ['pistol'], skin: {}, skins: [], dry: 0, dry2: 0, opened: 0, plays: 0, best: {}, map: 0, level: 'easy', auto: true, sound: true, music: true, zoom: 1, duel: 'easy', duelWin: 0, duelPlay: 0, custom: { name: '내가 만든 총', shape: 'smg', feat: 'bounce', color: '#ff6f91', color2: '#7ff0ff' } });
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
const home = () => {
  world = view = null; paused = false; closeSheet(); show('home');
  $('#coins').textContent = save.coins; $('#mapName').textContent = save.map ? G.MAPS[save.map - 1].name : '아무 데나'; $('#levelName').textContent = G.LEVELS[save.level].name;
  $('#boxBadge').hidden = save.coins < G.BOX.price;
  $('#equipPics').innerHTML = save.equip.map(i => `<img src="${A.gunPic(i, save, 90, 46)}" alt="${esc(gname(i))}">`).join('');
};
const start = () => play(new G.World({ map: save.map || 1 + (Math.random() * 10 | 0), level: save.level, guns: save.equip, custom: save.custom, seed: Math.random() * 1e9 | 0 }));
const fight = () => play(new G.Duel({ level: save.duel, guns: save.equip, custom: save.custom, seed: Math.random() * 1e9 | 0 }));
const play = w => {
  G.sound.init(); closeSheet(); show('play'); paused = ended = fire = false; stick = aimStick = pinch = null; shown = {}; keys.clear();
  world = w; view = new G.View($('#game'), world, save); if (!w.duel) view.toast(world.def.name + ': ' + world.def.rule);
  document.body.classList.toggle('duel', !!w.duel); $('#killsName').textContent = w.duel ? '나 : 봇' : '물리친 로봇'; if (!mx) { mx = innerWidth / 2 + 100; my = innerHeight / 2; }
  $('#jump').hidden = !world.def.jump;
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
  const k = G.SKILLS[c.id]; if (!k) return `<button class="card passive" data-pick="${i}"><img src="${A.icon('snack')}" alt=""><strong>간식</strong><p>체력 30 회복</p></button>`;
  const pair = k.kind === 'gadget' ? k.pair : Object.keys(G.SKILLS).find(q => G.SKILLS[q].pair === c.id && world.s(q));
  const pips = c.evo ? '진화!' : Array.from({ length: k.max || 5 }, (_, n) => `<u class="${n < c.lv ? 'on' : ''}"></u>`).join('');
  const hint = pair && !c.evo ? `<small><img src="${A.icon(pair)}" alt="">${k.kind === 'gadget' ? '5단계 + ' + G.SKILLS[pair].name + ' = 진화' : G.SKILLS[pair].name + '의 진화 짝꿍'}</small>` : '';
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
  ended = true; const w = world, c = w.coins(), win = w.over === 'win', id = w.def.id, rec = w.kills > (save.best[id] || 0), m = w.t | 0;
  save.coins += c; save.plays++; if (rec) save.best[id] = w.kills; store(); snd(win ? 'win' : 'lose');
  setTimeout(() => {
    if (world !== w) return;
    sheet(`<h2 class="${win ? 'won' : ''}">${win ? '승리! 보스를 물리쳤다' : '아깝다! 다시 해 보자'}</h2><p class="score"><b>${w.kills}</b>대 물리침${rec ? ' <mark>새 기록</mark>' : ''}</p><p>${w.def.name} · ${G.LEVELS[w.level].name} · ${m / 60 | 0}분 ${m % 60}초 · 레벨 ${w.lv}</p><p class="earn"><img src="${A.pic(A.item.coin)}" alt="">+${c} 코인 <span>모은 코인 ${save.coins}</span></p><div class="row"><button class="big" data-do="start">한 판 더</button>${save.coins >= G.BOX.price ? '<button data-do="box">상자 열기</button>' : ''}<button data-do="home">처음으로</button></div>`);
  }, 1300);
};

// ---- 1:1 대결 ----
const duel = () => {
  tab = 'duel'; const [a, b] = G.DUEL.coins[save.duel];
  sheet(head('1:1 대결') + `<p>AI 봇과 둘이서만 겨뤄요. 먼저 ${G.DUEL.wins}판을 이기면 승리! 레벨업 카드 없이 총 실력으로 붙어요.</p><h3>봇 실력</h3><div class="seg" role="group" aria-label="봇 실력">${Object.entries(G.LEVELS).map(([k, l]) => `<button data-duel="${k}" aria-pressed="${save.duel === k}">${l.name}</button>`).join('')}</div><h3>내가 들고 갈 총</h3><div class="have">${save.equip.map(i => `<span><img src="${A.gunPic(i, save, 90, 46)}" alt="" style="width:auto">${esc(gname(i))}</span>`).join('')}</div><p>이기면 ${a}코인, 져도 ${b}코인을 받아요. 지금까지 ${save.duelPlay}번 싸워서 ${save.duelWin}번 이겼어요.</p><div class="row"><button class="big" data-do="fight">대결 시작!</button><button data-do="guns">총 바꾸기</button></div>`);
};
const finishDuel = () => {
  ended = true; const w = world, c = w.coins(), win = w.over === 'win'; save.coins += c; save.duelPlay++; if (win) save.duelWin++; store(); snd(win ? 'win' : 'lose');
  setTimeout(() => {
    if (world !== w) return;
    sheet(`<h2 class="${win ? 'won' : ''}">${win ? '대결 승리!' : '아깝다! 다시 붙어 보자'}</h2><p class="score"><b>${w.score[0]} : ${w.score[1]}</b></p><p>AI 봇 ${w.foe.name} · ${G.LEVELS[w.level].name} · ${w.look.name}</p><p class="earn"><img src="${A.pic(A.item.coin)}" alt="">+${c} 코인 <span>모은 코인 ${save.coins}</span></p><div class="row"><button class="big" data-do="fight">다시 대결</button><button data-do="duel">봇 실력 바꾸기</button><button data-do="home">처음으로</button></div>`);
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
    + (own ? `<button data-equip="${g.id}" ${at >= 0 && save.equip.length === 1 ? 'disabled' : ''}>${at >= 0 ? at + 1 + '번에 장착됨' : '장착'}</button>` : `<button disabled>${G.BOX2.odds[g.grade] ? G.BOX2.name : G.BOX.name}에서 나와요</button>`)
    + (own && G.SKINS[g.id] ? skinRow(g.id) : '') + (mine ? '<button data-do="shop">총 공방에서 꾸미기</button>' : '') + '</article>';
};
const armory = () => { tab = 'guns'; sheet(head('총 창고') + `<p>총은 2자루까지 들고 가요. 게임 중에 ${touch ? '총 그림을 눌러' : '1, 2 키로'} 바꿔요. 등급이 높아도 세기는 비슷하고, 특징이 더 많아요.</p>${Object.keys(G.GRADES).map(k => { const l = G.GUNS.filter(g => g.grade === k); return `<h3 class="gr">${gradeTag(k)} ${l.filter(g => save.owned.includes(g.id)).length} / ${l.length}</h3><div class="armory">${l.map(gunCard).join('')}</div>`; }).join('')}`, 'wide'); };

// ---- 총 공방 ----
const SW = ['#ff6f91', '#e8452c', '#ff9a2e', '#ffd02e', '#59b35c', '#2f9e8f', '#37a8e8', '#5146b8', '#a56be0', '#ffffff', '#7ff0ff', '#2a2024'];
const workshop = () => {
  tab = 'shop'; const c = save.custom, own = save.owned.includes('custom');
  const sw = (key, n) => `<fieldset><legend>${n} 색</legend>${SW.map((k, i) => `<button class="sw" data-c="${key}:${k}" aria-pressed="${c[key] === k}" aria-label="${n} 색 ${i + 1}" style="background:${k}"></button>`).join('')}</fieldset>`;
  sheet(head('총 공방') + `<div class="shop"><div class="preview"><img src="${A.gunPic('custom', save, 340, 170)}" alt="내가 만든 총"><p>${own ? '이 총을 가지고 있어요. 바꾸면 바로 적용돼요.' : '미리 만들어 두면 전설 상자에서 이 모습 그대로 나와요.'}</p></div><div class="form"><label for="cname">이름</label><input id="cname" maxlength="12" value="${esc(c.name)}" autocomplete="off"><fieldset><legend>모양</legend>${Object.entries(G.SHAPES).map(([k, n]) => `<button data-c="shape:${k}" aria-pressed="${c.shape === k}">${n}</button>`).join('')}</fieldset>${sw('color', '몸통')}${sw('color2', '포인트')}<fieldset class="feats"><legend>특징 (1개만!)</legend>${Object.entries(G.FEATS).map(([k, f]) => `<button data-c="feat:${k}" aria-pressed="${c.feat === k}"><b>${f.name}</b>${f.info}</button>`).join('')}</fieldset></div></div>`, 'wide');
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
const PC = [['W A S D', '이동'], ['마우스', '캐릭터와 총이 마우스를 바라봐요'], ['왼쪽 클릭', '발사 (자동 발사를 껐을 때)'], ['마우스 휠', '화면 확대, 축소'], ['1, 2 / R', '총 바꾸기 / 재장전'], ['스페이스', '우주 기지에서 높이 뛰기'], ['F / Esc', '자동 발사 켜고 끄기 / 멈춤']];
const PHONE = [['왼쪽 끌기', '이동'], ['오른쪽 끌기', '직접 조준 (안 하면 자동 조준)'], ['총 그림', '누르면 총 바꾸기, 든 총을 누르면 재장전'], ['뛰기 버튼', '우주 기지에서 높이 뛰기'], ['두 손가락', '벌리고 오므려 화면 확대, 축소']];
// 앱 설치: 크롬 계열은 버튼으로, 아이폰은 사파리 메뉴에서 직접 추가해야 합니다.
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#appAsk')) $('#appAsk').hidden = false; });
addEventListener('appinstalled', () => { installer = null; if ($('#appAsk')) $('#appAsk').hidden = true; });
const web = location.hostname.endsWith('github.io') || location.hostname === 'localhost';
const asApp = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
if (web && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const install = () => { const i = installer; installer = null; $('#appAsk').hidden = true; i?.prompt(); };
const appHelp = () => !web || asApp ? '' : `<h3>앱으로 설치</h3><p>${apple
  ? '사파리의 공유 버튼(네모에서 화살표가 나오는 그림)을 누르고 "홈 화면에 추가"를 고르세요. 모은 총을 가져가려면 먼저 아래 저장 코드를 복사하세요.'
  : '설치하면 인터넷 없이도 할 수 있어요. 버튼이 안 보이면 브라우저 메뉴에서 "앱 설치"나 "홈 화면에 추가"를 고르세요.'}</p><button id="appAsk" class="big" data-do="install" ${installer ? '' : 'hidden'}>앱 설치</button>`;
const help = () => {
  tab = 'help'; const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(save))));
  sheet(head('조작과 설정') + `<dl class="keys">${(touch ? PHONE : PC).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${toggles()}${appHelp()}<h3>저장 옮기기</h3><p>모은 총과 코인은 이 기기의 브라우저에 저장돼요. 다른 기기로 옮기려면 코드를 복사해 그쪽에 붙여 넣으세요.${canStore ? '' : ' 지금은 브라우저가 저장을 막고 있어서, 창을 닫으면 사라져요.'}</p><textarea id="code" aria-label="저장 코드" spellcheck="false">${code}</textarea><div class="row"><button data-do="copy">코드 복사</button><button data-do="paste">이 코드로 바꾸기</button></div><p id="msg" role="status"></p>`);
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
  start, duel, fight, home, resume, pause, maps, help, install, copy, paste, close: home, guns: armory, shop: workshop, open: openIt, jump: () => { if (live()) world.jump(); },
  box: () => { if (world) home(); boxView(); }, reroll: () => { if (world?.choices && world.rerolls > 0) { world.reroll(); cards(); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  const again = f => { store(); const y = $('#sheet').scrollTop; f(); $('#sheet').scrollTop = y; };
  if (d.pick != null) return pick(+d.pick);
  if (d.gun != null) { b.blur(); if (live()) +d.gun === world.cur ? world.reload() : world.swap(+d.gun); return; }
  if (d.do) { if (!['start', 'fight', 'jump', 'open'].includes(d.do)) snd('click'); if (world) b.blur(); return DO[d.do](); }
  if (d.toggle) { const k = d.toggle; save[k] = !save[k]; applySound(); store(); b.setAttribute('aria-pressed', save[k]); b.querySelector('b').textContent = save[k] ? '켜짐' : '꺼짐'; return snd('click'); }
  if (d.equip) { const i = save.equip.indexOf(d.equip); if (i >= 0) save.equip.splice(i, 1); else { if (save.equip.length > 1) save.equip.pop(); save.equip.push(d.equip); } snd(d.equip); return again(armory); }
  if (d.skin) { const [g, i] = d.skin.split(':'); if (+i && !save.skins.includes(d.skin)) { const price = G.skinPrice(g, +i); if (save.coins < price) return; save.coins -= price; save.skins.push(d.skin); snd(price ? 'open' : 'click'); } else snd('click'); save.skin[g] = +i; return again(armory); }
  if (d.c) { const [k, v] = d.c.split(':'); save.custom[k] = v; snd('click'); return again(workshop); }
  if (d.box) { if (opening) return; box = +d.box ? G.BOX2 : G.BOX; snd('click'); return boxView(); }
  if (d.map) { save.map = +d.map; snd('click'); return again(maps); }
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
  w.guns.forEach((g, i) => put('g' + i, (i === w.cur) + '|' + (g.rel > 0 ? '장전 중' : g.ammo + ' / ' + w.magOf(g)), v => { const [on, s] = v.split('|'), el = $('#guns').children[i]; el.setAttribute('aria-pressed', on); el.lastElementChild.textContent = s; }));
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
home(); requestAnimationFrame(frame);
}
