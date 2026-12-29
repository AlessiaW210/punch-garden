// 浮空大岛：中心花园外面一大片起伏的草地，往花果山那边慢慢抬高，各块地方是高低不同的平台；
// 两条河从花果山经过镜湖和中心流到海湾；朝镜头那面是海湾和沙滩，海水从岛边漫下去落进云里；
// 别处岛边一圈白石栏，岛下面是一块倒悬的岩石，被云雾包着（云在 clouds.js）。
// 草地的颜色随季节重画（recolor），草丛的颜色随季节乘一个色。
import * as T from 'three'
import { Batch, rng, smooth } from '../../kit/tools.js'
import { COLOR, SEASONS } from '../../config/palette.js'
import { SIZE } from '../../config/scale.js'
import { meadowAt } from '../vegetation/meadows.js'
import { LAYOUT, PLACES, MOUNTAINS, HUAGUO, LAKES, RIVER_LINES, SEA_TURN, pathDist, placeDist, pavedDist, wetlandK, WETLAND, BEACH, baseLift, coastR, riverDist, riverNearest, lakeDist } from '../../config/layout.js'

const R = LAYOUT.island

/** 花果山：一座又高又陡的大山，山脊一道道。 */
function huaguoH(x, z) {
  const dx = x - HUAGUO.x, dz = z - HUAGUO.z, d = Math.hypot(dx, dz) / HUAGUO.r
  if (d > 3) return 0
  const a = Math.atan2(dz, dx)
  const ridge = 1 + 0.22 * Math.sin(a * 6 + 1.3) * Math.min(1, d) + 0.1 * Math.sin(a * 11) * Math.min(1, d)
  return HUAGUO.h * Math.exp(-Math.pow(d * ridge, 1.35) * 1.7)
}

/**
 * 一座山在 (x, z) 的高度（第五轮：每座山按自己的 shape 长）。
 */
export function shapeH(m, x, z) {
  const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz) / m.r
  if (d > 2.4) return 0
  const a = Math.atan2(dz, dx), near = Math.min(1, d)
  switch (m.shape) {
    case 'dome': {
      const w = 1 + 0.08 * Math.sin(a * 3 + m.twist) * near
      return m.h * Math.exp(-Math.pow(d * w, 2) * 1.35)
    }
    case 'meadow': return m.h * Math.exp(-Math.pow(d, 2) * 0.9)
    case 'cone': {
      const w = 1 + 0.2 * Math.sin(a * 5 + m.twist) * near + 0.08 * Math.sin(a * 9 + m.twist * 2) * near
      return m.h * Math.exp(-Math.pow(d * w, 1.12) * 2.1)
    }
    case 'mesa': {
      const w = 1 + 0.12 * Math.sin(a * 4 + m.twist) + 0.05 * Math.sin(a * 11)
      const k = smooth(1.12, 0.82, d * w)
      return m.h * (k * (0.92 + 0.04 * Math.sin(x * 0.7) * Math.cos(z * 0.6)) + (1 - k) * 0.28 * Math.exp(-d * d * 0.8))
    }
    case 'twin': {
      const ox = Math.cos(m.twist) * m.r * 0.55, oz = Math.sin(m.twist) * m.r * 0.55
      const d1 = Math.hypot(dx - ox, dz - oz) / m.r, d2 = Math.hypot(dx + ox, dz + oz) / m.r
      const peak = Math.max(Math.exp(-Math.pow(d1 * 1.25, 1.25) * 2.2), 0.86 * Math.exp(-Math.pow(d2 * 1.25, 1.25) * 2.2))
      return m.h * Math.max(peak, 0.45 * Math.exp(-d * d * 1.1))
    }
    case 'terrace': {
      const base = m.h * Math.exp(-Math.pow(d, 2) * 1.2), step = m.h / 7
      const q = base / step, f = q - Math.floor(q)
      return (Math.floor(q) + smooth(0.62, 1, f)) * step
    }
    default: {   // ridge：长长的一道山脊，顺着 twist 的方向
      const ux = Math.cos(m.twist), uz = Math.sin(m.twist)
      const along = (dx * ux + dz * uz) / m.r, across = (-dx * uz + dz * ux) / m.r
      const ridge = 1 + 0.16 * Math.sin(a * 5 + m.twist) * near
      return m.h * Math.exp(-(Math.pow(along / 1.5, 2) + Math.pow(across * 1.2, 2)) * 1.4 * ridge)
    }
  }
}

