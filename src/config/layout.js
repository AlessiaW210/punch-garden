// 位置表。造型文件里不写坐标。方向角的约定：方向 (sin a, 0, cos a)。
//
// 第四轮（2026-12-18 用户定）：俯瞰不要太有秩序。
//   - 各块地方不再等距排在一个圆上，按海拔错落：花果山（最高峰）→ 丘陵（雪坡、观星台）→ 平原（两个村、秋千、美食）→ 海岸（戏水乐园、码头）。
//   - 水系串起来：花果山水帘洞 → 北河 → 镜湖 → 中心秘境的睡莲池 → 南河 → 码头 → 海湾。
//   - 岛的外缘不再整圈闭合：朝镜头的一面（约 160°）是一片海湾，海水从岛边漫下去落进云里。
//   - 路是弯的，沿着地势走；过河的地方有桥。
// 这个文件是自己新写的。
import { smooth } from '../kit/tools.js'

const TAU = Math.PI * 2
export const SEA_TURN = 0.6                      // 海湾朝哪个方向（正对默认镜头）
/** 按「离海湾方向转了多少、离中心多远」给出坐标。da = π 是花果山那一边。 */
export const at = (da, r) => ({ x: Math.sin(SEA_TURN + da) * r, z: Math.cos(SEA_TURN + da) * r })

export const LAYOUT = {
  tree: { x: 0.4, z: -0.4, scale: 4.6 },      // 香蕉神树，在中心高台上（第四轮：再大，稳稳高出林冠）
  doorTurn: 0.7,                               // 树门朝哪个方向
  pups: [                                      // 围着神树的小香蕉
    { x: -2.9, z: 1.7, scale: 1.15, seed: 'pup-a' },
    { x: 3.1, z: 2.0, scale: 0.85, seed: 'pup-b', young: true },
    { x: -1.6, z: -3.3, scale: 0.7, seed: 'pup-c', young: true },
    { x: 3.5, z: -1.9, scale: 1.0, seed: 'pup-d' },
    { x: -3.8, z: -1.0, scale: 0.55, seed: 'pup-e', young: true },
    { x: 0.9, z: 3.6, scale: 0.6, seed: 'pup-f' },
  ],
  island: 120,         // 浮空岛半径（原来 24 的 5 倍，能住下 1000 只猴子）
  meadow: -1.15,       // 中心花园草地的高度；别处按海拔往上抬
  // 中心花园里的四条小路（从睡莲池外沿到花环路）；花园外面的路在 ROADS
  paths: [0.7, 0.7 + Math.PI / 2, 0.7 + Math.PI, 0.7 + 1.5 * Math.PI],
  pathFrom: 9.6,
  pathTo: 16.2,
  rings: [16],         // 花环路
  pathWidth: 0.6,
  // 层叠高台：神树在最高一层，下面两圈台地一层比一层宽
  terraces: [{ r: 4.6, top: 2.45 }, { r: 6.4, top: 1.05 }, { r: 8.2, top: -0.15 }],
  // 螺旋缓坡（第四轮）：一条缓坡贴着每层墙外绕半圈往下，一共三段，最后一段架在睡莲池上
  ramps: [
    { r0: 4.66, r1: 5.56, a0: 0.7, a1: 0.7 + Math.PI, y0: 2.45, y1: 1.05 },
    { r0: 6.46, r1: 7.36, a0: 0.7 + Math.PI, a1: 0.7 + TAU, y0: 1.05, y1: -0.15 },
    { r0: 8.36, r1: 9.26, a0: 0.7, a1: 0.7 + Math.PI, y0: -0.15, y1: -0.9 },
  ],
  moat: [8.35, 9.95],  // 最下一层的墙脚一圈睡莲池
  garden: 15.2,        // 中心花园的外沿
  water: -1.35,        // 睡莲池、河到中心时的水面
  sea: -1.75,          // 海面
}

// 八块地方：位置、海拔（比中心草地高多少）、场地多大
export const PLACES = [
  { id: 'village-east', name: '猴子村·朝阳', ...at(1.55, 44), lift: 2.6, size: 9 },
  { id: 'food', name: '美食天地', ...at(-0.78, 33), lift: 0.9, size: 10 },
  { id: 'swing', name: '秋千乐园', ...at(2.38, 35), lift: 3.4, size: 8 },
  { id: 'water', name: '戏水乐园', ...at(0.62, 60), lift: 0.45, size: 11 },
  { id: 'village-west', name: '猴子村·晚霞', ...at(-1.5, 45), lift: 1.8, size: 9 },
  { id: 'stars', name: '观星台', ...at(2.56, 57), lift: 7.5, size: 8 },
  { id: 'orchard', name: '野果园', ...at(-2.05, 54), lift: 4.2, size: 9 },
  { id: 'snow', name: '抱抱雪坡', ...at(-2.55, 70), lift: 9.5, size: 8 },
].map(p => ({ ...p, turn: Math.atan2(p.x, p.z) }))

