// 그림: 모든 캐릭터, 총, 지형을 코드로 직접 그립니다. (외부 그림 파일 없음)
{
const INK = '#2a2024', TAU = Math.PI * 2;
// 사파리 15 이하에는 둥근 네모 그리기가 없어서 직접 넣어 줍니다.
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
  r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
const A = G.art = { INK };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
A.sprite = (w, h, f, s = 2) => { const c = cv(w * s, h * s), g = c.getContext('2d'); g.scale(s, s); g.translate(w / 2, h / 2); g.lineJoin = g.lineCap = 'round'; f(g); c.w = w; c.h = h; return c; };
const put = A.put = (g, s, x, y, k = 1) => g.drawImage(s, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k);
const box = (g, x, y, w, h, r, f, l = 2.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); } };
const dot = (g, x, y, r, f, l = 2.5, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); } };
const poly = (g, p, f, l = 2.5, open) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (!open) g.closePath(); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); } };
A.box = box; A.dot = dot; A.poly = poly;

// ---- 총: 손잡이가 (0,0), 총구가 오른쪽. c = [몸통, 보조, 포인트] ----
A.muzzle = { pistol: 27, dual: 27, smg: 36, shotgun: 42, ice: 37, sniper: 56, rocket: 42, thunder: 38 };
for (const k in G.DRAW) A.muzzle[k] = G.DRAW[k].m;
A.muzzle.saber = 30; A.muzzle.hammer = A.muzzle.spear = 50;
// 아이가 그린 총: 겉모양을 칠하고 부품과 총구를 다른 색으로 칠한 뒤, 연필 선을 그대로 얹는다
const drawn = {};
const doodle = (g, id, [m, d, a]) => {
  const D = G.DRAW[id], P = drawn[id] || (drawn[id] = { s: new Path2D(D.s), p: new Path2D(D.p), i: new Path2D(D.i) }), [x0, y0, x1, y1] = D.b;
  g.lineWidth = 1.7; g.strokeStyle = INK; g.stroke(P.s); g.fillStyle = m; g.fill(P.s, 'evenodd');
  g.save(); g.clip(P.s, 'evenodd'); g.fillStyle = d; g.fill(P.p, 'evenodd'); g.fillStyle = a; g.fillRect(x1 - (x1 - x0) * .1, y0, 20, y1 - y0); g.restore();
  g.fillStyle = INK; g.fill(P.i, 'evenodd');
};
const PENCIL = '#fffdf5', METAL = { k: '#3b3640', g: '#9aa5b1', h: 'rgba(255,255,255,.42)', s: 'rgba(25,12,25,.3)' }, paths = {};
const clean = (g, id, [m, d, a]) => { // 깔끔하게 다시 그린 총 (guns.js)
  const col = { ...METAL, m, d, a }; g.lineJoin = g.lineCap = 'round';
  for (const [c, x, y, w, h, r] of G.CLEAN[id]) {
    const l = c === 'h' || c === 's' ? 0 : 2.3, f = col[c] || null;
    if (x === 'o') dot(g, y, w, h, f, l);
    else if (typeof x === 'string') { const p = paths[x] || (paths[x] = new Path2D(x)); if (f) { g.fillStyle = f; g.fill(p); } g.lineWidth = f ? l : 2.8; g.strokeStyle = INK; if (l) g.stroke(p); }
    else if (Array.isArray(x)) { const p = []; for (let i = 0; i < x.length; i += 2) p.push([x[i], x[i + 1]]); poly(g, p, f, l); }
    else box(g, x, y, w, h, r ?? .8, f, l);
  }
};
const bounds = {}; // 총 그림의 실제 크기 [왼쪽, 위, 오른쪽, 아래]
const fit = (id, pencil) => bounds[id + !!pencil] ||= (() => {
  if (pencil || !G.CLEAN[id]) return G.DRAW[id].b; const X = [], Y = [];
  for (const [, x, y, w, h] of G.CLEAN[id]) if (x === 'o') { X.push(y - h, y + h); Y.push(w - h, w + h); } else if (typeof x === 'number') { X.push(x, x + w); Y.push(y, y + h); } else (Array.isArray(x) ? x : x.match(/-?[\d.]+/g).map(Number)).forEach((v, i) => (i % 2 ? Y : X).push(v));
  return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)];
})();
A.gun = (g, shape, c) => {
  if (G.CLEAN[shape] && !(G.DRAW[shape] && c[0] === PENCIL)) return clean(g, shape, c);
  if (G.DRAW[shape] && shape !== 'dual') return doodle(g, shape, c);
  const [m, d, a] = c; g.lineJoin = 'round';
  switch (shape) {
    case 'dual': poly(g, [[-3, 0], [6, 0], [3, 13], [-6, 13]], d); box(g, -5, -8, 32, 10, 3, m); box(g, 8, -6, 12, 3, 1.5, a, 0); break;
    case 'smg': poly(g, [[-14, -4], [-4, -6], [-4, 2], [-15, 7]], d); poly(g, [[0, 0], [8, 0], [5, 12], [-2, 12]], d); poly(g, [[13, 0], [20, 0], [23, 15], [15, 16]], a); box(g, 22, -6, 14, 6, 2, d); box(g, -6, -9, 31, 11, 4, m); box(g, -1, -6, 12, 3, 1.5, a, 0); break;
    case 'shotgun': poly(g, [[-18, 2], [-4, -7], [0, 1], [-15, 11]], m); box(g, -4, -8, 46, 6, 2, d); box(g, -4, -2, 38, 5, 2, d); box(g, 12, -5, 16, 10, 4, m); box(g, -5, -9, 10, 12, 3, a); break;
    case 'ice': dot(g, 6, -12, 8, a); poly(g, [[-2, 0], [7, 0], [4, 13], [-5, 13]], d); box(g, -9, -8, 34, 12, 6, m); poly(g, [[24, -8], [37, -4], [37, 0], [24, 4]], d); box(g, 12, -5, 3, 6, 1, a, 0); box(g, 17, -5, 3, 6, 1, a, 0); break;
    case 'sniper': poly(g, [[-22, -3], [-4, -6], [-2, 1], [-21, 9]], m); poly(g, [[0, 0], [7, 0], [5, 10], [-2, 10]], d); box(g, 20, -5, 36, 5, 2, d); box(g, 50, -7, 7, 9, 2, d); box(g, -6, -8, 32, 10, 3, m); box(g, 0, -17, 20, 7, 3, d); dot(g, 19, -13.5, 4, a, 2); break;
    case 'rocket': poly(g, [[0, 2], [8, 2], [6, 14], [-1, 14]], d); box(g, -20, -11, 50, 15, 5, m); box(g, -23, -13, 8, 19, 3, d); poly(g, [[30, -11], [42, -4], [30, 4]], a); box(g, 2, -18, 9, 7, 2, d); box(g, -8, -7, 22, 4, 2, d, 0); break;
    case 'thunder': poly(g, [[-3, 0], [6, 0], [3, 13], [-6, 13]], d); box(g, -10, -9, 30, 12, 5, m); poly(g, [[19, -10], [38, -9], [30, -5], [30, -1], [38, 3], [19, 4]], d); dot(g, 35, -3, 4, a, 2); poly(g, [[4, -8], [-2, -2], [3, -2], [0, 3], [9, -4], [4, -4]], a, 1.2); break;
  }
};
A.colors = (id, save) => id === 'custom' ? [save.custom.color, '#3b3247', save.custom.color2] : G.blade(id) ? G.blade(id).colors : G.SKINS[id][save.skin[id] || 0].slice(1);
A.gunPic = (id, save, w = 150, h = 80, skin) => {
  const c = cv(w * 2, h * 2), g = c.getContext('2d'), k = h / 40; g.scale(2 * k, 2 * k); const col = skin != null ? G.SKINS[id][skin].slice(1) : A.colors(id, save), shape = id === 'custom' ? save.custom.shape : G.gun(id)?.shape || id;
  if (G.blade(id)) { g.translate(w / k / 2, 20); g.rotate(-.35); g.scale(.92, .92); g.translate(id === 'spear' ? -21 : -21, 0); A.gun(g, id, col); return c.toDataURL(); }
  if (G.DRAW[shape]) { const [x0, y0, x1, y1] = fit(shape, col[0] === PENCIL), W = w / k, q = Math.min((W - 5) / (x1 - x0), 35 / (y1 - y0), 1.7); g.translate(W / 2, 20); g.scale(q, q); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); A.gun(g, shape, col); return c.toDataURL(); }
  const m = A.muzzle[shape], back = { sniper: 22, rocket: 23, shotgun: 18, smg: 15, thunder: 10, ice: 9 }[shape] || 6; g.translate(w / k / 2 - (m - back) / 2, 21); if (m + back > w / k - 4) { const q = (w / k - 4) / (m + back); g.scale(q, q); }
  if (id === 'dual') { g.save(); g.translate(-5, -5); A.gun(g, shape, col); g.restore(); g.translate(5, 4); } A.gun(g, shape, col); return c.toDataURL();
};