/** 只算山的高度（给种树种花判断「是不是在山上」用）。 */
export function mountainH(x, z) {
  let h = huaguoH(x, z)
  for (const m of MOUNTAINS) h += shapeH(m, x, z)
  return h
}

/**
 * 山的颜色（第五轮）：白头山的雪顶、彩面岩一层层的红岩、两片梯田的条纹、紫霞岭的紫花坡、
 * 卷尾崖的崖壁、高山顶上露出来的石头。返回 [颜色, 程度, 只在春天]，没有就是 null。
 */
const TINT = { snow: new T.Color(0xf4f6fb), red: new T.Color(0xc8644a), redLight: new T.Color(0xe6a07a), rock: new T.Color(0xb0a48e),
  tea: new T.Color(0x3f7c3a), rice: new T.Color(0xc8d470), lilac: new T.Color(0xb8a2dc), petal: new T.Color(0xf6cad6), gold: new T.Color(0xe8c24a) }
function mountainTint(x, y, z) {
  for (const m of MOUNTAINS) {
    if (!m.theme) continue
    const d = Math.hypot(x - m.x, z - m.z) / m.r
    if (d > 1.8) continue
    const hr = shapeH(m, x, z) / m.h
    const edge = smooth(1.8, 1.1, d)
    switch (m.theme) {
      case 'snow': return [TINT.snow, smooth(0.42, 0.58, hr + 0.04 * Math.sin(x * 2 + z * 1.3)), false]
      case 'danxia': {
        const band = 0.5 + 0.5 * Math.sin(y * 2.4 + Math.sin(x * 0.4) * 0.6)
        return [TINT.red.clone().lerp(TINT.redLight, band), 0.85 * smooth(0.12, 0.3, hr) * smooth(0.97, 0.88, hr), false]
      }
      case 'mesa': return [TINT.rock, 0.7 * smooth(0.25, 0.4, hr) * smooth(0.9, 0.8, hr), false]
      case 'pines': case 'maple': return [TINT.rock, 0.45 * smooth(0.6, 0.85, hr), false]
      case 'tea': case 'rice': {
        const step = m.h / 7, q = shapeH(m, x, z) / step, f = q - Math.floor(q)
        const row = smooth(0.55, 0.62, f) * smooth(0.98, 0.9, f)
        return [m.theme === 'tea' ? TINT.tea : TINT.rice, (0.55 - 0.4 * row) * smooth(0.05, 0.15, hr) * edge, false]
      }
      case 'magnolia': return [TINT.lilac, 0.45 * edge * smooth(0.3, 0.7, 0.5 + 0.5 * Math.sin(x * 1.3) * Math.cos(z * 1.1)), false]
      case 'sakura': return [TINT.petal, 0.4 * edge, true]
      case 'ginkgo': return [TINT.gold, 0.18 * edge * smooth(0.1, 0.5, hr), false]
    }
  }
  return null
}

const PLAY_H = mountainH(HUAGUO.play.x, HUAGUO.play.z)

/** 不算水的地面：底子 + 起伏 + 山；花园、路和场地压平。 */
function dryY(x, z) {
  const r = Math.hypot(x, z)
  let roll = 0.45 * Math.sin(x * 0.11 + 0.7) * Math.cos(z * 0.09 - 0.4) + 0.3 * Math.sin(0.07 * x - 0.05 * z + 2)
  const pd = pathDist(x, z), pl = placeDist(x, z).d
  roll *= 1 - 0.8 * smooth(LAYOUT.pathWidth + 1.2, 0.1, pd)
  // 花果山上群猴玩耍的草坪是平的：一块切进山坡的小平台
  const dp = Math.hypot(x - HUAGUO.play.x, z - HUAGUO.play.z)
  const mh = dp < 9 ? PLAY_H + (mountainH(x, z) - PLAY_H) * smooth(4.5, 9, dp) : mountainH(x, z)
  if (dp < 9) roll *= smooth(3, 8, dp)
  let h = baseLift(x, z) + roll + mh * smooth(-1, 4, pl)
  h *= smooth(LAYOUT.moat[1], LAYOUT.garden + 3, r)
  return LAYOUT.meadow + h
}

