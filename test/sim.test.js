// node test/sim.test.js        규칙 검사
// node test/sim.test.js bot 5  자동 플레이로 밸런스 측정 (시드 5개)
// node test/sim.test.js bot 10 pistol,sniper hard  총과 난이도를 골라 측정 (여러 개를 동시에 실행하면 빠름)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
for (const f of ['data', 'maps', 'world']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'), f);
const DT = 1 / 60;
function bot(o, limit = 330) {
  const w = new G.World(o), R = G.rng(o.seed + 9); let peak = 0, ms = 0, mx = 0, my = 0, f = 0, stuck = 0;
  while (!w.over && w.t < limit) {
    if (w.choices) { let i = w.choices.findIndex(c => c.evo); if (i < 0) i = R() * w.choices.length | 0; w.choose(i); continue; }
    const p = w.p;
    if (f++ % 8 === 0) { // 8방향 중 가장 안전하고 구슬에 가까운 쪽으로 이동 (사람처럼 0.13초마다 판단)
      let best = -1e9; const gem = w.items.filter(i => i.k === 'gem').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      for (let k = 0; k < 9; k++) { const a = k / 8 * 6.283, dx = k < 8 ? Math.cos(a) : 0, dy = k < 8 ? Math.sin(a) : 0; let s = R() * .3; const x = p.x + dx * 85, y = p.y + dy * 85, v = w.tile(x, y); if (v >= 1 && v <= 4) s -= 40; for (const e of w.enemies) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < 190) s -= 900 / (d + 25); } for (const e of w.ebullets) if (Math.hypot(e.x + e.vx * .3 - x, e.y + e.vy * .3 - y) < 50) s -= 12; if (gem) s += dx * (gem.x - p.x) / 90 / (1 + Math.hypot(gem.x - p.x, gem.y - p.y) / 90) * 4 + dy * (gem.y - p.y) / 90 / (1 + Math.hypot(gem.x - p.x, gem.y - p.y) / 90) * 4; s -= Math.hypot(x - 1280, y - 1280) / 700; if (s > best) { best = s; mx = dx; my = dy; } }
    }
    const e = w.nearest(p.x, p.y, 500, null, true), t0 = performance.now();
    w.step(DT, { mx, my, aim: e ? Math.atan2(e.y - p.y, e.x - p.x) : p.aim, fire: !!e }); ms = Math.max(ms, performance.now() - t0); w.ev.length = 0;
    peak = Math.max(peak, w.enemies.length); assert(Number.isFinite(p.x + p.y + p.hp), 'NaN');
  }
  return { w, peak, ms };
}
if (process.argv[2] === 'bot') {
  const n = +process.argv[3] || 4, guns = (process.argv[4] || 'pistol,shotgun,sniper').split(',');
  for (const level of (process.argv[5] || 'easy,normal,hard').split(',')) for (const g of guns) {
    let win = 0, t = 0, lv = 0, k = 0, c = 0, pk = 0, evo = 0, T = [], bt = 0;
    for (let s = 1; s <= n; s++) { const { w, peak } = bot({ map: s % 10 + 1, level, guns: [g], seed: s }); win += w.over === 'win'; if (w.over === 'win') bt += w.t - 180; t += w.t; lv += w.lv; k += w.kills; c += w.coins(); pk = Math.max(pk, peak); evo += Object.keys(w.evo).length; T.push(w.t | 0); }
    console.log(level.padEnd(7), g.padEnd(8), `승 ${win}/${n}  시간 ${(t / n).toFixed(0)}  보스전 ${win ? (bt / win).toFixed(0) : '-'}s  레벨 ${(lv / n).toFixed(1)}  처치 ${(k / n).toFixed(0)}  코인 ${(c / n).toFixed(0)}  최대적 ${pk}  진화 ${(evo / n).toFixed(1)}  [${T}]`);
  }
} else {
  // 1. 모든 총이 로봇을 0.9~1.5초에 쓰러뜨린다 / 권총 5발
  for (const g of G.GUNS) { const shot = g.dmg * (g.pellets || (g.feat === 'twin' ? 2 : 1)), n = Math.ceil(100 / shot), t = (n - 1) * g.gap; assert(t >= .89 && t <= 1.51, g.name + ' ' + t); if (g.id === 'pistol') assert.equal(n, 5); }
  // 2. 상자 확률, 30번째 전설 보장, 중복 코인
  { const c = {}; let maxDry = 0, dry = 0; const R = G.rng(5), s = { coins: 1e9, opened: 0, dry: 0, owned: ['pistol'] }; for (let i = 0; i < 2e5; i++) { const before = s.coins, r = G.openBox(s, R); c[r.grade] = (c[r.grade] || 0) + 1; dry = r.grade === 'legend' ? 0 : dry + 1; maxDry = Math.max(maxDry, dry); assert.equal(before - s.coins, r.dupe ? 70 : 100); } console.log('상자 20만 번:', c); assert(maxDry <= 29); assert(c.common / 2e5 > .57 && c.common / 2e5 < .61); assert.equal(s.owned.length, G.GUNS.filter(g => G.BOX.odds[g.grade]).length);
    const c2 = {}; dry = maxDry = 0; for (let i = 0; i < 1e5; i++) { const r = G.openBox(s, R, G.BOX2); c2[r.grade] = (c2[r.grade] || 0) + 1; dry = r.grade === 'ace' ? 0 : dry + 1; maxDry = Math.max(maxDry, dry); } console.log('특급 상자 10만 번:', c2); assert(maxDry <= 9); assert.equal(s.owned.length, G.GUNS.length); assert.equal(G.openBox({ coins: 99 }), null); }
  // 3. 맵 10개: 시작 위치에서 모든 바닥에 갈 수 있다
  for (const d of G.MAPS) { const m = G.buildMap(d.id), N = G.N, seen = new Set([20 * N + 20]), q = [...seen]; while (q.length) { const c = q.pop(); for (const k of [c + 1, c - 1, c + N, c - N]) if (!seen.has(k) && !G.solid(m[k]) && m[k] !== 3) { seen.add(k); q.push(k); } } let fl = 0; m.forEach((v, i) => { if (!G.solid(v) && v !== 3) { fl++; assert(seen.has(i), d.name + ' 갇힌 칸'); } }); assert(fl > 600, d.name); console.log(d.id, d.name, '바닥', fl); }
  // 4. 로봇이 벽에 끼이지 않고 플레이어에게 도착한다
  for (const d of G.MAPS) { const w = new G.World({ map: d.id, seed: 3 }); w.director = () => {}; w.pending = 0; w.hurtP = () => {}; const n = 40; for (let i = 0; i < n; i++) w.spawn(i % 4 ? 'robot' : 'tank'); for (let i = 0; i < 60 * 75; i++) { w.step(DT, {}); w.ev.length = 0; } const far = w.enemies.filter(e => Math.hypot(e.x - w.p.x, e.y - w.p.y) > 260).length; assert(far === 0, `${d.name}: ${far}대가 못 옴`); }
  // 보스전 공간: 바닥이 모두 이어져 있고, 부하와 보스가 밖으로 나가지 않으며, 부하가 나에게 도착한다
  for (let k = 0; k < 3; k++) { const w = new G.World({ map: k + 1, seed: 7 }), N = G.N; w.t = 179.99; w.mark = 7; w.pending = 0; w.hurtP = () => {}; w.spawn('can', 300, 300); w.step(DT, {}); assert(w.boss && w.look === G.ARENAS[k]); assert(w.enemies.length <= 2);
    const m = w.tiles, seen = new Set([20 * N + 20]), q = [...seen]; while (q.length) { const c = q.pop(); for (const j of [c + 1, c - 1, c + N, c - N]) if (!seen.has(j) && !G.solid(m[j])) { assert.equal(m[j], 0, '벽에 틈'); seen.add(j); q.push(j); } } assert.equal(seen.size, m.filter(v => v === 0).length);
    for (let i = 0; i < 60 * 40; i++) { const a = i / 90; w.step(DT, { mx: Math.cos(a), my: Math.sin(a) }); if (w.choices) w.choose(0); w.ev.length = 0; if (w.over) break; for (const e of w.enemies) assert(Math.hypot(e.x - 1280, e.y - 1280) < (G.ARENA_R + .3) * 64, e.type + ' 밖으로 나감'); assert(Math.hypot(w.p.x - 1280, w.p.y - 1280) < G.ARENA_R * 64); } }
  // 5. 특수 지형
  { const at = (id, v) => { const w = new G.World({ map: id, seed: 1 }); w.director = () => {}; w.pending = 0; const i = w.tiles.findIndex((x, k) => x === v && w.tiles[k + 1] === v && w.tiles[k + G.N] === v); assert(i > 0); w.p.x = (i % G.N + .5) * 64; w.p.y = ((i / G.N | 0) + .5) * 64; return w; };
    let w = at(10, 4); for (let i = 0; i < 30; i++) w.step(DT, {}); assert(w.p.hp < 98.5); w = at(8, 3); w.step(DT, {}); assert.equal(w.p.x, 1280); assert.equal(w.p.hp, 85);
    w = at(6, 6); const x = w.p.x; for (let i = 0; i < 20; i++) w.step(DT, {}); assert(w.p.x > x + 20); w = new G.World({ map: 9, seed: 1 }); w.jump(); assert(w.p.air > 0); w = new G.World({ map: 1, seed: 1 }); w.jump(); assert(w.p.air <= 0); }
  // 6. 모든 총, 모든 특징, 모든 맵(보스 3종)이 오류 없이 돈다
  for (const f of Object.keys(G.FEATS)) bot({ map: 1, guns: ['custom'], custom: { name: 'x', feat: f, shape: 'smg' }, level: 'easy', seed: 2 }, 60);
  for (const g of G.GUNS) bot({ map: 2, guns: [g.id], level: 'easy', seed: 4 }, 25);
  let worst = 0; for (const d of G.MAPS) { const w = bot({ map: d.id, guns: [G.GUNS[d.id % 9].id, 'pistol'], level: 'easy', seed: d.id }); worst = Math.max(worst, w.ms); }
  { const w = new G.World({ map: 1, seed: 1, guns: ['pistol'] }); for (const k in G.SKILLS) { w.skills[k] = G.SKILLS[k].max || 5; if (G.SKILLS[k].kind === 'gadget') w.evo[k] = true; } w.recalc(); for (let i = 0; i < 60 * 30; i++) { w.step(DT, { fire: true }); if (w.choices) w.choose(0); w.ev.length = 0; } }
  for (const m of [1, 2, 3]) { const w = new G.World({ map: m, seed: 1 }); w.t = 179.9; w.mark = 7; w.hurtP = () => {}; for (let i = 0; i < 60 * 25; i++) { w.step(DT, {}); if (w.choices) w.choose(0); w.ev.length = 0; } assert(w.boss && w.boss.n > 4); w.hurt(w.boss, 1e6); assert.equal(w.over, 'win'); }
  console.log('통과. 가장 느린 한 프레임', worst.toFixed(1), 'ms');
}