// ---- 주인공: 마우스 방향으로 얼굴과 총이 함께 돈다 ----
A.hero = (g, x, y, o) => {
  const a = o.aim, c = Math.cos(a), s = Math.sin(a), step = Math.sin(o.walk / 11) * (o.moving ? 1 : 0), bob = Math.abs(step) * 2.5;
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = 'rgba(30,15,20,.28)'; g.beginPath(); g.ellipse(0, 14, 17, 7, 0, 0, TAU); g.fill();
  g.translate(0, -(o.z || 0) - bob); if (o.blink) g.globalAlpha = .45;
  const gun = () => { g.save(); const k = (o.kick > 0 ? -5 : 0) + (o.push || 0); g.translate(c * (13 + k), 2 + s * (9 + k)); g.rotate(a + (o.swing || 0)); if (c < 0) g.scale(1, -1); g.scale(.82, .82); if (o.dual) { g.save(); g.translate(0, -11); A.gun(g, o.shape, o.colors); g.restore(); g.translate(0, 5); } A.gun(g, o.shape, o.colors); dot(g, 1, 3, 5.5, '#ffd9b0', 2.2); if (A.muzzle[o.shape] > 35) dot(g, 17, 3, 5.5, '#ffd9b0', 2.2); g.restore(); };
  dot(g, -7, 13 + step * 4 + bob, 6, '#3a3f58', 2.5, 4.5); dot(g, 7, 13 - step * 4 + bob, 6, '#3a3f58', 2.5, 4.5);
  if (s < -.25) gun();
  if (s > -.3) box(g, -c * 10 - 9, -8, 18, 18, 6, '#2f7f78');           // 가방
  box(g, -13, -8, 26, 21, 9, o.suit ? '#2f6be0' : '#e8452c'); box(g, -13, 4, 26, 5, 0, '#ffd02e', 2);
  if (s <= -.3) box(g, -c * 10 - 9, -9, 18, 18, 6, '#2f7f78');
  dot(g, 0, -17, 17, o.suit ? '#cfd8e0' : '#ffd9b0', 2.8, 15.5);                                  // 얼굴
  if (s > -.55) { const ex = c * 9, ey = -14 + s * 4; for (const q of [-1, 1]) { const X = ex + q * 5.5 * (1 - Math.abs(c) * .35); if (Math.abs(X) < 15) { dot(g, X, ey, 2.7, INK, 0, 3.6); dot(g, X + .9, ey - 1.3, 1, '#fff', 0); } } g.beginPath(); g.arc(ex, ey + 5, 2.8, .2, Math.PI - .2); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke(); }
  g.beginPath(); g.moveTo(-18, -19); g.bezierCurveTo(-19, -39, 19, -39, 18, -19); g.quadraticCurveTo(0, -25 + s * 3 + (s < -.55 ? 13 : 0), -18, -19); g.closePath(); g.fillStyle = o.suit ? '#4a4266' : '#ffd02e'; g.fill(); g.lineWidth = 2.8; g.strokeStyle = INK; g.stroke(); // 헬멧. suit는 대결 상대(AI 봇)
  if (s > -.55) { const gx = c * 7; box(g, gx - 10, -31 + s * 2, 9, 7, 3, '#7fe0f0', 2); box(g, gx + 1, -31 + s * 2, 9, 7, 3, '#7fe0f0', 2); }
  if (s >= -.25) gun();
  g.restore();
};