// 河的水面：从上游往下游只降不升，到中心是睡莲池的水面，到海口是海面
for (const L of RIVER_LINES) {
  const end = L.id === 'south' ? LAYOUT.sea : LAYOUT.water
  let level = L.id === 'south' ? LAYOUT.water : dryY(L.line[0].x, L.line[0].z) - 0.3
  for (const p of L.line) {
    level = Math.min(level, dryY(p.x, p.z) - 0.32)
    p.level = Math.max(level, end)
  }
}
// 镜湖的水面
for (const L of LAKES) {
  const n = riverNearest(L.x, L.z)
  L.level = n && riverDist(L.x, L.z) < 12 ? n.level : dryY(L.x, L.z) - 0.4
}

// 第十轮：河从山上流进镜湖，原来水面平平地悬在湖的上空，透过它能看见底下的荷叶；现在贴着岸坡一级级落进湖里
for (const L of LAKES) if (!L.pool) for (const R of RIVER_LINES) {
  let low = 1e9
  for (const p of R.line) {
    const q = lakeDist(p.x, p.z)
    if (q.lake === L && q.d < 6) p.level = Math.min(p.level, L.level + 0.02 + Math.max(0, q.d - 0.1) * 0.5)
    low = p.level = Math.min(low, p.level)
  }
}

// 草地网格：从高台墙脚一圈圈铺到岛边，靠里密、靠外疏。网格只算一次，画的和踩的是同一张（第八轮）。
const RINGS = 300, SEG = 900, R0 = SIZE.stage + 0.1
let land = null
// 第十一轮：坡上的场地（秋千乐园、猴子村·朝阳）边上，草地原来会从铺好的地面里冒出来二十几厘米，站在那里的猴子腿就埋进草里。
// 场地底下的草压到地面以下，出了场地再慢慢回到原来的高度
let pads = null
function underPads(x, z, y) {
  pads ||= PLACES.map(p => ({ x: p.x, z: p.z, size: p.size, top: trueY(p.x, p.z) + 0.175 - 0.04 }))
  for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.size + 0.6) y = Math.min(y, p.top + Math.max(0, d - p.size) * 0.8) }
  return y
}
function buildLand() {
  land = new Float32Array((RINGS + 1) * SEG * 3)
  let k = 0
  for (let i = 0; i <= RINGS; i++) {
    const r = R0 + (R - R0) * Math.pow(i / RINGS, 1.25)
    for (let j = 0; j < SEG; j++) { const a = (j / SEG) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; land[k++] = x; land[k++] = underPads(x, z, trueY(x, z)); land[k++] = z }
  }
}
/**
 * 草地在 (x, z) 处的高度。第八轮：以前返回的是公式的高度，而画出来的是一格一格的三角形，
 * 山坡和河岸上两者最多差 0.48，Punch 的下半身就陷进地里。现在直接在画出来的那个三角形上取高度，分毫不差。
 */
export function islandY(x, z) {
  const r = Math.hypot(x, z)
  if (r < R0 || r > R) return trueY(x, z)
  if (!land) buildLand()
  const i = Math.min(RINGS - 1, Math.floor(Math.pow((r - R0) / (R - R0), 0.8) * RINGS))
  const fj = ((Math.atan2(z, x) / (Math.PI * 2)) % 1 + 1) % 1 * SEG, j = Math.min(SEG - 1, Math.floor(fj))
  const a = (i * SEG + j) * 3, b = (i * SEG + (j + 1) % SEG) * 3, c = a + SEG * 3, d = b + SEG * 3
  let y = onTri(a, b, c, x, z)
  if (hitW < -1e-4) y = onTri(b, d, c, x, z)
  return y
}
let hitW = 0
function onTri(a, b, c, x, z) {
  const L = land, ax = L[a], az = L[a + 2], bx = L[b] - ax, bz = L[b + 2] - az, cx = L[c] - ax, cz = L[c + 2] - az, px = x - ax, pz = z - az
  const D = bx * cz - bz * cx, u = (px * cz - pz * cx) / D, v = (bx * pz - bz * px) / D
  hitW = Math.min(u, v, 1 - u - v)
  return L[a + 1] + (L[b + 1] - L[a + 1]) * u + (L[c + 1] - L[a + 1]) * v
}
// 散在草地和山上的石头：[x, y, z, 半径x, 半径y, 半径z]，给 world.js 当脚下的东西（能站上去，不会陷进去）
export const ROCKS = []