// 花果山：全岛最高峰，在海湾正对面。水帘洞的崖面朝着中心；Punch 腾云驾雾来这里和猴子们玩。
export const HUAGUO = { ...at(Math.PI, 86), h: 44, r: 17 }
{
  const toC = Math.hypot(HUAGUO.x, HUAGUO.z)
  HUAGUO.dir = { x: -HUAGUO.x / toC, z: -HUAGUO.z / toC }               // 崖面朝哪
  const d = HUAGUO.r * 1.0
  HUAGUO.cliff = { x: HUAGUO.x + HUAGUO.dir.x * d, z: HUAGUO.z + HUAGUO.dir.z * d }   // 水帘洞崖面的中点
  const p = d + 8
  HUAGUO.play = { x: HUAGUO.x + HUAGUO.dir.x * p + HUAGUO.dir.z * 9, z: HUAGUO.z + HUAGUO.dir.z * p - HUAGUO.dir.x * 9 }   // 群猴玩耍的草坪
}

// 河：一串控制点，从上游到下游。width 是每个点的河宽（随地势收放：陡处窄、平处宽）。
const A_ = (da, r) => { const p = at(da, r); return [p.x, p.z] }
export const RIVERS = [
  { id: 'north', name: '北河', pts: [
    [HUAGUO.cliff.x + HUAGUO.dir.x * 4, HUAGUO.cliff.z + HUAGUO.dir.z * 4], A_(Math.PI - 0.1, 62),
    A_(2.92, 52), A_(2.76, 44), A_(2.98, 34), A_(2.7, 25), A_(2.84, 17), A_(2.79, 9.2)],
    width: [1.4, 1.2, 2.6, 1.6, 1.9, 1.4, 1.2, 1.1] },
  { id: 'south', name: '南河', pts: [
    A_(0.5, 9.2), A_(0.45, 17), A_(0.12, 26), A_(0.3, 36), A_(-0.08, 46), A_(0.06, 56), A_(-0.14, 66), A_(-0.1, 82)],
    width: [1.1, 1.3, 1.8, 2.2, 1.7, 2.3, 2.8, 3.6] },
]
// 镜湖：花果山脚和观星台之间，两个浅浅的湖，倒映天光
export const LAKES = [
  { ...at(2.92, 52), rx: 8.5, rz: 5.5, turn: 0.4 },
  { ...at(2.7, 66), rx: 4.5, rz: 3.2, turn: 1.2 },
]
// 水帘洞前的深潭：北河从这里流出去
LAKES.push({ x: HUAGUO.cliff.x + HUAGUO.dir.x * 3.6, z: HUAGUO.cliff.z + HUAGUO.dir.z * 3.6, rx: 7.5, rz: 3.6, turn: Math.atan2(HUAGUO.dir.x, HUAGUO.dir.z), pool: true })
// 码头：南河入海的地方
export const DOCK = { ...at(-0.22, 71), turn: SEA_TURN - 0.22 }

// 第十轮：沙滩乐园（河口和大风车中间的沙地）和候鸟湿地（海湾另一头空着的一大片岸）。别的花草石头会让开它们
export const BEACH = { id: 'beach', name: '沙滩乐园', ...at(0.13, 72), turn: SEA_TURN + 0.13, size: 9.5 }
export const WETLAND = { id: 'wetland', name: '候鸟湿地', ...at(-1.0, 84), turn: SEA_TURN - 1.0, size: 16 }
const SITES = [...PLACES, BEACH, WETLAND]
/** 在湿地里有多深：外面是 0，里面是 1。 */
export const wetlandK = (x, z) => smooth(WETLAND.size, WETLAND.size - 4.5, Math.hypot(x - WETLAND.x, z - WETLAND.z) + 1.4 * Math.sin(Math.atan2(x - WETLAND.x, z - WETLAND.z) * 3 + 1))

/** 海岸线离中心多远（只在海湾那一边，别处返回大于岛的数）。 */
export function coastR(x, z) {
  let da = Math.atan2(x, z) - SEA_TURN
  da = ((da % TAU) + TAU + Math.PI) % TAU - Math.PI
  const open = Math.abs(da)
  return 74 + 60 * smooth(0.7, 1.45, open) + 4 * Math.sin(da * 7 + 1) + 2.5 * Math.sin(da * 13)
}

