// Punch 和奥兰走的路线（第四轮：路是弯的，地方高低错落）。
//   神树门口 → 沿螺旋缓坡绕着高台一层层走下来 → 过睡莲池上的栈道 → 花园小路 → 花环路 → 弯弯的路（过河走桥）→ 某一块地方。
//   从一块地方去另一块：在路网上找最近的走法。
// 每条路线是一串点，点和点之间不超过 0.4。高度另算（walkY）：缓坡、台地、桥、草地。
// 这个文件是自己新写的。
import { LAYOUT, PLACES, ROAD_LINES, HUAGUO } from '../config/layout.js'
import { groundY } from '../world/regions/stage.js'
import { islandY } from '../world/terrain/island.js'
import { bridgeY } from '../world/terrain/waters.js'

const TIERS = LAYOUT.terraces, RAMPS = LAYOUT.ramps
const RING = LAYOUT.rings[0]
const EXIT = RAMPS[2].a1                     // 最后一段缓坡在哪个方向走下来
const TAU = Math.PI * 2
const wrap = a => ((a % TAU) + TAU) % TAU

/** 在缓坡上的话，脚下多高；不在返回 null。 */
export function rampY(x, z) {
  const r = Math.hypot(x, z), a = wrap(Math.atan2(x, z))
  for (const p of RAMPS) {
    if (r < p.r0 - 0.05 || r > p.r1 + 0.05) continue
    const t = wrap(a - p.a0) / (p.a1 - p.a0)
    if (t > 1) continue
    return p.y0 + (p.y1 - p.y0) * t
  }
  return null
}

const LANDING = LAYOUT.moat[1] + 0.6
/** 走在 (x, z) 时脚底的高度。 */
export function walkY(x, z) {
  const r = Math.hypot(x, z)
  const ry = rampY(x, z)
  if (ry !== null) return ry
  // 最后一段缓坡走下来以后，一小段栈道跨过睡莲池
  const off = Math.abs(((Math.atan2(x, z) - EXIT) % TAU + TAU + Math.PI) % TAU - Math.PI)
  if (off * r < 0.8 && r > RAMPS[2].r0 - 0.1 && r < LANDING) {
    const t = Math.max(0, (r - RAMPS[2].r1) / (LANDING - RAMPS[2].r1))
    return RAMPS[2].y1 + (islandY(Math.sin(EXIT) * LANDING, Math.cos(EXIT) * LANDING) - RAMPS[2].y1) * t
  }
  if (r < TIERS[0].r) return groundY(x, z)
  if (r < TIERS[1].r) return TIERS[1].top
  if (r < TIERS[2].r) return TIERS[2].top
  const b = bridgeY(x, z)
  if (b !== null) return b
  return islandY(x, z)
}

/** 每块地方歇脚的位置：场地里靠中心那一侧，离中间的石柱远一点。花果山是群猴玩耍的草坪。 */
export function restSpot(id) {
  if (id === 'huaguo') return { x: HUAGUO.play.x, z: HUAGUO.play.z, turn: Math.atan2(HUAGUO.x - HUAGUO.play.x, HUAGUO.z - HUAGUO.play.z) }
  const p = PLACES.find(q => q.id === id)
  const d = Math.hypot(p.x, p.z), k = (d - p.size + 1) / d
  return { x: p.x * k, z: p.z * k, turn: p.turn + Math.PI }
}

function line(out, ax, az, bx, bz) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4))
  for (let i = 1; i <= n; i++) out.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n])
}
function arc(out, a0, a1, r) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r / 0.4))
  for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([Math.sin(a) * r, Math.cos(a) * r]) }
}

// 路网：每条边是一串点。花环路上相邻两个路口之间也是边。
const EDGES = ROAD_LINES.map(r => ({ from: r.from, to: r.to, pts: r.line.map(p => [p.x, p.z]) }))
for (let k = 0; k < 4; k++) {
  const a0 = LAYOUT.paths[k], a1 = a0 + Math.PI / 2, pts = [[Math.sin(a0) * RING, Math.cos(a0) * RING]]
  arc(pts, a0, a1, RING)
  EDGES.push({ from: 'hub' + k, to: 'hub' + ((k + 1) % 4), pts })
}
const lenOf = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0)
EDGES.forEach(e => { e.len = lenOf(e.pts) })

/** 在路网上从 a 走到 b：返回一串点和路程。 */
function network(a, b) {
  const dist = { [a]: 0 }, prev = {}, done = new Set()
  while (true) {
    let u = null
    for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k
    if (u === null || u === b) break
    done.add(u)
    for (const e of EDGES) {
      const v = e.from === u ? e.to : e.to === u ? e.from : null
      if (v === null) continue
      const nd = dist[u] + e.len
      if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = { u, e } }
    }
  }
  if (dist[b] === undefined) return { pts: [], len: 1e9 }
  const chain = []
  for (let v = b; v !== a; v = prev[v].u) chain.unshift(prev[v])
  const out = []
  for (const { u, e } of chain) {
    const pts = e.from === u ? e.pts : [...e.pts].reverse()
    for (const p of pts) out.push([p[0], p[1]])
  }
  return { pts: out, len: dist[b] }
}