/** 公式算出来的高度，只用来造网格。 */
function trueY(x, z) {
  const r = Math.hypot(x, z)
  let y = dryY(x, z)
  // 睡莲池的池底
  if (r > LAYOUT.terraces[2].r - 0.1 && r < LAYOUT.moat[1] + 0.3) y = Math.min(y, LAYOUT.water - 0.5)
  // 河：河里是河床，岸边慢慢升上来
  const rd = riverDist(x, z)
  if (rd < 9) {
    const n = riverNearest(x, z)
    if (n) y = Math.min(y, rd < n.w ? n.level - 0.45 + 0.25 * (rd / n.w) ** 2 : n.level - 0.2 + (rd - n.w) * 0.55)
  }
  // 镜湖：浅浅的，有一圈浅滩
  const { d: ld, lake } = lakeDist(x, z)
  if (ld < 6) y = Math.min(y, ld < 0 ? lake.level - 0.12 - 0.3 * smooth(0, -2.5, ld) : lake.level - 0.08 + ld * 0.5)
  // 海湾：沙滩慢慢没进海里
  const cr = coastR(x, z)
  const shore = r > cr - 12
  if (shore) y = Math.max(LAYOUT.sea - 1.6, Math.min(y, LAYOUT.sea + 0.25 + (cr - r) * 0.16))
  // 候鸟湿地：一汪一汪的浅水，中间露着草墩（第十轮）
  const wk = wetlandK(x, z)
  if (wk > 0 && r < cr + 2) y += (Math.max(LAYOUT.sea - 0.3, LAYOUT.sea - 0.05 + 0.24 * Math.sin(x * 0.62 + 1.3 * Math.sin(z * 0.31)) * Math.cos(z * 0.55 + Math.sin(x * 0.27)) + 0.07 * Math.sin(x * 1.7 + z * 1.3)) - y) * wk
  // 别处的岛边略微翘起来，好立石栏
  if (!shore) y += 0.15 * smooth(R - 3, R, r)
  return y
}

/** 在海湾那一边吗（岛边不立石栏，海水漫出去）。 */
export function inSea(x, z) {
  return Math.hypot(x, z) > coastR(x, z) - 1
}

/** 地面上任何一点的高度：高台上问高台，外面问草地。 */
export function makeHeight(stageY) {
  return (x, z) => Math.hypot(x, z) < SIZE.stage ? stageY(x, z) : islandY(x, z)
}

