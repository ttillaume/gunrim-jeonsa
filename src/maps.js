// 맵 10개. 크기, 시작 위치(가운데), 로봇 등장 규칙은 같고 지형만 다릅니다.
// 칸 종류: 0 바닥 1 벽(총알 막음) 2 낮은 벽(총알 통과) 3 구멍 4 용암 5 얼음 6~9 컨베이어(→←↓↑)
{
const N = G.N, C = N / 2;
G.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const rect = (m, x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) m[j * N + i] = v; };
const blob = (m, x, y, r, v, R) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r - R() * r) rect(m, x + i, y + j, 1, 1, v); };
const spread = (R, n, f) => { for (let i = 0; i < n; i++) f(2 + (R() * (N - 5) | 0), 2 + (R() * (N - 5) | 0), R); };

G.MAPS = [
  { id: 1, name: '훈련장', rule: '낮은 벽 너머로 총을 쏠 수 있어요', a: '#e9c987', b: '#e2bf79', wall: 'sandbag', top: '#c79a54', side: '#94692f', ui: '#e2b765',
    make(m, R) { for (const [x, y] of [[9, 9], [27, 9], [9, 28], [27, 28]]) { rect(m, x, y, 5, 1, 2); rect(m, x, y, 1, 3, 2); } rect(m, 18, 6, 5, 1, 2); rect(m, 18, 33, 5, 1, 2); rect(m, 5, 18, 1, 5, 2); rect(m, 34, 18, 1, 5, 2); spread(R, 10, (x, y) => rect(m, x, y, 1, 1, 1)); } },
  { id: 2, name: '학교', rule: '복도와 교실, 길이 좁아요', a: '#f3dcc0', b: '#ecd1b0', wall: 'brick', top: '#d8705c', side: '#a04536', ui: '#ea8f78',
    make(m) { for (const gx of [3, 14, 26]) for (const gy of [3, 14, 26]) { if (gx === 14 && gy === 14) continue; const w = gx === 14 ? 12 : 11, h = gy === 14 ? 12 : 11; rect(m, gx, gy, w, 1, 1); rect(m, gx, gy + h - 1, w, 1, 1); rect(m, gx, gy, 1, h, 1); rect(m, gx + w - 1, gy, 1, h, 1); const d = 3; rect(m, gx + (w >> 1) - 1, gy, d, 1, 0); rect(m, gx + (w >> 1) - 1, gy + h - 1, d, 1, 0); rect(m, gx, gy + (h >> 1) - 1, 1, d, 0); rect(m, gx + w - 1, gy + (h >> 1) - 1, 1, d, 0); for (const dx of [3, w - 4]) for (const dy of [3, h - 4]) rect(m, gx + dx, gy + dy, 1, 1, 2); } } },
  { id: 3, name: '숲', rule: '나무 뒤에 숨어요', a: '#8ccf6b', b: '#80c35f', wall: 'tree', top: '#3d9247', side: '#7a4f2c', ui: '#6fbf57',
    make(m, R) { spread(R, 105, (x, y) => rect(m, x, y, 1, 1, 1)); } },
  { id: 4, name: '사막', rule: '숨을 곳이 적고 멀리 보여요', a: '#f5d58a', b: '#efcb7a', wall: 'cactus', top: '#5aa35a', side: '#3d7a45', ui: '#f2b64e', view: .85,
    make(m, R) { spread(R, 24, (x, y) => rect(m, x, y, 1, 1, 1)); } },
  { id: 5, name: '눈밭', rule: '얼음 위에서 쭉 미끄러져요', a: '#f2f8fc', b: '#e6f0f7', wall: 'pine', top: '#4f9a86', side: '#6d4a35', ui: '#a9d8ee',
    make(m, R) { spread(R, 15, (x, y) => blob(m, x, y, 3, 5, R)); spread(R, 42, (x, y) => rect(m, x, y, 1, 1, 1)); } },
  { id: 6, name: '공장', rule: '컨베이어가 나를 옮겨요', a: '#b9c0c6', b: '#aeb6bd', wall: 'machine', top: '#e98a35', side: '#8d4a1c', ui: '#e98a35',
    make(m, R) { rect(m, 4, 8, 32, 2, 6); rect(m, 4, 30, 32, 2, 7); rect(m, 8, 12, 2, 16, 9); rect(m, 30, 12, 2, 16, 8); rect(m, 15, 14, 10, 1, 7); rect(m, 15, 25, 10, 1, 6); spread(R, 34, (x, y) => { if (!m[y * N + x]) rect(m, x, y, 1, 1, 1); }); } },
  { id: 7, name: '항구', rule: '컨테이너 미로예요', a: '#9fb4b8', b: '#94aaae', wall: 'container', top: '#d9543f', side: '#8f2f22', ui: '#3f8fa8',
    make(m, R) { for (let y = 3; y < N - 3; y += 4) for (let x = 2 + (y >> 2) % 2 * 3; x < N - 5; x += 7) if (R() < .86) R() < .72 ? rect(m, x, y, 4, 2, 1) : rect(m, x, y, 2, 2, 1); } },
  { id: 8, name: '옥상', rule: '떨어지면 시작 위치로 돌아가요', a: '#c98f7a', b: '#c0856f', wall: 'vent', top: '#d5dbe0', side: '#828d97', ui: '#c77c64',
    make(m, R) { for (const [x, y, w, h] of [[5, 5, 9, 4], [26, 5, 9, 4], [5, 31, 9, 4], [26, 31, 9, 4], [4, 14, 4, 12], [32, 14, 4, 12], [17, 9, 6, 3], [17, 28, 6, 3]]) rect(m, x, y, w, h, 3); spread(R, 24, (x, y) => { if (!m[y * N + x]) rect(m, x, y, 1, 1, 1); }); } },
  { id: 9, name: '우주 기지', rule: '구덩이를 높이 뛰어넘어요', a: '#8d86b8', b: '#847dae', wall: 'dome', top: '#d8d4f2', side: '#5d5694', ui: '#8478cf', jump: true,
    make(m, R) { spread(R, 13, (x, y) => blob(m, x, y, 2, 3, R)); spread(R, 22, (x, y) => rect(m, x, y, 1 + (R() * 3 | 0), 1, 2)); spread(R, 14, (x, y) => rect(m, x, y, 1, 1, 1)); } },
  { id: 10, name: '화산', rule: '용암에 닿으면 체력이 줄어요', a: '#7d5650', b: '#734d48', wall: 'rock', top: '#5a3d3d', side: '#33211f', ui: '#d8492b',
    make(m, R) { spread(R, 16, (x, y) => blob(m, x, y, 2 + (R() * 2 | 0), 4, R)); spread(R, 36, (x, y) => rect(m, x, y, 1, 1, 1)); } },
];

