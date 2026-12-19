// Punch 自己走路时脚下的世界（第七轮，2026-12-18）：
//   ground(x, z, now)：脚下多高。草地、缓坡、桥、场地、能爬上去的大石头、悬空的吊桥和缆车站都算；
//       now 是现在站的高度，悬在头顶上的桥板不算脚下。
//   water(x, z)：这里有水的话，水面多高；没有是 null。猴子会游泳，下水就游过去。
//   blocked(x, z)：房子的墙、桌子、树干这些走不过去的地方。房子的墙是把场地里造好的模型切一刀，
//       看离地 0.25 到 0.75 这一段哪里有东西，印进一张 0.2 一格的格子，不用一栋一栋地写。
// 山一律可以爬，石头也可以爬。
// 这个文件是自己新写的。
import { PLACES, LAYOUT, HUAGUO, riverDist, riverNearest, lakeDist, coastR } from './layout.js'
import { walkY } from './routes.js'
import { islandY, ROCKS } from './island.js'
import { bumpAt } from './bumpy.js'
import { rimTop } from './centre.js'

const CELL = 0.2

/** 场地里的一个位置：u 横、v 纵、face 朝向（0 是 +v），换成世界坐标。 */
export function spotIn(id, u, v, face = 0) {
  const p = PLACES.find(q => q.id === id), c = Math.cos(p.turn), s = Math.sin(p.turn)
  return { x: p.x + c * u + s * v, z: p.z - s * u + c * v, turn: p.turn + face }
}