// 路：每条路是几个控制点，画的时候用平滑曲线连起来。from/to 是路两头连着谁（给 Punch 找路用）。
const hub = k => { const a = LAYOUT.paths[k]; return [Math.sin(a) * 16, Math.cos(a) * 16] }
const P_ = id => { const p = PLACES.find(q => q.id === id); return [p.x, p.z] }
export const ROADS = [
  { from: 'hub0', to: 'water', pts: [hub(0), A_(0.2, 26), A_(0.5, 38), A_(0.42, 49), P_('water')] },
  { from: 'hub0', to: 'food', pts: [hub(0), A_(-0.25, 22), A_(-0.55, 27), P_('food')] },
  { from: 'hub1', to: 'village-east', pts: [hub(1), A_(1.78, 26), A_(1.5, 34), P_('village-east')] },
  { from: 'village-east', to: 'swing', pts: [P_('village-east'), A_(2.0, 43), A_(2.25, 37), P_('swing')] },
  { from: 'hub2', to: 'swing', pts: [hub(2), A_(2.9, 22), A_(2.55, 27), P_('swing')] },
  { from: 'swing', to: 'stars', pts: [P_('swing'), A_(2.42, 44), A_(2.6, 50), P_('stars')] },
  { from: 'hub2', to: 'snow', pts: [hub(2), A_(3.5, 26), A_(3.45, 40), A_(3.62, 55), P_('snow')] },
  { from: 'hub3', to: 'village-west', pts: [hub(3), A_(-1.3, 24), A_(-1.6, 34), P_('village-west')] },
  { from: 'village-west', to: 'orchard', pts: [P_('village-west'), A_(-1.72, 51), P_('orchard')] },
  { from: 'village-west', to: 'food', pts: [P_('village-west'), A_(-1.15, 40), A_(-0.95, 34), P_('food')] },
  { from: 'orchard', to: 'snow', pts: [P_('orchard'), A_(-2.25, 61), P_('snow')] },
  { from: 'water', to: 'village-east', pts: [P_('water'), A_(0.95, 58), A_(1.25, 50), P_('village-east')] },
  { from: 'food', to: 'dock', pts: [P_('food'), A_(-0.5, 46), A_(-0.3, 60), [DOCK.x, DOCK.z]] },
  { from: 'dock', to: 'water', pts: [[DOCK.x, DOCK.z], A_(0.2, 68), P_('water')] },
]
// 田：几片方田，长在平原上
export const FIELDS = [
  { ...at(1.0, 30), turn: SEA_TURN + 1.0 }, { ...at(-0.45, 52), turn: SEA_TURN - 0.45 },
  { ...at(-1.05, 26), turn: SEA_TURN - 1.05 }, { ...at(2.0, 24), turn: SEA_TURN + 2.0 },
]

// ---------------------------------------------------------------------------
// 曲线采样：控制点用 Catmull-Rom 连起来，每隔 step 取一个点
function sampleCurve(pts, step = 0.4, widths) {
  const out = []
  const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))]
  const W = i => widths ? widths[Math.max(0, Math.min(widths.length - 1, i))] : 0
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2)
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const n = Math.max(2, Math.ceil(len / step))
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), z: f(p0[1], p1[1], p2[1], p3[1]), w: W(i) + (W(i + 1) - W(i)) * t })
    }
  }
  const e = pts[pts.length - 1]
  out.push({ x: e[0], z: e[1], w: W(pts.length - 1) })
  let s = 0
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1
    out[i].dx = (b.x - a.x) / d; out[i].dz = (b.z - a.z) / d
    if (i) s += Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z)
    out[i].s = s
  }
  return out
}

export const ROAD_LINES = ROADS.map(r => ({ ...r, line: sampleCurve(r.pts, 0.4) }))
export const RIVER_LINES = RIVERS.map(r => ({ ...r, line: sampleCurve(r.pts, 0.5, r.width) }))

