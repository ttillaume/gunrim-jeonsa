// 칼 모드: 총 없이 휘두르는 무기로 싸웁니다. 로봇, 맵, 보스, 레벨업 카드는 world.js를 그대로 씁니다.
{
const hyp = Math.hypot;
G.blade = id => G.BLADES.find(b => b.id === id);

G.Blade = class extends G.World {
  constructor({ blade = 'saber', ...o }) {
    super({ ...o, guns: ['pistol'] }); const b = this.blade = G.blade(blade);
    this.guns = [{ g: { ...b, shape: b.id, mag: 1, reload: 1, range: b.reach / G.STUD, feat: '' }, ammo: 1, cd: 0, rel: 0 }];
    this.diff = { ...this.diff }; for (const k in G.BLADE_FOE) this.diff[k] *= G.BLADE_FOE[k];
    this.recalc(); this.p.hp = this.st.maxhp; this.dash = 0;
    this.text = { pierce: { name: '긴 팔', info: '휘두르는 거리 +12%' }, multi: { name: '뒤로 베기', info: '뒤쪽으로도 한 번 더 베어요 (피해 60%)' }, trigger: { name: '빠른 손', info: '휘두르는 속도 +12%' }, power: { name: '강한 힘', info: '모든 공격 +15%' } };
  }
  recalc() {
    const had = this.blade && this.st.maxhp; super.recalc(); if (!this.blade) return;
    this.st.maxhp += G.BLADE_HP; if (had && this.st.maxhp > had) this.p.hp = Math.min(this.st.maxhp, this.p.hp + this.st.maxhp - had);
  }
  options() { return super.options().filter(o => o.id !== 'mag'); } // 탄창이 없다
  get reach() { return this.blade.reach * (1 + .12 * this.s('pierce')); }
  jump() { // 우주 기지에서는 높이 뛰고, 다른 곳에서는 휙 돌진한다. 돌진 중에는 다치지 않는다
    if (this.def.jump && !this.look.arena) return super.jump(); const p = this.p; if (p.jumpCd > 0) return;
    const v = hyp(p.vx, p.vy), go = v > 30; this.dx = go ? p.vx / v : Math.cos(p.aim); this.dy = go ? p.vy / v : Math.sin(p.aim);
    this.dash = .17; p.jumpCd = 1.5; p.inv = Math.max(p.inv, .35); this.emit('dash', p.x, p.y);
  }
  stepPlayer(dt, inp) {
    const p = this.p; p.swing = (p.swing || 0) - dt;
    if ((this.dash -= dt) > 0) { p.vx = this.dx * 860; p.vy = this.dy * 860; }
    super.stepPlayer(dt, inp.fire && !this.nearest(p.x, p.y, this.reach + 25) ? { ...inp, fire: false } : inp); // 닿을 로봇이 있을 때만 휘두른다
  }
  fire(g) {
    const p = this.p; this.guns[0].ammo = 1; p.swing = .16; this.flip = !this.flip;
    this.slash(p.aim, 1); for (let i = 0; i < this.st.multi; i++) this.slash(p.aim + Math.PI + (i ? .9 : 0), .6);
  }
  slash(a, k) {
    const p = this.p, b = this.blade, R = this.reach, c = Math.cos(a), s = Math.sin(a), d = b.dmg * this.st.dmg * k;
    const inside = (x, y, r) => { const dx = x - p.x, dy = y - p.y, l = hyp(dx, dy); if (l > R + r) return false; if (b.width) { const al = dx * c + dy * s; return al > -r && Math.abs(dy * c - dx * s) < b.width / 2 + r; } return l < r + 24 || Math.abs(Math.atan2(dy * c - dx * s, dx * c + dy * s)) < b.arc / 2; };
    this.near(p.x, p.y, R, e => { if (!inside(e.x, e.y, e.r) || !this.shootable(p.x, p.y, e)) return; const l = hyp(e.x - p.x, e.y - p.y) || 1; this.hurt(e, d, { k: b.knock, kx: (e.x - p.x) / l, ky: (e.y - p.y) / l }); if (b.stun && e.type !== 'boss') e.stun = b.stun; });
    if (b.block) for (const u of this.ebullets) if (inside(u.x, u.y, u.r)) { u.dead = true; this.emit('spark', u.x, u.y); }
    this.emit('slash', p.x, p.y, { a, r: R, arc: b.arc, width: b.width, k: b.id, flip: this.flip });
  }
  kill(e, quiet) { const was = e.dead; super.kill(e, quiet); if (!was && !quiet) this.p.hp = Math.min(this.st.maxhp, this.p.hp + G.BLADE_HEAL); }
};
}