export function makeWorld({ solidGeometry, treeSpots, bumps, decks, circles = [] }) {
  const floors = PLACES.map(p => ({ ...p, y: islandY(p.x, p.z) + 0.175 }))
  const key = (i, j) => i * 4096 + j
  const at = v => Math.floor((v + 130) / CELL)

  // ---------- 房子的墙印进格子 ----------
  const walls = new Set()
  {
    const P = solidGeometry.attributes.position, I = solidGeometry.index, n = I ? I.count : P.count
    const g = k => I ? I.getX(k) : k
    for (let t = 0; t < n; t += 3) {
      const a = g(t), b = g(t + 1), c = g(t + 2)
      const ax = P.getX(a), az = P.getZ(a), ay = P.getY(a), by = P.getY(b), cy = P.getY(c)
      let f = null
      for (const q of floors) if (Math.abs(ax - q.x) < q.size + 1 && Math.abs(az - q.z) < q.size + 1) { f = q; break }
      if (!f) continue
      const lo = f.y + 0.25, hi = f.y + 0.72
      if (Math.max(ay, by, cy) < lo || Math.min(ay, by, cy) > hi) continue
      const bx = P.getX(b), bz = P.getZ(b), cx = P.getX(c), cz = P.getZ(c)
      const big = Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz))
      const m = Math.min(60, Math.max(1, Math.ceil(big / 0.16)))
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
        const u = i / m, v = j / m, w = 1 - u - v
        const y = ay * w + by * u + cy * v
        if (y < lo || y > hi) continue
        walls.add(key(at(ax * w + bx * u + cx * v), at(az * w + bz * u + cz * v)))
      }
    }
  }
  // ---------- 树干、别的圆柱 ----------
  const trunks = new Map(), bin = v => Math.floor((v + 130) / 2)
  const put = (map, x, z, r, item) => {
    for (let i = bin(x - r); i <= bin(x + r); i++) for (let j = bin(z - r); j <= bin(z + r); j++) {
      const k = key(i, j)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(item)
    }
  }
  // 第九轮：按树种给树干的粗细（原来一律偏细，粗树干能走进去）
  const GIRTH = { cedar: 0.25, palm: 0.18, sakura: 0.17, willow: 0.19, fig: 0.22, bamboo: 0.42, pine: 0.17, maple: 0.15, ginkgo: 0.16 }
  for (const t of treeSpots) if (t.kind !== 'physalis') { const r = (GIRTH[t.kind] ?? 0.13) * (t.s ?? 1) + 0.04; put(trunks, t.x, t.z, r + 0.2, { x: t.x, z: t.z, r }) }
  for (const c of circles) put(trunks, c.x, c.z, c.r, c)
  const stones = new Map()
  for (const b of [...bumps, ...ROCKS]) put(stones, b[0], b[2], Math.max(b[3], b[5]), b)

  function blocked(x, z) {
    if (walls.has(key(at(x), at(z)))) return true
    const list = trunks.get(key(bin(x), bin(z)))
    return !!list && list.some(c => (!c.on || c.on()) && Math.hypot(x - c.x, z - c.z) < c.r + 0.11)
  }

  // 高出地面的水池（造浪池）：自己说某个位置的池底多高、水面多高
  const pools = []
  function ground(x, z, now = 1e9) {
    let y = null
    for (const P of pools) { const b = P.bed(x, z); if (b !== null) return b }
    for (const f of floors) if (Math.hypot(x - f.x, z - f.z) < f.size - 0.2) { y = f.y; break }
    if (y === null) { y = walkY(x, z); const b = bumpAt(x, z); if (b) y += b.y; const t = rimTop(x, z); if (t !== null) y = Math.max(y, t) }
    const list = stones.get(key(bin(x), bin(z)))
    if (list) for (const b of list) {
      const d = ((x - b[0]) / b[3]) ** 2 + ((z - b[2]) / b[5]) ** 2
      if (d < 1) y = Math.max(y, b[1] + b[4] * 0.97 * Math.sqrt(1 - d))
    }
    for (const D of decks) {
      let top = null
      if (D.r) { if (Math.hypot(x - D.x, z - D.z) < D.r) top = D.top }
      else {
        const dx = D.bx - D.ax, dz = D.bz - D.az, L = Math.hypot(dx, dz)
        const along = ((x - D.ax) * dx + (z - D.az) * dz) / (L * L), side = Math.abs((x - D.ax) * dz - (z - D.az) * dx) / L
        if (along >= 0 && along <= 1 && side < D.half) top = D.y(along)
      }
      if (top !== null && top > y && top - now < 0.9) y = top
    }
    return y
  }

  /** 这里的大石头顶有多高；没有石头是 null。走过去要绕开，跳起来能上去。 */
  function stone(x, z) {
    const list = stones.get(key(bin(x), bin(z)))
    let y = null
    if (list) for (const b of list) { const d = ((x - b[0]) / b[3]) ** 2 + ((z - b[2]) / b[5]) ** 2; if (d < 1) y = Math.max(y ?? -1e9, b[1] + b[4] * 0.97 * Math.sqrt(1 - d)) }
    return y
  }
  // ---------- 别处的柱子、栏杆、灯杆、花坛也印进格子（第九轮） ----------
  //   离脚下 0.25 到 0.7 这一段有东西的格子就走不进去。脚下的高度每格只算一次。
  const floorAt = new Map()
  const base = (i, j) => {
    const k = key(i, j); let v = floorAt.get(k)
    if (v === undefined) { const x = (i + 0.5) * CELL - 130, z = (j + 0.5) * CELL - 130, g = ground(x, z, -1e9); floorAt.set(k, v = ground(x, z, g + 0.01)) }
    return v
  }
  function addSolids(meshes) {
    const M = new Float64Array(16)
    for (const m of meshes) {
      m.updateWorldMatrix(true, false)
      const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, E = m.matrixWorld.elements
      for (let i = 0; i < 16; i++) M[i] = E[i]
      const wx = k => M[0] * P.getX(k) + M[4] * P.getY(k) + M[8] * P.getZ(k) + M[12], wy = k => M[1] * P.getX(k) + M[5] * P.getY(k) + M[9] * P.getZ(k) + M[13], wz = k => M[2] * P.getX(k) + M[6] * P.getY(k) + M[10] * P.getZ(k) + M[14]
      for (let t = 0; t < n; t += 3) {
        const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2
        const ax = wx(a), ay = wy(a), az = wz(a), bx = wx(b), by = wy(b), bz = wz(b), cx = wx(c), cy = wy(c), cz = wz(c)
        const big = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - ax, cz - az), Math.hypot(cx - bx, cz - bz), Math.abs(by - ay), Math.abs(cy - ay), Math.abs(cy - by))
        if (big < 4) { const f = base(at((ax + bx + cx) / 3), at((az + bz + cz) / 3)); if (Math.max(ay, by, cy) < f + 0.05 || Math.min(ay, by, cy) > f + 1.1) continue }
        const q = Math.min(60, Math.max(1, Math.ceil(big / 0.16)))
        for (let i = 0; i <= q; i++) for (let j = 0; j <= q - i; j++) {
          const u = i / q, v = j / q, w = 1 - u - v, X = at(ax * w + bx * u + cx * v), Z = at(az * w + bz * u + cz * v), y = ay * w + by * u + cy * v - base(X, Z)
          if (y > 0.25 && y < 0.7) walls.add(key(X, Z))
        }
      }
    }
  }
  /** 一个朝向任意的方块挡路。 */
  function addBox(x, z, turn, hw, hd) { const c = Math.cos(turn), s = Math.sin(turn); for (let u = -hw; u <= hw; u += 0.08) for (let v = -hd; v <= hd; v += 0.08) walls.add(key(at(x + c * u + s * v), at(z - s * u + c * v))) }
  function clearAt(x, z, r) { for (let u = -r; u <= r; u += 0.1) for (let v = -r; v <= r; v += 0.1) if (u * u + v * v <= r * r) walls.delete(key(at(x + u), at(z + v))) }

  function water(x, z) {
    for (const P of pools) { const w = P.level(x, z); if (w !== null) return w }
    const r = Math.hypot(x, z)
    if (r > LAYOUT.moat[0] + 0.2 && r < LAYOUT.moat[1]) return LAYOUT.water
    const n = riverDist(x, z) < 5 ? riverNearest(x, z) : null
    const { d, lake } = lakeDist(x, z)
    if (n && riverDist(x, z) < n.w + 0.2) return d < 0.6 && lake ? Math.max(n.level, lake.level) : n.level   // 河流进湖里的地方取高的那一层
    if (d < 0.3 && lake) return lake.level
    if (r > coastR(x, z) - 8) return LAYOUT.sea
    return null
  }

  /** 走得到多远：海湾外面一点和岛边的石栏。 */
  function inside(x, z) {
    const r = Math.hypot(x, z)
    return r < LAYOUT.island - 2 && r < coastR(x, z) + 14
  }
  /** 在哪块场地里面：东西多，跑得慢一点。 */
  const snug = (x, z) => floors.some(f => Math.hypot(x - f.x, z - f.z) < f.size - 0.4)
  const addCircle = c => put(trunks, c.x, c.z, c.r, c)   // c.on 可以让它只在某个季节挡路
  return { snug, pools, stone, addSolids, addBox, clearAt, bumpAt, ground, water, blocked, inside, decks, HUAGUO, addCircle }
}