// ---- 로봇 ----
const eye = (g, x, y, r, f = '#ff4b3a') => { dot(g, x, y, r, '#fff', 2); dot(g, x + r * .25, y, r * .5, f, 0); };
const ROBOT = {
  can(g) { box(g, -9, 8, 6, 7, 2, '#59636f'); box(g, 3, 8, 6, 7, 2, '#59636f'); box(g, -11, -12, 22, 22, 4, '#b9c4cd'); box(g, -11, -4, 22, 9, 0, '#ff7a59', 2); dot(g, 0, -12, 11, '#dfe6eb', 2.5, 4); eye(g, 2, -1, 5); poly(g, [[0, -15], [0, -21]], null, 2.5, 1); dot(g, 0, -22, 2.5, '#ffd02e', 2); },
  robot(g) { box(g, -11, 11, 8, 9, 2, '#3d4656'); box(g, 3, 11, 8, 9, 2, '#3d4656'); box(g, -21, -5, 8, 15, 4, '#8f9dab'); box(g, 13, -5, 8, 15, 4, '#8f9dab'); box(g, -14, -7, 28, 21, 5, '#4f9fd8'); box(g, -6, 0, 12, 8, 2, '#ffe14d', 2); box(g, -16, -26, 32, 20, 7, '#d6e2ea'); box(g, -11, -21, 24, 10, 4, '#2b3140', 2); dot(g, -3, -16, 3, '#ff5a3c', 0); dot(g, 7, -16, 3, '#ff5a3c', 0); poly(g, [[-9, -26], [-12, -33]], null, 2.5, 1); dot(g, -12, -34, 3, '#ff5a3c', 2); },
  drone(g) { for (const q of [-1, 1]) { poly(g, [[0, 0], [q * 14, -7]], null, 4, 1); dot(g, q * 14, -9, 10, 'rgba(255,255,255,.75)', 1.8, 3); } dot(g, 0, 2, 11, '#a56be0', 2.5, 10); eye(g, 2, 3, 5.5, '#2a2024'); box(g, -5, 11, 10, 4, 2, '#6a3aa0', 2); },
  bomb(g) { box(g, -8, 10, 6, 6, 2, '#59636f'); box(g, 2, 10, 6, 6, 2, '#59636f'); dot(g, 0, 0, 14, '#3a3440'); dot(g, -5, -6, 4, 'rgba(255,255,255,.35)', 0); box(g, -4, -19, 8, 6, 2, '#ff9a2e', 2); eye(g, -3, 1, 4.2); eye(g, 7, 1, 4.2); poly(g, [[-7, -6], [0, -3]], null, 2.5, 1); poly(g, [[11, -6], [5, -3]], null, 2.5, 1); },
  shooter(g) { box(g, -13, 8, 26, 9, 4, '#3d4656'); dot(g, -7, 13, 3, '#b9c4cd', 0); dot(g, 1, 13, 3, '#b9c4cd', 0); dot(g, 9, 13, 3, '#b9c4cd', 0); box(g, -13, -13, 26, 22, 8, '#4dbd8a'); dot(g, -2, -15, 10, '#9ee8f5', 2.5, 8); eye(g, 1, -4, 5, '#2a2024'); box(g, 8, -3, 16, 9, 3, '#2f7f5c'); box(g, 21, -5, 5, 13, 2, '#9ee8f5', 2); },
  tank(g) { box(g, -29, 6, 58, 18, 9, '#3d4656'); for (let i = -2; i < 3; i++) dot(g, i * 11, 15, 4.5, '#b9c4cd', 2); box(g, -25, -14, 50, 23, 8, '#e98a35'); box(g, -25, -3, 50, 5, 0, '#2b3140', 0); box(g, -16, -32, 32, 20, 9, '#f2a75a'); box(g, -10, -27, 24, 9, 4, '#2b3140', 2); dot(g, -2, -22, 2.8, '#ff5a3c', 0); dot(g, 7, -22, 2.8, '#ff5a3c', 0); box(g, 14, -22, 18, 8, 3, '#8d4a1c'); },
  boss0(g) { box(g, -30, 32, 20, 20, 5, '#3d2a50'); box(g, 10, 32, 20, 20, 5, '#3d2a50'); dot(g, -52, 14, 17, '#ff8b6e', 3.5); dot(g, 52, 14, 17, '#ff8b6e', 3.5); box(g, -38, -8, 76, 46, 14, '#d6302e', 3.5); box(g, -16, 4, 32, 20, 5, '#ffd02e', 3); poly(g, [[-3, 7], [-9, 15], [-2, 15], [-5, 21], [8, 12], [1, 12], [5, 7]], '#d6302e', 0); box(g, -33, -50, 66, 46, 14, '#f08a7a', 3.5); box(g, -24, -38, 50, 20, 8, '#2b2036', 3); dot(g, -9, -28, 6, '#ffe14d', 0); dot(g, 13, -28, 6, '#ffe14d', 0); poly(g, [[-22, -43], [-3, -35]], null, 5, 1); poly(g, [[26, -43], [7, -35]], null, 5, 1); poly(g, [[-26, -50], [-28, -70], [-13, -60], [0, -75], [13, -60], [28, -70], [26, -50]], '#ffd02e', 3.5); dot(g, 0, -58, 4, '#37c8ff', 2); for (let i = -2; i < 3; i++) box(g, i * 8 - 3, -13, 6, 6, 1, '#fff', 1.5); },
  boss1(g) { for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -14 + i * 13; poly(g, [[q * 28, y * .5], [q * (52 + i % 2 * 6), y - 14], [q * (62 + i % 2 * 5), y + 20]], null, 9, 1); g.save(); g.strokeStyle = '#8a5fd0'; g.lineWidth = 4; g.beginPath(); g.moveTo(q * 28, y * .5); g.lineTo(q * (52 + i % 2 * 6), y - 14); g.lineTo(q * (62 + i % 2 * 5), y + 20); g.stroke(); g.restore(); } dot(g, 0, -2, 40, '#5b3a9c', 3.5, 36); dot(g, 0, -26, 25, '#b9f2ff', 3, 19); box(g, -9, -40, 18, 7, 3, '#fff', 0); for (const [x, y, r] of [[-18, 2, 8], [0, 6, 11], [19, 2, 8], [-30, -9, 5], [31, -9, 5]]) eye(g, x, y, r, '#ff3d6e'); poly(g, [[-13, 23], [-8, 31], [-3, 23], [3, 23], [8, 31], [13, 23]], '#fff', 2.5); },
  boss2(g) { box(g, -44, 30, 88, 20, 9, '#2c4a5a', 3.5); for (let i = -3; i < 4; i++) dot(g, i * 12, 40, 5, '#9fb8c4', 2); poly(g, [[-34, 32], [-24, -14], [24, -14], [34, 32]], '#2f9e8f', 3.5); box(g, -28, 6, 56, 9, 0, '#ffd02e', 3); box(g, -30, -48, 60, 38, 16, '#e6f3ef', 3.5); dot(g, 0, -29, 17, '#2b2036', 3); dot(g, 0, -29, 11, '#ff3d3d', 0); dot(g, -4, -33, 4, '#fff', 0); poly(g, [[0, -48], [0, -64]], null, 4, 1); dot(g, 0, -67, 7, '#ff3d3d', 3); box(g, -48, -8, 16, 30, 6, '#1f6f66', 3); box(g, 32, -8, 16, 30, 6, '#1f6f66', 3); },
};
const tint = (s, col) => { const c = cv(s.width, s.height), g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); c.w = s.w; c.h = s.h; return c; };
const flip = s => { const c = cv(s.width, s.height), g = c.getContext('2d'); g.translate(s.width, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); c.w = s.w; c.h = s.h; return c; };
A.robots = {};
for (const k in ROBOT) { const big = k.startsWith('boss'), r = A.sprite(big ? 150 : 76, big ? 160 : 84, ROBOT[k]), l = big ? r : flip(r); A.robots[k] = { r, l, wr: tint(r, '#fff'), wl: tint(l, '#fff'), ir: tint(r, '#bff0ff'), il: tint(l, '#bff0ff') }; }