/** 路线经过别的场地时不从中间穿过（那里有房子和摊子），沿场地外沿绕过去。 */
function aroundPlazas(pts) {
  const out = []
  let i = 0
  while (i < pts.length) {
    const hit = PLACES.find(p => Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z) < p.size + 1.0)
    if (!hit || i === 0) { out.push(pts[i]); i++; continue }
    let j = i
    while (j < pts.length && Math.hypot(pts[j][0] - hit.x, pts[j][1] - hit.z) < hit.size + 1.0) j++
    if (j >= pts.length) { for (; i < j; i++) out.push(pts[i]); break }
    const a0 = Math.atan2(pts[i - 1][0] - hit.x, pts[i - 1][1] - hit.z), a1 = Math.atan2(pts[j][0] - hit.x, pts[j][1] - hit.z)
    let d = ((a1 - a0) % TAU + TAU + Math.PI) % TAU - Math.PI
    const R = hit.size + 1.3, n = Math.max(1, Math.ceil(Math.abs(d) * R / 0.4))
    for (let k = 0; k <= n; k++) { const a = a0 + d * k / n; out.push([hit.x + Math.sin(a) * R, hit.z + Math.cos(a) * R]) }
    i = j
  }
  return out
}

/** 走进一块地方：路通到场地中间，最后一截换成走到场地边上歇脚的地方，坐下面朝场地里面。 */
function arrive(pts, id) {
  const p = PLACES.find(q => q.id === id)
  while (pts.length > 1 && Math.hypot(pts[pts.length - 1][0] - p.x, pts[pts.length - 1][1] - p.z) < p.size + 1.0) pts.pop()
  const last = pts[pts.length - 1], a = Math.atan2(last[0] - p.x, last[1] - p.z)
  const rest = { x: p.x + Math.sin(a) * (p.size - 1.0), z: p.z + Math.cos(a) * (p.size - 1.0), turn: a + Math.PI }
  line(pts, last[0], last[1], rest.x, rest.z)
  pts.rest = rest
  return pts
}
/** 从一块地方出发：先从歇脚的地方走出场地，再接上路。 */
function leave(net, id, from) {
  const p = PLACES.find(q => q.id === id)
  let k = 0
  while (k < net.length - 1 && Math.hypot(net[k][0] - p.x, net[k][1] - p.z) < p.size + 1.0) k++
  const pts = [[from.x, from.z]]
  // 先沿场地外沿绕到要走的那条路口
  const a0 = Math.atan2(from.x - p.x, from.z - p.z), a1 = Math.atan2(net[k][0] - p.x, net[k][1] - p.z)
  const R = p.size + 1.3
  line(pts, from.x, from.z, p.x + Math.sin(a0) * R, p.z + Math.cos(a0) * R)
  let d = ((a1 - a0) % TAU + TAU + Math.PI) % TAU - Math.PI
  const n = Math.max(1, Math.ceil(Math.abs(d) * R / 0.4))
  for (let i = 1; i <= n; i++) { const a = a0 + d * i / n; pts.push([p.x + Math.sin(a) * R, p.z + Math.cos(a) * R]) }
  for (let i = k; i < net.length; i++) pts.push(net[i])
  return pts
}

/** 从神树门口沿螺旋缓坡走下高台，到花环路上的路口（hub2）。 */
function downTheRamps(door) {
  const pts = [[door.x, door.z]]
  const mid = p => (p.r0 + p.r1) / 2, R0 = RAMPS[0]
  line(pts, door.x, door.z, Math.sin(R0.a0 + 0.05) * 4.3, Math.cos(R0.a0 + 0.05) * 4.3)
  RAMPS.forEach(p => {
    const last = pts[pts.length - 1]
    line(pts, last[0], last[1], Math.sin(p.a0 + 0.05) * mid(p), Math.cos(p.a0 + 0.05) * mid(p))
    arc(pts, p.a0 + 0.05, p.a1 - 0.03, mid(p))
  })
  const last = pts[pts.length - 1]
  line(pts, last[0], last[1], Math.sin(EXIT) * RING, Math.cos(EXIT) * RING)
  return pts
}

/** 从神树门口走到某块地方。door 是门口外面一点的位置 {x, z}。返回的点串带着 rest（到了在哪里歇、朝哪边）。 */
export function treeToPlace(door, id) {
  const pts = downTheRamps(door)
  pts.push(...network('hub2', id).pts)
  return arrive(aroundPlazas(pts), id)
}

/** 从一块地方走到另一块。from 是现在歇脚的位置。 */
export function placeToPlace(from, to, at) {
  const net = network(from, to).pts
  return arrive(aroundPlazas(leave(net, from, at || restSpot(from))), to)
}

/** 从某块地方回神树门口。 */
export function placeToTree(id, door, at) {
  const net = network(id, 'hub2').pts
  const pts = aroundPlazas(leave(net, id, at || restSpot(id)))
  const ramps = downTheRamps(door).reverse()
  const last = pts[pts.length - 1]
  line(pts, last[0], last[1], ramps[0][0], ramps[0][1])
  pts.push(...ramps)
  return pts
}

/** 下一块去哪里：在路网上离得近的几块里挑一块。 */
export function nextPlace(id, roll) {
  const near = PLACES.filter(p => p.id !== id).map(p => ({ id: p.id, len: network(id, p.id).len })).sort((a, b) => a.len - b.len)
  return near[Math.min(near.length - 1, Math.floor(roll * roll * 4))].id
}