// 보스전 전용 공간. 보스마다 다르고, 보스가 나올 때 모두 이곳으로 옮겨 간다
G.ARENAS = [
  { id: 101, arena: true, name: '쾅쾅 경기장', a: '#e8b08a', b: '#dfa17a', wall: 'rock', top: '#b5483a', side: '#5e211d', pillars: [[-5, -5], [4, -5], [-5, 4], [4, 4]] },
  { id: 102, arena: true, name: '거미 연구소', a: '#a9c7b4', b: '#9dbca8', wall: 'machine', top: '#6a4a9a', side: '#38255a', pillars: [[-6, -1], [5, -1], [-1, -6], [-1, 5]] },
  { id: 103, arena: true, name: '레이저 발전소', a: '#8f9ed0', b: '#8493c6', wall: 'dome', top: '#ff9a8a', side: '#4a3f7a', pillars: [] },
];
G.ARENA_R = 10; // 가운데에서 벽까지 10칸
G.buildArena = kind => { // 둥근 바닥 + 두꺼운 벽, 그 바깥은 허공
  const m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x + .5 - C, y + .5 - C); m[y * N + x] = d <= G.ARENA_R ? 0 : d <= G.ARENA_R + 1.6 ? 1 : 3; }
  for (const [x, y] of G.ARENAS[kind].pillars) rect(m, C + x, C + y, 1, 1, 1);
  return m;
};

G.buildDuel = kind => { // 대결장: 보스전 공간에 숨을 곳을 더 놓는다. 양쪽이 똑같게 좌우 대칭
  const m = G.buildArena(kind), P = [[[2, 2, 2], [5, 0, 1]], [[3, 3, 1], [3, 0, 2]], [[2, 4, 1], [4, 1, 2], [0, 1, 1]]][kind];
  for (const [x, y, v] of P) for (const X of [C + x, C - 1 - x]) for (const Y of [C + y, C - 1 - y]) m[Y * N + X] = v;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y * N + x] === 1 && !m[y * N + N - 1 - x]) m[y * N + N - 1 - x] = 1;
  return m;
};

G.solid = v => v === 1 || v === 2;
G.buildMap = id => {
  const def = G.MAPS[id - 1], m = new Uint8Array(N * N);
  def.make(m, G.rng(id * 7919));
  rect(m, C - 3, C - 3, 6, 6, 0);
  rect(m, 0, 0, N, 1, 1); rect(m, 0, N - 1, N, 1, 1); rect(m, 0, 0, 1, N, 1); rect(m, N - 1, 0, 1, N, 1);
  // 대각선으로만 이어진 틈을 막아 끼이는 곳을 없앤다
  for (let y = 1; y < N - 2; y++) for (let x = 1; x < N - 2; x++) {
    const a = y * N + x, s = i => G.solid(m[i]);
    if (s(a) && s(a + N + 1) && !s(a + 1) && !s(a + N)) m[a + N + 1] = (x + 1 === N - 1 || y + 1 === N - 1) ? 1 : 0;
    if (s(a + 1) && s(a + N) && !s(a) && !s(a + N + 1)) m[a + N] = x === 0 ? 1 : 0;
  }
  // 시작 위치에서 걸어갈 수 없는 곳은 벽으로 채운다
  const seen = new Uint8Array(N * N), q = [C * N + C]; seen[q[0]] = 1;
  while (q.length) { const c = q.pop(); for (const d of [1, -1, N, -N]) { const k = c + d; if (!seen[k] && !G.solid(m[k]) && m[k] !== 3) { seen[k] = 1; q.push(k); } } }
  for (let i = 0; i < N * N; i++) if (!seen[i] && !G.solid(m[i]) && m[i] !== 3) m[i] = 1;
  return m;
};
}