// 距离场：把路和河「印」进一张格子，问距离时查格子，比挨个比快得多
const CELL = 0.5, HALF = 124, N = Math.ceil(2 * HALF / CELL) + 1
function field(lines, reach) {
  const dist = new Float32Array(N * N).fill(99)
  const near = new Int32Array(N * N).fill(-1)
  const all = []
  for (const l of lines) for (const p of l) all.push(p)
  const k = Math.ceil(reach / CELL)
  all.forEach((p, idx) => {
    const ci = Math.round((p.x + HALF) / CELL), cj = Math.round((p.z + HALF) / CELL)
    for (let i = ci - k; i <= ci + k; i++) for (let j = cj - k; j <= cj + k; j++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue
      const d = Math.hypot(i * CELL - HALF - p.x, j * CELL - HALF - p.z)
      const c = j * N + i
      if (d < dist[c]) { dist[c] = d; near[c] = idx }
    }
  })
  function d(x, z) {
    const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL
    const i = Math.floor(fx), j = Math.floor(fz)
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 99
    const tx = fx - i, tz = fz - j, c = j * N + i
    return (dist[c] * (1 - tx) + dist[c + 1] * tx) * (1 - tz) + (dist[c + N] * (1 - tx) + dist[c + N + 1] * tx) * tz
  }
  function nearest(x, z) {
    const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL)
    if (i < 0 || j < 0 || i >= N || j >= N) return null
    const n = near[j * N + i]
    return n < 0 ? null : all[n]
  }
  return { d, nearest, all }
}

const roadField = field(ROAD_LINES.map(r => r.line), 5)
const riverField = field(RIVER_LINES.map(r => r.line), 9)
export const riverDist = riverField.d
export const riverNearest = riverField.nearest
export const roadDist = roadField.d

/** 离湖边有多远（在湖里是负数），和是哪个湖。 */
export function lakeDist(x, z) {
  let best = 99, which = null
  for (const L of LAKES) {
    const dx = x - L.x, dz = z - L.z, c = Math.cos(L.turn), s = Math.sin(L.turn)
    const u = (dx * c - dz * s) / L.rx, v = (dx * s + dz * c) / L.rz
    const d = (Math.hypot(u, v) - 1) * Math.min(L.rx, L.rz)
    if (d < best) { best = d; which = L }
  }
  return { d: best, lake: which }
}

/** 到最近一条路的中线有多远（八块地方的场地另算，用 placeDist）。 */
export function pathDist(x, z) {
  const r = Math.hypot(x, z)
  let best = roadField.d(x, z)
  for (const ring of LAYOUT.rings) best = Math.min(best, Math.abs(r - ring))
  for (const a of LAYOUT.paths) {
    const ax = Math.sin(a), az = Math.cos(a)
    const along = x * ax + z * az
    if (along < LAYOUT.pathFrom || along > LAYOUT.pathTo) continue
    best = Math.min(best, Math.abs(x * az - z * ax))
  }
  return best
}

/** 离最近的一块地方的边有多远（在场地里是负数），和是哪一块。 */
export function placeDist(x, z) { return spotDist(x, z, SITES) }
/** 只算八块铺了地面的地方。 */
export const pavedDist = (x, z) => spotDist(x, z, PLACES)
function spotDist(x, z, list) {
  let best = 99, which = null
  for (const p of list) {
    const d = Math.hypot(x - p.x, z - p.z) - p.size
    if (d < best) { best = d; which = p }
  }
  return { d: best, place: which }
}

/** 地势的底子（不算山、河、海）：中心花园平，往花果山那边慢慢抬高，每块地方是一块平台。 */
export function baseLift(x, z) {
  const back = -(x * Math.sin(SEA_TURN) + z * Math.cos(SEA_TURN)) / LAYOUT.island   // 往花果山那边是正
  let h = 2.4 * smooth(-0.2, 0.8, back) + 0.7 * smooth(-0.8, 0.0, back)
  for (const p of PLACES) {
    const d = Math.hypot(x - p.x, z - p.z)
    // 抱抱雪坡（第五轮）：上坡放缓，坡从更远的地方开始抬，走上去不累
    const reach = p.id === 'snow' ? 32 : 15
    h = Math.max(h, p.lift * smooth(p.size + reach, p.size + 1.5, d))
  }
  return h
}

// 山：外圈的石峰，躲开海湾、各块地方、河和路。花果山另算（最高）。
/**
 * 外圈十四座山（第五轮）：shape 是山的形状，h 是高度。
 *   dome 圆圆的馒头山；cone 尖一点的高山；mesa 平顶的台地，四面是陡崖；twin 两个山头中间一道鞍；
 *   terrace 一层层的梯田；ridge 长长的山脊；meadow 矮矮的大草坡。
 */
