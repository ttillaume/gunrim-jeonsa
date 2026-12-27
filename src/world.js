// 게임 규칙. 화면이나 소리를 모르는 순수 로직이라 node에서도 그대로 시험할 수 있습니다.
{
const { CELL, N } = G, SIZE = CELL * N, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;

G.World = class {
  constructor({ map = 1, level = 'normal', guns = ['pistol'], custom = null, seed = Date.now() }) {
    this.def = G.MAPS[map - 1]; this.tiles = G.buildMap(map); this.look = this.def; this.diff = G.LEVELS[level]; this.level = level;
    this.homing = 8; // 따라가는 총알이 1초에 꺾는 각도
    this.R = G.rng(seed); this.t = 0; this.ev = [];
    this.p = { x: SIZE / 2, y: SIZE / 2, vx: 0, vy: 0, r: G.PLAYER.r, hp: 100, aim: 0, inv: 1, z: 0, air: 0, jumpCd: 0, walk: 0 };
    this.guns = guns.map(id => {
      const g = { ...G.gun(id) };
      if (id === 'custom' && custom) { g.name = custom.name; g.feat = custom.feat; g.shape = custom.shape; }
      if (id === 'custom' && g.feat === 'pierce') g.pierce = 4;
      return { g, ammo: g.mag, cd: 0, rel: 0 };
    });
    this.cur = 0;
    this.skills = {}; this.evo = {}; this.gt = {}; this.lv = 1; this.xp = 0; this.pending = 1; this.first = true; this.choices = null; this.rerolls = 1;
    this.enemies = []; this.bullets = []; this.ebullets = []; this.items = []; this.zones = []; this.booms = []; this.beams = []; this.drones = [];
    this.parts = Object.fromEntries(Object.keys(G.PARTS).map(k => [k, 0]));
    this.kills = 0; this.dealt = 0; this.spawnAcc = 0; this.mark = 0; this.boss = null; this.over = null; this.orbA = 0;
    this.hash = Array.from({ length: N * N }, () => []);
    this.flow = new Int16Array(N * N); this.flowT = 0; this.nid = 1;
    this.findFree();
    this.recalc(); this.calcFlow();
  }
  findFree() { this.free = []; for (let i = 0; i < N * N; i++) { const v = this.tiles[i]; if (v !== 3 && !G.solid(v)) this.free.push(i); } }
  tile(x, y) { const i = x / CELL | 0, j = y / CELL | 0; return i < 0 || j < 0 || i >= N || j >= N ? 1 : this.tiles[j * N + i]; }
  emit(t, x, y, o) { if (this.ev.length < 600) this.ev.push({ t, x, y, ...o }); }
  s(id) { return this.skills[id] || 0; }

  recalc() {
    const s = id => this.s(id), old = this.st?.maxhp || 100;
    this.st = {
      dmg: 1 + .15 * s('power'), rate: 1 + .12 * s('trigger'), mag: 1 + .3 * s('mag'), reload: Math.pow(.85, s('mag')),
      speed: G.PLAYER.speed * (this.guns[this.cur].g.move || 1) * (1 + .08 * s('shoes')), magnet: 85 * (1 + .4 * s('magnet')), maxhp: 100 + 20 * s('vest'),
      regen: .6 * s('heal'), multi: s('multi'), pierce: s('pierce'),
    };
    if (this.st.maxhp > old) this.p.hp = Math.min(this.st.maxhp, this.p.hp + this.st.maxhp - old);
  }

  // ---- 길찾기: 플레이어까지의 거리를 맵 전체에 한 번에 계산 ----
  calcFlow() {
    const f = this.flow, q = this.fq || (this.fq = new Int32Array(N * N)); f.fill(-1);
    const c = clamp(this.p.y / CELL | 0, 0, N - 1) * N + clamp(this.p.x / CELL | 0, 0, N - 1); let h = 0, n = 1; f[c] = 0; q[0] = c;
    while (h < n) { const a = q[h++]; for (const d of [1, -1, N, -N]) { const k = a + d; if (k < 0 || k >= N * N || f[k] >= 0) continue; const v = this.tiles[k]; if (v >= 1 && v <= 3) continue; f[k] = f[a] + 1; q[n++] = k; } }
  }
  clear(x0, y0, x1, y1, r) { // 두 점 사이에 막힌 칸이 없는가 (몸 두께 고려)
    const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 26); if (!n) return true;
    const nx = -(y1 - y0) / d * r, ny = (x1 - x0) / d * r;
    for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (const s of [-1, 1]) { const v = this.tile(x + nx * s, y + ny * s); if (v >= 1 && v <= 3) return false; } }
    return true;
  }
  collide(o, hole, low = true) { // 원과 칸의 충돌
    const r = o.r, cx = o.x / CELL | 0, cy = o.y / CELL | 0;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const v = i < 0 || j < 0 || i >= N || j >= N ? 1 : this.tiles[j * N + i];
      if (!(v === 1 || (v === 2 && low) || (v === 3 && hole))) continue;
      const x0 = i * CELL, y0 = j * CELL, qx = clamp(o.x, x0, x0 + CELL), qy = clamp(o.y, y0, y0 + CELL);
      const dx = o.x - qx, dy = o.y - qy, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2); o.x = qx + dx / d * r; o.y = qy + dy / d * r; }
      else { const L = o.x - x0, Rr = x0 + CELL - o.x, T = o.y - y0, B = y0 + CELL - o.y, m = Math.min(L, Rr, T, B); if (m === L) o.x = x0 - r; else if (m === Rr) o.x = x0 + CELL + r; else if (m === T) o.y = y0 - r; else o.y = y0 + CELL + r; }
    }
    o.x = clamp(o.x, CELL + r, SIZE - CELL - r); o.y = clamp(o.y, CELL + r, SIZE - CELL - r);
  }
  rehash() { for (const c of this.hash) c.length = 0; for (const e of this.enemies) if (!e.dead) this.hash[clamp(e.y / CELL | 0, 0, N - 1) * N + clamp(e.x / CELL | 0, 0, N - 1)].push(e); }
  near(x, y, r, f) { // 반경 안의 적마다 f 호출. f가 true를 돌려주면 멈춤
    const R = r + 54, x0 = clamp((x - R) / CELL | 0, 0, N - 1), x1 = clamp((x + R) / CELL | 0, 0, N - 1), y0 = clamp((y - R) / CELL | 0, 0, N - 1), y1 = clamp((y + R) / CELL | 0, 0, N - 1);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const e of this.hash[j * N + i]) { if (e.dead) continue; const dx = e.x - x, dy = e.y - y, q = r + e.r; if (dx * dx + dy * dy < q * q && f(e)) return; }
  }
  nearest(x, y, r, skip, see) {
    let b = null, bd = 1e9; this.near(x, y, r, e => { if (skip && skip.has(e.id)) return; const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd && (!see || this.shootable(x, y, e))) { bd = d; b = e; } }); return b;
  }
  shootable(x, y, e) { const d = hyp(e.x - x, e.y - y), n = Math.ceil(d / 30); for (let i = 1; i < n; i++) if (this.tile(x + (e.x - x) * i / n, y + (e.y - y) * i / n) === 1) return false; return true; }

  // ---- 적 ----
  spawn(type, x, y, o = {}) {
    const k = G.ENEMIES[type]; if (this.enemies.length > 340 && !o.force) return;
    if (x == null) { const s = this.spawnSpot(); x = s[0]; y = s[1]; }
    const grow = (1 + Math.pow(this.t / 180, 1.5) * 1.1) * this.diff.hp, e = { id: this.nid++, type, x, y, r: k.r, hp: k.hp * grow, speed: k.speed * (.9 + this.R() * .2) * (1 + this.t / 180 * .2), dmg: k.dmg * this.diff.dmg, xp: k.xp, fly: k.fly, kx: 0, ky: 0, slow: 0, stun: 0, hit: 0, orb: 0, cd: 1 + this.R() * 2, look: this.R() * 9 | 0, a: 0, see: false, pop: .3 };
    if (o.elite) { e.elite = true; e.hp = (k.hp * 2 + 300) * grow; e.r *= 1.5; e.xp = 20; e.dmg *= 1.4; }
    e.max = e.hp; this.enemies.push(e); return e;
  }
  spawnSpot() {
    const p = this.p, near = this.boss ? 380 : 560, want = this.boss ? 520 : 700; let best = null, bs = 1e9;
    for (let i = 0; i < 14; i++) { const c = this.free[this.R() * this.free.length | 0], x = (c % N + .5) * CELL, y = ((c / N | 0) + .5) * CELL, d = hyp(x - p.x, y - p.y); if (d < near) continue; const s = Math.abs(d - want); if (s < bs) { bs = s; best = [x, y]; } }
    if (!best && this.boss) { const a = Math.atan2(SIZE / 2 - p.y, SIZE / 2 - p.x), r = (G.ARENA_R - 1.5) * CELL; return [SIZE / 2 + Math.cos(a) * r, SIZE / 2 + Math.sin(a) * r]; }
    return best || [p.x > SIZE / 2 ? CELL * 2.5 : SIZE - CELL * 2.5, p.y > SIZE / 2 ? CELL * 2.5 : SIZE - CELL * 2.5];
  }
  ring(type, n, r = 540) { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = this.p.x + Math.cos(a) * r, y = this.p.y + Math.sin(a) * r, v = this.tile(x, y); if (x > CELL && y > CELL && x < SIZE - CELL && y < SIZE - CELL && !(v >= 1 && v <= 3)) this.spawn(type, x, y); } if (r === 540) this.emit('warn', 0, 0, { text: '로봇 떼가 몰려온다!' }); }
  director(dt) {
    const t = this.t, d = this.diff;
    const marks = [[.1, () => this.ring('can', 7, 330)], [40, () => this.ring('can', 18)], [60, () => { this.spawn('robot', null, null, { elite: true, force: true }); this.emit('warn', 0, 0, { text: '대장 로봇 등장!' }); }], [90, () => this.ring('robot', 9)], [120, () => { this.spawn('tank', null, null, { elite: true, force: true }); this.emit('warn', 0, 0, { text: '대장 탱크봇 등장!' }); }], [140, () => this.ring('drone', 18)], [160, () => this.ring('can', 34)], [G.ROUND, () => this.spawnBoss()]];
    while (this.mark < marks.length && t >= marks[this.mark][0]) marks[this.mark++][1]();
    let rate = (1.3 + t * .03) * d.rate; if (this.boss) rate = G.BOSS_RATE * d.rate;
    for (this.spawnAcc += rate * dt; this.spawnAcc >= 1; this.spawnAcc--) {
      const w = { can: 10, robot: 1 + t / 40, drone: 2, bomb: 1.1, shooter: 1, tank: .4 }; let sum = 0; const ks = Object.keys(w).filter(k => t >= G.ENEMIES[k].from);
      for (const k of ks) sum += w[k]; let r = this.R() * sum; for (const k of ks) if ((r -= w[k]) <= 0) { this.spawn(k); break; }
    }
  }
  spawnBoss() {
    const kind = (this.def.id - 1) % 3, k = G.BOSSES[kind], hp = k.hp * this.diff.hp, p = this.p;
    // 전용 공간으로 이동: 남은 로봇과 총알은 사라지고, 못 주운 보물상자와 하트는 따라온다
    this.look = G.ARENAS[kind]; this.tiles = G.buildArena(kind); this.findFree();
    this.enemies = []; for (const l of [this.bullets, this.ebullets, this.zones, this.booms, this.beams]) l.length = 0;
    p.x = SIZE / 2 - 3.5 * CELL; p.y = SIZE / 2; p.vx = p.vy = p.air = p.z = 0; p.inv = 2; for (const q of this.drones) { q.x = p.x; q.y = p.y; }
    for (const i of this.items) if (i.k in this.parts) this.parts[i.k]++;
    this.items = this.items.filter(i => i.k === 'chest' || i.k === 'heart'); this.items.forEach((i, n) => { i.x = p.x + (n % 5 - 2) * 60; i.y = p.y + 90; });
    const b = { id: this.nid++, type: 'boss', kind, x: SIZE / 2 + 3 * CELL, y: SIZE / 2, r: k.r, hp, max: hp, speed: k.speed, dmg: k.dmg * this.diff.dmg, xp: 0, fly: true, kx: 0, ky: 0, slow: 0, stun: 0, hit: 0, orb: 0, cd: 2, look: 0, a: 0, mode: 'walk', mt: 2.4, n: 0, pop: .6 };
    this.enemies.push(b); this.boss = b; this.rehash(); this.calcFlow(); this.emit('boss', b.x, b.y, { text: k.name });
  }
  shootE(x, y, a, sp, dmg) { if (this.ebullets.length < 260) this.ebullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg, life: 5 }); }
  bossAI(b, dt) {
    const p = this.p, a = Math.atan2(p.y - b.y, p.x - b.x); b.mt -= dt; let sp = b.speed * (b.slow > 0 ? .8 : 1);
    const go = (m, t) => { b.mode = m; b.mt = t; }, rage = b.hp < b.max * .45;
    if (b.mode === 'walk') { b.a = a; if (b.mt <= 0) { b.n++; const odd = b.n % 2; if (b.kind === 0) go(odd ? 'aim' : 'burst', odd ? .8 : .5); else if (b.kind === 1) go(odd ? 'summon' : 'fan', odd ? .6 : .4), b.k = 0; else go(odd ? 'laserAim' : 'burst', odd ? 1.1 : .5); } }
    else if (b.mode === 'aim') { sp = 0; if (b.mt > .3) b.a = a; if (b.mt <= 0) { go('dash', .75); this.emit('dash', b.x, b.y); } }
    else if (b.mode === 'dash') { sp = 640; if (b.mt <= 0) { this.emit('quake', b.x, b.y); for (let i = 0; i < 10; i++) this.shootE(b.x, b.y, i / 10 * TAU, 170, b.dmg * .6); go('walk', rage ? 1.1 : 1.9); } }
    else if (b.mode === 'burst') { sp = 0; if (b.mt <= 0) { const n = rage ? 22 : 16; for (let i = 0; i < n; i++) this.shootE(b.x, b.y, i / n * TAU + b.n * .2, 185, b.dmg * .6); this.emit('eshot', b.x, b.y); go('walk', rage ? 1.2 : 2); } }
    else if (b.mode === 'summon') { sp = 0; if (b.mt <= 0) { for (let i = 0; i < 8; i++) this.spawn(rage ? 'drone' : 'can', b.x + Math.cos(i / 8 * TAU) * 85, b.y + Math.sin(i / 8 * TAU) * 85); this.emit('eshot', b.x, b.y); go('walk', 1.6); } }
    else if (b.mode === 'fan') { sp = 0; b.a = a; if (b.mt <= 0) { for (let i = -2; i <= 2; i++) this.shootE(b.x, b.y, a + i * .2, 230, b.dmg * .6); this.emit('eshot', b.x, b.y); if (++b.k < (rage ? 5 : 3)) b.mt = .35; else go('walk', 1.8); } }
    else if (b.mode === 'laserAim') { sp = 0; if (!this.beams.length) { const n = rage ? 4 : 3; for (let i = 0; i < n; i++) this.beams.push({ b, a: a + .5 + i / n * TAU, wait: 1.1, life: 3.2, len: 560, dir: b.n % 4 === 1 ? 1 : -1 }); } if (b.mt <= 0) { go('laser', 3.2); this.emit('laser', b.x, b.y); } }
    else if (b.mode === 'laser') { sp = 0; if (b.mt <= 0) go('walk', 1.8); }
    if (hyp(p.x - b.x, p.y - b.y) < b.r && b.mode === 'walk') sp = 0;
    b.x += Math.cos(b.a) * sp * dt; b.y += Math.sin(b.a) * sp * dt;
    const m = SIZE / 2, l = hyp(b.x - m, b.y - m), R = G.ARENA_R * CELL - b.r - 12; if (l > R) { b.x = m + (b.x - m) / l * R; b.y = m + (b.y - m) / l * R; }
  }
  stepEnemies(dt) {
    const p = this.p; this.flowT -= dt; if (this.flowT <= 0) { this.flowT = .2; this.calcFlow(); }
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.hit -= dt; e.slow -= dt; e.stun -= dt; e.orb -= dt; e.pop -= dt;
      if (e.type === 'boss') { this.bossAI(e, dt); }
      else {
        const dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1; let ux = dx / d, uy = dy / d, sp = e.speed * (e.slow > 0 ? .5 : 1);
        if (e.stun > 0) sp = 0;
        if (!e.fly) {
          if ((e.look = (e.look + 1) % 9) === 0) e.see = d < 900 && this.clear(e.x, e.y, p.x, p.y, e.r * .9);
          if (!e.see) {
            const cx = clamp(e.x / CELL | 0, 0, N - 1), cy = clamp(e.y / CELL | 0, 0, N - 1), c = cy * N + cx, f = this.flow; let b = -1, bv = f[c] < 0 ? 1e9 : f[c];
            for (const q of [1, -1, N, -N]) { const v = f[c + q]; if (v >= 0 && v < bv) { bv = v; b = c + q; } }
            if (b >= 0) { let tx = (b % N + .5) * CELL - e.x, ty = ((b / N | 0) + .5) * CELL - e.y; const l = hyp(tx, ty) || 1; ux = tx / l; uy = ty / l; }
          }
          const v = this.tile(e.x, e.y); if (v >= 6) { e.x += [14, -14, 0, 0][v - 6] * dt; e.y += [0, 0, 14, -14][v - 6] * dt; }
        }
        if (e.type === 'shooter') { if (d < 330) sp = d < 200 ? -sp * .6 : 0; e.cd -= dt; if (e.cd <= 0 && d < 480 && e.stun <= 0) { e.cd = 2.6; this.shootE(e.x, e.y, Math.atan2(dy, dx), 190, e.dmg); this.emit('eshot', e.x, e.y); } }
        if (e.type === 'bomb') { if (e.fuse == null && d < 62) e.fuse = .65; if (e.fuse != null) { sp = 0; if ((e.fuse -= dt) <= 0) { if (hyp(p.x - e.x, p.y - e.y) < 88) this.hurtP(e.dmg); this.emit('boom', e.x, e.y, { r: 88 }); this.kill(e, true); continue; } } }
        e.x += (ux * sp + e.kx) * dt; e.y += (uy * sp + e.ky) * dt; e.dirx = ux;
        const k = Math.pow(.002, dt); e.kx *= k; e.ky *= k;
        // 서로 겹치지 않게 밀어내기
        const h = this.hash[clamp(e.y / CELL | 0, 0, N - 1) * N + clamp(e.x / CELL | 0, 0, N - 1)];
        for (let i = 0, m = Math.min(h.length, 9); i < m; i++) { const o = h[i]; if (o === e || o.dead) continue; const ax = e.x - o.x, ay = e.y - o.y, l = hyp(ax, ay), q = (e.r + o.r) * .85; if (l < q && l > .01) { const w = (q - l) * .22; e.x += ax / l * w; e.y += ay / l * w; } }
        if (!e.fly) this.collide(e, true);
      }
      if (hyp(p.x - e.x, p.y - e.y) < p.r + e.r - 2 && e.stun <= 0 && e.type !== 'bomb') this.hurtP(e.dmg);
    }
  }
  hurt(e, d, o = {}) {
    if (e.dead) return; e.hp -= d; e.hit = .09; this.dealt += d;
    if (o.k && e.type !== 'boss') { const m = e.elite || e.type === 'tank' ? .25 : 1; e.kx += o.kx * o.k * m; e.ky += o.ky * o.k * m; }
    this.emit('hit', e.x, e.y - e.r, { d: Math.round(d), big: d >= 60 });
    if (e.hp <= 0) this.kill(e);
  }
  kill(e, quiet) {
    if (e.dead) return; e.dead = true; this.emit('die', e.x, e.y, { r: e.r, k: e.type });
    if (quiet) return; this.kills++;
    if (e.type === 'boss') { for (const k in G.PART_BOSS) this.parts[k] += G.PART_BOSS[k]; this.over = 'win'; this.emit('win', e.x, e.y); return; }
    const n = e.elite ? 5 : 1; for (let i = 0; i < n; i++) this.drop('gem', e.x + (this.R() - .5) * 30 * (n > 1 ? 3 : 1), e.y + (this.R() - .5) * 30 * (n > 1 ? 3 : 1), e.elite ? 4 : e.xp);
    for (let i = e.elite ? 3 : this.R() < G.PART_DROP[e.type] ? 1 : 0; i > 0; i--) this.drop(G.rollPart(this.R), e.x + (this.R() - .5) * 60, e.y + (this.R() - .5) * 60);
    if (e.elite) this.drop('chest', e.x, e.y);
    else { const r = this.R(); if (r < .015) this.drop('heart', e.x, e.y); else if (r < .0185) this.drop('magnet', e.x, e.y); else if (r < .022) this.drop('nuke', e.x, e.y); }
  }
  drop(k, x, y, v = 0) {
    if (k === 'gem' && this.items.length > 420) { const g = this.items.find(i => i.k === 'gem'); if (g) { g.v += v; return; } }
    const o = { k, x, y, v, r: 8, pull: 0 }; this.collide(o, true); this.items.push(o);
  }
  splash(x, y, r, d, o = {}) { this.emit('boom', x, y, { r, blue: o.blue }); this.near(x, y, r, e => { const l = hyp(e.x - x, e.y - y) || 1; this.hurt(e, d, { k: 130, kx: (e.x - x) / l, ky: (e.y - y) / l }); }); }
  chain(e, d, n, seen) { let c = e; for (let i = 0; i < n; i++) { const q = this.nearest(c.x, c.y, 150, seen); if (!q) break; this.emit('arc', c.x, c.y, { x2: q.x, y2: q.y }); seen.add(q.id); this.hurt(q, d); c = q; } }

  // ---- 플레이어 ----
  hurtP(d, raw) {
    const p = this.p; if (this.over || (!raw && (p.inv > 0 || p.air > 0))) return; p.hp -= d; if (!raw) { p.inv = .5; this.emit('ouch', p.x, p.y, { d: Math.round(d) }); }
    if (p.hp <= 0) { p.hp = 0; this.over = 'lose'; this.emit('lose', p.x, p.y); }
  }
  jump() { const p = this.p; if (!this.def.jump || p.air > 0 || p.jumpCd > 0) return; p.air = .85; p.jumpCd = 1.7; this.emit('jump', p.x, p.y); }
  swap(i) { if (i < this.guns.length && i !== this.cur) { this.cur = i; this.recalc(); this.emit('swap', this.p.x, this.p.y); } }
  reload() { const w = this.guns[this.cur]; if (w.rel <= 0 && w.ammo < this.magOf(w)) { w.rel = w.g.reload * this.st.reload; this.emit('reload', this.p.x, this.p.y); } }
  magOf(w) { return Math.round(w.g.mag * this.st.mag); }
  stepPlayer(dt, inp) {
    const p = this.p, st = this.st, v = this.tile(p.x, p.y), ice = v === 5 && p.air <= 0; let mx = inp.mx || 0, my = inp.my || 0; const l = hyp(mx, my); if (l > 1) { mx /= l; my /= l; }
    const k = 1 - Math.exp(-(ice ? 1.5 : 13) * dt); p.vx += (mx * st.speed - p.vx) * k; p.vy += (my * st.speed - p.vy) * k;
    let bx = 0, by = 0; if (v >= 6 && p.air <= 0) { bx = [95, -95, 0, 0][v - 6]; by = [0, 0, 95, -95][v - 6]; }
    p.x += (p.vx + bx) * dt; p.y += (p.vy + by) * dt; p.walk += hyp(p.vx, p.vy) * dt;
    if (inp.aim != null) p.aim = inp.aim;
    p.inv -= dt; p.jumpCd -= dt; const was = p.air > 0; p.air -= dt; p.z = p.air > 0 ? Math.sin((1 - p.air / .85) * Math.PI) * 80 : 0;
    if (was && p.air <= 0) this.emit('land', p.x, p.y);
    this.collide(p, false, p.air <= 0);
    const w = this.tile(p.x, p.y);
    if (p.air <= 0) {
      if (w === 3) { this.emit('fall', p.x, p.y); p.x = p.y = SIZE / 2; p.vx = p.vy = 0; p.inv = 0; this.hurtP(15); p.inv = 2; this.near(p.x, p.y, 220, e => { if (e.type === 'boss') return; const d = hyp(e.x - p.x, e.y - p.y) || 1; e.kx += (e.x - p.x) / d * 900; e.ky += (e.y - p.y) / d * 900; e.stun = 1; }); this.calcFlow(); }
      else if (w === 4) { this.hurtP(9 * dt * this.diff.dmg, true); p.burn = .15; }
    }
    p.burn = (p.burn || 0) - dt;
    if (st.regen) p.hp = Math.min(st.maxhp, p.hp + st.regen * dt);
    // 총
    for (const g of this.guns) { g.cd -= dt; if (g.rel > 0 && (g.rel -= dt) <= 0) { g.ammo = this.magOf(g); if (g === this.guns[this.cur]) this.emit('loaded', p.x, p.y); } }
    const g = this.guns[this.cur]; if (g.ammo <= 0 && g.rel <= 0) { g.rel = g.g.reload * st.reload; this.emit('reload', p.x, p.y); }
    if (inp.fire && g.cd <= 0 && g.rel <= 0 && g.ammo > 0) { g.cd = g.g.gap / st.rate; g.ammo--; this.fire(g.g); }
  }
  fire(g) {
    const p = this.p, st = this.st, a = p.aim, mk = (an, d, off = 0, feat = g.feat, rad = g.rad) => {
      const s = g.speed * (.95 + this.R() * .1), c = Math.cos(an), q = Math.sin(an);
      this.bullets.push({ x: p.x + c * 10 - Math.sin(a) * off, y: p.y + q * 10 + Math.cos(a) * off, vx: c * s, vy: q * s, sp: s, r: feat === 'explode' ? 8 : 5, d: d * st.dmg, left: g.range * G.STUD, pierce: (g.pierce || 0) + st.pierce, seen: new Set(), feat, also: feat === g.feat ? g.also : '', rad, k: g.knock || 45, gun: g.id, bounce: feat === 'bounce' ? g.hops || 4 : 0, jumps: g.jumps || 3 });
    };
    if (g.nade && (this.shots = (this.shots || 0) + 1) % g.nade === 0) mk(a, g.dmg * 1.5, 0, 'explode', 70);
    const n = g.pellets || 1;
    if (g.feat === 'twin') { mk(a, g.dmg, -8); mk(a, g.dmg, 8); }
    else for (let i = 0; i < n; i++) mk(a + (n > 1 ? (i / (n - 1) - .5) * g.spread : (this.R() - .5) * (g.spread || .02)), g.dmg);
    for (let i = 0; i < st.multi; i++) mk(a + (i % 2 ? -.16 : .16), g.dmg * .6 * (n > 1 ? 2 : 1));
    p.kick = .08; this.emit('shot', p.x, p.y, { gun: g.id, shape: g.shape });
  }
  stepBullets(dt) {
    for (const b of this.bullets) {
      if (b.feat === 'homing' || b.also === 'homing' || b.home) { const e = this.nearest(b.x, b.y, 230, b.seen); if (e) { const c = Math.atan2(b.vy, b.vx), w = Math.atan2(e.y - b.y, e.x - b.x), df = Math.atan2(Math.sin(w - c), Math.cos(w - c)), n = c + clamp(df, -this.homing * dt, this.homing * dt); b.vx = Math.cos(n) * b.sp; b.vy = Math.sin(n) * b.sp; } }
      const n = Math.max(1, Math.ceil(b.sp * dt / 14));
      for (let i = 0; i < n && !b.dead; i++) {
        const ox = b.x, oy = b.y; b.x += b.vx * dt / n; b.y += b.vy * dt / n; b.left -= b.sp * dt / n;
        if (this.tile(b.x, b.y) === 1 && !b.over) {
          if (b.bounce > 0) { b.bounce--; const hx = this.tile(b.x, oy) === 1, hy = this.tile(ox, b.y) === 1; if (hx || !hy) b.vx *= -1; if (hy || !hx) b.vy *= -1; b.x = ox; b.y = oy; b.seen.clear(); b.left += 60; }
          else { b.dead = true; if (b.feat === 'explode') this.splash(ox, oy, b.rad || 85, b.d); else this.emit('spark', ox, oy); }
          break;
        }
        this.near(b.x, b.y, b.r, e => {
          if (b.seen.has(e.id)) return; b.seen.add(e.id);
          if (b.feat === 'explode') { this.splash(b.x, b.y, b.rad || 85, b.d); b.dead = true; return true; }
          this.hurt(e, b.d, { k: b.k, kx: b.vx / b.sp, ky: b.vy / b.sp });
          if (b.feat === 'freeze') e.slow = 1.6;
          if (b.feat === 'chain' || b.also === 'chain') this.chain(e, b.d * .5, b.jumps, new Set(b.seen));
          if (b.bounce > 0) { b.bounce--; const q = this.nearest(b.x, b.y, 260, b.seen, true); if (q) { const a = Math.atan2(q.y - b.y, q.x - b.x); b.vx = Math.cos(a) * b.sp; b.vy = Math.sin(a) * b.sp; b.left = Math.max(b.left, 270); return true; } }
          if (b.pierce-- <= 0) { b.dead = true; return true; }
        });
        if (b.left <= 0 && !b.dead) { b.dead = true; if (b.feat === 'explode') this.splash(b.x, b.y, b.rad || 85, b.d); }
      }
    }
    const p = this.p;
    for (const b of this.ebullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0 || this.tile(b.x, b.y) === 1) b.dead = true; else if (p.air <= 0 && hyp(p.x - b.x, p.y - b.y) < p.r + b.r - 3) { this.hurtP(b.dmg); b.dead = true; } }
    for (const l of this.beams) { if (l.b.dead) { l.life = 0; continue; } if (l.wait > 0) { l.wait -= dt; continue; } l.life -= dt; l.a += l.dir * .55 * dt; const dx = p.x - l.b.x, dy = p.y - l.b.y, al = dx * Math.cos(l.a) + dy * Math.sin(l.a), ac = Math.abs(-dx * Math.sin(l.a) + dy * Math.cos(l.a)); if (al > 0 && al < l.len && ac < p.r + 7) this.hurtP(l.b.dmg); }
  }

  // ---- 장비 ----
  every(id, gap, dt) { this.gt[id] = (this.gt[id] ?? .6) - dt; if (this.gt[id] > 0) return false; this.gt[id] = gap; return true; }
  randomEnemy(r) { const l = []; this.near(this.p.x, this.p.y, r, e => { l.push(e); }); return l; }
  stepGadgets(dt) {
    const p = this.p, m = this.st.dmg, E = this.evo; let l;
    this.orbs = [];
    if (l = this.s('orbit')) { const n = E.orbit ? 8 : 1 + l, r = E.orbit ? 112 : 84 + l * 2, d = (E.orbit ? 62 : 14 + 6 * l) * m; this.orbA += (E.orbit ? 4 : 2.9) * dt; for (let i = 0; i < n; i++) { const a = this.orbA + i / n * TAU, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; this.orbs.push({ x, y }); this.near(x, y, 17, e => { if (e.orb <= 0) { e.orb = .4; this.hurt(e, d, { k: 210, kx: Math.cos(a), ky: Math.sin(a) }); } }); for (const b of this.ebullets) if (hyp(b.x - x, b.y - y) < 25) b.dead = true; } }
    if (l = this.s('drone')) { const n = E.drone ? 3 : 1; while (this.drones.length < n) this.drones.push({ x: p.x, y: p.y, cd: this.drones.length * .1, a: 0 }); this.drones.forEach((q, i) => { const a = this.t * 1.2 + i / n * TAU, k = 1 - Math.exp(-5 * dt); q.x += (p.x + Math.cos(a) * 60 - q.x) * k; q.y += (p.y - 30 + Math.sin(a) * 30 - q.y) * k; q.cd -= dt; if (q.cd <= 0) { const e = this.nearest(q.x, q.y, 430); if (e) { q.cd = E.drone ? .26 : .75 - .08 * l; q.a = Math.atan2(e.y - q.y, e.x - q.x); this.bullets.push({ x: q.x, y: q.y, vx: Math.cos(q.a) * 800, vy: Math.sin(q.a) * 800, sp: 800, r: 4, d: (12 + 4 * l) * m, left: 460, pierce: 0, seen: new Set(), k: 20, over: true, gun: 'drone' }); this.emit('pew', q.x, q.y); } } }); }
    if ((l = this.s('missile')) && this.every('missile', E.missile ? 1.7 : 2.7 - .2 * l, dt)) { const n = E.missile ? 5 : 1 + (l >> 1); for (let i = 0; i < n; i++) { const a = this.R() * TAU; this.bullets.push({ x: p.x, y: p.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, sp: 430, r: 8, d: (E.missile ? 100 : 32 + 9 * l) * m, left: 900, pierce: 0, seen: new Set(), feat: 'explode', rad: E.missile ? 115 : 72, home: true, over: true, gun: E.missile ? 'shark' : 'missile' }); } this.emit('launch', p.x, p.y); }
    if ((l = this.s('bolt')) && this.every('bolt', E.bolt ? 1 : 2.3 - .15 * l, dt)) { const q = this.randomEnemy(470), n = E.bolt ? 9 : 1 + l; for (let i = 0; i < n && q.length; i++) { const e = q.splice(this.R() * q.length | 0, 1)[0]; this.emit('bolt', e.x, e.y); this.hurt(e, (E.bolt ? 120 : 34 + 9 * l) * m); if (E.bolt) e.stun = .6; } }
    if (l = this.s('fire')) { if (this.every('fire', E.fire ? .8 : 3.6, dt)) { const q = this.randomEnemy(330), n = E.fire ? 1 : 1 + (l >> 1); for (let i = 0; i < n; i++) { const e = q.length ? q[this.R() * q.length | 0] : null, a = this.R() * TAU; this.zones.push({ x: E.fire && i === 0 ? p.x : e ? e.x : p.x + Math.cos(a) * 130, y: E.fire && i === 0 ? p.y : e ? e.y : p.y + Math.sin(a) * 130, r: E.fire ? 105 : 58 + 6 * l, d: (E.fire ? 85 : 24 + 8 * l) * m, life: 3.2, tick: 0, blue: E.fire }); } this.emit('fire', p.x, p.y); } }
    for (const z of this.zones) { z.life -= dt; if ((z.tick -= dt) <= 0) { z.tick = .3; this.near(z.x, z.y, z.r - 8, e => { this.hurt(e, z.d * .3); }); } }
    if (l = this.s('field')) { const r = this.fieldR = E.field ? 185 : 78 + 11 * l; if (this.every('field', .3, dt)) { const d = (E.field ? 80 : 14 + 6 * l) * m * .3; this.near(p.x, p.y, r, e => { this.hurt(e, d); e.slow = Math.max(e.slow, .4); }); } }
    if ((l = this.s('boomerang')) && this.every('boomerang', E.boomerang ? 1.5 : 2.4 - .1 * l, dt)) { const n = E.boomerang ? 7 : 1 + (l >> 1), e = this.nearest(p.x, p.y, 420), a0 = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.aim; for (let i = 0; i < n; i++) { const a = a0 + (E.boomerang ? i / n * TAU : (i - (n - 1) / 2) * .5); this.booms.push({ x: p.x, y: p.y, dx: Math.cos(a), dy: Math.sin(a), t: 0, d: (E.boomerang ? 75 : 22 + 8 * l) * m, seen: new Set(), back: false, big: E.boomerang }); } this.emit('throw', p.x, p.y); }
    for (const b of this.booms) { b.t += dt; const v = 620 * (1 - b.t / .55); if (v > 0) { b.x += b.dx * v * dt; b.y += b.dy * v * dt; } else { if (!b.back) { b.back = true; b.seen.clear(); } const dx = p.x - b.x, dy = p.y - b.y, L = hyp(dx, dy) || 1, s = Math.min(720, -v * 1.2 + 60); b.x += dx / L * s * dt; b.y += dy / L * s * dt; if (L < 26 || b.t > 4) b.dead = true; } this.near(b.x, b.y, b.big ? 26 : 18, e => { if (!b.seen.has(e.id)) { b.seen.add(e.id); this.hurt(e, b.d, { k: 60, kx: b.dx, ky: b.dy }); } }); }
  }

  // ---- 줍기와 레벨업 ----
  stepItems(dt) {
    const p = this.p, R = this.st.magnet;
    for (const i of this.items) {
      const dx = p.x - i.x, dy = p.y - i.y, d = hyp(dx, dy) || 1; if (!i.pull && d < (i.k === 'gem' || i.k in this.parts ? R : Math.min(R, 60))) i.pull = 260;
      if (i.pull) { i.pull += 1100 * dt; const s = Math.min(d, i.pull * dt); i.x += dx / d * s; i.y += dy / d * s; }
      if (d < p.r + 14) { i.dead = true; if (i.k === 'gem') { this.gain(i.v); this.emit('gem', i.x, i.y); } else if (i.k in this.parts) { this.parts[i.k]++; this.emit('part', i.x, i.y, { text: G.PARTS[i.k].name }); } else { this.emit(i.k, i.x, i.y); if (i.k === 'heart') p.hp = Math.min(this.st.maxhp, p.hp + 30); if (i.k === 'magnet') for (const o of this.items) if (o.k === 'gem' || o.k in this.parts) o.pull = Math.max(o.pull, 420); if (i.k === 'nuke') for (const e of this.enemies) if (hyp(e.x - p.x, e.y - p.y) < 720) this.hurt(e, e.type === 'boss' || e.elite ? 350 : 9999); if (i.k === 'chest') this.openChest(); } }
    }
  }
  gain(v) { this.xp += v; while (this.xp >= G.xpNeed(this.lv)) { this.xp -= G.xpNeed(this.lv); this.lv++; this.pending++; } }
  options() {
    const o = [], have = Object.keys(this.skills).filter(k => G.SKILLS[k].kind === 'gadget').length;
    for (const [id, k] of Object.entries(G.SKILLS)) { const l = this.s(id); if (k.kind === 'gadget') { if (l >= 5) { if (!this.evo[id] && this.s(k.pair)) o.push({ id, evo: true, w: 30 }); } else if (l || have < G.MAX_GADGETS) o.push({ id, lv: l + 1, w: l ? 2.4 : 1.5 }); } else if (l < k.max) o.push({ id, lv: l + 1, w: Object.keys(this.skills).some(s => G.SKILLS[s].pair === id) && !l ? 1.9 : 1 }); }
    return o;
  }
  roll() {
    const o = this.options().filter(q => !this.first || G.SKILLS[q.id].kind === 'gadget'), // 시작할 때 장비 1개를 고른다
      r = []; while (r.length < 3 && o.length) { let s = 0; for (const q of o) s += q.w; let x = this.R() * s, i = 0; while (i < o.length - 1 && (x -= o[i].w) > 0) i++; r.push(o.splice(i, 1)[0]); }
    if (!r.length) r.push({ id: 'snack' }); this.first = false; return r;
  }
  take(c) { if (c.id === 'snack') { this.p.hp = Math.min(this.st.maxhp, this.p.hp + 30); return; } if (c.evo) { this.evo[c.id] = true; this.emit('evolve', this.p.x, this.p.y, { text: G.SKILLS[c.id].evo + ' 진화!' }); } else this.skills[c.id] = this.s(c.id) + 1; if (c.id === 'vest') this.p.hp = Math.min(this.st.maxhp + 20, this.p.hp); this.recalc(); }
  choose(i) { const c = this.choices[i]; if (!c) return; this.take(c); this.pending--; this.choices = null; this.p.inv = Math.max(this.p.inv, .6); }
  reroll() { if (this.rerolls > 0 && this.choices) { this.rerolls--; this.choices = this.roll(); } }
  openChest() { const got = []; for (let i = 0; i < 2; i++) { const o = this.options().filter(q => q.evo || this.s(q.id)), e = o.find(q => q.evo) || o[this.R() * o.length | 0]; if (e) { this.take(e); got.push(G.SKILLS[e.id][e.evo ? 'evo' : 'name']); } } if (!got.length) this.p.hp = Math.min(this.st.maxhp, this.p.hp + 50); this.emit('warn', 0, 0, { text: got.length ? '보물 상자! ' + got.join(', ') + ' 강화' : '보물 상자! 체력 회복' }); }

  step(dt, inp) {
    if (this.over || this.choices) return;
    this.t += dt; this.p.kick = (this.p.kick || 0) - dt;
    this.director(dt); this.rehash(); this.stepPlayer(dt, inp); this.stepBullets(dt); this.stepGadgets(dt); this.stepEnemies(dt); this.stepItems(dt);
    const live = a => { let j = 0; for (const x of a) if (!x.dead && !(x.life <= 0)) a[j++] = x; a.length = j; };
    live(this.enemies); live(this.bullets); live(this.ebullets); live(this.items); live(this.zones); live(this.booms); live(this.beams);
    if (this.pending > 0 && !this.over) { this.choices = this.roll(); this.emit('levelup', this.p.x, this.p.y); }
  }
  // 한 판 보상: 1분 이상 버티면 50~100코인. 너무 빨리 끝나면 그만큼 줄어든다.
  coins() { const a = Math.min(1, this.t / 60), b = Math.min(1, this.t / G.ROUND); return Math.round(50 * a + 30 * b * b + (this.over === 'win' ? 20 : 0)); }
};

G.openBox = (save, R = Math.random, B = G.BOX) => {
  if (save.coins < B.price) return null; save.coins -= B.price; save.opened++;
  let grade; if ((save[B.dry] || 0) >= B.pity - 1) grade = B.top; else { let x = R() * 100; for (const [k, v] of Object.entries(B.odds)) if ((x -= v) < 0) { grade = k; break; } grade = grade || Object.keys(B.odds)[0]; }
  save[B.dry] = grade === B.top ? 0 : (save[B.dry] || 0) + 1;
  const all = G.GUNS.filter(g => g.grade === grade), fresh = all.filter(g => !save.owned.includes(g.id)), pool = fresh.length ? fresh : all, g = pool[R() * pool.length | 0];
  const dupe = !fresh.length; if (dupe) save.coins += B.dupe; else save.owned.push(g.id);
  return { gun: g.id, grade, dupe };
};
}
