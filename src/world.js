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
import { islandY } from './island.js'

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
  for (const t of treeSpots) if (t.kind !== 'physalis') put(trunks, t.x, t.z, 0.4, { x: t.x, z: t.z, r: 0.1 + 0.12 * (t.s ?? 1) })
  for (const c of circles) put(trunks, c.x, c.z, c.r, c)
  const stones = new Map()
  for (const b of bumps) put(stones, b[0], b[2], Math.max(b[3], b[5]), b)

  function blocked(x, z) {
    if (walls.has(key(at(x), at(z)))) return true
    const list = trunks.get(key(bin(x), bin(z)))
    return !!list && list.some(c => (!c.on || c.on()) && Math.hypot(x - c.x, z - c.z) < c.r + 0.08)
  }

  function ground(x, z, now = 1e9) {
    let y = null
    for (const f of floors) if (Math.hypot(x - f.x, z - f.z) < f.size - 0.2) { y = f.y; break }
    if (y === null) y = walkY(x, z)
    const list = stones.get(key(bin(x), bin(z)))
    if (list) for (const b of list) {
      const d = ((x - b[0]) / b[3]) ** 2 + ((z - b[2]) / b[5]) ** 2
      if (d < 1) y = Math.max(y, b[1] + b[4] * 0.95 * Math.sqrt(1 - d))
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

  function water(x, z) {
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
    return r < LAYOUT.island - 2 && r < coastR(x, z) + 6
  }
  const addCircle = c => put(trunks, c.x, c.z, c.r, c)   // c.on 可以让它只在某个季节挡路
  return { ground, water, blocked, inside, decks, HUAGUO, addCircle }
}