// ---- 총알, 아이템 ----
A.bul = {
  ball: A.sprite(28, 14, g => { box(g, -11, -4, 21, 8, 4, '#ffe14d', 2); }), pellet: A.sprite(12, 12, g => dot(g, 0, 0, 4, '#ffb52e', 2)), long: A.sprite(52, 12, g => box(g, -24, -3.5, 47, 7, 3.5, '#fff', 2)),
  ice: A.sprite(24, 18, g => poly(g, [[-9, 0], [0, -6], [10, 0], [0, 6]], '#c9f4ff', 2)), arc: A.sprite(30, 18, g => poly(g, [[-12, 2], [-2, -6], [-1, -1], [12, -3], [2, 6], [0, 1]], '#8df4ff', 2)),
  rocket: A.sprite(36, 20, g => { poly(g, [[-15, 0], [-8, -5], [-8, 5]], '#ff9a2e', 0); box(g, -9, -5, 17, 10, 3, '#eef2f5', 2); poly(g, [[8, -5], [15, 0], [8, 5]], '#e8452c', 2); }),
  shark: A.sprite(48, 34, g => { poly(g, [[-20, -9], [-10, 0], [-20, 9]], '#4f86a8', 2.5); dot(g, 2, 0, 16, '#6fa8c9', 2.5, 9); poly(g, [[-2, -8], [-6, -16], [6, -9]], '#4f86a8', 2.5); dot(g, 9, -3, 2, INK, 0); poly(g, [[7, 4], [10, 1], [12, 4], [15, 1]], '#fff', 1.5); }),
  saw: A.sprite(40, 40, g => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 11 : 17; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, p, '#dfe6eb'); dot(g, 0, 0, 6, '#e8452c', 2); }),
  boom: A.sprite(44, 44, g => { g.rotate(.8); poly(g, [[-13, -13], [15, -11], [16, -4], [-3, -3], [-4, 16], [-11, 15]], '#ff9a2e'); poly(g, [[9, -10], [14, -9], [14, -5], [9, -5]], '#fff', 0); poly(g, [[-10, 9], [-5, 9], [-5, 14], [-10, 14]], '#fff', 0); }),
  enemy: A.sprite(24, 24, g => { dot(g, 0, 0, 8, '#ff3d6e'); dot(g, -2, -2, 3, '#ffd0dc', 0); }),
};
const heart = (g, f, k = 1) => { g.beginPath(); g.moveTo(0, 9 * k); g.bezierCurveTo(-17 * k, -3 * k, -8 * k, -14 * k, 0, -5 * k); g.bezierCurveTo(8 * k, -14 * k, 17 * k, -3 * k, 0, 9 * k); g.fillStyle = f; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); };
const gem = f => A.sprite(18, 20, g => { poly(g, [[0, -8], [6, -1], [0, 8], [-6, -1]], f, 2); poly(g, [[0, -6], [-3.5, -1], [0, 0]], 'rgba(255,255,255,.7)', 0); });
A.item = {
  gem1: gem('#37c8ff'), gem2: gem('#6fe06a'), gem3: gem('#ffcf33'), heart: A.sprite(34, 32, g => heart(g, '#ff4b6a')),
  magnet: A.sprite(34, 34, g => { g.beginPath(); g.arc(0, 0, 8, Math.PI, 0); g.lineTo(8, 10); g.moveTo(-8, 0); g.lineTo(-8, 10); g.lineCap = 'butt'; g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#e8452c'; g.stroke(); g.fillStyle = '#fff'; g.fillRect(-11.5, 5, 7, 4); g.fillRect(4.5, 5, 7, 4); }),
  nuke: A.sprite(36, 36, g => { dot(g, 0, 2, 11, '#3a3440'); box(g, -4, -13, 8, 6, 2, '#b9c4cd', 2); dot(g, 9, -13, 4, '#ff9a2e', 2); dot(g, -4, -2, 3, '#fff', 0); }),
  chest: A.sprite(56, 50, g => { box(g, -22, -4, 44, 23, 4, '#c9732e'); box(g, -24, -18, 48, 17, 8, '#e8452c'); box(g, -6, -8, 12, 14, 3, '#ffd02e'); }),
  gear: A.sprite(32, 32, g => { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); box(g, -3, -13, 6, 7, 1.5, '#ffb52e', 2); g.restore(); } dot(g, 0, 0, 9, '#ffb52e', 2.2); dot(g, 0, 0, 3.6, '#fff3d0', 2); }),
  steel: A.sprite(32, 32, g => { poly(g, [[-13, 3], [-5, -9], [13, -9], [6, 3]], '#c3ced8', 2.2); poly(g, [[-13, 3], [6, 3], [6, 9], [-13, 9]], '#7f8c99', 2.2); poly(g, [[6, 3], [13, -9], [13, -3], [6, 9]], '#5f6b78', 2.2); poly(g, [[-6, 0], [0, -7], [3, -7], [-3, 0]], '#fff', 0); }),
  spring: A.sprite(32, 32, g => { for (const [w, c] of [[6.5, INK], [3, '#7ee08a']]) { g.beginPath(); g.moveTo(-8, 11); for (let i = 0; i < 5; i++) g.lineTo(i % 2 ? -8 : 8, 7 - i * 4.5); g.lineTo(8, -12); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }),
  crystal: A.sprite(32, 34, g => { poly(g, [[0, -14], [9, -4], [6, 11], [-6, 11], [-9, -4]], '#a56be0', 2.4); poly(g, [[0, -12], [-7, -4], [-1, -4]], '#e3c8ff', 0); poly(g, [[3, -5], [-3, 3], [1, 3], [-1, 9], [5, 0], [1, 0]], '#ffe14d', 1.4); }),
  coin: A.sprite(28, 28, g => { dot(g, 0, 0, 11, '#ffd02e'); dot(g, 0, 0, 6.5, '#ffe98a', 1.8); }),
};

// ---- 카드 아이콘 ----
const ICON = {
  orbit(g) { dot(g, 0, 0, 19, null, 0); g.setLineDash([6, 6]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); for (let i = 0; i < 3; i++) put(g, A.bul.saw, Math.cos(i * 2.09 - 1.5) * 18, Math.sin(i * 2.09 - 1.5) * 18, .62); dot(g, 0, 0, 7, '#ffd9b0'); },
  drone(g) { g.scale(1.3, 1.3); ROBOT.drone(g); }, missile(g) { g.rotate(-.8); put(g, A.bul.rocket, 0, 0, 1.6); },
  bolt(g) { dot(g, -8, -10, 10, '#fff'); dot(g, 9, -10, 11, '#fff'); dot(g, 0, -13, 12, '#fff', 0); poly(g, [[4, -6], [-8, 9], [0, 9], [-5, 24], [11, 4], [3, 4], [9, -6]], '#ffe14d'); },
  fire(g) { g.beginPath(); g.moveTo(0, 21); g.bezierCurveTo(-25, 17, -14, -6, -6, -10); g.bezierCurveTo(-5, -2, 0, -3, 1, -22); g.bezierCurveTo(12, -12, 23, 14, 0, 21); g.fillStyle = '#ff7a2e'; g.fill(); g.lineWidth = 2.8; g.strokeStyle = INK; g.stroke(); dot(g, 0, 11, 6, '#ffe14d', 0, 8); },
  field(g) { dot(g, 0, 0, 21, 'rgba(255,255,255,.45)'); dot(g, 0, 0, 13, '#8df4ff'); poly(g, [[2, -10], [-6, 2], [0, 2], [-2, 10], [7, -2], [1, -2]], '#ffe14d', 2); }, boomerang(g) { put(g, A.bul.boom, 0, 0, 1.3); },
  power(g) { for (const x of [-11, 0, 11]) { box(g, x - 4.5, -6, 9, 22, 2, '#ffd02e'); g.beginPath(); g.moveTo(x - 4.5, -6); g.quadraticCurveTo(x, -24, x + 4.5, -6); g.fillStyle = '#e8452c'; g.fill(); g.stroke(); } },
  trigger(g) { g.translate(-9, 2); A.gun(g, 'pistol', ['#5d6675', '#2f3540', '#ffd02e']); for (const y of [-15, 12]) poly(g, [[14, y], [26, y]], null, 3, 1); }, mag(g) { poly(g, [[-9, -18], [9, -18], [13, 18], [-6, 19]], '#5d6675'); for (const y of [-11, -3, 5]) box(g, -4 + y * .1, y, 12, 5, 2, '#ffd02e', 2); },
  shoes(g) { poly(g, [[-16, -12], [-3, -12], [2, 0], [18, 4], [19, 13], [-17, 13]], '#e8452c'); box(g, -18, 11, 38, 6, 3, '#fff'); poly(g, [[-10, -4], [0, -1]], null, 2.5, 1); }, magnet(g) { put(g, A.item.magnet, 0, 0, 1.5); },
  vest(g) { poly(g, [[-15, -17], [-6, -17], [0, -8], [6, -17], [15, -17], [17, 17], [-17, 17]], '#2f9e8f'); poly(g, [[0, -8], [0, 17]], null, 2.5, 1); box(g, -13, 3, 9, 8, 2, '#1c5f5a', 2); box(g, 4, 3, 9, 8, 2, '#1c5f5a', 2); },
  heal(g) { box(g, -20, -12, 40, 27, 6, '#fff'); box(g, -8, -19, 16, 8, 4, null, 3); box(g, -4, -7, 8, 18, 1, '#e8452c', 0); box(g, -9, -2, 18, 8, 1, '#e8452c', 0); }, multi(g) { for (const a of [-.45, 0, .45]) { g.save(); g.rotate(a - 1.57); put(g, A.bul.ball, 9, 0, 1.1); g.restore(); } },
  pierce(g) { dot(g, 2, 0, 14, '#b9c4cd'); g.rotate(-.5); box(g, -22, -3.5, 34, 7, 2, '#ffd02e'); poly(g, [[12, -8], [25, 0], [12, 8]], '#e8452c'); }, snack(g) { heart(g, '#ff4b6a', 1.6); },
};
A.icon = id => (A._ic ||= {})[id] ||= A.sprite(60, 60, ICON[id]).toDataURL();
A.pic = (s, k = 1) => s.toDataURL();

// ---- 맵 ----
const C = G.CELL, N = G.N;
A.theme = def => {
  const w = (h, f) => A.sprite(C + 16, C + h + 16, g => { g.translate(-C / 2, -C / 2 - h / 2 + h); f(g, h); }), t = def.top, s = def.side;
  const block = (h, deco) => w(h, (g, h) => { box(g, 1, C - h, C - 2, h - 1, 5, s, 3); if (deco) deco(g, h, 1); box(g, 1, 1 - h, C - 2, C - 1, 7, t, 3); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(7, 6 - h, C - 14, 5); if (deco) deco(g, h, 0); });
  let v;
  switch (def.wall) {
    case 'tree': v = [0, 1].map(i => w(60, g => { dot(g, 32, 56, 24, 'rgba(20,40,20,.25)', 0, 10); box(g, 25, 22, 14, 34, 4, s); const c = i ? '#58ad4a' : t; dot(g, 16, 10, 19, c); dot(g, 48, 10, 19, c); dot(g, 32, -16, 25, c); dot(g, 32, 8, 20, c, 0); dot(g, 22, -22, 6, 'rgba(255,255,255,.25)', 0); if (i) for (const [x, y] of [[14, 8], [44, -10], [46, 15]]) dot(g, x, y, 4, '#e8452c', 2); })); break;
    case 'pine': v = [w(62, g => { dot(g, 32, 56, 22, 'rgba(40,60,90,.2)', 0, 9); box(g, 26, 36, 12, 20, 3, s); for (const [y, r] of [[40, 29], [18, 24], [-4, 18]]) { poly(g, [[32 - r, y], [32, y - 34], [32 + r, y]], t); poly(g, [[32 - r * .42, y - 20], [32, y - 34], [32 + r * .42, y - 20], [32, y - 14]], '#fff', 0); } })]; break;
    case 'cactus': v = [w(46, g => { dot(g, 32, 56, 20, 'rgba(90,50,10,.22)', 0, 8); box(g, 6, -2, 12, 26, 6, t); box(g, 10, 16, 20, 11, 5, t); box(g, 46, -12, 12, 30, 6, t); box(g, 36, 10, 18, 11, 5, t); box(g, 22, -34, 20, 90, 10, t); for (const y of [-18, 2, 24, 40]) poly(g, [[29, y], [29, y + 8]], null, 2, 1); dot(g, 32, -36, 6, '#ff6f91', 2.5); })]; break;
    case 'rock': v = [0, 1].map(i => w(34, g => { poly(g, [[3, 60], [1, 20], [16, -20 - i * 8], [38, -30 + i * 6], [60, -4], [63, 60]], s, 3); poly(g, [[1, 20], [16, -20 - i * 8], [38, -30 + i * 6], [60, -4], [40, 14], [20, 10]], t, 3); if (i) poly(g, [[20, 58], [28, 36], [24, 24]], null, 3, 1); })); break;
    case 'dome': v = [w(30, g => { box(g, 3, 20, 58, 40, 8, s, 3); g.beginPath(); g.arc(32, 22, 28, Math.PI, 0); g.closePath(); g.fillStyle = t; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); dot(g, 32, 6, 8, '#7ff0ff'); box(g, 22, 34, 20, 26, 5, '#ffd02e'); })]; break;
    case 'brick': v = [block(30, (g, h, side) => { if (!side) return; g.strokeStyle = 'rgba(60,15,10,.45)'; g.lineWidth = 2; for (let y = 0; y < 3; y++) { g.beginPath(); g.moveTo(3, C - h + y * 10 + 8); g.lineTo(C - 3, C - h + y * 10 + 8); g.stroke(); for (let x = y % 2 * 11; x < 60; x += 21) { g.beginPath(); g.moveTo(x + 6, C - h + y * 10); g.lineTo(x + 6, C - h + y * 10 + 8); g.stroke(); } } })]; break;
    case 'container': v = [t, '#3f8fa8', '#e2a53a'].map((c, i) => w(36, (g, h) => { box(g, 0, C - h, C, h - 1, 2, [s, '#25596b', '#96661a'][i], 3); for (let x = 9; x < C; x += 11) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, C - h + 4, 4, h - 8); } box(g, 0, -h, C, C, 2, c, 3); for (let x = 9; x < C; x += 11) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 5 - h, 4, C - 10); } })); break;
    case 'machine': v = [block(32, (g, h, side) => { if (side) { dot(g, 18, C - 16, 6, '#ffd02e', 2.5); box(g, 32, C - 23, 22, 13, 3, '#2b3140', 2); } else { dot(g, 32, 34 - h, 17, '#b9c4cd'); dot(g, 32, 34 - h, 7, '#5d6675'); } })]; break;
    case 'vent': v = [block(30, (g, h, side) => { if (side) for (let x = 12; x < 55; x += 10) { g.fillStyle = s === '#828d97' ? '#4d5760' : INK; g.fillRect(x, C - 23, 5, 15); } else { dot(g, 32, 33 - h, 20, '#5d6675'); for (let i = 0; i < 4; i++) { g.save(); g.translate(32, 33 - h); g.rotate(i * 1.57); poly(g, [[0, 0], [16, -5], [16, 5]], '#dfe6eb', 2); g.restore(); } } })]; break;
    default: v = [block(34, (g, h, side) => { if (side) return; poly(g, [[10, 10 - h], [54, 54 - h]], null, 4, 1); poly(g, [[54, 10 - h], [10, 54 - h]], null, 4, 1); })];
  }
  const low = w(14, (g, h) => { const c = def.wall === 'sandbag' ? ['#d9b98a', '#c4a06c'] : def.wall === 'brick' ? ['#f0b45e', '#b67a30'] : ['#c5bff0', '#8f86cc']; box(g, 2, 18, 60, 40, 9, c[1], 3); box(g, 2, 4, 60, 38, 9, c[0], 3); if (def.wall === 'sandbag') { poly(g, [[32, 5], [32, 40]], null, 2.5, 1); poly(g, [[6, 23], [58, 23]], null, 2.5, 1); } else box(g, 10, 11, 44, 7, 3, 'rgba(255,255,255,.35)', 0); });
  return { v, low };
};
A.ground = (def, m) => { // 바닥은 한 장으로 미리 그려 둔다
  const S = .75, c = cv(C * N * S, C * N * S), g = c.getContext('2d'), R = G.rng(def.id * 31); g.scale(S, S); g.lineJoin = g.lineCap = 'round';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { g.fillStyle = (x + y) % 2 ? def.a : def.b; g.fillRect(x * C, y * C, C + 1, C + 1); }
  for (let i = 0; i < 420; i++) { const x = R() * C * N, y = R() * C * N; if (m[(y / C | 0) * N + (x / C | 0)]) continue; const k = R();
    if (def.wall === 'tree') { if (k < .75) { g.strokeStyle = '#5aa548'; g.lineWidth = 3; for (const q of [-5, 0, 5]) { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + q * 1.7, y - 9); g.stroke(); } } else { dot(g, x, y, 4, k < .87 ? '#fff' : '#ffb3d0', 0); dot(g, x, y, 1.8, '#ffd02e', 0); } }
    else if (def.wall === 'cactus' || def.wall === 'sandbag') { g.strokeStyle = 'rgba(150,95,30,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y - 8, x + 14, y); g.stroke(); }
    else if (def.wall === 'pine') dot(g, x, y, 5 + k * 5, 'rgba(160,195,220,.3)', 0, 3); else if (def.wall === 'rock') { g.strokeStyle = 'rgba(30,10,10,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 8); g.lineTo(x + 8, y + 20); g.stroke(); }
    else if (k < .35) { g.fillStyle = 'rgba(40,25,40,.09)'; g.fillRect((x / C | 0) * C + 8, (y / C | 0) * C + 8, 48, 48); } }
  if (def.id === 2) { g.strokeStyle = 'rgba(160,100,50,.25)'; g.lineWidth = 2; for (let y = 0; y < N * 2; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(C * N, y * 32); g.stroke(); } }
  const area = (v, grow, f) => { g.fillStyle = f; for (let i = 0; i < N * N; i++) if (m[i] === v) { g.beginPath(); g.roundRect(i % N * C - grow, (i / N | 0) * C - grow, C + grow * 2, C + grow * 2, 16); g.fill(); } };
  for (const [v, l] of [[5, [[7, '#9fd0ea'], [0, '#c3e8f8']]], [4, [[9, '#33211f'], [2, '#d6302e'], [-7, '#ff7a2e'], [-18, '#ffc93d']]], [3, def.id === 9 || def.arena ? [[8, '#5d5694'], [0, '#26214a']] : [[8, '#fff3dc'], [2, '#e8452c'], [-3, '#4b6f94']]]]) for (const [q, f] of l) area(v, q, f);
  for (let i = 0; i < N * N; i++) { const x = i % N * C, y = (i / N | 0) * C; if (m[i] === 5) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 16, y + 40); g.lineTo(x + 34, y + 20); g.stroke(); } if (m[i] >= 6) { g.fillStyle = '#4a525e'; g.fillRect(x, y, C, C); } if (m[i] === 3) { g.fillStyle = 'rgba(255,255,255,.5)'; if (R() < .4) g.fillRect(x + R() * 50, y + R() * 50, def.id === 9 || def.arena ? 3 : 12, def.id === 9 || def.arena ? 3 : 9); } }
  c.k = S; return c;
};
A.mini = (id, px = 4) => { const d = G.MAPS[id - 1], m = G.buildMap(id), c = cv(N * px, N * px), g = c.getContext('2d'), col = { 0: d.a, 1: d.top, 2: '#fff0c9', 3: '#2f3a5c', 4: '#ff6a2a', 5: '#9fdcf5' }; for (let i = 0; i < N * N; i++) { g.fillStyle = col[m[i]] || '#4a525e'; g.fillRect(i % N * px, (i / N | 0) * px, px, px); } return c.toDataURL(); };
}