export const MOUNTAIN_THEMES = [
  { id: 'ginkgo', name: '金丝岭', shape: 'dome', h: 7.5, species: 'golden', sub: '银杏金黄 · 金丝猴住在这里' },
  { id: 'mesa', name: '卷尾崖', shape: 'mesa', h: 8.5, species: 'capuchin', sub: '平顶崖 · 一道瀑布 · 卷尾猴住在这里' },
  { id: 'meadow', name: '松鼠坡', shape: 'meadow', h: 4.5, wide: 1.25, species: 'squirrel', sub: '满坡野花 · 松鼠猴住在这里' },
  { id: 'pines', name: '长啸峰', shape: 'cone', h: 13, species: 'gibbon', sub: '松涛 · 长臂猿住在这里' },
  { id: 'danxia', name: '彩面岩', shape: 'mesa', h: 10, species: 'mandrill', sub: '一层层红岩 · 山魈住在这里' },
  { id: 'tea', name: '大鼻湾', shape: 'terrace', h: 7, species: 'proboscis', sub: '茶园梯田 · 长鼻猴住在这里' },
  { id: 'snow', name: '白头山', shape: 'cone', h: 15, species: 'langur', sub: '终年雪顶 · 叶猴住在这里' },
  { id: 'twin', name: '长尾峰', shape: 'twin', h: 10.5, species: 'spider', sub: '双峰 · 吊桥 · 蛛猴住在这里' },
  { id: 'sakura', name: '桃花峰', shape: 'dome', h: 8, species: 'macaque', sub: '樱花和桃花 · 猕猴住在这里' },
  { id: 'magnolia', name: '紫霞岭', shape: 'ridge', h: 7.5, species: 'golden', sub: '玉兰和紫花 · 金丝猴住在这里' },
  { id: 'rice', name: '云梯岭', shape: 'terrace', h: 9.5, species: 'gibbon', sub: '稻田梯田 · 长滑梯 · 长臂猿住在这里' },
  { id: 'orchard', name: '果香坡', shape: 'dome', h: 6, wide: 1.15, species: 'capuchin', sub: '果园和丹桂 · 卷尾猴住在这里' },
  { id: 'maple', name: '望霞峰', shape: 'cone', h: 11.5, species: 'squirrel', sub: '枫林 · 山顶亭子 · 松鼠猴住在这里' },
  { id: 'bamboo', name: '栖云岩', shape: 'ridge', h: 9, species: 'langur', sub: '竹海 · 云绕山腰 · 叶猴住在这里' },
]
export const MOUNTAINS = []
{
  let seed = 7
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const freeOf = (x, z, r) => placeDist(x, z).d > r + 3 && riverDist(x, z) > r + 2 && lakeDist(x, z).d > r + 2 &&
    roadField.d(x, z) > r + 1 && Math.hypot(x - HUAGUO.x, z - HUAGUO.z) > HUAGUO.r * 1.9 + r && Math.hypot(x, z) < Math.min(LAYOUT.island - 8, coastR(x, z) - r - 6)
  for (let tries = 0; MOUNTAINS.length < 14 && tries < 600; tries++) {
    const da = (rand() < 0.5 ? 1 : -1) * (1.2 + rand() * (Math.PI - 1.2))
    const r = 78 + rand() * 30
    const p = at(da, r), mr = 5 + rand() * 4
    if (!freeOf(p.x, p.z, mr) || MOUNTAINS.some(m => Math.hypot(m.x - p.x, m.z - p.z) < m.r + mr + 5)) continue
    MOUNTAINS.push({ ...p, h: 5 + rand() * 8, r: mr, twist: rand() * 6, outer: true })
  }
  // 第五轮：外圈每座山一个样子（不再长石峰），高矮胖瘦和山上的东西都不一样
  MOUNTAINS.forEach((m, i) => { const t = MOUNTAIN_THEMES[i % MOUNTAIN_THEMES.length]; Object.assign(m, { theme: t.id, name: t.name, shape: t.shape, h: t.h, r: m.r * (t.wide || 1) }) })
  // 平原上几座小山包
  for (let tries = 0; MOUNTAINS.filter(m => !m.outer).length < 8 && tries < 600; tries++) {
    const da = (rand() - 0.5) * TAU, r = 22 + rand() * 46
    const p = at(da, r), mr = 3.5 + rand() * 2.5
    if (!freeOf(p.x, p.z, mr) || MOUNTAINS.some(m => Math.hypot(m.x - p.x, m.z - p.z) < m.r + mr + 4)) continue
    MOUNTAINS.push({ ...p, h: 1.2 + rand() * 1.6, r: mr, twist: rand() * 6, outer: false })
  }
}
