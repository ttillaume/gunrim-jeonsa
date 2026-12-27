// 1:1 대결 규칙. 총알과 이동은 world.js의 규칙을 양쪽이 똑같이 씁니다. 화면을 모르는 순수 로직입니다.
{
const { CELL, N } = G, MID = CELL * N / 2, TAU = Math.PI * 2, hyp = Math.hypot;
const D = G.DUEL;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // a에서 b로 돌아야 하는 각도

// 대결 선수 한 명. 상대는 enemies 안의 표적(mark) 하나로 보인다
class Fighter extends G.World {
  constructor(o) { super({ map: 1, ...o }); this.pending = 0; this.choices = null; this.homing = D.homing; }
  recalc() { super.recalc(); this.st.maxhp = D.hp; this.fast = this.st.speed; this.st.dmg = D.power[this.guns[this.cur].g.id] || 1; }
  near(x, y, r, f) { const e = this.mark; if (e && !e.dead && hyp(e.x - x, e.y - y) < r + e.r) f(e); } // 상대가 하나뿐이라 칸을 나눠 찾을 필요가 없다
  arena(kind) { this.look = this.def = G.ARENAS[kind]; this.tiles = G.buildDuel(kind); this.findFree(); }
  ready(side) { // 한 판이 시작될 때마다 처음 상태로
    const p = this.p; p.x = MID + side * 7 * CELL; p.y = MID; p.vx = p.vy = 0; p.hp = D.hp; p.aim = side < 0 ? 0 : Math.PI; p.out = false; p.inv = 0; p.kick = 0; this.slow = 0;
    this.bullets.length = 0; for (const g of this.guns) { g.ammo = this.magOf(g); g.cd = g.rel = 0; }
    this.mark = this.mark || { id: 1, rival: true, type: 'rival', r: G.PLAYER.r, kx: 0, ky: 0 };
  }
  hurt(e, d, o = {}) { // 내 총알이 상대에게 맞았다
    const f = this.other, p = f.p; if (p.out || p.hp <= 0) return;
    p.hp = Math.max(0, p.hp - d); this.dealt += d; e.hit = .09;
    if (o.k) { p.vx += o.kx * o.k; p.vy += o.ky * o.k; }
    this.emit('touch', p.x, p.y - p.r, { d: Math.round(d), big: d >= 45 });
  }
  hurtP() {} // 대결장에는 로봇도 용암도 없다
  act(dt, inp) {
    if (this.mark.slow > 0) { this.other.slow = Math.max(this.other.slow, this.mark.slow * .5); this.mark.slow = 0; }
    this.slow -= dt; this.st.speed = this.fast * (this.slow > 0 ? .7 : 1);
    this.p.kick = (this.p.kick || 0) - dt; this.stepPlayer(dt, inp);
  }
  sight() { const q = this.other.p, m = this.mark; m.x = q.x; m.y = q.y; m.dead = q.out; m.hit = (m.hit || 0) - 1 / 60; }
}

// AI 봇의 머리. me와 foe의 상태만 보고 사람과 같은 조작(이동, 조준, 발사)을 돌려준다
G.Brain = class {
  constructor(level, R) { this.k = D.bots[level]; this.R = R; this.t = 0; this.think = 0; this.mx = this.my = 0; this.side = 1; this.err = 0; this.aim = null; this.seen = 0; this.rest = 0; }
  input(w, dt) {
    const { k, R } = this, p = w.p, q = w.other.p, g = w.guns[w.cur], d = hyp(q.x - p.x, q.y - p.y) || 1, reach = g.g.range * G.STUD;
    const see = w.shootable(p.x, p.y, q); this.seen = see ? this.seen + dt : 0; this.t += dt;
    if ((this.think -= dt) <= 0) {
      this.think = k.think * (.7 + R() * .6); this.err = (R() - .5) * 2 * k.err; if (R() < .22) this.side *= -1;
      // 다른 총이 지금 거리에 더 맞거나 총알이 떨어졌으면 바꾼다
      const o = w.guns[1 - w.cur]; if (o && o.rel <= 0 && o.ammo > 0 && ((g.rel > .5 && R() < k.wit) || (d > reach * 1.15 && o.g.range > g.g.range))) w.swap(1 - w.cur);
      const heart = p.hp < D.hp * .7 && R() < k.wit + .3 ? w.hearts.find(i => hyp(i.x - p.x, i.y - p.y) < 520) : null;
      const want = Math.min(400, Math.max(130, reach * .6)) * (g.rel > 0 ? 1.35 : 1), c = (p.y / CELL | 0) * N + (p.x / CELL | 0), flow = w.other.flow;
      let best = -1e9;
      for (let i = 0; i < 9; i++) { // 여덟 방향과 제자리 중 가장 좋은 곳
        const a = i / 8 * TAU, ux = i < 8 ? Math.cos(a) : 0, uy = i < 8 ? Math.sin(a) : 0, x = p.x + ux * 70, y = p.y + uy * 70; let s = R() * k.wander;
        if (i < 8 && !w.clear(p.x, p.y, x, y, p.r)) s -= 9;
        if (heart) s -= hyp(heart.x - x, heart.y - y) / 30;
        else if (see) { s -= Math.abs(hyp(q.x - x, q.y - y) - want) / 45; s += (ux * -(q.y - p.y) + uy * (q.x - p.x)) / d * this.side * 1.3; }
        else { const v = flow[(y / CELL | 0) * N + (x / CELL | 0)]; s -= v < 0 ? 9 : (v - flow[c]) * 2.5; }
        if (R() < k.dodge) for (const b of w.other.bullets) { // 날아오는 총알의 길에서 비켜선다
          const bx = x - b.x, by = y - b.y, al = (bx * b.vx + by * b.vy) / b.sp; if (al < 0 || al > 330) continue;
          const off = Math.abs(bx * b.vy - by * b.vx) / b.sp; if (off < 34) s -= (34 - off) / 14;
        }
        if (s > best) { best = s; this.mx = ux; this.my = uy; }
      }
      this.rest = R() < k.rest ? .35 : 0; // 약한 봇은 가끔 쏘는 것을 쉰다
    }
    const lead = d / g.g.speed * k.lead, to = Math.atan2(q.y + q.vy * lead - p.y, q.x + q.vx * lead - p.x) + this.err;
    if (this.aim == null) this.aim = p.aim; const df = turn(this.aim, to), m = k.turn * dt; this.aim += Math.max(-m, Math.min(m, df)); this.rest -= dt;
    return { mx: this.mx, my: this.my, aim: this.aim, fire: this.seen > k.react && this.rest <= 0 && d < reach + 30 && Math.abs(df) < .3 };
  }
};

G.Duel = class extends Fighter {
  constructor({ level = 'easy', guns = ['pistol'], custom = null, seed = 1, kind = null }) {
    super({ guns, custom, seed, level }); this.duel = true; const R = this.R;
    this.kind = kind ?? (R() * G.ARENAS.length | 0); this.arena(this.kind);
    // 봇의 총 두 자루는 아무거나 (아주 센 K2는 사람만). 총마다 세기가 비슷해서 등급은 상관없다
    const pool = G.GUNS.filter(g => g.id !== 'custom' && !g.strong), pick = () => pool.splice(R() * pool.length | 0, 1)[0].id;
    const foe = this.foe = new Fighter({ guns: guns.length > 1 ? [pick(), pick()] : [pick()], seed: seed + 1, level });
    foe.arena(this.kind); foe.other = this; this.other = foe; foe.name = D.names[R() * D.names.length | 0];
    foe.skins = {}; for (const g of foe.guns) foe.skins[g.g.id] = R() * G.SKINS[g.g.id].length | 0;
    this.hearts = this.items; foe.hearts = this.items; this.brain = new G.Brain(level, R);
    this.score = [0, 0]; this.round = 0; this.total = 0; this.next();
  }
  next() {
    this.round++; this.phase = 'ready'; this.wait = D.ready; this.left = D.time; this.items.length = 0; this.heartT = D.heartEvery;
    this.ready(-1); this.foe.ready(1); this.brain.aim = null; this.enemies = [this.mark]; this.foe.enemies = [this.foe.mark]; this.sight(); this.foe.sight(); this.emit('round', 0, 0, { text: this.round + '판 준비!' });
  }
  pack() { // 봇 쪽에서 생긴 일 중 화면에 보일 것만 옮긴다
    for (const e of this.ev) if (e.t === 'touch') e.t = 'hit';
    for (const e of this.foe.ev) { if (e.t === 'shot') { e.by = this.foe.p; this.ev.push(e); } else if (e.t === 'touch') { e.t = 'sting'; this.ev.push(e); } else if (e.t === 'boom' || e.t === 'spark' || e.t === 'arc') this.ev.push(e); }
    this.foe.ev.length = 0;
  }
  step(dt, inp) {
    if (this.over) return; const foe = this.foe, live = a => { let j = 0; for (const x of a) if (!x.dead) a[j++] = x; a.length = j; };
    this.t += dt; this.total += dt;
    if (this.phase === 'ready') { // 준비 시간에는 둘 다 돌아보기만 한다
      this.p.aim = inp.aim ?? this.p.aim; if ((this.wait -= dt) <= 0) { this.phase = 'fight'; this.emit('round', 0, 0, { text: '시작!' }); } return;
    }
    if (this.phase === 'end') { if ((this.wait -= dt) <= 0) { const w = this.score.findIndex(s => s >= D.wins); if (w >= 0) { this.over = w ? 'lose' : 'win'; this.emit(this.over, this.p.x, this.p.y); } else this.next(); } return; }
    if ((this.flowT -= dt) <= 0) { this.flowT = .2; this.calcFlow(); foe.calcFlow(); }
    const think = (this.auto || null) ? this.auto.input(this, dt) : inp, bot = this.brain.input(foe, dt);
    this.sight(); foe.sight(); this.act(dt, think); foe.act(dt, bot); this.sight(); foe.sight();
    this.stepBullets(dt); foe.stepBullets(dt); live(this.bullets); live(foe.bullets);
    if ((this.heartT -= dt) <= 0) { this.heartT = D.heartEvery; if (this.items.length < 2) { const h = { k: 'heart', x: MID, y: MID + (this.R() < .5 ? -1 : 1) * CELL * 3, v: 0, r: 8 }; this.items.push(h); this.emit('spark', h.x, h.y); } }
    for (const i of this.items) for (const f of [this, foe]) { const p = f.p; if (!i.dead && hyp(p.x - i.x, p.y - i.y) < p.r + 16) { i.dead = true; p.hp = Math.min(D.hp, p.hp + D.heal); this.emit('heart', i.x, i.y); } }
    live(this.items);
    this.left -= dt; const a = this.p.hp, b = foe.p.hp;
    if (a <= 0 || b <= 0 || this.left <= 0) { // 시간이 다 되면 체력이 많은 쪽이 이긴다. 똑같으면 비기고 다시 한다
      const w = a === b ? -1 : a > b ? 0 : 1, l = w < 0 ? null : w ? this : foe; if (w >= 0) this.score[w]++;
      if (l) { l.p.out = true; l.mark.dead = false; this.emit('die', l.p.x, l.p.y, { r: 26, k: 'boss' }); }
      this.bullets.length = foe.bullets.length = 0; this.phase = 'end'; this.wait = D.rest; this.emit('round', 0, 0, { text: w < 0 ? '비겼다! 한 번 더' : w ? '이번 판은 졌다!' : '이번 판 승리!' });
    }
    this.pack();
  }
  coins() { const c = D.coins[this.level]; return this.over === 'win' ? c[0] : c[1]; }
};
}
