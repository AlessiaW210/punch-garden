// Punch 自己走路时脚下的世界（第七轮，2026-12-18）：
//   ground(x, z, now)：脚下多高。草地、缓坡、桥、场地、能爬上去的大石头、悬空的吊桥和缆车站都算；
//       now 是现在站的高度，悬在头顶上的桥板不算脚下。
//   water(x, z)：这里有水的话，水面多高；没有是 null。猴子会游泳，下水就游过去。
//   blocked(x, z)：房子的墙、桌子、树干这些走不过去的地方。房子的墙是把场地里造好的模型切一刀，
//       看离地 0.25 到 0.75 这一段哪里有东西，印进一张 0.2 一格的格子，不用一栋一栋地写。
// 山一律可以爬，石头也可以爬。
// 这个文件是自己新写的。
import { PLACES, LAYOUT, HUAGUO, riverDist, riverNearest, lakeDist, coastR, wetlandK } from '../config/layout.js'
import { walkY } from './routes.js'
import { islandY, ROCKS } from '../world/terrain/island.js'
import { bumpAt } from '../world/terrain/bumpy.js'
import { rimTop } from '../world/regions/centre.js'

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
  // ---------- 第十轮：水面上的船、木筏、桩子（游泳的时候挡路），和半空里的东西（镜头和降落要躲开） ----------
  const wetWalls = new Set(), wetAt = new Map()
  const waterIn = (i, j) => { const k = key(i, j); let v = wetAt.get(k); if (v === undefined) wetAt.set(k, v = water((i + 0.5) * CELL - 130, (j + 0.5) * CELL - 130) ?? -999); return v }
  /** 把网格上的点一颗颗撒出来：f(x, y, z)。 */
  function sprinkle(m, gap, f, cap = 60) {
    m.updateWorldMatrix(true, false)
    const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count, E = m.matrixWorld.elements, v = new Float64Array(P.count * 3)
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k); v[k * 3] = E[0] * x + E[4] * y + E[8] * z + E[12]; v[k * 3 + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; v[k * 3 + 2] = E[2] * x + E[6] * y + E[10] * z + E[14] }
    for (let t = 0; t < n; t += 3) {
      const a = (I ? I.getX(t) : t) * 3, b = (I ? I.getX(t + 1) : t + 1) * 3, c = (I ? I.getX(t + 2) : t + 2) * 3
      const big = Math.max(Math.hypot(v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]), Math.hypot(v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]), Math.hypot(v[c] - v[b], v[c + 1] - v[b + 1], v[c + 2] - v[b + 2]))
      const q = Math.min(cap, Math.max(1, Math.ceil(big / gap)))
      for (let i = 0; i <= q; i++) for (let j = 0; j <= q - i; j++) { const u = i / q, w = j / q, o = 1 - u - w; f(v[a] * o + v[b] * u + v[c] * w, v[a + 1] * o + v[b + 1] * u + v[c + 1] * w, v[a + 2] * o + v[b + 2] * u + v[c + 2] * w) }
    }
  }
  function addWet(meshes) { for (const m of meshes) sprinkle(m, 0.16, (x, y, z) => { const i = at(x), j = at(z), w = waterIn(i, j); if (y > w - 0.2 && y < w + 0.32) wetWalls.add(key(i, j)) }) }
  const wetBlocked = (x, z) => wetWalls.has(key(at(x), at(z)))
  const V = 0.25, VN = 1000, VH = 220, air = new Uint32Array(Math.ceil(VN * VN * VH / 32))
  const bit = (x, y, z) => { const i = Math.floor((x + 125) / V), j = Math.floor((z + 125) / V), k = Math.floor((y + 4) / V); return i < 0 || j < 0 || k < 0 || i >= VN || j >= VN || k >= VH ? -1 : (i * VN + j) * VH + k }
  /** 房子、亭子、栏杆、小摊、灯杆占的地方，印进一张 0.25 一格的立体格子。 */
  function addAir(meshes) {
    const low = new Map(), g0 = (x, z) => { const k = key(at(x), at(z)); let v = low.get(k); if (v === undefined) low.set(k, v = ground(x, z, -1e9)); return v }
    for (const m of meshes) sprinkle(m, 0.2, (x, y, z) => { if (y < g0(x, z) + 0.28) return; const b = bit(x, y, z); if (b >= 0) air[b >>> 5] |= 1 << (b & 31) })
  }
  const solidAt = (x, y, z) => { const b = bit(x, y, z); return b >= 0 && (air[b >>> 5] >>> (b & 31) & 1) === 1 }
  const tallOf = { cedar: 5, cypress: 4.4, palm: 4.2, bamboo: 4.4, pine: 4 }
  const canopies = new Map(); for (const t of treeSpots) if (t.kind !== 'physalis') { const s = t.s ?? 1, r = (t.kind === 'cypress' ? 0.6 : 1.35) * s; put(canopies, t.x, t.z, r + 0.4, { x: t.x, z: t.z, r, top: t.y + (tallOf[t.kind] ?? 2.9) * s }) }
  /** 以 (x, y, z) 为中心、半径 r 的一个球里有没有东西：墙、屋顶、树冠。 */
  function full(x, y, z, r = 0.5) {
    const L = canopies.get(key(bin(x), bin(z))); if (L && L.some(c => y < c.top + r && Math.hypot(x - c.x, z - c.z) < c.r + r * 0.7)) return true
    if (y < ground(x, z, y) + 0.05) return true
    for (let a = 0; a < 6; a++) { const u = Math.sin(a * 1.047) * r, w = Math.cos(a * 1.047) * r; if (solidAt(x + u, y, z + w) || solidAt(x + u * 0.5, y + r * 0.5, z + w * 0.5)) return true }
    return solidAt(x, y, z) || solidAt(x, y + r, z)
  }
  /** 这一点的正上方 h 以内都空着吗。 */
  const openSky = (x, z, h = 9, r = 0.9) => { const g = ground(x, z, 1e9); for (let y = 0.5; y < h; y += 0.45) if (full(x, g + y, z, y < 1.2 ? 0.35 : r)) return false; return true }
  /** 找一个头顶空着、能站人、离 (x, z) 最近的地方降落。 */
  function landing(x, z) {
    for (let k = 0; k < 170; k++) { const a = k * 2.39996, r = 0.62 * Math.sqrt(k), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (blocked(X, Z) || !inside(X, Z)) continue; const w = water(X, Z); if (w !== null && ground(X, Z) < w + 0.02) continue; if (openSky(X, Z)) return { x: X, z: Z } }
    return { x, z }
  }
  /** 从一处走到另一处：在 0.2 一格的地图上找一条不穿过东西的路。返回几个拐点；找不到就是 null。 */
  function route(x0, z0, x1, z1, bad = blocked) {
    const pad = 22, i0 = at(x0), j0 = at(z0), i1 = at(x1), j1 = at(z1), lo = Math.min(i0, i1) - pad, lj = Math.min(j0, j1) - pad, w = Math.abs(i1 - i0) + 2 * pad + 1, h = Math.abs(j1 - j0) + 2 * pad + 1
    if (w * h > 60000) return null
    const C = v => (v + 0.5) * CELL - 130, from = new Int32Array(w * h).fill(-2), Q = [(i0 - lo) * h + j0 - lj]; from[Q[0]] = -1
    let best = Q[0], bd = 1e9
    for (let q = 0; q < Q.length; q++) {
      const c = Q[q], i = Math.floor(c / h), j = c % h, d = Math.hypot(i + lo - i1, j + lj - j1); if (d < bd) { bd = d; best = c } if (d < 0.5) break
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= w || J >= h) continue; const n = I * h + J; if (from[n] !== -2 || bad(C(I + lo), C(J + lj)) || (a && b && (bad(C(i + lo), C(J + lj)) || bad(C(I + lo), C(j + lj))))) continue; from[n] = c; Q.push(n) }
    }
    const pts = []; for (let c = best; c >= 0; c = from[c]) pts.push([C(Math.floor(c / h) + lo), C(c % h + lj)]); pts.reverse()
    const sees = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < d; s += 0.1) if (bad(a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d)) return false; return true }
    const out = []; let k = 0; while (k < pts.length - 1) { let n = pts.length - 1; while (n > k + 1 && !sees(pts[k], pts[n])) n--; out.push(pts[n]); k = n }
    return out
  }

  // ---------- 第十一轮：Punch 自己散步时也不穿东西 ----------
  /** 身子（半径 r）放在这里，四周都碰不到墙、栏杆、灯杆、树干，也不在水里（桥上算岸上）。 */
  function clear(x, z, r = 0.17) {
    if (blocked(x, z) || !inside(x, z)) return false
    for (let a = 0; a < 8; a++) if (blocked(x + Math.sin(a * 0.785) * r, z + Math.cos(a * 0.785) * r)) return false
    const w = water(x, z); return w === null || ground(x, z, w + 1.5) > w - 0.05      // 拱桥的桥面比水高一截，也算岸上
  }
  /** 把一条画好的老路线改成走得通的：路上被挡住的那一段，前后各留一点，在地图上重新找一条绕过去的路。
   *  soft(x, z) 是灌木和花丛这些「能绕就绕」的地方：先试着连它们一起绕开，绕不开再只绕硬的。 */
  function safePath(P, soft = () => false, deck = () => false) {
    const S = [P[0]]
    for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2)); for (let k = 1; k <= n; k++) S.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]) }
    // 神树高台上的螺旋缓坡和河上的小桥本来就窄（两边是矮墙、栏杆，地图格子又把栏杆画粗了一圈），那里只要求身子中间不碰
    const nearWater = (x, z) => water(x, z) !== null || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => water(x + a * 1.3, z + b * 1.3) !== null)
    // 高台上一圈圈缓坡在平面图上叠在一起，上一层的矮墙看着像挡在下一层的路上；那里照原来修好的缓坡走
    // 桥面中间那一条（deck）也算通的：桥头桥面离坡面高，地图会把它当成矮墙
    const room = (x, z) => x * x + z * z < 90 || deck(x, z) || clear(x, z, nearWater(x, z) ? 0.06 : 0.17)
    const hard = (x, z) => !room(x, z), both = (x, z) => !room(x, z) || soft(x, z)
    // 歇脚的地方要是落在栏杆、篱笆里，挪到旁边最近的空地上
    const last = S[S.length - 1]
    // 还要走得到：篱笆圈里面的空地不算
    const from = S[Math.max(0, S.length - 25)], reach = (X, Z) => { const t = route(from[0], from[1], X, Z, hard); return t && t.length && Math.hypot(t[t.length - 1][0] - X, t[t.length - 1][1] - Z) < 0.35 }
    if (!room(last[0], last[1])) for (let k = 1, tries = 0; k < 400 && tries < 12; k++) { const a = k * 2.39996, r = 0.15 * Math.sqrt(k), X = last[0] + Math.sin(a) * r, Z = last[1] + Math.cos(a) * r; if (room(X, Z) && !soft(X, Z) && (tries++, reach(X, Z))) { S[S.length - 1] = [X, Z]; if (P.rest) P = Object.assign([], P, { rest: { ...P.rest, x: X, z: Z } }); break } }
    const out = []
    let i = 0
    while (i < S.length) {
      if (i === 0 || i === S.length - 1 || !both(S[i][0], S[i][1])) { out.push(S[i]); i++; continue }
      let j = i; while (j < S.length - 1 && both(S[j][0], S[j][1])) j++
      for (let k = 0; k < 4 && out.length > 1; k++) out.pop()          // 早一点拐，不贴着东西才转弯
      const A = out[out.length - 1], b = Math.min(S.length - 1, j + 4), B = S[b]
      let r = null
      for (const bad of [both, hard]) { const t = route(A[0], A[1], B[0], B[1], bad); if (t && t.length && Math.hypot(t[t.length - 1][0] - B[0], t[t.length - 1][1] - B[1]) < 0.35) { r = t; break } }
      if (r) { for (const p of r) { const q = out[out.length - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.2)); for (let k = 1; k <= n; k++) out.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]) } out.push(B); i = b + 1 }
      else { for (let k = i; k <= j; k++) out.push(S[k]); i = j + 1 }
    }
    out.rest = P.rest
    return out
  }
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
    if (r > coastR(x, z) - 8 || wetlandK(x, z) > 0.3) return LAYOUT.sea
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
  return { snug, pools, stone, addSolids, addBox, clearAt, addWet, wetBlocked, addAir, solidAt, full, openSky, landing, route, clear, safePath, bumpAt, ground, water, blocked, inside, decks, HUAGUO, addCircle }
}