export function makeIsland(grain) {
  const group = new T.Group()
  const draw = rng('island')

  // 草地网格（格点在 buildLand 里算好）
  const rings = RINGS, seg = SEG, r0 = R0
  if (!land) buildLand()
  const pos = [], idx = [], info = []
  for (let i = 0; i <= rings; i++) {
    const r = r0 + (R - r0) * Math.pow(i / rings, 1.25)
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      pos.push(x, land[(i * seg + j) * 3 + 1], z)
      const patch = 0.5 + 0.5 * Math.sin(x * 0.31 + 0.4) * Math.cos(z * 0.27 - 0.7) * Math.sin(x * 0.11 - z * 0.13)
      const pd = pathDist(x, z), pl = pavedDist(x, z).d, wk = wetlandK(x, z)
      const y = pos[pos.length - 2]
      const sea = smooth(-0.2, 1.2, r - (coastR(x, z) - 6)), rd = riverDist(x, z), ld = lakeDist(x, z).d
      info.push({
        patch,
        path: Math.max(smooth(LAYOUT.pathWidth + 0.12, LAYOUT.pathWidth - 0.12, pd), smooth(0.3, -0.3, pl)),
        high: smooth(4, 14, mountainH(x, z)),
        tint: mountainTint(x, y, z),
        marsh: wk * smooth(-0.14, 0.1, y - LAYOUT.sea),
        sand: Math.max(sea, smooth(1.2, -0.5, ld) * 0.8, smooth(10.5, 8, Math.hypot(x - BEACH.x, z - BEACH.z))) * (1 - wk),
        wet: Math.max(smooth(3.5, 0.5, rd), smooth(2, 0, ld), smooth(0.6, -0.4, y - LAYOUT.sea - 0.2)),
      })
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg
    idx.push(a, b, c, b, d, c)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const ground = new T.Mesh(g, grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'grass'))
  ground.receiveShadow = true
  group.add(ground)

  function recolor(season) {
    const s = SEASONS[season]
    const grass = new T.Color(s.grass), grassL = new T.Color(s.grassLight), paving = new T.Color(COLOR.path)
    const peak = new T.Color(s.grassLight).lerp(new T.Color(0xe8e2c8), 0.35)
    const sand = new T.Color(COLOR.sand), wet = new T.Color(COLOR.bank)
    const col = g.attributes.color, P = g.attributes.position, tone = new T.Color(), bloom = { spring: 0.22, summer: 0.36, autumn: 0.1, winter: 0 }[season]
    info.forEach((v, k) => {
      const c = grass.clone().lerp(grassL, 0.55 * smooth(0.25, 0.85, v.patch))
      c.lerp(peak, 0.45 * v.high)
      if (v.tint && (!v.tint[2] || season === 'spring')) c.lerp(v.tint[0], v.tint[1])
      if (bloom) { const q = (v.meadow ??= meadowAt(P.getX(k), P.getZ(k)) || 0); if (q) c.lerp(tone.set(q.m.soil), q.k * bloom) }      // 花海的底色（第八轮）
      c.lerp(wet, 0.6 * v.wet)
      c.lerp(sand, v.sand)
      if (v.marsh) c.lerp(tone.set({ spring: 0x7f9a4a, summer: 0x5f8a3c, autumn: 0xb08a48, winter: 0x9a8c70 }[season]), 0.75 * v.marsh)
      c.lerp(paving, v.path)
      c.multiplyScalar(0.94 + 0.08 * Math.sin(k * 0.37))
      col.setXYZ(k, c.r, c.g, c.b)
    })
    col.needsUpdate = true
  }

  const B = new Batch()
  const marble = new T.Color(COLOR.marble), marbleDark = new T.Color(COLOR.marbleDark), stoneDark = new T.Color(COLOR.terraceDark)
  // 岛边的白石栏：一圈石墩，墩之间架着横条
  const posts = 480
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2, x = Math.cos(a) * (R - 0.3), z = Math.sin(a) * (R - 0.3)
    if (inSea(x, z)) continue
    const y = islandY(x, z)
    B.box(marble.clone().multiplyScalar(0.92 + 0.1 * draw()), x, y + 0.3, z, 0.34, 0.8, 0.34, -a)
    B.box(marble, x, y + 0.74, z, 0.44, 0.09, 0.44, -a)
    const a2 = ((i + 0.5) / posts) * Math.PI * 2
    B.box(marbleDark, Math.cos(a2) * (R - 0.3), y + 0.52, Math.sin(a2) * (R - 0.3), 0.13, 0.1, (2 * Math.PI * R) / posts, -a2)
  }
  // 岛的侧面：一圈石墙；岛下面倒悬的岩石，比岛小一圈，大半藏在云里
  {
    const wall = new T.CylinderGeometry(R + 0.05, R - 1.5, 3, 360, 1, true)
    const wp = wall.attributes.position
    for (let k = 0; k < wp.count; k++) {
      if (wp.getY(k) < 0) continue
      const x = wp.getX(k), z = wp.getZ(k)
      // 墙顶跟着岛边的地面走；海湾那边低到海面下面，海水从这里漫出去
      const top = inSea(x * 0.99, z * 0.99) ? LAYOUT.sea - 0.12 : islandY(x * 0.995, z * 0.995) + 0.05
      wp.setY(k, top - (LAYOUT.meadow - 1.45))
    }
    wall.computeVertexNormals()
    B.add(wall, stoneDark.clone().multiplyScalar(0.95), new T.Matrix4().makeTranslation(0, LAYOUT.meadow - 1.45, 0))
  }
  const cone = new T.ConeGeometry(R - 1.5, 40, 48, 10, true).toNonIndexed()
  cone.rotateX(Math.PI)
  const cp = cone.attributes.position, shades = []
  for (let k = 0; k < cp.count; k++) {
    const y = cp.getY(k)
    const key = Math.round(cp.getX(k)) * 31 + Math.round(cp.getZ(k)) * 17 + Math.round(y)
    const j = Math.sin(key * 12.9898) * 43758.5453, n = j - Math.floor(j)
    const v = (y + 20) / 40
    if (v < 0.99) { cp.setX(k, cp.getX(k) * (0.84 + 0.26 * n)); cp.setZ(k, cp.getZ(k) * (0.84 + 0.26 * n)); cp.setY(k, y + 1.5 * (n - 0.5)) }
    const shade = 0.62 + 0.38 * v
    shades.push(shade, shade, shade)
  }
  cone.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  cone.computeVertexNormals()
  B.add(cone, new T.Color(COLOR.rockUnder), new T.Matrix4().makeTranslation(0, LAYOUT.meadow - 2.9 - 20, 0))

  // 八块地方：白石铺的圆场，中间立一根白石柱，柱顶一颗光珠（光珠在 clouds.js 里和别的光一起画）
  const orbs = []
  for (const p of PLACES) {
    const y = islandY(p.x, p.z)
    B.cyl(marbleDark, p.x, y + 0.05, p.z, p.size + 0.15, 0.12, p.size + 0.15)
    B.cyl(marble, p.x, y + 0.1, p.z, p.size - 0.2, 0.12, p.size - 0.2)
    // 美食天地中间是水果塔，观星台中间是两张躺椅，戏水乐园中间是滑道，这三处不立石柱
    if (p.id === 'food' || p.id === 'stars' || p.id === 'water') continue
    B.cyl(marble, p.x, y + 0.4, p.z, 0.9, 0.5, 0.9)
    B.pole(marble, p.x, y + 2.1, p.z, 0.28, 3.4, 0.28)
    B.cyl(marble, p.x, y + 3.9, p.z, 0.55, 0.2, 0.55)
    orbs.push({ place: p, at: new T.Vector3(p.x, y + 4.6, p.z) })
  }
  // 草地和山上的石头
  for (let i = 0; i < 360; i++) {
    const a = draw() * Math.PI * 2, r = 8 + draw() * (R - 11)
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (pathDist(x, z) < 1.4 || placeDist(x, z).d < 1 || riverDist(x, z) < 3 || lakeDist(x, z).d < 1 || inSea(x, z)) continue
    const s = (0.15 + 0.35 * draw()) * (1 + 1.5 * smooth(1, 5, mountainH(x, z)))
    B.rock(new T.Color(COLOR.stone).multiplyScalar(0.65 + 0.4 * draw()), x, islandY(x, z) + s * 0.2, z, s * 1.3, s, s * 1.1, draw() * 6)
    ROCKS.push([x, islandY(x, z) + s * 0.2, z, s * 1.2, s, s * 1.2])
  }
  group.add(B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))

  // 草丛：一丛三片叶，做成实例网格，几万丛只画一次
  // 一丛草：七片细长、弯下来的真叶片，根部深、叶尖浅
  const tuftGeo = grassTuft(rng('tuft'))
  const tuftMat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide }); tuftMat.defines = { USE_TUFT: '' }; grain.apply(tuftMat, 'leaf')
  const count = 22000
  const tufts = new T.InstancedMesh(tuftGeo, tuftMat, count)
  const m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), at = new T.Vector3(), shade = new T.Color()
  let n = 0
  for (let i = 0; i < count * 2 && n < count; i++) {
    const a = draw() * Math.PI * 2, r = Math.sqrt(r0 * r0 + draw() * ((R - 1) ** 2 - r0 * r0))
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (pathDist(x, z) < LAYOUT.pathWidth + 0.05 || placeDist(x, z).d < 0.2 || r < LAYOUT.moat[1] + 0.2 || riverDist(x, z) < 1.6 || lakeDist(x, z).d < 0.3 || r > coastR(x, z) - 7) continue
    // 中间和路边密一些，远处疏一些
    if (draw() > 1.15 - r / R) continue
    q.setFromAxisAngle(new T.Vector3(0, 1, 0), draw() * 6.28)
    // 第十六轮：草改矮、改浅。以前最高的一丛比 Punch 还高，颜色发黑，跟着他走时挡住他
    const s = 0.6 + 0.55 * draw()
    m.compose(at.set(x, islandY(x, z), z), q, sc.set(s * 1.1, s * (0.6 + 0.4 * draw()), s * 1.1))
    tufts.setMatrixAt(n, m)
    tufts.setColorAt(n, shade.setScalar(0.92 + 0.28 * draw()))
    n++
  }
  tufts.count = n
  tufts.receiveShadow = true
  group.add(tufts)

  return { group, recolor, tuftMat, orbs }
}

