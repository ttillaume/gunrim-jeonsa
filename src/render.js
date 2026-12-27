// 화면: World의 상태를 그대로 그리기만 합니다. 규칙은 world.js에 있습니다.
{
const A = G.art, C = G.CELL, N = G.N, TAU = Math.PI * 2, INK = A.INK;
const FONT = '"Black Han Sans", "Malgun Gothic", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

G.View = class {
  constructor(canvas, world, save) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.w = world;
    this.zoom = this.z = save.zoom || 1; this.fx = []; this.shake = 0; this.time = 0; this.red = this.white = 0;
    this.scene();
    this.cx = world.p.x; this.cy = world.p.y;
    this.colors = {}; for (const g of world.guns) this.colors[g.g.id] = A.colors(g.g.id, save);
    if (world.foe) { this.foeColors = {}; for (const g of world.foe.guns) this.foeColors[g.g.id] = G.SKINS[g.g.id][world.foe.skins[g.g.id]].slice(1); }
    this.size();
  }
  scene() { this.ground = A.ground(this.w.look, this.w.tiles); this.th = A.theme(this.w.look); this.fx = []; }
  size() {
    this.dpr = Math.min(2, devicePixelRatio || 1); this.W = this.c.clientWidth || innerWidth; this.H = this.c.clientHeight || innerHeight;
    this.c.width = this.W * this.dpr; this.c.height = this.H * this.dpr;
    this.base = Math.max(.62, Math.min(1.5, Math.min(this.W / 1150, this.H / 760))) * (this.w.def.view || 1);
  }
  get k() { return this.base * this.z; }
  toWorld(x, y) { return [this.cx + (x - this.W / 2) / this.k, this.cy + (y - this.H / 2) / this.k]; }
  add(f) { if (this.fx.length < 420) this.fx.push(Object.assign(f, { t0: f.life })); }
  puff(x, y, n, col, sp = 90, r = 7) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random()); this.add({ k: 'puff', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, r: r * (.6 + Math.random() * .8), col, life: .3 + Math.random() * .35 }); }
  }
  toast(s, big) { this.msg = { s, big, t: 2.4 }; }

  events(ev) { // 규칙 쪽에서 보낸 사건을 효과와 소리로 바꾼다
    const P = n => G.sound.play(n), jolt = n => { this.shake = Math.max(this.shake, n); };
    for (const e of ev) switch (e.t) {
      case 'shot': {
        P(e.gun); const p = e.by || this.w.p, m = A.muzzle[e.shape] * .8, heavy = ['shotgun', 'sniper', 'rocket'].includes(e.gun) || G.gun(e.gun).heavy;
        this.add({ k: 'flash', x: p.x + Math.cos(p.aim) * (13 + m), y: p.y + Math.sin(p.aim) * (9 + m), r: heavy ? 20 : 12, life: .05 }); if (heavy) jolt(4); break;
      }
      case 'hit': P('hit'); if (this.fx.length < 260) this.add({ k: 'num', x: e.x + (Math.random() - .5) * 18, y: e.y - 14, s: e.d, big: e.big, life: .55 }); break;
      case 'die':
        P('die'); this.puff(e.x, e.y - 8, e.k === 'boss' ? 40 : 5, '#f3f0ea', e.r * 5, e.r * .55);
        for (const col of ['#b9c4cd', '#ff7a59', '#ffd02e']) this.add({ k: 'bit', x: e.x, y: e.y - 8, vx: (Math.random() - .5) * 280, vy: -120 - Math.random() * 130, col, a: Math.random() * 6, life: .55 });
        break;
      case 'boom': P('boom'); this.add({ k: 'boom', x: e.x, y: e.y, r: e.r, life: .3 }); this.puff(e.x, e.y, 5, '#fff', 150, 10); if (e.r > 80) jolt(4); break;
      case 'arc': P('arc'); this.add({ k: 'arc', x: e.x, y: e.y - 10, x2: e.x2, y2: e.y2 - 10, life: .13 }); break;
      case 'bolt': P('bolt'); this.add({ k: 'arc', x: e.x + 50, y: e.y - 460, x2: e.x, y2: e.y, w: 7, life: .2 }); this.add({ k: 'boom', x: e.x, y: e.y, r: 34, life: .2 }); break;
      case 'spark': this.puff(e.x, e.y, 2, '#fff', 60, 4); break;
      case 'ouch': P('ouch'); jolt(9); this.red = .35; this.add({ k: 'num', x: e.x, y: e.y - 45, s: '-' + e.d, me: 1, life: .7 }); break;
      case 'sting': P('hit'); this.red = Math.max(this.red, .12); this.add({ k: 'num', x: e.x + (Math.random() - .5) * 18, y: e.y - 14, s: '-' + e.d, me: 1, life: .55 }); break; // 대결에서 내가 맞았을 때
      case 'slash': P(e.k); this.add({ k: 'slash', x: e.x, y: e.y, a: e.a, r: e.r, arc: e.arc, w: e.width, col: G.blade(e.k).colors[0], life: .16 }); if (e.k === 'hammer') jolt(7); break;
      case 'part': P('part'); this.add({ k: 'num', x: e.x, y: e.y - 20, s: '+' + e.text, big: 1, life: .9 }); break;
      case 'round': P('warn'); this.toast(e.text, 1); break;
      case 'nuke': P('nuke'); this.white = .5; jolt(14); break;
      case 'fall': P('fall'); this.toast('앗, 떨어졌다!'); break;
      case 'evolve': P('evolve'); this.white = .35; this.toast(e.text, 1); break;
      case 'boss': this.scene(); this.cx = this.w.p.x; this.cy = this.w.p.y; this.white = .6; P('boss'); jolt(14); this.toast(this.w.look.name + '! 보스 ' + e.text, 1); break;
      case 'warn': P('warn'); this.toast(e.text); break;
      case 'quake': P('quake'); jolt(12); this.add({ k: 'boom', x: e.x, y: e.y, r: 110, life: .35 }); break;
      case 'win': jolt(18); this.white = .4; break;
      case 'lose': break;
      case 'levelup': break;
      default: P(e.t);
    }
    ev.length = 0;
  }

  draw(dt) {
    const { g, w } = this, p = w.p, b = w.boss && !w.boss.dead ? w.boss : null;
    this.time += dt; this.z += (this.zoom - this.z) * Math.min(1, dt * 10);
    const f = Math.min(1, dt * 9); this.cx += (p.x - this.cx) * f; this.cy += (p.y - this.cy) * f;
    if (Math.hypot(p.x - this.cx, p.y - this.cy) > 500) { this.cx = p.x; this.cy = p.y; }
    this.shake = Math.max(0, this.shake - dt * 30);
    const k = this.k, s = calm.matches ? 0 : this.shake, hw = this.W / 2 / k, hh = this.H / 2 / k;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.fillStyle = w.look.arena ? '#26214a' : w.def.side; g.fillRect(0, 0, this.W, this.H);
    g.translate(this.W / 2 + (Math.random() - .5) * s, this.H / 2 + (Math.random() - .5) * s); g.scale(k, k); g.translate(-this.cx, -this.cy);
    const x0 = this.cx - hw, y0 = this.cy - hh, x1 = this.cx + hw, y1 = this.cy + hh;
    const vis = (o, m) => o.x > x0 - m && o.x < x1 + m && o.y > y0 - m && o.y < y1 + m;
    { const S = this.ground.k, x = Math.max(0, x0), y = Math.max(0, y0), X = Math.min(C * N, x1), Y = Math.min(C * N, y1); if (X > x && Y > y) g.drawImage(this.ground, x * S, y * S, (X - x) * S, (Y - y) * S, x, y, X - x, Y - y); }
    const list = []; this.tiles(g, list, Math.max(0, x0 / C - 1 | 0), Math.min(N - 1, x1 / C + 1 | 0), Math.max(0, y0 / C - 1 | 0), Math.min(N - 1, y1 / C + 2 | 0));
    this.floorFx(g, vis, b);
    for (const i of w.items) if (vis(i, 30)) {
      const y = i.y + Math.sin(this.time * 4 + i.x) * 2;
      if (i.k === 'gem') A.put(g, i.v >= 10 ? A.item.gem3 : i.v >= 3 ? A.item.gem2 : A.item.gem1, i.x, y);
      else { g.globalAlpha = .4; A.dot(g, i.x, i.y, 21 + Math.sin(this.time * 6) * 3, '#fff', 0); g.globalAlpha = 1; A.put(g, A.item[i.k], i.x, y); }
    }
    // 앞뒤 순서대로 캐릭터와 벽
    for (const e of w.enemies) if (!e.rival && vis(e, 110)) list.push({ y: e.y + (e.type === 'boss' ? 30 : e.r * .7), e });
    if (!p.out) list.push({ y: p.y + 12, p }); if (w.foe && !w.foe.p.out) list.push({ y: w.foe.p.y + 12, f: w.foe }); list.sort((a, c) => a.y - c.y);
    const gun = w.guns[w.cur].g;
    for (const o of list) {
      if (o.s) { // 벽 뒤에 내가 있으면 벽을 비쳐 보이게
        const hide = o.i * C - 30 < p.x && o.i * C + C + 30 > p.x && p.y < o.j * C + 10 && p.y > o.j * C - 62;
        if (hide) g.globalAlpha = .55; g.drawImage(o.s, o.i * C - 8, o.j * C + C + 8 - o.s.h, o.s.w, o.s.h); g.globalAlpha = 1;
      } else if (o.e) this.robot(g, o.e);
      else if (o.f) { const q = o.f.p, u = o.f.guns[o.f.cur].g; A.hero(g, q.x, q.y, { suit: true, aim: q.aim, walk: q.walk, moving: Math.hypot(q.vx, q.vy) > 25, z: 0, kick: q.kick, shape: u.shape, dual: u.id === 'dual', colors: this.foeColors[u.id] }); }
      else A.hero(g, p.x, p.y, { ...this.swing(), aim: p.aim, walk: p.walk, moving: Math.hypot(p.vx, p.vy) > 25, z: p.z, kick: p.kick, blink: p.inv > 0 && (this.time * 12 | 0) % 2, shape: gun.shape, dual: gun.id === 'dual', colors: this.colors[gun.id] });
    }
    this.weapons(g, vis); this.effects(g, dt); if (!w.over) this.bars(g);
    this.overlay(g, dt, k, b);
  }
  swing() { // 칼 모드: 휘두르는 동안 무기가 돈다
    const w = this.w, b = w.blade, t = w.p.swing; if (!b || !(t > 0)) return b && !b.width ? { swing: w.flip ? 1.1 : -1.1 } : null;
    const f = 1 - t / .16; return b.width ? { push: Math.sin(f * Math.PI) * 34 } : { swing: (w.flip ? 1 : -1) * (f * 2 - 1) * Math.min(1.5, b.arc / 2) };
  }
  tiles(g, list, i0, i1, j0, j1) {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const v = this.w.tiles[j * N + i];
      if (v === 1) list.push({ y: j * C + C - 6, s: this.th.v[(i * 7 + j * 13 + (i >> 2)) % this.th.v.length], i, j });
      else if (v === 2) list.push({ y: j * C + C - 14, s: this.th.low, i, j });
      else if (v >= 6) { // 컨베이어 화살표
        g.save(); g.translate(i * C + 32, j * C + 32); g.rotate([0, Math.PI, Math.PI / 2, -Math.PI / 2][v - 6]); g.beginPath(); g.rect(-32, -32, 64, 64); g.clip();
        g.strokeStyle = '#ffd02e'; g.lineWidth = 7; const o = this.time * 70 % 32;
        for (let x = -64; x < 64; x += 32) { g.beginPath(); g.moveTo(x + o - 7, -13); g.lineTo(x + o + 6, 0); g.lineTo(x + o - 7, 13); g.stroke(); } g.restore();
      }
    }
  }
  floorFx(g, vis, b) {
    const w = this.w, p = w.p;
    for (const z of w.zones) if (vis(z, 130)) { const a = Math.min(1, z.life * 2); g.globalAlpha = a * .75; A.dot(g, z.x, z.y, z.r, z.blue ? '#3f7df0' : '#ff7a2e', 0); g.globalAlpha = a; A.dot(g, z.x, z.y, z.r * (.66 + Math.sin(this.time * 14 + z.x) * .05), z.blue ? '#9ff0ff' : '#ffd84d', 0); g.globalAlpha = 1; }
    if (w.s('field') && w.fieldR) {
      g.globalAlpha = .25; A.dot(g, p.x, p.y, w.fieldR, w.evo.field ? '#c48bff' : '#8df4ff', 0); g.globalAlpha = .9;
      g.strokeStyle = w.evo.field ? '#8b3fe0' : '#2fb8d8'; g.lineWidth = 3; g.setLineDash([16, 10]); g.lineDashOffset = -this.time * 60; g.beginPath(); g.arc(p.x, p.y, w.fieldR, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    if (b && b.mode === 'aim') { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = 'rgba(232,40,40,.35)'; g.fillRect(0, -b.r, 480, b.r * 2); g.restore(); }
    for (const e of w.enemies) if (e.fuse != null) { g.globalAlpha = .3; A.dot(g, e.x, e.y, 88 * (1 - e.fuse / .65 * .4), '#e8452c', 0); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(30,15,20,.22)'; for (const e of w.enemies) if (!e.rival && vis(e, 60)) { g.beginPath(); g.ellipse(e.x, e.y + e.r * .75, e.r * .95, e.r * .4, 0, 0, TAU); g.fill(); }
  }
  weapons(g, vis) {
    const w = this.w, B = A.bul, at = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
    if (w.foe) { g.globalAlpha = .55; for (const u of w.foe.bullets) if (vis(u, 40)) A.dot(g, u.x, u.y - 6, 9, '#ff3d3d', 0); g.globalAlpha = 1; } // 상대 총알은 빨간 빛
    for (const u of w.foe ? w.bullets.concat(w.foe.bullets) : w.bullets) if (vis(u, 40)) at(u.x, u.y - 6, Math.atan2(u.vy, u.vx), () => {
      const s = u.gun === 'shark' ? B.shark : u.gun === 'missile' || u.feat === 'explode' ? B.rocket : u.gun === 'sniper' || u.gun === 'qbu88' || u.gun === 'k2' ? B.long : u.gun === 'shotgun' ? B.pellet : u.feat === 'freeze' ? B.ice : u.feat === 'chain' ? B.arc : B.ball;
      if (u.gun === 'shark' && u.vx < 0) g.scale(1, -1); A.put(g, s, 0, 0, u.gun === 'drone' ? .7 : 1);
    });
    for (const o of w.orbs || []) at(o.x, o.y - 4, this.time * 9, () => A.put(g, B.saw, 0, 0, w.evo.orbit ? 1.15 : .9));
    for (const o of w.booms) at(o.x, o.y - 6, this.time * 17, () => A.put(g, B.boom, 0, 0, o.big ? 1.3 : .9));
    for (const d of w.drones) A.put(g, Math.cos(d.a) < 0 ? A.robots.drone.l : A.robots.drone.r, d.x, d.y - 26 + Math.sin(this.time * 7) * 3, .62);
    for (const l of w.beams) at(l.b.x, l.b.y - 6, l.a, () => { if (l.wait > 0) { g.fillStyle = 'rgba(232,40,40,.35)'; g.fillRect(0, -4, l.len, 8); } else { g.fillStyle = '#ff3d3d'; g.fillRect(0, -11, l.len, 22); g.fillStyle = '#ffe3b0'; g.fillRect(0, -4 - Math.random() * 2, l.len, 9); } });
    for (const u of w.ebullets) if (vis(u, 20)) A.put(g, B.enemy, u.x, u.y - 4);
  }
  bars(g) { // 내 체력과 재장전
    const w = this.w; if (!w.p.out) this.bar(g, w, w.p.hp / w.st.maxhp > .5 ? '#5fd35a' : w.p.hp / w.st.maxhp > .25 ? '#ffb52e' : '#ff4b3a');
    if (w.foe && !w.foe.p.out) this.bar(g, w.foe, '#ff4b3a');
  }
  bar(g, w, color) {
    const p = w.p, f = p.hp / w.st.maxhp, c = w.guns[w.cur];
    g.fillStyle = INK; g.beginPath(); g.roundRect(p.x - 25, p.y + 24, 50, 9, 4); g.fill();
    g.fillStyle = color; g.beginPath(); g.roundRect(p.x - 23, p.y + 26, Math.max(2, 46 * f), 5, 2.5); g.fill();
    if (c.rel > 0) { g.fillStyle = INK; g.fillRect(p.x - 25, p.y + 35, 50, 6); g.fillStyle = '#fff'; g.fillRect(p.x - 24, p.y + 36, 48 * Math.max(0, 1 - c.rel / (c.g.reload * w.st.reload)), 4); }
  }
  overlay(g, dt, k, b) {
    const { W, H, w } = this; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (w.p.burn > 0) { g.fillStyle = 'rgba(255,90,20,.22)'; g.fillRect(0, 0, W, H); }
    if ((this.red -= dt) > 0) { g.strokeStyle = `rgba(230,30,30,${this.red * 2})`; g.lineWidth = 36; g.strokeRect(0, 0, W, H); }
    if ((this.white -= dt) > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(.7, this.white * 1.6)})`; g.fillRect(0, 0, W, H); }
    for (const o of [...w.items.filter(i => i.k === 'chest'), ...(b ? [b] : []), ...(w.foe && !w.foe.p.out ? [w.foe.p] : [])]) { // 화면 밖 보물상자와 보스 방향
      const x = (o.x - this.cx) * k, y = (o.y - this.cy) * k, X = W / 2 - 34, Y = H / 2 - 95; if (Math.abs(x) < X && Math.abs(y) < Y) continue;
      const f = Math.min(X / (Math.abs(x) || 1), Y / (Math.abs(y) || 1)); g.save(); g.translate(W / 2 + x * f, H / 2 + y * f); g.rotate(Math.atan2(y, x)); A.poly(g, [[-10, -12], [16, 0], [-10, 12]], o.k === 'chest' ? '#ffd02e' : '#e8452c', 3); g.restore();
    }
    const m = this.msg; if (!m || w.choices || (m.t -= dt) <= 0) return;
    let f = m.big ? 44 : 30; g.textAlign = 'center'; g.lineJoin = 'round'; g.globalAlpha = Math.max(0, Math.min(1, m.t * 3, (2.4 - m.t) * 8));
    do g.font = `${f}px ${FONT}`; while (g.measureText(m.s).width > W - 32 && --f > 14);
    const y = H * ((w.boss || w.duel) && H < 800 ? .75 : .27); // 작은 화면의 보스전에서는 체력 막대에 가리지 않게 아래로
    g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(m.s, W / 2, y); g.fillStyle = m.big ? '#ffd02e' : '#fff'; g.fillText(m.s, W / 2, y); g.globalAlpha = 1;
  }
  robot(g, e) {
    const boss = e.type === 'boss', S = A.robots[boss ? 'boss' + e.kind : e.type], left = e.dirx < 0, t = this.time;
    const hop = e.stun > 0 || (e.fly && !boss) ? 0 : Math.abs(Math.sin(t * (boss ? 5 : 9) + e.id)) * 3, sp = e.hit > 0 ? (left ? S.wl : S.wr) : left ? S.l : S.r;
    let k = boss ? 1.05 : e.elite ? 1.5 : 1; if (e.pop > 0) k *= Math.max(.1, 1 - e.pop * 1.6); if (e.fuse != null) k *= 1 + Math.sin(t * 40) * .1;
    const y = e.y - hop - (boss ? 14 : e.fly ? 16 + Math.sin(t * 6 + e.id) * 4 : 4 * k);
    A.put(g, sp, e.x, y, k); if (e.slow > 0 && e.hit <= 0) { g.globalAlpha = .4; A.put(g, left ? S.il : S.ir, e.x, y, k); g.globalAlpha = 1; }
    if (e.elite || (e.type === 'tank' && e.hp < e.max)) { const W = e.elite ? 64 : 48, Y = y - 38 * k - 8; g.fillStyle = INK; g.fillRect(e.x - W / 2 - 2, Y, W + 4, 9); g.fillStyle = '#ff4b3a'; g.fillRect(e.x - W / 2, Y + 2, W * Math.max(0, e.hp / e.max), 5); }
  }
  effects(g, dt) {
    let j = 0; g.textAlign = 'center'; g.lineJoin = 'round';
    for (const f of this.fx) {
      if ((f.life -= dt) <= 0) continue; this.fx[j++] = f; const a = f.life / f.t0; g.globalAlpha = 1;
      if (f.k === 'puff') { f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = a * .9; A.dot(g, f.x, f.y, f.r * (1.5 - a * .6), f.col, 0); }
      else if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 700 * dt; g.save(); g.translate(f.x, f.y); g.rotate(f.a + f.life * 14); A.box(g, -4, -4, 8, 8, 2, f.col, 2); g.restore(); }
      else if (f.k === 'slash') {
        g.save(); g.translate(f.x, f.y - 4); g.rotate(f.a); g.globalAlpha = a * .75;
        if (f.w) { g.fillStyle = f.col; g.beginPath(); g.moveTo(10, -f.w * .3 * a); g.lineTo(f.r, 0); g.lineTo(10, f.w * .3 * a); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, -3); g.lineTo(f.r, 0); g.lineTo(20, 3); g.fill(); }
        else { const h = Math.min(Math.PI, f.arc / 2); for (const [q, c] of [[.42, f.col], [.16, '#fff']]) { g.beginPath(); g.arc(0, 0, f.r, -h, h); g.arc(0, 0, f.r * (1 - q * a), h, -h, true); g.fillStyle = c; g.fill(); } }
        g.restore();
      }
      else if (f.k === 'flash') { A.dot(g, f.x, f.y - 2, f.r, '#ffb52e', 0); A.dot(g, f.x, f.y - 2, f.r * .55, '#fff', 0); }
      else if (f.k === 'boom') { g.globalAlpha = a; A.dot(g, f.x, f.y, f.r * (1.05 - a * .5), '#ff8b2e', 0); A.dot(g, f.x, f.y, f.r * (.8 - a * .3), '#ffe88a', 0); g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r * (1.1 - a * .4), 0, TAU); g.stroke(); }
      else if (f.k === 'arc') { const n = 7, r = () => (Math.random() - .5) * 26; g.beginPath(); g.moveTo(f.x, f.y); for (let i = 1; i < n; i++) g.lineTo(f.x + (f.x2 - f.x) * i / n + r(), f.y + (f.y2 - f.y) * i / n + r()); g.lineTo(f.x2, f.y2); g.strokeStyle = '#2f9ee0'; g.lineWidth = (f.w || 4) + 4; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = f.w || 3; g.stroke(); }
      else { f.y -= 42 * dt; g.globalAlpha = Math.min(1, a * 2); g.font = `${f.me ? 24 : f.big ? 21 : 15}px ${FONT}`; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(f.s, f.x, f.y); g.fillStyle = f.me ? '#ff6a5a' : f.big ? '#ffd02e' : '#fff'; g.fillText(f.s, f.x, f.y); }
    }
    this.fx.length = j; g.globalAlpha = 1;
  }
};

// 첫 화면 그림: 로봇 떼에 둘러싸인 주인공
const CREW = [['drone', -215, -150, 1.3], ['drone', 190, -168, 1.5], ['robot', -170, -40, 1.7], ['shooter', 172, -34, 1.7], ['can', -262, 40, 1.7], ['tank', 262, 40, 1.5], ['bomb', -165, 112, 1.8], ['robot', 182, 128, 1.7], ['can', 60, 158, 1.5], ['can', -48, 168, 1.7]];
G.poster = (c, save, aim, t) => {
  const d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
  if (c.width !== (W * d | 0) || c.height !== (H * d | 0)) { c.width = W * d; c.height = H * d; }
  if (calm.matches) t = 0;
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const k = Math.min(W / 640, H / 500);
  g.translate(W / 2, H * .56); g.fillStyle = '#ffdf6b';
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .03; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Math.max(W, H), a, a + TAU / 28); g.fill(); }
  g.scale(k, k); A.dot(g, 0, 66, 300, '#e8452c', 0, 118);
  const id = save.equip[0]; let hero = false;
  CREW.forEach(([n, x, y, s], i) => {
    if (!hero && y > 60) { hero = true; g.save(); g.scale(4.1, 4.1); A.hero(g, 0, 10, { aim, walk: 0, shape: id === 'custom' ? save.custom.shape : G.gun(id).shape, dual: id === 'dual', colors: A.colors(id, save) }); g.restore(); }
    g.fillStyle = 'rgba(40,10,10,.25)'; g.beginPath(); g.ellipse(x, y + 22 * s, 20 * s, 7 * s, 0, 0, TAU); g.fill();
    const S = A.robots[n]; A.put(g, x > 0 ? S.l : S.r, x, y - Math.abs(Math.sin(t * 3 + i)) * 8, s);
  });
};
}