/** 真叶片：一片细长的叶子，三节，越往上越窄，往外弯。返回带颜色的几何体。 */
export function blade(len, wid, bend, turn, lean, c0, c1, seg = 3) {
  const pos = [], col = []
  const pts = []
  for (let k = 0; k <= seg; k++) {
    const t = k / seg
    const out = Math.sin(lean) * len * t + bend * len * t * t, up = Math.cos(lean) * len * t - 0.5 * bend * len * t * t * t
    const w = wid * (1 - t) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.2)))
    pts.push([out, up, w, t])
  }
  const cs = Math.cos(turn), sn = Math.sin(turn)
  const P = (o, y, sx) => [o * sn + sx * cs, y, o * cs - sx * sn]
  const C = t => { const c = c0.clone().lerp(c1, t); return [c.r, c.g, c.b] }
  for (let k = 0; k < seg; k++) {
    const [o0, y0, w0, t0] = pts[k], [o1, y1, w1, t1] = pts[k + 1]
    const a = P(o0, y0, -w0), b = P(o0, y0, w0), c = P(o1, y1, -w1), d = P(o1, y1, w1)
    // 中脉稍微鼓起来一点，叶面才不是一张平纸
    const m0 = P(o0 + 0.004, y0 + 0.002, 0), m1 = P(o1 + 0.004, y1 + 0.002, 0)
    pos.push(...a, ...m0, ...c, ...m0, ...m1, ...c, ...m0, ...b, ...m1, ...b, ...d, ...m1)
    for (let q = 0; q < 12; q++) col.push(...C(q % 3 === 2 || q === 4 || q === 8 || q === 9 ? t1 : t0))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/** 一丛草：几片长短不一、朝向各异的叶片。 */
export function grassTuft(draw, n = 5) {
  const parts = []
  const root = new T.Color(0.42, 0.55, 0.3), tip = new T.Color(0.95, 1.0, 0.82)
  for (let b = 0; b < n; b++) {
    const g = blade(0.14 + 0.12 * draw(), 0.012 + 0.008 * draw(), 0.6 + 0.9 * draw(), draw() * 6.28, 0.15 + 0.35 * draw(), root, tip)
    g.translate((draw() - 0.5) * 0.05, 0, (draw() - 0.5) * 0.05)
    parts.push(g)
  }
  return mergeColored(parts)
}

/** 把几个带颜色的几何体拼成一个。 */
export function mergeColored(parts) {
  const pos = [], nor = [], col = []
  for (const p of parts) {
    const g = p.index ? p.toNonIndexed() : p
    pos.push(...g.attributes.position.array)
    nor.push(...g.attributes.normal.array)
    col.push(...g.attributes.color.array)
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  return out
}

/** 把几个没有索引的小几何体拼成一个（只要位置和法线）。 */
export function mergeSimple(parts, colors = null) {
  const pos = [], nor = [], col = []
  parts.forEach((p, i) => {
    const g = p.index ? p.toNonIndexed() : p
    pos.push(...g.attributes.position.array)
    nor.push(...g.attributes.normal.array)
    if (colors) for (let k = 0; k < g.attributes.position.count; k++) col.push(colors[i].r, colors[i].g, colors[i].b)
  })
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  if (colors) out.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  return out
}
